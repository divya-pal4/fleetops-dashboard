import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  /** Remove body padding (tables, lists that go edge to edge). */
  flush?: boolean
  /** Extra classes for the body (e.g. to make it a scrollable flex child). */
  bodyClassName?: string
}

export function Card({ title, action, children, className = '', flush, bodyClassName = '' }: CardProps) {
  return (
    <section className={`rounded-lg border bg-panel ${className}`}>
      {title && (
        <header className="flex h-11 items-center justify-between border-b px-4">
          <h2 className="text-sm font-semibold text-fg">{title}</h2>
          {action}
        </header>
      )}
      <div className={`${flush ? '' : 'p-4'} ${bodyClassName}`}>{children}</div>
    </section>
  )
}
