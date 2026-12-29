'use client'

import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'

import { FormField, inputProps } from '@/components/admin/form-fields'
import type { FormFieldState } from '@/components/admin/form-validation'

export function SearchDropdown<Option extends { id: string }>({
  field,
  label,
  name,
  options,
  value,
  onSelect,
  onValidate,
  getLabel,
  renderOption,
  readOnly = false,
  keepSelectionWhileSearching = false,
}: {
  field: FormFieldState
  label: string
  name: 'levelId' | 'playerId'
  options: Option[]
  value: string
  onSelect: (id: string) => void
  onValidate?: (id: string) => void
  getLabel: (id: string) => string
  renderOption: (option: Option) => ReactNode
  readOnly?: boolean
  keepSelectionWhileSearching?: boolean
}) {
  const [draft, setDraft] = useState<{ value: string; text: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const selectedLabel = getLabel(value)
  const search = draft?.value === value ? draft.text : null
  const inputValue = search ?? selectedLabel
  const selectedId = keepSelectionWhileSearching || inputValue === selectedLabel ? value : ''
  const listId = `${field.id}-options`
  const selectionHintId = keepSelectionWhileSearching && open && value && inputValue !== selectedLabel
    ? `${field.id}-selection`
    : undefined
  const filtered = useMemo(() => {
    const query = search?.trim().toLowerCase()
    return query ? options.filter((option) => getLabel(option.id).toLowerCase().includes(query)) : options
  }, [getLabel, options, search])
  const activeIndex = filtered.findIndex((option) => option.id === activeId)
  const activeOptionId = open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined

  useEffect(() => {
    if (!activeOptionId) return
    document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' })
  }, [activeOptionId])

  function close() {
    setOpen(false)
    setActiveId(null)
  }

  function choose(id: string) {
    setDraft(null)
    close()
    onSelect(id)
    onValidate?.(id)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (!filtered.length) return

      const nextIndex = event.key === 'ArrowDown'
        ? Math.min(activeIndex + 1, filtered.length - 1)
        : activeIndex < 0 ? filtered.length - 1 : Math.max(activeIndex - 1, 0)
      setActiveId(filtered[nextIndex].id)
    } else if (open && event.key === 'Enter') {
      event.preventDefault()
      if (activeIndex >= 0) choose(filtered[activeIndex].id)
    } else if (event.key === 'Escape' && (open || search !== null)) {
      event.preventDefault()
      setDraft(null)
      close()
      onValidate?.(value)
    }
  }

  return (
    <FormField field={field} label={label} className="form-autocomplete-label">
      <input
        {...inputProps(field, readOnly ? 'form-input-readonly' : undefined, selectionHintId)}
        autoComplete="off"
        name={`${name}Search`}
        value={inputValue}
        readOnly={readOnly}
        placeholder={`Search ${label.toLowerCase()}…`}
        role={readOnly ? undefined : 'combobox'}
        aria-expanded={readOnly ? undefined : open}
        aria-autocomplete={readOnly ? undefined : 'list'}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeOptionId}
        onChange={readOnly ? undefined : (event) => {
          setDraft({ value, text: event.target.value })
          setActiveId(null)
          setOpen(true)
        }}
        onFocus={readOnly ? undefined : () => setOpen(true)}
        onClick={readOnly ? undefined : () => setOpen(true)}
        onKeyDown={readOnly ? undefined : handleKeyDown}
        onBlur={readOnly ? undefined : () => {
          close()
          if (keepSelectionWhileSearching) setDraft(null)
          onValidate?.(selectedId)
        }}
      />
      <input type="hidden" name={name} value={selectedId} />
      {!readOnly && open && (
        <div className="autocomplete-menu">
          {selectionHintId && (
            <p id={selectionHintId} className="autocomplete-empty">
              Current filter <span className="block">{selectedLabel}</span>
            </p>
          )}
          <ul id={listId} role="listbox" aria-label={label}>
            {filtered.map((option, index) => (
              <li
                key={option.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.id === selectedId}
                data-active={option.id === activeId || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option.id)}
                className="autocomplete-option"
              >
                {renderOption(option)}
              </li>
            ))}
          </ul>
          {filtered.length === 0 && <p className="autocomplete-empty" role="status">No matches found.</p>}
        </div>
      )}
    </FormField>
  )
}
