import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { DesignSystem } from '@/pages/DesignSystem'
import { Home } from '@/pages/Home'
import './index.css'

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/design', element: <DesignSystem /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
