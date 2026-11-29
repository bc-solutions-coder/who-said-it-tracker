import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, createAppQueryClient, createAppRouter } from './app'
import { UpdatePrompt } from './components/UpdatePrompt'
import './styles.css'

const queryClient = createAppQueryClient()
const router = createAppRouter({ queryClient })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={router} queryClient={queryClient} />
    <UpdatePrompt />
  </StrictMode>,
)
