// i18n - Internationalization system
import { ko } from "./ko.js";
import { en } from "./en.js";

// Locale type
export type Locale = "ko" | "en";

// Message category types with string values (not literal types)
export interface OnboardingMessages {
  welcome: string;
  setupKey: string;
  nickname: string;
  next: string;
  skip: string;
  teamName: string;
  apiKeyOptional: string;
  apiKeyHint: string;
  complete: string;
  inviteTeam: string;
  copyLink: string;
  startChat: string;
  selectLanguage: string;
}

export interface BotMessages {
  greeting: string;
  buildStart: string;
  buildComplete: string;
  testStart: string;
  testComplete: string;
  agentStatus: string;
  helpMessage: string;
  thinking: string;
  error: string;
}

export interface AdminMessages {
  aiConfig: string;
  aiEnabled: string;
  aiDisabled: string;
  envConfigured: string;
  adminConfigured: string;
  notConfigured: string;
  saveApiKey: string;
  getApiKey: string;
}

export interface CommonMessages {
  loading: string;
  save: string;
  cancel: string;
  confirm: string;
  copy: string;
  copied: string;
}

// Full Messages type
export interface Messages {
  onboarding: OnboardingMessages;
  bot: BotMessages;
  admin: AdminMessages;
  common: CommonMessages;
}

// All messages by locale
export const messages: Record<Locale, Messages> = {
  ko,
  en,
};

// Re-export individual locales
export { ko, en };

/**
 * Get a translated message by locale and nested key path
 * @param locale - The locale to use ('ko' | 'en')
 * @param key - Dot-notation key path (e.g., 'onboarding.welcome')
 * @returns The translated string or the key if not found
 */
export function t(locale: Locale, key: string): string {
  const parts = key.split(".");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let result: any = messages[locale];

  for (const part of parts) {
    if (result && typeof result === "object" && part in result) {
      result = result[part];
    } else {
      // Key not found, return the original key
      return key;
    }
  }

  if (typeof result === "string") {
    return result;
  }

  // Result is not a string (e.g., nested object), return the key
  return key;
}
