import { useEffect } from 'react'

function isEditableOrInteractive(target) {
  if (!target || !(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export function useKeyNav({ next, prev, first, last, toggleNotes, toggleCalmMode }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return

      const target = e.target
      const onRangeOrInput = isEditableOrInteractive(target)
      const onButton = target instanceof HTMLElement && target.tagName === 'BUTTON'

      // Let range sliders keep ArrowLeft / ArrowRight for adjusting values
      if (onRangeOrInput) return

      // Let focused buttons handle Enter / Space natively
      if (onButton && (e.key === 'Enter' || e.key === ' ')) return

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
        case 'Enter':
        case 'MediaTrackNext':
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
        case 'PageUp':
        case 'Backspace':
        case 'MediaTrackPrevious':
          e.preventDefault()
          prev()
          break
        case 'Home':
          e.preventDefault()
          first()
          break
        case 'End':
          e.preventDefault()
          last()
          break
        case 'n':
        case 'N':
          e.preventDefault()
          toggleNotes()
          break
        case 'f':
        case 'F':
          e.preventDefault()
          toggleCalmMode()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [next, prev, first, last, toggleNotes, toggleCalmMode])
}
