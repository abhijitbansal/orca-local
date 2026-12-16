import React from 'react'

export function stopRowKeyDown(enabled: boolean): React.KeyboardEventHandler | undefined {
  return enabled
    ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.stopPropagation()
        }
      }
    : undefined
}

export function RowActionGuard({
  enabled,
  children,
  onPointerDown,
  onPointerUp,
  onClick,
  ...props
}: React.ComponentProps<'span'> & { enabled: boolean }): React.JSX.Element {
  const wrap =
    <E extends React.SyntheticEvent>(fn?: (e: E) => void, prevent = false) =>
    (e: E) => {
      if (enabled) {
        if (prevent) {
          e.preventDefault()
        }
        e.stopPropagation()
      }
      fn?.(e)
    }
  return (
    <span
      {...props}
      className="inline-flex shrink-0"
      onPointerDown={wrap(onPointerDown)}
      onPointerUp={wrap(onPointerUp)}
      onClick={wrap(onClick, true)}
    >
      {children}
    </span>
  )
}
