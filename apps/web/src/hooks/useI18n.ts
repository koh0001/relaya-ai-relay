import { useState, useEffect, useCallback } from 'react'

const LOCALE_KEY = 'relaya:locale'

type Locale = 'ko' | 'en'

interface Translations {
  [key: string]: string
}

const translations: Record<Locale, Translations> = {
  ko: {
    // Setup Page - Step indicators
    'setup.step.admin': '관리자 설정',
    'setup.step.team': '팀 설정',
    'setup.step.complete': '완료',

    // Step 1 - Admin Setup
    'setup.admin.title': '관리자 설정',
    'setup.admin.subtitle': 'Relaya에 오신 것을 환영합니다',
    'setup.admin.language': '언어',
    'setup.admin.setupKey': '설정 키',
    'setup.admin.setupKey.placeholder': '콘솔에서 발급받은 설정 키를 입력하세요',
    'setup.admin.setupKey.hint': '콘솔에 표시된 Setup Key를 입력하세요',
    'setup.admin.nickname': '닉네임',
    'setup.admin.nickname.placeholder': '관리자 닉네임',
    'setup.admin.nickname.hint': '2-12자',
    'setup.admin.next': '다음',
    'setup.admin.validating': '확인 중...',

    // Step 2 - Team Setup
    'setup.team.title': '팀 설정',
    'setup.team.subtitle': '팀 이름과 AI 설정을 해주세요',
    'setup.team.name': '팀 이름',
    'setup.team.name.placeholder': '우리 팀',
    'setup.team.name.hint': '2-30자',
    'setup.team.apiKey': 'Claude API 키 (선택)',
    'setup.team.apiKey.placeholder': 'sk-ant-...',
    'setup.team.apiKey.hint': '없어도 기본 명령 모드로 사용 가능',
    'setup.team.skip': '건너뛰기',
    'setup.team.next': '다음',
    'setup.team.saving': '저장 중...',

    // Step 3 - Complete
    'setup.complete.title': '설정 완료!',
    'setup.complete.subtitle': '모든 준비가 끝났습니다',
    'setup.complete.inviteTitle': '팀원 초대 링크',
    'setup.complete.inviteHint': '이 링크를 팀원에게 공유하세요',
    'setup.complete.copy': '복사',
    'setup.complete.copied': '복사됨!',
    'setup.complete.start': '채팅 시작하기',

    // Errors
    'error.setupKey.required': '설정 키를 입력해주세요',
    'error.setupKey.invalid': '유효하지 않은 설정 키입니다',
    'error.nickname.required': '닉네임을 입력해주세요',
    'error.nickname.length': '닉네임은 2-12자여야 합니다',
    'error.teamName.required': '팀 이름을 입력해주세요',
    'error.teamName.length': '팀 이름은 2-30자여야 합니다',
    'error.generic': '오류가 발생했습니다. 다시 시도해주세요',
  },
  en: {
    // Setup Page - Step indicators
    'setup.step.admin': 'Admin Setup',
    'setup.step.team': 'Team Setup',
    'setup.step.complete': 'Complete',

    // Step 1 - Admin Setup
    'setup.admin.title': 'Admin Setup',
    'setup.admin.subtitle': 'Welcome to Relaya',
    'setup.admin.language': 'Language',
    'setup.admin.setupKey': 'Setup Key',
    'setup.admin.setupKey.placeholder': 'Enter the setup key from the console',
    'setup.admin.setupKey.hint': 'Enter the Setup Key shown in the console',
    'setup.admin.nickname': 'Nickname',
    'setup.admin.nickname.placeholder': 'Admin nickname',
    'setup.admin.nickname.hint': '2-12 characters',
    'setup.admin.next': 'Next',
    'setup.admin.validating': 'Validating...',

    // Step 2 - Team Setup
    'setup.team.title': 'Team Setup',
    'setup.team.subtitle': 'Configure your team and AI settings',
    'setup.team.name': 'Team Name',
    'setup.team.name.placeholder': 'My Team',
    'setup.team.name.hint': '2-30 characters',
    'setup.team.apiKey': 'Claude API Key (optional)',
    'setup.team.apiKey.placeholder': 'sk-ant-...',
    'setup.team.apiKey.hint': 'Works in command mode without API key',
    'setup.team.skip': 'Skip',
    'setup.team.next': 'Next',
    'setup.team.saving': 'Saving...',

    // Step 3 - Complete
    'setup.complete.title': 'Setup Complete!',
    'setup.complete.subtitle': 'Everything is ready',
    'setup.complete.inviteTitle': 'Team Invite Link',
    'setup.complete.inviteHint': 'Share this link with your team members',
    'setup.complete.copy': 'Copy',
    'setup.complete.copied': 'Copied!',
    'setup.complete.start': 'Start Chatting',

    // Errors
    'error.setupKey.required': 'Please enter the setup key',
    'error.setupKey.invalid': 'Invalid setup key',
    'error.nickname.required': 'Please enter a nickname',
    'error.nickname.length': 'Nickname must be 2-12 characters',
    'error.teamName.required': 'Please enter a team name',
    'error.teamName.length': 'Team name must be 2-30 characters',
    'error.generic': 'An error occurred. Please try again',
  },
}

function detectBrowserLocale(): Locale {
  const browserLang = navigator.language.toLowerCase()
  if (browserLang.startsWith('ko')) {
    return 'ko'
  }
  return 'en'
}

function loadStoredLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(LOCALE_KEY)
    if (stored === 'ko' || stored === 'en') {
      return stored
    }
  } catch {
    // localStorage not available
  }
  return null
}

function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale)
  } catch {
    // localStorage not available
  }
}

export function useI18n() {
  const [locale, setLocaleState] = useState<Locale>(() => {
    return loadStoredLocale() || detectBrowserLocale()
  })

  useEffect(() => {
    // Initial detection only runs once
    const stored = loadStoredLocale()
    if (!stored) {
      const detected = detectBrowserLocale()
      setLocaleState(detected)
    }
  }, [])

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale)
    saveLocale(newLocale)
  }, [])

  const t = useCallback(
    (key: string, params?: Record<string, string>): string => {
      let text = translations[locale][key] || translations['en'][key] || key

      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v)
        })
      }

      return text
    },
    [locale]
  )

  return {
    locale,
    setLocale,
    t,
  }
}
