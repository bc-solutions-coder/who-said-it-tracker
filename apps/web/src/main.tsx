import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, createAppQueryClient, createAppRouter } from './app'
import { UpdatePrompt } from './components/UpdatePrompt'
import { seedOnlineState } from './lib/online'
import { idbPersistOptions, OFFLINE_CACHE_MAX_AGE } from './lib/persist'
import './styles.css'

seedOnlineState()

// Keep unused queries around as long as they're persisted, so they survive offline.
const queryClient = createAppQueryClient({ gcTime: OFFLINE_CACHE_MAX_AGE })
const router = createAppRouter({ queryClient })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      router={router}
      queryClient={queryClient}
      persist={idbPersistOptions()}
    />
    <UpdatePrompt />
  </StrictMode>,
)
