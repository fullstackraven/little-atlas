import { overlays, type Overlay, type Tool } from '../globe/overlays.ts'
import { topics } from './topics.ts'

// Geographic diagrams use shader IDs. Models use the lesson ID itself.
const diagrams: Record<Exclude<Overlay, 'none'>, string> = {
  equator: 'halves',
  northSouth: 'halves',
  eastWest: 'halves',
  grid: 'maps',
  axis: 'motion',
}
export function exploreTool(id: Tool) {
  if (id === 'none')
    return {
      id,
      label: overlays.none,
      overlay: id,
      lesson: undefined,
      trip: undefined,
    }
  const diagram = id in diagrams ? (id as keyof typeof diagrams) : undefined
  const lessonId = diagram ? diagrams[diagram] : id
  const lesson = topics.find((t) => t.id === lessonId)!
  const label = diagram
    ? overlays[diagram]
    : id === 'directions'
      ? 'Compass & Directions'
      : id === 'inside'
        ? 'Earth’s Interior'
        : lesson.title
  return {
    id,
    label,
    overlay: diagram ?? ('none' as const),
    lesson,
    trip: diagram ? undefined : lesson.trip,
  }
}
