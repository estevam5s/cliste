"use client"

import { useEffect, useState } from "react"

export function useMediaQuery(query: string) {
  const [value, setValue] = useState(false)
  useEffect(() => {
    const m = window.matchMedia(query)
    const onChange = () => setValue(m.matches)
    onChange()
    m.addEventListener("change", onChange)
    return () => m.removeEventListener("change", onChange)
  }, [query])
  return value
}
