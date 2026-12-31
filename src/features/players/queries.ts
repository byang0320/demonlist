import { prisma } from '@/lib/db'

export type PlayerCompletionSort = 'rank' | 'alphabetical' | 'date'

export function listPlayersForAdmin() {
  return prisma.player.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      avatarUrl: true,
      _count: {
        select: {
          completions: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  }).then((players) => {
    const collator = new Intl.Collator('en', {
      sensitivity: 'base',
      numeric: false,
    })

    return players.sort((left, right) => {
      const leftStartsWithNumber = /^\d/.test(left.name)
      const rightStartsWithNumber = /^\d/.test(right.name)

      if (leftStartsWithNumber !== rightStartsWithNumber) {
        return leftStartsWithNumber ? -1 : 1
      }

      return collator.compare(left.name, right.name)
    })
  })
}

export function getPlayerForAdminBySlug(slug: string) {
  return prisma.player.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      bio: true,
      avatarUrl: true,
      youtubeUrl: true,
      twitchUrl: true,
      discordHandle: true,
      twitterUrl: true,
      country1: true,
      country2: true,
    },
  })
}

const levelNameCollator = new Intl.Collator('en', {
  sensitivity: 'base',
  numeric: false,
})

function compareLevelCompletions(
  left: { level: { name: string; type: string } },
  right: { level: { name: string; type: string } },
) {
  const leftGroup = /^[0-9]/.test(left.level.name) ? 0 : /^[a-z]/i.test(left.level.name) ? 1 : 2
  const rightGroup = /^[0-9]/.test(right.level.name) ? 0 : /^[a-z]/i.test(right.level.name) ? 1 : 2

  if (leftGroup !== rightGroup) {
    return leftGroup - rightGroup
  }

  return (
    levelNameCollator.compare(left.level.name, right.level.name) ||
    levelNameCollator.compare(left.level.type, right.level.type)
  )
}

export function getPlayerBySlugWithLevels(
  slug: string,
  sort: PlayerCompletionSort = 'alphabetical',
) {
  return prisma.player.findUnique({
    where: {
      slug,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      bio: true,
      avatarUrl: true,
      youtubeUrl: true,
      twitchUrl: true,
      discordHandle: true,
      twitterUrl: true,
      country1: true,
      country2: true,
      completions: {
        select: {
          id: true,
          times: true,
          completedAt: true,
          videoUrl: true,
          level: {
            select: {
              id: true,
              name: true,
              slug: true,
              rank: true,
              type: true,
              videoUrl: true,
              publishedBy: true,
              createdBy: true,
              verifiedBy: true,
              status: true,
            },
          },
        },
      },
    },
  }).then((player) => {
    if (!player) {
      return player
    }

    const completions = [...player.completions]

    if (sort === 'rank') {
      completions.sort((left, right) => {
        return left.level.rank - right.level.rank || compareLevelCompletions(left, right)
      })
    } else if (sort === 'date') {
      completions.sort((left, right) => {
        const leftDate = left.completedAt?.getTime() ?? Number.POSITIVE_INFINITY
        const rightDate = right.completedAt?.getTime() ?? Number.POSITIVE_INFINITY

        return leftDate - rightDate || compareLevelCompletions(left, right)
      })
    } else {
      completions.sort(compareLevelCompletions)
    }

    return { ...player, completions }
  })
}
