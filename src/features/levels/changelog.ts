import type { LevelRankName, LevelType } from '@/features/levels/queries'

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
  rankValue,
  levels,
  originalRank,
  levelType,
}: {
  name: string
  rankValue: string
  levels: readonly LevelRankName[]
  originalRank?: number
  levelType: LevelType
}) {
  const rank = Number(rankValue)

  if (
    !name.trim()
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

    const higherUpLevel = rank < originalRank
      ? { name: name.trim(), rank }
      : { name: otherAffectedLevel.name, rank: originalRank }
    const platformerSwapText = levelType === 'Platformer' ? ' on the Platformer Demonlist' : ''

    return `${name.trim()} and ${otherAffectedLevel.name} have been swapped${platformerSwapText}, with ${higherUpLevel.name} now sitting above at #${higherUpLevel.rank}.`
  }

  const neighboringText = [
    above ? `above ${above.name}` : '',
    below ? `below ${below.name}` : '',
  ].filter(Boolean).join(' and ')
  const platformerText = levelType === 'Platformer' ? ' on the Platformer Demonlist' : ''

  if (originalRank === undefined) {
    return `${name.trim()} has been placed at #${rank}${platformerText}${neighboringText ? `, ${neighboringText}` : ''}.`
  }

  const direction = rank < originalRank ? 'up' : 'down'
  return `${name.trim()} has been moved ${direction} from #${originalRank} to #${rank}${platformerText}${neighboringText ? `, ${neighboringText}` : ''}.`
}
