import type { LevelRankName, LevelType } from '@/features/levels/queries'

type ChangelogLevel = Pick<LevelRankName, 'name' | 'publishedBy'>

export type LevelNameCounts = Readonly<Record<string, number>>

export function countLevelNames(levels: readonly { name: string }[]): LevelNameCounts {
  const counts = new Map<string, number>()
  for (const level of levels) {
    const name = level.name.trim()
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Object.fromEntries(counts)
}

function getCreateChangelogNeighbors(levels: readonly LevelRankName[], rank: number) {
  const lastPossibleRank = levels.length + 1

  if (rank === 1) {
    return {
      above: levels.find((level) => level.rank === 1),
      below: undefined,
    }
  }

  if (rank === lastPossibleRank) {
    return {
      above: undefined,
      below: levels.find((level) => level.rank === rank - 1),
    }
  }

  return {
    above: levels.find((level) => level.rank === rank),
    below: levels.find((level) => level.rank === rank - 1),
  }
}

function getEditChangelogNeighbors(
  levels: readonly LevelRankName[],
  newRank: number,
  oldRank: number,
) {
  const lastPossibleRank = levels.length + 1

  if (newRank < oldRank) {
    return {
      above: levels.find((level) => level.rank === newRank),
      below: newRank === 1 ? undefined : levels.find((level) => level.rank === newRank - 1),
    }
  }

  return {
    above: newRank === lastPossibleRank ? undefined : levels.find((level) => level.rank === newRank + 1),
    below: levels.find((level) => level.rank === newRank),
  }
}

export function buildChangelogMessage({
  name,
  publishedBy,
  rankValue,
  levels,
  nameCounts,
  originalName,
  originalRank,
  levelType,
}: {
  name: string
  publishedBy: string
  rankValue: string
  levels: readonly LevelRankName[]
  nameCounts: LevelNameCounts
  originalName?: string
  originalRank?: number
  levelType: LevelType
}) {
  const rank = Number(rankValue)
  const level = { name: name.trim(), publishedBy }
  const savedName = originalName?.trim()

  function formatChangelogName(entry: ChangelogLevel) {
    const entryName = entry.name.trim()
    const publisher = entry.publishedBy.trim()
    const savedCount = Object.hasOwn(nameCounts, entryName) ? nameCounts[entryName] : 0
    // Count the draft name in place of the saved name when editing.
    const count = savedCount + Number(entryName === level.name) - Number(entryName === savedName)
    return count > 1 && publisher ? `${entryName} (${publisher})` : entry.name
  }

  if (
    !level.name
    || !Number.isInteger(rank)
    || rank < 1
    || rank > levels.length + 1
    || (originalRank !== undefined && rank === originalRank)
  ) {
    return ''
  }

  const { above, below } = originalRank === undefined
    ? getCreateChangelogNeighbors(levels, rank)
    : getEditChangelogNeighbors(levels, rank, originalRank)
  const isFirstCreatedLevel = originalRank === undefined && levels.length === 0 && rank === 1

  if (!isFirstCreatedLevel && rank > 1 && rank < levels.length + 1 && (!above || !below)) {
    return ''
  }

  if (!isFirstCreatedLevel && rank === 1 && !above) {
    return ''
  }

  if (!isFirstCreatedLevel && rank === levels.length + 1 && !below) {
    return ''
  }

  if (originalRank !== undefined && Math.abs(rank - originalRank) === 1) {
    const otherAffectedLevel = levels.find((level) => level.rank === rank)

    if (!otherAffectedLevel) {
      return ''
    }

    const levelName = formatChangelogName(level)
    const otherName = formatChangelogName(otherAffectedLevel)
    const higherUpLevel = rank < originalRank
      ? { name: levelName, rank }
      : { name: otherName, rank: originalRank }
    const platformerSwapText = levelType === 'Platformer' ? ' on the Platformer Demonlist' : ''

    return `${levelName} and ${otherName} have been swapped${platformerSwapText}, with ${higherUpLevel.name} now sitting above at #${higherUpLevel.rank}.`
  }

  const levelName = formatChangelogName(level)
  const neighboringText = [
    above ? `above ${formatChangelogName(above)}` : '',
    below ? `below ${formatChangelogName(below)}` : '',
  ].filter(Boolean).join(' and ')
  const platformerText = levelType === 'Platformer' ? ' on the Platformer Demonlist' : ''

  if (originalRank === undefined) {
    return `${levelName} has been placed at #${rank}${platformerText}${neighboringText ? `, ${neighboringText}` : ''}.`
  }

  const direction = rank < originalRank ? 'up' : 'down'
  return `${levelName} has been moved ${direction} from #${originalRank} to #${rank}${platformerText}${neighboringText ? `, ${neighboringText}` : ''}.`
}
