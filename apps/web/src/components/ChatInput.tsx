import { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import './ChatInput.css'

const MAX_MESSAGE_LENGTH = 4000

// Slash command definitions (keys for i18n)
const SLASH_COMMAND_DEFS = [
  { command: '/build', descKey: 'commands.build.desc', categoryKey: 'commands.categories.build' },
  { command: '/test', descKey: 'commands.test.desc', categoryKey: 'commands.categories.build' },
  { command: '/lint', descKey: 'commands.lint.desc', categoryKey: 'commands.categories.build' },
  { command: '/format', descKey: 'commands.format.desc', categoryKey: 'commands.categories.build' },
  { command: '/typecheck', descKey: 'commands.typecheck.desc', categoryKey: 'commands.categories.build' },
  { command: '/status', descKey: 'commands.status.desc', categoryKey: 'commands.categories.git' },
  { command: '/diff', descKey: 'commands.diff.desc', categoryKey: 'commands.categories.git' },
  { command: '/files', descKey: 'commands.files.desc', categoryKey: 'commands.categories.project' },
  { command: '/tree', descKey: 'commands.tree.desc', categoryKey: 'commands.categories.project' },
  { command: '/info', descKey: 'commands.info.desc', categoryKey: 'commands.categories.project' },
  { command: '/agents', descKey: 'commands.agents.desc', categoryKey: 'commands.categories.agent' },
  { command: '/skills', descKey: 'commands.skills.desc', categoryKey: 'commands.categories.agent' },
  { command: '/help', descKey: 'commands.help.desc', categoryKey: 'commands.categories.agent' },
  { command: '/dev', descKey: 'commands.ask.desc', categoryKey: 'commands.categories.ai' },
]

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const { t } = useTranslation()
  const [message, setMessage] = useState('')
  const [showAutocomplete, setShowAutocomplete] = useState(false)
  const [filteredCommands, setFilteredCommands] = useState(SLASH_COMMAND_DEFS)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const autocompleteRef = useRef<HTMLDivElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    // Enforce max length
    if (value.length <= MAX_MESSAGE_LENGTH) {
      setMessage(value)

      // Slash command autocomplete check
      if (value.startsWith('/') && !value.includes(' ')) {
        const query = value.toLowerCase()
        const filtered = SLASH_COMMAND_DEFS.filter(cmd =>
          cmd.command.toLowerCase().startsWith(query) ||
          t(cmd.descKey).toLowerCase().includes(query.slice(1))
        )
        setFilteredCommands(filtered)
        setShowAutocomplete(filtered.length > 0)
        setSelectedIndex(0)
      } else {
        setShowAutocomplete(false)
      }
    }
  }

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
    }
  }, [message])

  // 선택된 항목이 보이도록 스크롤
  useEffect(() => {
    if (showAutocomplete && autocompleteRef.current) {
      const selectedItem = autocompleteRef.current.children[selectedIndex] as HTMLElement
      if (selectedItem) {
        selectedItem.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex, showAutocomplete])

  const handleSubmit = useCallback(() => {
    if (message.trim() && !disabled) {
      onSend(message.trim())
      setMessage('')
      setShowAutocomplete(false)
    }
  }, [message, disabled, onSend])

  const selectCommand = useCallback((command: string) => {
    // /dev는 뒤에 공백 추가 (프롬프트 입력 필요)
    const needsSpace = command === '/dev'
    setMessage(needsSpace ? `${command} ` : command)
    setShowAutocomplete(false)
    textareaRef.current?.focus()
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showAutocomplete && filteredCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(prev =>
          prev < filteredCommands.length - 1 ? prev + 1 : 0
        )
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(prev =>
          prev > 0 ? prev - 1 : filteredCommands.length - 1
        )
        return
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault()
        selectCommand(filteredCommands[selectedIndex].command)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setShowAutocomplete(false)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  // 외부 클릭 시 자동완성 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowAutocomplete(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="chat-input-container">
      {/* Slash command autocomplete */}
      {showAutocomplete && (
        <div className="autocomplete-dropdown" ref={autocompleteRef}>
          {filteredCommands.map((cmd, index) => (
            <div
              key={cmd.command}
              className={`autocomplete-item ${index === selectedIndex ? 'selected' : ''}`}
              onClick={() => selectCommand(cmd.command)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <span className="autocomplete-command">{cmd.command}</span>
              <span className="autocomplete-desc">{t(cmd.descKey)}</span>
              <span className="autocomplete-category">{t(cmd.categoryKey)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="chat-input-wrapper">
        <textarea
          ref={textareaRef}
          className="chat-input"
          placeholder={t('chat.placeholder')}
          value={message}
          onChange={handleChange}
          maxLength={MAX_MESSAGE_LENGTH}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={1}
        />

        <button
          className={`send-btn ${message.trim() ? 'active' : ''}`}
          onClick={handleSubmit}
          disabled={!message.trim() || disabled}
          aria-label={t('chat.send')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M22 2L11 13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 2L15 22L11 13L2 9L22 2Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="input-hint">
        <span>{t('chat.hint')}</span>
      </div>
    </div>
  )
}
