export const playerProfileSource = 'player-profile'

export function getPlayerProfileViewParams({
  type,
  sort,
}: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams()

  if (type === 'platformer') {
    params.set('type', type)
  }

  if (sort === 'rank' || sort === 'date' || sort === 'alphabetical' || sort === 'alphabetically') {
    params.set('sort', sort)
  }

  return params
}

export function getAdminPlayerProfilePath(slug: string, viewQuery = '') {
  const path = `/admin/players/${encodeURIComponent(slug)}`
  return viewQuery ? `${path}?${viewQuery}` : path
}
