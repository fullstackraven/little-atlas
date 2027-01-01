import concepts from '../../content/learn/concepts.json' with { type: 'json' }
export { concepts }
export type Concept = keyof typeof concepts
