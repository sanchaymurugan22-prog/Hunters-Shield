import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './app/router'
import './i18n'
import { applySavedSettings } from './features/settings/settings'
import { startAccountSync } from './features/account/sync'
import { loadModel } from './features/shield/ml'
import { loadUnusualModel } from './features/shield/unusual'
import { wakeBackend } from './lib/agents'
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false },
  },
})

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root is missing from index.html')

applySavedSettings()
startAccountSync()
void loadModel()
void loadUnusualModel()
wakeBackend()

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
