import { NextResponse } from 'next/server'

function lookupUnavailable() {
  return NextResponse.json(
    { error: 'GDBrowser couldn’t complete the lookup. Try again or enter the level details manually.' },
    { status: 502 },
  )
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Level ID must contain numbers only.' }, { status: 400 })
  }

  try {
    const response = await fetch(`https://gdbrowser.com/api/level/${id}`, {
      cache: 'no-store',
    })

    if (response.status === 404) {
      return NextResponse.json(
        { code: 'LEVEL_NOT_FOUND', error: 'That level could not be found.' },
        { status: 404 },
      )
    }

    if (!response.ok) {
      return lookupUnavailable()
    }

    const level = await response.json()
    // GDBrowser can also return -1 for an upstream failure.
    if (typeof level?.name !== 'string' || !level.name.trim()) {
      return lookupUnavailable()
    }

    return NextResponse.json(level)
  } catch {
    return lookupUnavailable()
  }
}
