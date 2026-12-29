'use client'

import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'

import type { FormFieldState } from '@/components/admin/form-validation'
import { RequiredFieldMark } from '@/components/required-fields'

export function inputProps(field: FormFieldState, extraClass?: string, hintId?: string) {
  const invalid = Boolean(field.errors?.length)
  return {
    id: field.id,
    className: ['form-input', extraClass, invalid && 'form-input-error'].filter(Boolean).join(' '),
    'aria-invalid': invalid || undefined,
    'aria-describedby': [hintId, invalid && `${field.id}-error`].filter(Boolean).join(' ') || undefined,
  }
}

export function FormField({ field, label, required = false, className, children }: {
  field: FormFieldState
  label: string
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className ? `form-label ${className}` : 'form-label'}>
      <label htmlFor={field.id}>
        {label}
        {required && <>&nbsp;<RequiredFieldMark /></>}
      </label>
      {children}
      {field.errors?.length ? <p id={`${field.id}-error`} className="form-error">{field.errors[0]}</p> : null}
    </div>
  )
}

export function FormErrorSummary({ result, fieldId, inlineErrorForm }: {
  result: { formError?: string; fieldErrors?: Partial<Record<string, string[]>> }
  fieldId: (name: string) => string | undefined
  inlineErrorForm?: RefObject<HTMLFormElement | null>
}) {
  const titleId = useId()
  const summary = useRef<HTMLDivElement>(null)
  const issues = Object.entries(result.fieldErrors ?? {}).flatMap(([name, errors]) => {
    const id = fieldId(name)
    return errors?.[0] && !(inlineErrorForm && id) ? [{ name, message: errors[0], id }] : []
  })

  useEffect(() => {
    if (!inlineErrorForm) {
      summary.current?.focus()
      return
    }

    const invalidField = result.fieldErrors && inlineErrorForm.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    const target = invalidField ?? summary.current
    if (!target) return

    target.focus({ preventScroll: true })
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' })
  }, [result, inlineErrorForm])

  if (!result.formError && !issues.length) return null

  return (
    <div className="form-error-summary" ref={summary} tabIndex={-1} aria-labelledby={titleId} role="region">
      <h2 id={titleId}>Check the Form</h2>
      {result.formError && <p>{result.formError}</p>}
      {issues.length > 0 && (
        <ul>
          {issues.map(({ name, message, id }) => (
            <li key={name}>
              {id ? (
                <a href={`#${id}`} onClick={(event) => {
                  const field = document.getElementById(id)
                  if (field) {
                    event.preventDefault()
                    field.focus()
                  }
                }}>
                  {message}
                </a>
              ) : message}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
