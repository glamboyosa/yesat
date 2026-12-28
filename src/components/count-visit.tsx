'use client'

import { useEffect } from 'react'
import { countVisitAction } from '@/app/actions'
import { takeNewSource } from '@/lib/source'

export const CountVisit = () => {
  useEffect(() => {
    const source = takeNewSource()

    if (source) void countVisitAction(source)
  }, [])

  return null
}
