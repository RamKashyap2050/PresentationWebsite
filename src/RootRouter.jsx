import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App.jsx'

const TalkPage = lazy(() => import('./talk/TalkPage.jsx'))

function isTalkRoute(pathname) {
  return pathname === '/talk' || pathname === '/talk/'
}

export function RootRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname)

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (isTalkRoute(pathname)) {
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

  return <App />
}
