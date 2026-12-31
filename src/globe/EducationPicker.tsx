import { useRef } from 'react'
import {
  BookOpen,
  Check,
  ChevronRight,
  CircleSlash,
  Compass,
  DraftingCompass,
  Globe,
  Magnet,
  Mountain,
  Orbit,
  Sun,
  X,
  Layers,
  ChartPie,
  Rotate3D,
} from 'lucide-react'
import { toolIds, type Tool } from './overlays'
import { exploreTool } from '../atlas/exploration'
import './education.css'

export type PickerProps = { value: Tool; select: (id: Tool) => void }
export type LessonLink = { title: string; open: () => void }

const icons = {
  none: CircleSlash,
  grid: Globe,
  axis: Rotate3D,
  directions: Compass,
  inside: ChartPie,
  plates: Layers,
  field: Magnet,
  volcano: Mountain,
  motion: Sun,
  solar: Orbit,
}
function SymbolFor({ id }: { id: Tool }) {
  if (id === 'equator' || id === 'northSouth' || id === 'eastWest')
    return (
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        {id === 'equator' ? (
          <ellipse cx="12" cy="12" rx="9" ry="2.7" />
        ) : (
          <path
            d="M3 12A9 9 0 0 0 21 12Z"
            transform={id === 'eastWest' ? 'rotate(90 12 12)' : undefined}
            fill="currentColor"
            fillOpacity=".32"
          />
        )}
      </svg>
    )
  const Icon = icons[id]
  return <Icon size={21} aria-hidden="true" />
}
const groups = [
  { title: 'Default', keys: ['none'] },
  {
    title: 'Explore our world',
    keys: toolIds.filter(
      (id) => id !== 'none' && (id === 'directions' || !exploreTool(id).trip),
    ),
  },
  {
    title: 'How Earth works',
    keys: toolIds.filter((id) => id !== 'directions' && exploreTool(id).trip),
  },
] as const

export function EducationPicker({ value, select }: PickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        className="round education-tool"
        aria-haspopup="dialog"
        aria-label="Educational overlays"
        title="Educational overlays"
        data-active={value !== 'none'}
        onClick={() => {
          const panel = dialog.current!
          panel.showModal()
          panel.scrollTop = 0
        }}
      >
        <DraftingCompass size={23} />
      </button>
      <dialog
        ref={dialog}
        className="styles education-picker"
        aria-labelledby="education-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <section>
          <div className="heading">
            <h2 id="education-title">Educational overlays</h2>
            <button
              aria-label="Close educational overlays"
              onClick={() => dialog.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <h3>{group.title}</h3>
              {group.keys.map((id) => (
                <button
                  className="education-option"
                  key={id}
                  aria-pressed={value === id}
                  onClick={() => {
                    dialog.current?.close()
                    select(id)
                  }}
                >
                  <SymbolFor id={id} />
                  {exploreTool(id).label}
                  {id === value && <Check size={19} aria-hidden="true" />}
                </button>
              ))}
            </div>
          ))}
        </section>
      </dialog>
    </>
  )
}
export function LessonPill({ lesson }: { lesson: LessonLink }) {
  return (
    <button className="lesson-pill" onClick={lesson.open}>
      <BookOpen size={20} aria-hidden="true" />
      <span>
        <small>Learn more</small>
        {lesson.title}
      </span>
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  )
}
