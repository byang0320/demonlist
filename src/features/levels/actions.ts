import { Prisma } from '@prisma/client'

import { buildChangelogMessage } from '@/features/levels/changelog'
import { getLevelProfileSlug, getLevelSlugCandidate } from '@/features/levels/navigation'
import { getLevelNameCounts } from '@/features/levels/queries'
import type { CreateLevelInput, LevelFields, MoveLevelInput, UpdateLevelInput } from '@/features/levels/schemas'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const LEVEL_NAME_PUBLISHER_CONFLICT =
  'A level with this name and publisher already exists.'
const levelProfileNameError = 'Use at least one letter A–Z or a number in the name to create a level link.'

export class StaleLevelMoveError extends Error {}

function isLevelIngameIdConflict(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false
  }

  const target = error.meta?.target
  return target === 'Level_ingameId_key' || (Array.isArray(target) && target.includes('ingameId'))
}

export function getLevelSaveFieldErrors(error: unknown): Partial<Record<keyof LevelFields, string[]>> | undefined {
  if (isLevelIngameIdConflict(error)) return { ingameId: ['A level with this in-game ID already exists.'] }
  if (!(error instanceof Error)) return

  if (error.message.startsWith('Rank must be')) return { rank: [error.message] }
  if (error.message === LEVEL_NAME_PUBLISHER_CONFLICT || error.message === levelProfileNameError) {
    return { name: [error.message] }
  }
}

async function getUniqueLevelSlug(
  tx: Prisma.TransactionClient,
  input: { name: string; publishedBy: string },
  savedLevel?: { id: string; name: string; slug: string },
) {
  const excludeId = savedLevel?.id
  const baseSlug = getLevelProfileSlug(input.name, savedLevel)
  if (!baseSlug) throw new Error(levelProfileNameError)

  const duplicate = await tx.level.findFirst({
    where: {
      ...(excludeId ? { id: { not: excludeId } } : {}),
      name: { equals: input.name, mode: 'insensitive' },
      publishedBy: { equals: input.publishedBy, mode: 'insensitive' },
    },
    select: { id: true },
  })

  if (duplicate) {
    throw new Error(LEVEL_NAME_PUBLISHER_CONFLICT)
  }

  if (baseSlug === savedLevel?.slug) return baseSlug

  for (let attempt = 0; ; attempt++) {
    const candidate = getLevelSlugCandidate(baseSlug, input.publishedBy, attempt)
    const owner = await tx.level.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })

    if (!owner || owner.id === excludeId) {
      return candidate
    }
  }
}

/**
 * Create a level and insert it into the rank sequence for its type.
 * Active levels use the proposed rank; archived levels are appended after the
 * type's existing ranks so they do not create gaps in a public list.
 */
