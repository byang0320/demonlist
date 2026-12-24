import { prisma } from '@/lib/db'
import { formatDate, parseDate, type DateFormat } from '@/lib/date-formats'

export function getCompletionFormOptions() {
  return Promise.all([
    prisma.level.findMany({
      select: {
        id: true,
        name: true,
        publishedBy: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.player.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]).then(([levels, players]) => ({ levels, players }))
}

export function getCompletionForAdmin(id: string) {
  return prisma.completion.findUnique({
    where: { id },
    select: {
      id: true,
      playerId: true,
      levelId: true,
      times: true,
      completedAt: true,
      videoUrl: true,
      notes: true,
      player: {
        select: { name: true, slug: true },
      },
      level: {
        select: { name: true, publishedBy: true },
      },
    },
  })
}

export async function listCompletionsForAdmin(filters: {
  levelId?: string
  playerId?: string
  search?: string
  dateFormat: DateFormat
}) {
  const completions = await prisma.completion.findMany({
    where: {
      ...(filters.levelId ? { levelId: filters.levelId } : {}),
      ...(filters.playerId ? { playerId: filters.playerId } : {}),
    },
    select: {
      id: true,
      createdAt: true,
      completedAt: true,
      player: {
        select: { name: true },
      },
      level: {
        select: {
          name: true,
          publishedBy: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const search = filters.search?.trim().toLocaleLowerCase()
  if (!search) {
    return completions
  }

  const { dateFormat } = filters
  const dateQuery = parseDate(search, dateFormat)
  const exactDate = dateQuery && formatDate(dateQuery, dateFormat)

  return completions.filter(({ player, level, completedAt }) => {
    const text = `${player.name} completed ${level.name} by ${level.publishedBy}`.toLocaleLowerCase()
    if (text.includes(search)) return true
    if (!completedAt) return false

    const date = formatDate(completedAt, dateFormat)
    if (exactDate) return date === exactDate

    const unpaddedDate = formatDate(completedAt, dateFormat, false)
    return `${text} on ${date}`.includes(search) || `${text} on ${unpaddedDate}`.includes(search)
  })
}
