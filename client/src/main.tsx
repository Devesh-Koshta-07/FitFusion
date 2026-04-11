import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Router } from 'wouter'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import { Toaster } from './components/ui/sonner.tsx'
import { AuthProvider } from './contexts/AuthContext.tsx'
import { StoreProvider } from './contexts/StoreContext.tsx'

document.documentElement.classList.add('dark')
document.documentElement.style.colorScheme = 'dark'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <Router>
            <App />
          </Router>
          <Toaster position="top-right" richColors closeButton />
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
)
