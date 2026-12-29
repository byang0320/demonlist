import type { Prisma } from '@prisma/client'

import { countLevelNames } from '@/features/levels/changelog'
import { prisma } from '@/lib/db'

export type LevelType = 'Classic' | 'Platformer'
export type LevelCompletionSort = 'alphabetical' | 'date'

export type LevelRankName = {
  rank: number
  name: string
  publishedBy: string
}

export function countRankedLevels(type: LevelType) {
  return prisma.level.count({ where: { status: 'ACTIVE', type } })
}

export function getNextAvailableRank(type: LevelType) {
  return countRankedLevels(type).then((count) => count + 1)
}

export async function getLevelFormCatalog() {
  const levels = await prisma.level.findMany({
    select: { name: true, slug: true },
  })
  return {
    takenSlugs: levels.map(({ slug }) => slug),
    nameCounts: countLevelNames(levels),
  }
}

export async function getLevelNameCounts(db: Pick<Prisma.TransactionClient, 'level'> = prisma) {
  return countLevelNames(await db.level.findMany({ select: { name: true } }))
}

export function listLevelRankNames(type: LevelType, excludeId?: string) {
  return prisma.level.findMany({
    where: {
      status: 'ACTIVE',
      type,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: {
      rank: true,
      name: true,
      publishedBy: true,
    },
    orderBy: {
      rank: 'asc',
    },
  })
}

export function listRankedLevels(type: LevelType) {
  return prisma.level.findMany({
    where: {
      status: 'ACTIVE',
      type,
    },
    select: {
      id: true,
      ingameId: true,
      name: true,
      slug: true,
      rank: true,
      type: true,
      demoted: true,
      unrated: true,
      publishedBy: true,
      createdBy: true,
      verifiedBy: true,
      videoUrl: true,
      _count: {
        select: {
          completions: true,
        },
      },
    },
    orderBy: {
      rank: 'asc',
    },
  })
}

export type RankedLevel = Awaited<ReturnType<typeof listRankedLevels>>[number]

export function getLevelBySlugWithPlayers(
  slug: string,
  sort: LevelCompletionSort = 'date',
) {
  return prisma.level.findUnique({
    where: {
      slug,
    },
    select: {
      id: true,
      ingameId: true,
      name: true,
      slug: true,
      rank: true,
      type: true,
      demoted: true,
      unrated: true,
      publishedBy: true,
      createdBy: true,
      verifiedBy: true,
      description: true,
      videoUrl: true,
      status: true,
      completions: {
        select: {
          times: true,
          completedAt: true,
          videoUrl: true,
          player: {
            select: {
              id: true,
              name: true,
              slug: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: sort === 'alphabetical'
          ? [
              {
                player: {
                  name: 'asc' as const,
                },
              },
              {
                completedAt: {
                  sort: 'asc' as const,
                  nulls: 'last' as const,
                },
              },
            ]
          : [
              {
                completedAt: {
                  sort: 'asc' as const,
                  nulls: 'last' as const,
                },
              },
              {
                player: {
                  name: 'asc' as const,
                },
              },
            ],
      },
      _count: {
        select: {
          completions: true,
        },
      },
    },
  })
}

export function getLevelForAdminBySlug(slug: string) {
  return prisma.level.findUnique({
    where: { slug },
    select: {
      id: true,
      ingameId: true,
      name: true,
      slug: true,
      rank: true,
      type: true,
      demoted: true,
      unrated: true,
      publishedBy: true,
      createdBy: true,
      verifiedBy: true,
      description: true,
      videoUrl: true,
      status: true,
    },
  })
}
