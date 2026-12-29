export function ProcessingLabel({ children }: { children: string }) {
  return (
    <span>
      {children}
      <span className="processing-dots" aria-hidden="true">
        <span>.</span>
        <span>.</span>
        <span>.</span>
      </span>
    </span>
  )
}
