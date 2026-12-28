import { createContext, useContext } from 'react'
import { formatText, type Units } from '../units'
export const UnitContext = createContext<Units>('us')
export function Text({ children }: { children: string }) {
  return formatText(children, useContext(UnitContext))
}
