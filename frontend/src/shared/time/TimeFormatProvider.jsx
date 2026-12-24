import { useCallback, useEffect, useMemo, useState } from 'react'
import { TimeFormatContext } from './timeFormatContext.js'

const STORAGE_KEY = 'dragon_barber_time_format'

function getInitialFormat() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === '12h' || stored === '24h') return stored
  } catch {
    // Ignorar errores de almacenamiento
  }
  return '12h'
}

export function TimeFormatProvider({ children }) {
  const [timeFormat, setTimeFormat] = useState(getInitialFormat)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, timeFormat)
    } catch {
      // Ignorar errores de cuota
    }
  }, [timeFormat])

  const toggleTimeFormat = useCallback(() => {
    setTimeFormat((prev) => (prev === '12h' ? '24h' : '12h'))
  }, [])

  const is12Hour = timeFormat === '12h'

  const formatTime = useCallback(
    (isoString) => {
      const date = new Date(isoString)
      if (Number.isNaN(date.getTime())) return String(isoString)
      return new Intl.DateTimeFormat('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: is12Hour,
      }).format(date)
    },
    [is12Hour]
  )

  const formatDateTime = useCallback(
    (isoString) => {
      const date = new Date(isoString)
      if (Number.isNaN(date.getTime())) return String(isoString)
      return new Intl.DateTimeFormat('es-CO', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: is12Hour,
      }).format(date)
    },
    [is12Hour]
  )

  const formatHHMM = useCallback(
    (hhmm) => {
      if (!hhmm || !/^\d{2}:\d{2}/.test(hhmm)) return String(hhmm || '')
      const [hStr, mStr] = hhmm.split(':')
      const hour = Number(hStr)
      const minute = Number(mStr)
      if (!is12Hour) {
        return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      }
      const date = new Date(2026, 0, 1, hour, minute)
      return new Intl.DateTimeFormat('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(date)
    },
    [is12Hour]
  )

  const value = useMemo(
    () => ({
      timeFormat,
      is12Hour,
      toggleTimeFormat,
      formatTime,
      formatDateTime,
      formatHHMM,
    }),
    [timeFormat, is12Hour, toggleTimeFormat, formatTime, formatDateTime, formatHHMM]
  )

  return (
    <TimeFormatContext.Provider value={value}>
      {children}
    </TimeFormatContext.Provider>
  )
}
