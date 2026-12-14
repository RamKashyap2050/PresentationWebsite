import { useCallback, useEffect, useState } from 'react'

function parseSlideHash(total) {
  if (typeof window === 'undefined') return 0
  const match = window.location.hash.match(/^#slide-(\d+)$/i)
  if (!match) return 0
  const oneBased = Number.parseInt(match[1], 10)
  if (!Number.isFinite(oneBased)) return 0
  return Math.max(0, Math.min(total - 1, oneBased - 1))
}

export function useSlideNav(total) {
  const [index, setIndex] = useState(() => parseSlideHash(total))

  const go = useCallback(
    (target) => {
      setIndex((current) => {
        const nextVal = typeof target === 'function' ? target(current) : target
        return Math.max(0, Math.min(total - 1, nextVal))
      })
    },
    [total],
  )

  const next = useCallback(() => {
    setIndex((i) => Math.min(total - 1, i + 1))
  }, [total])

  const prev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1))
  }, [])

  const first = useCallback(() => setIndex(0), [])
  const last = useCallback(() => setIndex(total - 1), [total])

  // Sync current index -> #slide-N hash
  useEffect(() => {
    if (typeof window === 'undefined') return
    const targetHash = `#slide-${index + 1}`
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash)
    }
  }, [index])

  // Sync browser hashchange (back/forward or pasted deep link) -> index
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onHashChange = () => {
      setIndex(parseSlideHash(total))
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [total])

  return { index, next, prev, go, first, last }
}
