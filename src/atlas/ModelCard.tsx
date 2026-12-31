import type { LessonLink } from '../globe/EducationPicker'
import { BookOpen, ChevronDown, Info, X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import './layers.css'

export type CardState = {
  lesson?: LessonLink
  collapsed: boolean
  setCollapsed: (hidden: boolean) => void
}

// Keep the live reading, scroll position and model controls mounted while tucked away.
export function ModelCard({
  card,
  title,
  name,
  exit,
  close,
  solar,
  exitLabel,
  children,
  exhibit,
}: {
  card: CardState
  title: string
  name?: string
  exit: () => void
  close?: () => void
  solar?: boolean
  exitLabel?: string
  exhibit?: boolean
  children: ReactNode
}) {
  const minimize = useRef<HTMLButtonElement>(null)
  const restore = useRef<HTMLButtonElement>(null)
  function toggle(hidden: boolean) {
    card.setCollapsed(hidden)
    requestAnimationFrame(() =>
      (hidden ? restore : minimize).current?.focus({ preventScroll: true }),
    )
  }
  return (
    <>
      <aside
        className={'strata' + (exhibit ? ' exhibit' : '')}
        aria-label={title}
        inert={card.collapsed}
        onKeyDown={(e) => {
          if (e.key === 'Escape') (close ?? exit)()
        }}
      >
        <div className="strata-head">
          <strong>
            {card.lesson && !card.collapsed ? (
              <button
                className="lesson-heading"
                aria-label={'Learn more · ' + card.lesson.title}
                onClick={card.lesson.open}
              >
                {name ?? title}
                <small>
                  <BookOpen size={14} aria-hidden="true" />
                  Learn more
                </small>
              </button>
            ) : (
              (name ?? title)
            )}
          </strong>
          <button onClick={exit}>
            {exitLabel ?? (solar ? 'Return to Earth' : 'Exit model')}
          </button>
          <button
            ref={minimize}
            aria-label="Minimize information"
            onClick={() => toggle(true)}
          >
            <ChevronDown size={21} />
          </button>
          {close && (
            <button
              aria-label={
                solar
                  ? 'Back to overview'
                  : exhibit
                    ? 'Close information'
                    : 'Close layer'
              }
              onClick={close}
            >
              <X size={20} />
            </button>
          )}
        </div>
        {children}
      </aside>
      <button
        className="round model-info"
        ref={restore}
        inert={!card.collapsed}
        aria-label={'Show information about ' + (name ?? title)}
        onClick={() => toggle(false)}
      >
        <Info size={24} />
      </button>
    </>
  )
}
