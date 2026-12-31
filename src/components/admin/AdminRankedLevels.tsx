'use client'

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, useTransition, type CSSProperties } from 'react'

import { deleteLevelAction, moveLevelAction } from '@/app/admin/demonlist/actions'
import DeleteRecordButton from '@/components/admin/DeleteRecordButton'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'
import { buildChangelogMessage, type LevelNameCounts } from '@/features/levels/changelog'
import type { LevelType, RankedLevel } from '@/features/levels/queries'
import type { MoveLevelInput } from '@/features/levels/schemas'

type AdminRankedLevel = Pick<RankedLevel, 'id' | 'name' | 'slug' | 'rank' | 'publishedBy'> & { canDelete: boolean }

type ProposedMove = MoveLevelInput & { name: string }

const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 })
const verticalModifiers = [restrictToVerticalAxis]

function SortableLevel({ level, disabled }: { level: AdminRankedLevel; disabled: boolean }) {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: level.id, disabled })

  return (
    <li
      ref={setNodeRef}
      className="admin-rank-row"
      data-dragging={isDragging || undefined}
      style={{ transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined, transition }}
    >
      <div className="level-card level-card-admin">
        <button
          type="button"
          className="admin-rank-handle"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${level.name}, rank ${level.rank}`}
          disabled={disabled}
        >
          <span aria-hidden="true" className="admin-rank-handle-dots">
            <span /><span />
            <span /><span />
            <span /><span />
          </span>
        </button>
        <Link
          className="level-card-admin-link"
          href={`/levels/${encodeURIComponent(level.slug)}`}
          aria-label={`Rank ${level.rank}: ${level.name} by ${level.publishedBy}`}
          draggable={false}
        >
          <span className="level-card-rank">{level.rank}</span>
          <span className="level-card-admin-details">
            <span className="level-card-name entity-link-name">{level.name}</span>
            <span className="level-card-publisher">by {level.publishedBy}</span>
          </span>
        </Link>
        <div className="admin-row-actions">
          {level.canDelete && (
            <DeleteRecordButton
              recordId={level.id}
              recordType="Level"
              label={`Delete ${level.name}`}
              deleteAction={deleteLevelAction}
            >
              <strong>{level.name}</strong> by <strong>{level.publishedBy}</strong>
            </DeleteRecordButton>
          )}
          <Link
            className="admin-action-link"
            href={`/admin/levels/${encodeURIComponent(level.slug)}/edit`}
            aria-label={`Edit ${level.name}`}
            draggable={false}
          >
            Edit
          </Link>
        </div>
      </div>
    </li>
  )
}

function RankChangeDialog({
  move,
  onClose,
}: {
  move: ProposedMove
  onClose: (result?: 'saved' | 'stale') => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeResult = useRef<'saved' | 'stale'>(undefined)
  const copying = useRef(false)
  const saving = useRef(false)
  const dialogId = useId()
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle')
  const [saveError, setSaveError] = useState(false)
  const [isSaving, startSaving] = useTransition()
  const copyLabel = 'Copy Changelog Message'

  useEffect(() => {
    showDialog(dialogRef.current)
  }, [])

  function close(result?: 'saved' | 'stale') {
    closeResult.current = result
    dialogRef.current?.close()
  }

  async function copyChangelogMessage() {
    if (copying.current || saving.current) return

    copying.current = true
    setCopyStatus('copying')

    try {
      await navigator.clipboard.writeText(move.changelogMessage)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    } finally {
      copying.current = false
    }
  }

  function confirmMove() {
    if (copyStatus !== 'copied' || copying.current || saving.current) return

    saving.current = true
    setSaveError(false)
    startSaving(async () => {
      try {
        const { levelId, targetLevelId, type, originalRank, targetRank, changelogMessage } = move
        const result = await moveLevelAction({ levelId, targetLevelId, type, originalRank, targetRank, changelogMessage })

        if (result !== 'error') {
          close(result)
          return
        }
      } catch {
        // A failed request can be retried from the dialog.
      } finally {
        saving.current = false
      }

      setSaveError(true)
    })
  }

  return (
    <Dialog
      dialogRef={dialogRef}
      className="admin-rank-confirmation"
      titleId={`${dialogId}-title`}
      descriptionId={`${dialogId}-detail`}
      busy={isSaving || copyStatus === 'copying'}
      onClose={() => onClose(closeResult.current)}
    >
      <h2 id={`${dialogId}-title`} className="admin-confirmation-title">Hold Up!</h2>
      <p id={`${dialogId}-detail`} className="admin-confirmation-detail">
        You changed the placement of <strong>{move.name}</strong> from rank <strong>{move.originalRank}</strong> to rank{' '}
        <strong>{move.targetRank}</strong>. Does this look correct? If so, copy the changelog message below and then click &quot;Yes&quot;.
      </p>
      <p className="admin-rank-changelog">{move.changelogMessage}</p>
      <button
        type="button"
        className="form-copy-button"
        onClick={copyChangelogMessage}
        disabled={copyStatus === 'copying' || isSaving}
      >
        <span className="invisible" aria-hidden="true">{copyLabel}</span>
        <span>{copyStatus === 'copying' ? <ProcessingLabel>Copying</ProcessingLabel> : copyStatus === 'copied' ? 'Copied!' : copyLabel}</span>
      </button>
      <span className="sr-only" role="status">{copyStatus === 'copied' ? 'Changelog message copied.' : ''}</span>
      {copyStatus === 'error' && (
        <p className="form-error" role="alert">Unable to copy the message. Please try again.</p>
      )}
      {saveError && (
        <p className="form-error" role="alert">Unable to save the placement. Please try again.</p>
      )}
      <div className="confirmation-actions">
        <button
          type="button"
          className="admin-confirmation-cancel"
          data-dialog-initial-focus
          disabled={isSaving || copyStatus === 'copying'}
          onClick={() => close()}
        >
          No, cancel change
        </button>
        <button
          type="button"
          className="admin-confirmation-save"
          disabled={copyStatus !== 'copied' || isSaving}
          onClick={confirmMove}
        >
          {isSaving ? <ProcessingLabel>Saving</ProcessingLabel> : 'Yes, confirm'}
        </button>
      </div>
    </Dialog>
  )
}

export function AdminRankedLevels({ levels, type, nameCounts }: {
  levels: AdminRankedLevel[]
  type: LevelType
  nameCounts: LevelNameCounts
}) {
  const [move, setMove] = useState<ProposedMove | null>(null)
  const [notice, setNotice] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const from = move ? levels.findIndex((level) => level.id === move.levelId && level.rank === move.originalRank) : -1
  const to = move ? levels.findIndex((level) => level.id === move.targetLevelId && level.rank === move.targetRank) : -1
  const displayedLevels = from >= 0 && to >= 0 ? arrayMove(levels, from, to) : levels
  const rankDigits = Math.max(3, String(levels.at(-1)?.rank ?? 0).length)

  function reviewDraggedMove({ active, over }: DragEndEvent) {
    if (move || !over || active.id === over.id) return

    const level = levels.find(({ id }) => id === active.id)
    const target = levels.find(({ id }) => id === over.id)
    if (!level || !target) return

    const changelogMessage = buildChangelogMessage({
      name: level.name,
      publishedBy: level.publishedBy,
      rankValue: String(target.rank),
      levels: levels.filter(({ id }) => id !== level.id),
      nameCounts,
      originalName: level.name,
      originalRank: level.rank,
      levelType: type,
    })

    if (!changelogMessage) {
      setNotice('Unable to calculate a changelog message for this placement.')
      return
    }

    setNotice('')
    setMove({
      levelId: level.id,
      name: level.name,
      type,
      originalRank: level.rank,
      targetLevelId: target.id,
      targetRank: target.rank,
      changelogMessage,
    })
  }

  function closeDialog(result?: 'saved' | 'stale') {
    if (result === 'stale') {
      setNotice('The list changed while you were reviewing this move. Review the updated placements and try again.')
    } else if (result === 'saved' && move) {
      setNotice(`Moved ${move.name} to rank ${move.targetRank}.`)
    }

    setMove(null)
  }

  return (
    <>
      <p role="status" className="admin-rank-notice">{notice}</p>
      <DndContext
        id={`admin-${type}-ranks`}
        collisionDetection={closestCenter}
        modifiers={verticalModifiers}
        sensors={sensors}
        onDragEnd={reviewDraggedMove}
        accessibility={{
          screenReaderInstructions: {
            draggable: 'Press space to pick up a level. Move it with the up and down arrow keys, then press space to review the placement or Escape to cancel.',
          },
          announcements: {
            onDragStart: ({ active }) => `Picked up ${levels.find(({ id }) => id === active.id)?.name}.`,
            onDragOver: ({ over }) => over ? `Target rank ${levels.find(({ id }) => id === over.id)?.rank}.` : undefined,
            onDragEnd: ({ active, over }) => over && active.id !== over.id ? 'Review the proposed placement.' : 'Placement unchanged.',
            onDragCancel: () => 'Placement unchanged.',
          },
        }}
      >
        <SortableContext items={displayedLevels} strategy={verticalListSortingStrategy}>
          <ol
            className="level-list"
            aria-label={`${type} ranked demon levels`}
            style={{ '--admin-rank-digits': rankDigits } as CSSProperties}
          >
            {displayedLevels.map((level) => (
              <SortableLevel key={level.id} level={level} disabled={levels.length < 2} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {move && <RankChangeDialog move={move} onClose={closeDialog} />}
    </>
  )
}
