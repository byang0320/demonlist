'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'

import type { FormFieldState } from '@/components/admin/form-validation'

export function inputProps(field: FormFieldState, extraClass?: string, hintId?: string) {
  const invalid = Boolean(field.errors?.length)
  return {
    id: field.id,
    className: ['form-input', extraClass, invalid && 'form-input-error'].filter(Boolean).join(' '),
    'aria-invalid': invalid || undefined,
    'aria-describedby': [hintId, invalid && `${field.id}-error`].filter(Boolean).join(' ') || undefined,
  }
}

export function FormField({ field, label, className, children }: {
  field: FormFieldState
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className ? `form-label ${className}` : 'form-label'}>
      <label htmlFor={field.id}>{label}</label>
      {children}
      {field.errors?.length ? <p id={`${field.id}-error`} className="form-error">{field.errors[0]}</p> : null}
    </div>
  )
}

export function FormErrorSummary({ result, fieldId }: {
  result: { formError?: string; fieldErrors?: Partial<Record<string, string[]>> }
  fieldId: (name: string) => string | undefined
}) {
  const titleId = useId()
  const summary = useRef<HTMLDivElement>(null)
  const issues = Object.entries(result.fieldErrors ?? {}).flatMap(([name, errors]) => (
    errors?.[0] ? [{ name, message: errors[0] }] : []
  ))

  useEffect(() => {
    summary.current?.focus()
  }, [result])

  if (!result.formError && !issues.length) return null

  return (
    <div className="form-error-summary" ref={summary} tabIndex={-1} aria-labelledby={titleId} role="region">
      <h2 id={titleId}>Check the form</h2>
      {result.formError && <p>{result.formError}</p>}
      {issues.length > 0 && (
        <ul>
          {issues.map(({ name, message }) => {
            const id = fieldId(name)
            return (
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
            )
          })}
        </ul>
      )}
    </div>
  )
}
