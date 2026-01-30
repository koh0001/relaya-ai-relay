import { useState, useRef, useEffect, useCallback } from 'react'
import './ChatInput.css'

const MAX_MESSAGE_LENGTH = 4000

// 슬래시 명령어 정의
const SLASH_COMMANDS = [
  { command: '/build', description: '프로젝트 빌드', category: '빌드' },
  { command: '/test', description: '테스트 실행', category: '빌드' },
  { command: '/lint', description: '린트 검사', category: '빌드' },
  { command: '/format', description: '코드 포맷팅', category: '빌드' },
  { command: '/typecheck', description: '타입 체크', category: '빌드' },
  { command: '/status', description: 'Git 상태 확인', category: 'Git' },
  { command: '/diff', description: '변경 내용 비교', category: 'Git' },
  { command: '/files', description: '파일 목록', category: '정보' },
  { command: '/tree', description: '디렉토리 구조', category: '정보' },
  { command: '/info', description: '프로젝트 정보', category: '정보' },
  { command: '/agents', description: '에이전트 목록', category: '시스템' },
  { command: '/skills', description: '스킬 목록', category: '시스템' },
  { command: '/help', description: '도움말', category: '시스템' },
  { command: '/dev', description: 'Claude Code 작업', category: '개발' },
]

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [message, setMessage] = useState('')
  const [showAutocomplete, setShowAutocomplete] = useState(false)
  const [filteredCommands, setFilteredCommands] = useState(SLASH_COMMANDS)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const autocompleteRef = useRef<HTMLDivElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    // Enforce max length
    if (value.length <= MAX_MESSAGE_LENGTH) {
      setMessage(value)

      // 슬래시 명령어 자동완성 체크
      if (value.startsWith('/') && !value.includes(' ')) {
        const query = value.toLowerCase()
        const filtered = SLASH_COMMANDS.filter(cmd =>
          cmd.command.toLowerCase().startsWith(query) ||
          cmd.description.toLowerCase().includes(query.slice(1))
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
      {/* 슬래시 명령어 자동완성 */}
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
              <span className="autocomplete-desc">{cmd.description}</span>
              <span className="autocomplete-category">{cmd.category}</span>
            </div>
          ))}
        </div>
      )}

      <div className="chat-input-wrapper">
        <textarea
          ref={textareaRef}
          className="chat-input"
          placeholder="메시지를 입력하세요... (/ 로 명령어)"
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
          aria-label="메시지 보내기"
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
        <span>Enter로 전송 • Shift+Enter로 줄바꿈 • / 명령어</span>
      </div>
    </div>
  )
}
