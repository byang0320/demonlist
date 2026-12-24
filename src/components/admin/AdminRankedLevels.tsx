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
import { useEffect, useId, useRef, useState, useTransition } from 'react'

import { moveLevelAction } from '@/app/admin/demonlist/actions'
import { buildChangelogMessage } from '@/features/levels/changelog'
import type { LevelType, RankedLevel } from '@/features/levels/queries'
import type { MoveLevelInput } from '@/features/levels/schemas'

type AdminRankedLevel = Pick<RankedLevel, 'id' | 'name' | 'slug' | 'rank' | 'publishedBy'>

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
          href={`/levels/${level.slug}`}
          aria-label={`Rank ${level.rank}: ${level.name} by ${level.publishedBy}`}
          draggable={false}
        >
          <span className="level-card-rank">{level.rank}</span>
          <span className="level-card-admin-details">
            <span className="level-card-name" title={level.name}>{level.name}</span>
            <span className="level-card-publisher mt-0" title={level.publishedBy}>by {level.publishedBy}</span>
          </span>
        </Link>
        <Link className="level-card-edit-link" href={`/admin/levels/${level.slug}/edit`} draggable={false}>
          Edit
        </Link>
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
  const dialogId = useId()
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle')
  const [saveError, setSaveError] = useState(false)
  const [isSaving, startSaving] = useTransition()

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function close(result?: 'saved' | 'stale') {
    dialogRef.current?.close()
    onClose(result)
  }

  async function copyChangelogMessage() {
    setCopyStatus('copying')

    try {
      await navigator.clipboard.writeText(move.changelogMessage)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  function confirmMove() {
    if (copyStatus !== 'copied' || isSaving) return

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
      }

      setSaveError(true)
    })
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-confirmation-dialog admin-date-confirmation admin-rank-confirmation"
      aria-labelledby={`${dialogId}-title`}
      aria-describedby={`${dialogId}-detail`}
      onClick={(event) => {
        const dialog = event.currentTarget
        if (isSaving || event.target !== dialog) return

        const { left, right, top, bottom } = dialog.getBoundingClientRect()
        const { clientX, clientY } = event
        if (clientX < left || clientX > right || clientY < top || clientY > bottom) {
          close()
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        if (!isSaving) close()
      }}
    >
      <h2 id={`${dialogId}-title`} className="admin-confirmation-title">Hold Up!</h2>
      <p id={`${dialogId}-detail`} className="admin-confirmation-detail">
        You changed the placement of <strong>{move.name}</strong> from <strong>#{move.originalRank}</strong> to{' '}
        <strong>#{move.targetRank}</strong>. Does this look correct? If so, copy the changelog message below and then click &quot;Yes&quot;.
      </p>
      <p className="admin-rank-changelog">{move.changelogMessage}</p>
      <button
        type="button"
        className="form-copy-button"
        onClick={copyChangelogMessage}
        disabled={copyStatus === 'copying' || isSaving}
      >
        {copyStatus === 'copying' ? 'Copying…' : copyStatus === 'copied' ? 'Copied!' : 'Copy Changelog Message'}
      </button>
      <span className="sr-only" role="status">{copyStatus === 'copied' ? 'Changelog message copied.' : ''}</span>
      {copyStatus === 'error' && (
        <p className="form-error" role="alert">Unable to copy the message. Please try again.</p>
      )}
      {saveError && (
        <p className="form-error" role="alert">Unable to save the placement. Please try again.</p>
      )}
      <div className="admin-confirmation-actions">
        <button
          type="button"
          className="admin-confirmation-cancel"
          disabled={isSaving}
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
          {isSaving ? 'Saving…' : 'Yes, confirm'}
        </button>
      </div>
    </dialog>
  )
}

export function AdminRankedLevels({ levels, type }: { levels: AdminRankedLevel[]; type: LevelType }) {
  const [move, setMove] = useState<ProposedMove | null>(null)
  const [notice, setNotice] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const from = move ? levels.findIndex((level) => level.id === move.levelId && level.rank === move.originalRank) : -1
  const to = move ? levels.findIndex((level) => level.id === move.targetLevelId && level.rank === move.targetRank) : -1
  const displayedLevels = from >= 0 && to >= 0 ? arrayMove(levels, from, to) : levels

  function proposeMove({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return

    const level = levels.find(({ id }) => id === active.id)
    const target = levels.find(({ id }) => id === over.id)
    if (!level || !target) return

    const changelogMessage = buildChangelogMessage({
      name: level.name,
      rankValue: String(target.rank),
      levels: levels.filter(({ id }) => id !== level.id),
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
        onDragEnd={proposeMove}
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
          <ol className="level-list" aria-label={`${type} ranked demon levels`}>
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
