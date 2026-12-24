import { useContext } from 'react'
import { TimeFormatContext } from './timeFormatContext.js'

export function useTimeFormat() {
  const ctx = useContext(TimeFormatContext)
  if (!ctx) {
    throw new Error('useTimeFormat debe utilizarse dentro de TimeFormatProvider')
  }
  return ctx
}
