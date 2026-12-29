export function RequiredFieldMark() {
  return <span className="text-danger-text" aria-hidden="true">*</span>
}

export function RequiredFieldsHint() {
  return (
    <p className="form-hint">
      <RequiredFieldMark />
      <span className="sr-only">An asterisk</span>
      {' indicates a required field.'}
    </p>
  )
}
