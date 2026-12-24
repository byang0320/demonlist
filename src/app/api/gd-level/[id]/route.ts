import { NextResponse } from 'next/server'

const levelSearchUrl = 'https://www.boomlings.com/database/getGJLevels21.php'
const commonRequestToken = 'Wmfd2893gb7'

const difficulties: Record<number, string> = {
  10: 'Easy',
  20: 'Normal',
  30: 'Hard',
  40: 'Harder',
  50: 'Insane',
}

const demonDifficulties: Record<number, string> = {
  3: 'Easy Demon',
  4: 'Medium Demon',
  5: 'Insane Demon',
  6: 'Extreme Demon',
}

function lookupUnavailable() {
  return NextResponse.json(
    { error: 'Geometry Dash couldn’t complete the lookup. Try again or enter the level details manually.' },
    { status: 502 },
  )
}

function parseLevelRecord(record: string) {
  const parts = record.split(':')
  if (parts.length % 2 !== 0) {
    throw new Error('Invalid Geometry Dash level record')
  }

  const fields = new Map<string, string>()
  for (let index = 0; index < parts.length; index += 2) {
    fields.set(parts[index], parts[index + 1])
  }
  if (!/^\d+$/.test(fields.get('1') ?? '')) {
    throw new Error('Missing Geometry Dash level ID')
  }

  return fields
}

function getDifficulty(fields: Map<string, string>) {
  if (fields.get('17') === '1') {
    return demonDifficulties[Number(fields.get('43'))] ?? 'Hard Demon'
  }

  if (fields.get('25') === '1') {
    return 'Auto'
  }

  return difficulties[Number(fields.get('9'))] ?? 'Unrated'
}

function parseLevelSearch(body: string, levelId: string) {
  // The upstream -1 response indicates a failed search, which can have several causes.
  const [records, creators, , pageInfo] = body.trim().split('#')
  if (creators === undefined || !pageInfo || !/^\d+:\d+:\d+$/.test(pageInfo)) {
    throw new Error('Invalid Geometry Dash level search response')
  }

  const fields = records
    ? records.split('|').map(parseLevelRecord).find((record) => record.get('1') === levelId)
    : undefined
  if (!fields) {
    return null
  }

  const name = fields.get('2')
  const creatorId = fields.get('6')
  const length = fields.get('15') ?? ''
  const stars = fields.get('18') ?? ''
  if (!name?.trim() || !/^[0-5]$/.test(length) || !/^\d+$/.test(stars)) {
    throw new Error('Incomplete Geometry Dash level metadata')
  }

  const creator = creators.split('|')
    .map((entry) => entry.split(':'))
    .find(([id]) => id === creatorId)

  const description = Buffer.from(fields.get('3') ?? '', 'base64url').toString('utf8')
  return {
    name,
    description: description || '(No description provided)',
    author: creator?.[1] || undefined,
    platformer: length === '5',
    difficulty: getDifficulty(fields),
    stars: Number(stars),
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Level ID must contain numbers only.' }, { status: 400 })
  }

  const levelId = Number(id)
  if (!Number.isSafeInteger(levelId) || levelId < 1) {
    return NextResponse.json({ error: 'Enter a valid positive Geometry Dash level ID.' }, { status: 400 })
  }

  try {
    const response = await fetch(levelSearchUrl, {
      method: 'POST',
      headers: { 'User-Agent': '' },
      body: new URLSearchParams({
        str: String(levelId),
        type: '0',
        gameVersion: '22',
        binaryVersion: '51',
        secret: commonRequestToken,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    })

    if (!response.ok) {
      return lookupUnavailable()
    }

    const level = parseLevelSearch(await response.text(), String(levelId))
    if (!level) {
      return NextResponse.json(
        { code: 'LEVEL_NOT_FOUND', error: 'That level could not be found.' },
        { status: 404 },
      )
    }

    return NextResponse.json(level)
  } catch {
    return lookupUnavailable()
  }
}
