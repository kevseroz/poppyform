import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { GuestOnly, RequireAuth } from '@/components/RequireAuth'
import { meKey } from '@/features/auth/queries'
import { setupI18n } from '@/i18n'
import { ApiError } from '@/lib/api'
import { FormsPage } from '@/pages/FormsPage'
import { Home } from '@/pages/Home'
import { LoginPage } from '@/pages/LoginPage'
import { NotFound } from '@/pages/NotFound'
import { RouteError } from '@/pages/RouteError'
import { SignupPage } from '@/pages/SignupPage'
import './index.css'

/** A 401 from any request means the session ended: mark logged out, and RequireAuth redirects. */
function onError(err: Error) {
  if (err instanceof ApiError && err.status === 401) queryClient.setQueryData(meKey, null)
}

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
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
  {
    // One friendly error screen for any page that crashes or fails to load.
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Home /> },
      {
        path: '/privacy',
        lazy: async () => ({ Component: (await import('@/pages/Legal')).Privacy }),
      },
      {
        path: '/terms',
        lazy: async () => ({ Component: (await import('@/pages/Legal')).Terms }),
      },
      {
        path: '/design',
        lazy: async () => ({ Component: (await import('@/pages/DesignSystem')).DesignSystem }),
      },
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: '/forms', element: <FormsPage /> },
          {
            path: '/forms/:id',
            // The builder brings drag-and-drop and the editor store; load it only when opened.
            lazy: async () => ({ Component: (await import('@/pages/BuilderPage')).BuilderPage }),
          },
        ],
      },
      {
        // Public: people filling in a form don't need an account.
        path: '/f/:slug',
        lazy: async () => ({ Component: (await import('@/pages/FillPage')).FillPage }),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])

// The language's text loads before the first paint, so nobody sees English flash first.
void setupI18n().finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  ),
)
