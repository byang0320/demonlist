import Link from 'next/link'

import LevelForm from '@/components/admin/LevelForm'
import { RequiredFieldsHint } from '@/components/required-fields'
import { getLevelFormCatalog, getNextAvailableRank, listLevelRankNames } from '@/features/levels/queries'

export const metadata = { title: 'Add Level' }

export default async function NewLevelPage() {
  const [classicMaxRank, platformerMaxRank, classicLevels, platformerLevels, catalog] = await Promise.all([
    getNextAvailableRank('Classic'),
    getNextAvailableRank('Platformer'),
    listLevelRankNames('Classic'),
    listLevelRankNames('Platformer'),
    getLevelFormCatalog(),
  ])

  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href="/admin/demonlist" className="back-link">
          <span aria-hidden="true">←</span> Back to Admin Demonlist
        </Link>
        <header>
          <h1 className="admin-page-title">Add Level</h1>
          <RequiredFieldsHint />
        </header>
        <LevelForm
          maxRanks={{ Classic: classicMaxRank, Platformer: platformerMaxRank }}
          rankedLevels={{ Classic: classicLevels, Platformer: platformerLevels }}
          takenSlugs={catalog.takenSlugs}
          nameCounts={catalog.nameCounts}
          allowAutofill
        />
      </div>
    </main>
  )
}
