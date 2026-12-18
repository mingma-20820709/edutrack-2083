import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './index.css'
import './App.css'
import './theme.css'
import './clean-ui.css'
import './reference-ui.css'
import './application-ui.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider
      theme={{
        primaryColor: 'indigo',
        primaryShade: 6,
        defaultRadius: 'md',
        fontFamily: 'Inter, "Segoe UI", system-ui, sans-serif',
        headings: { fontFamily: 'Inter, "Segoe UI", system-ui, sans-serif' },
      }}
    >
      <Notifications position="top-right" />
      <App />
    </MantineProvider>
  </StrictMode>,
)
