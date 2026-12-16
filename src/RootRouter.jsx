import { lazy, Suspense } from 'react'

const TalkPage = lazy(() => import('./talk/TalkPage.jsx'))

export function RootRouter() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: '#060a18',
            color: '#e6eefc',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '18px',
          }}
        >
          Loading presentation…
        </div>
      }
    >
      <TalkPage />
    </Suspense>
  )
}
