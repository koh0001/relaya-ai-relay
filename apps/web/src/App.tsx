import { useState } from 'react'
import { ChatScreen } from './pages/ChatScreen'
import { BotSettings } from './pages/BotSettings'
import { BotProvider } from './context/BotContext'
import './styles/app.css'

function AppContent() {
  const [showSettings, setShowSettings] = useState(false)

  if (showSettings) {
    return <BotSettings onClose={() => setShowSettings(false)} />
  }

  return (
    <ChatScreen
      onOpenSettings={() => setShowSettings(true)}
    />
  )
}

export default function App() {
  return (
    <BotProvider>
      <div className="app">
        <AppContent />
      </div>
    </BotProvider>
  )
}
