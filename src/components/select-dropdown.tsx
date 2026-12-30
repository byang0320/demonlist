'use client'

import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react'

type SelectOption<Value extends string> = { value: Value; label: string }

type SelectDropdownProps<Value extends string> = Pick<
  ComponentPropsWithoutRef<'select'>,
  'id' | 'name' | 'className' | 'disabled' | 'required' | 'aria-invalid' | 'aria-describedby'
> & {
  id: string
  name: string
  label: string
  options: readonly SelectOption<Value>[]
  placement?: 'auto' | 'below'
  value: Value
  onChange: (value: Value) => void
  onValidate?: (control: HTMLSelectElement) => void
}

export function SelectDropdown<Value extends string>({
  id, name, label, className = 'form-input', disabled, required, options, placement = 'auto', value, onChange, onValidate,
  'aria-invalid': invalid, 'aria-describedby': describedBy,
}: SelectDropdownProps<Value>) {
  const trigger = useRef<HTMLButtonElement>(null)
  const select = useRef<HTMLSelectElement>(null)
  const typeahead = useRef({ text: '', time: 0 })
  const [menu, setMenu] = useState<{
    index: number
    position: 'above' | 'below' | 'overlay' | 'inline'
    maxHeight?: number
  } | null>(null)
  const open = !disabled && menu !== null
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value))
  const selected = options[selectedIndex]
  const listId = `${id}-options`
  const activeId = open ? `${listId}-${menu.index}` : undefined
  const inline = open && menu.position === 'inline'

  useEffect(() => {
    if (inline) document.getElementById(listId)?.scrollIntoView({ block: 'nearest' })
  }, [inline, listId])

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  function highlight(index: number) {
    const button = trigger.current
    if (!button || !options.length) return

    const next = Math.max(0, Math.min(options.length - 1, index))
    const bounds = button.getBoundingClientRect()
    const viewportHeight = document.documentElement.clientHeight
    const menuHeight = options.length * 36 + 10

    if (placement === 'below') {
      const position = menu?.position ?? (viewportHeight - bounds.bottom - 12 >= menuHeight ? 'overlay' : 'inline')
      setMenu({ index: next, position })
      return
    }

    const dialog = button.closest('dialog')?.getBoundingClientRect()
    const above = bounds.top - Math.max(0, dialog?.top ?? 0) - 12
    const below = Math.min(viewportHeight, dialog?.bottom ?? viewportHeight) - bounds.bottom - 12
    const opensAbove = below < Math.min(288, menuHeight) && above > below
    const maxHeight = Math.max(0, Math.min(288, opensAbove ? above : below))
    setMenu({ index: next, position: opensAbove ? 'above' : 'below', maxHeight })
  }

  function close() {
    setMenu(null)
    typeahead.current = { text: '', time: 0 }
  }

  function choose(index: number) {
    const option = options[index]
    if (option && option.value !== value) onChange(option.value)
    trigger.current?.focus({ preventScroll: true })
    close()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return

    const { key } = event
    if (open && key === 'Tab') {
      choose(menu.index)
      return
    }
    if (open && (key === 'Escape' || key === 'Enter' || key === ' ')) {
      event.preventDefault()
      if (key === 'Escape') {
        trigger.current?.focus({ preventScroll: true })
        close()
      } else choose(menu.index)
      return
    }
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      highlight(open ? menu.index + (key === 'ArrowDown' ? 1 : -1) : selectedIndex)
      return
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault()
      highlight(key === 'Home' ? 0 : options.length - 1)
      return
    }
    if (key.length !== 1 || key === ' ') return

    event.preventDefault()
    const now = event.timeStamp
    const letter = key.toLowerCase()
    const previous = now - typeahead.current.time < 600 ? typeahead.current.text : ''
    const query = previous && previous !== letter ? previous + letter : letter
    const current = menu?.index ?? selectedIndex
    const start = query.length === 1 ? current + 1 : current
    const matches = (option: SelectOption<Value>) => option.label.toLowerCase().startsWith(query)
    const later = options.findIndex((option, index) => index >= start && matches(option))
    const match = later >= 0 ? later : options.findIndex(matches)
    typeahead.current = { text: query, time: now }
    if (match >= 0) highlight(match)
  }

  return (
    <div
      className="relative"
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return
        close()
        if (select.current) onValidate?.(select.current)
      }}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        className={`${className} form-select-trigger`}
        disabled={disabled}
        aria-expanded={open}
        aria-required={required || undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeId}
        onClick={(event) => {
          if (open) close()
          else {
            event.currentTarget.focus({ preventScroll: true })
            highlight(selectedIndex)
          }
        }}
      >
        <span className="truncate">{selected?.label}</span>
      </button>
      {/* Keep the committed value in the native form, including after a reset. */}
      <select
        key={selected?.value}
        ref={select}
        name={name}
        hidden
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        required={required}
        defaultValue={selected?.value ?? ''}
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {open && (
        <ul
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={activeId}
          className="autocomplete-menu form-select-options"
          data-placement={menu.position}
          style={{ maxHeight: menu.maxHeight }}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              className="autocomplete-option"
              aria-selected={index === selectedIndex}
              data-active={index === menu.index || undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
