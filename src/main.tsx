import './index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'

// Setup mock service worker for development
// Only enable if explicitly using mock API
if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_API === 'true') {
  import('./mocks/browser').then(({ setupMocks }) => setupMocks());
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)