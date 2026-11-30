import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { ApiError } from '@/lib/api'
import { DesignSystem } from '@/pages/DesignSystem'
import { FormPage } from '@/pages/FormPage'
import { FormsPage } from '@/pages/FormsPage'
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retrying a 4xx never helps (a deleted form stays deleted); retry network/5xx once.
      retry: (count, err) =>
        !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 1,
    },
  },
})

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/forms', element: <FormsPage /> },
  { path: '/forms/:id', element: <FormPage /> },
  { path: '/design', element: <DesignSystem /> },
  { path: '*', element: <NotFound /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