export async function createLevel(input: CreateLevelInput) {
  return prisma.$transaction(async (tx) => {
    const slug = await getUniqueLevelSlug(tx, input)
    const levels = await tx.level.findMany({
      where: { type: input.type },
      select: {
        id: true,
        rank: true,
        status: true,
      },
      orderBy: { rank: 'asc' },
    })

    const activeLevels = levels.filter((level) => level.status === 'ACTIVE')
    const activeRanks = activeLevels.map((level, index) => index + 1)

    if (activeLevels.some((level, index) => level.rank !== activeRanks[index])) {
      throw new Error('Active levels must have contiguous ranks before creating a level')
    }

    const rank = input.status === 'ACTIVE' ? input.rank : levels.length + 1

    if (input.status === 'ACTIVE' && rank > activeLevels.length + 1) {
      throw new Error(`Rank must be between 1 and ${activeLevels.length + 1}`)
    }

    const levelsToShift = levels.filter((level) => level.rank >= rank)

    if (levelsToShift.length > 0) {
      // Move all rows in this type into a temporary negative range first so
      // the composite unique constraint cannot be hit during the shift.
      for (const [index, level] of levels.entries()) {
        await tx.level.update({
          where: { id: level.id },
          data: { rank: -(index + 1) },
        })
      }

      for (const level of levels) {
        await tx.level.update({
          where: { id: level.id },
          data: { rank: level.rank >= rank ? level.rank + 1 : level.rank },
        })
      }
    }

    return tx.level.create({
      data: {
        ...input,
        slug,
        rank,
      },
      select: {
        id: true,
        slug: true,
        type: true,
        rank: true,
      },
    })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

/**
 * Update a level while rebuilding the affected type rank sequences.
 * Rank changes and type changes are handled in one transaction.
 */
export async function updateLevel(input: UpdateLevelInput) {
  return prisma.$transaction(async (tx) => {
    const currentLevel = await tx.level.findUnique({
      where: { id: input.id },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
      },
    })

    if (!currentLevel) {
      throw new Error('Level not found')
    }

    if (input.type !== currentLevel.type) {
      throw new Error('A level type cannot be changed after creation')
    }

    const slug = await getUniqueLevelSlug(tx, input, currentLevel)

    const types = [currentLevel.type, input.type].filter(
      (type, index, allTypes) => allTypes.indexOf(type) === index,
    )
    const levels = await tx.level.findMany({
      where: { type: { in: types } },
      select: {
        id: true,
        type: true,
        status: true,
        rank: true,
      },
      orderBy: { rank: 'asc' },
    })
    const otherLevels = levels.filter((level) => level.id !== input.id)
    const targetLevels = otherLevels.filter((level) => level.type === input.type)
    const targetActiveLevels = targetLevels.filter((level) => level.status === 'ACTIVE')
    const targetArchivedLevels = targetLevels.filter((level) => level.status === 'ARCHIVED')

    if (input.status === 'ACTIVE' && input.rank > targetActiveLevels.length + 1) {
      throw new Error(`Rank must be between 1 and ${targetActiveLevels.length + 1}`)
    }

    const targetActive = [...targetActiveLevels]
    const targetArchived = [...targetArchivedLevels]

    if (input.status === 'ACTIVE') {
      targetActive.splice(input.rank - 1, 0, {
        id: input.id,
        type: input.type,
        status: 'ACTIVE',
        rank: input.rank,
      })
    } else {
      targetArchived.push({
        id: input.id,
        type: input.type,
        status: 'ARCHIVED',
        rank: targetActive.length + targetArchived.length + 1,
      })
    }

    const finalLevels = [...targetActive, ...targetArchived]
    const sourceLevels = otherLevels.filter((level) => level.type === currentLevel.type && level.type !== input.type)
    const finalRanks = new Map<string, number>()

    finalLevels.forEach((level, index) => finalRanks.set(level.id, index + 1))
    sourceLevels.forEach((level, index) => finalRanks.set(level.id, index + 1))

    // Temporarily free every affected type's unique rank values before writing
    // the final sequences, since rows may move into one another's old ranks.
    for (const [index, level] of levels.entries()) {
      await tx.level.update({
        where: { id: level.id },
        data: { rank: -(index + 1) },
      })
    }

    for (const level of levels) {
      const finalRank = finalRanks.get(level.id)

      if (finalRank === undefined) {
        continue
      }

      await tx.level.update({
        where: { id: level.id },
        data: { rank: finalRank },
      })
    }

    const updatedLevel = await tx.level.update({
      where: { id: input.id },
      data: {
        ingameId: input.ingameId,
        name: input.name,
        slug,
        type: input.type,
        demoted: input.demoted,
        unrated: input.unrated,
        publishedBy: input.publishedBy,
        createdBy: input.createdBy,
        verifiedBy: input.verifiedBy,
        description: input.description,
        videoUrl: input.videoUrl,
        status: input.status,
        rank: finalRanks.get(input.id) ?? input.rank,
      },
      select: {
        id: true,
        slug: true,
        type: true,
        rank: true,
      },
    })
    return { ...updatedLevel, previousSlug: currentLevel.slug }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

export function deleteLevel(id: string) {
  return prisma.$transaction(async (tx) => {
    const level = await tx.level.delete({
      where: { id, completions: { none: {} } },
      select: { rank: true, type: true },
    })
    const followingLevels = { type: level.type, rank: { gt: level.rank } }
    const lastLevel = await tx.level.findFirst({
      where: followingLevels,
      orderBy: { rank: 'desc' },
      select: { rank: true },
    })

    if (!lastLevel) return

    // Free the following rank slots before shifting them down by one, including archived levels.
    const offset = lastLevel.rank + 1
    await tx.level.updateMany({
      where: followingLevels,
      data: { rank: { decrement: offset } },
    })
    await tx.level.updateMany({
      where: { type: level.type, rank: { lt: 0 } },
      data: { rank: { increment: offset - 1 } },
    })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

/**
 * Move an active level to a new rank while keeping ranks unique within its type.
 * Recheck the proposal and its changelog inside the transaction.
 */
export async function moveLevel({
  levelId,
  targetLevelId,
  type,
  originalRank,
  targetRank: newRank,
  changelogMessage,
}: MoveLevelInput) {
  await requireAdmin()

  return prisma.$transaction(
    async (tx) => {
      const currentLevel = await tx.level.findUnique({
        where: { id: levelId },
        select: {
          name: true,
          publishedBy: true,
          rank: true,
          type: true,
          status: true,
        },
      })

      if (currentLevel?.status !== 'ACTIVE' || currentLevel.type !== type || currentLevel.rank !== originalRank) {
        throw new StaleLevelMoveError()
      }

      const activeLevels = await tx.level.findMany({
        where: {
          status: 'ACTIVE',
          type: currentLevel.type,
        },
        select: {
          id: true,
          name: true,
          publishedBy: true,
          rank: true,
        },
        orderBy: { rank: 'asc' },
      })

      if (activeLevels[newRank - 1]?.id !== targetLevelId || targetLevelId === levelId) {
        throw new StaleLevelMoveError()
      }

      if (activeLevels.some((level, index) => level.rank !== index + 1)) {
        throw new Error('Active levels must have contiguous ranks before reordering')
      }

      const expectedMessage = buildChangelogMessage({
        name: currentLevel.name,
        publishedBy: currentLevel.publishedBy,
        originalName: currentLevel.name,
        originalRank,
        rankValue: String(newRank),
        levels: activeLevels.filter((level) => level.id !== levelId),
        nameCounts: await getLevelNameCounts(tx),
        levelType: type,
      })

      if (changelogMessage !== expectedMessage) {
        throw new StaleLevelMoveError()
      }

      const rangeStart = Math.min(originalRank, newRank)
      const rangeEnd = Math.max(originalRank, newRank)
      const rankOffset = activeLevels.length + 1
      const rankDelta = newRank < originalRank ? 1 : -1

      // Free the affected rank slots, then restore the neighbors with their one-rank shift.
      await tx.level.updateMany({
        where: { type, status: 'ACTIVE', rank: { gte: rangeStart, lte: rangeEnd } },
        data: { rank: { decrement: rankOffset } },
      })

      await tx.level.updateMany({
        where: {
          type,
          status: 'ACTIVE',
          id: { not: levelId },
          rank: { gte: rangeStart - rankOffset, lte: rangeEnd - rankOffset },
        },
        data: { rank: { increment: rankOffset + rankDelta } },
      })

      await tx.level.update({
        where: { id: levelId },
        data: { rank: newRank },
        select: { id: true },
      })
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  )
}
