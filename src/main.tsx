import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router'
import './styles/app.css'
import { MotionProvider } from '@/components/MotionProvider'
import { routes } from '@/routes'

// RootLayout owns route scroll positions; do not revive stale browser history offsets.
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

const router = createBrowserRouter(routes)

const root = document.getElementById('root')

if (!root) {
  throw new Error('Missing #root element in index.html')
}

createRoot(root).render(
  <StrictMode>
    <MotionProvider>
      <RouterProvider router={router} />
    </MotionProvider>
  </StrictMode>,
)
