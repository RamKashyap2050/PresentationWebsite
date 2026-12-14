import { createContext, useContext } from 'react'

export const TalkContext = createContext(null)

export function useTalk() {
  const ctx = useContext(TalkContext)
  if (!ctx) {
    throw new Error('useTalk must be used inside a <TalkProvider>')
  }
  return ctx
}
