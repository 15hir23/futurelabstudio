// Speech Recognition Configuration
// Supports future multilingual expansion

export type SupportedLanguage = 'en-US' | 'en-GB' | 'es-ES' | 'fr-FR' | 'de-DE' | 'pt-BR' | 'zh-CN' | 'ja-JP' | 'ko-KR' | 'hi-IN'

export interface LanguageConfig {
  code: SupportedLanguage
  name: string
  nativeName: string
  enabled: boolean
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'en-US', name: 'English (US)', nativeName: 'English', enabled: true },
  { code: 'en-GB', name: 'English (UK)', nativeName: 'English', enabled: true },
  { code: 'es-ES', name: 'Spanish', nativeName: 'Español', enabled: false },
  { code: 'fr-FR', name: 'French', nativeName: 'Français', enabled: false },
  { code: 'de-DE', name: 'German', nativeName: 'Deutsch', enabled: false },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', nativeName: 'Português', enabled: false },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '中文', enabled: false },
  { code: 'ja-JP', name: 'Japanese', nativeName: '日本語', enabled: false },
  { code: 'ko-KR', name: 'Korean', nativeName: '한국어', enabled: false },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', enabled: false },
]

export const DEFAULT_LANGUAGE: SupportedLanguage = 'en-US'

export function getEnabledLanguages(): LanguageConfig[] {
  return SUPPORTED_LANGUAGES.filter(lang => lang.enabled)
}

export function isLanguageSupported(code: string): boolean {
  return SUPPORTED_LANGUAGES.some(lang => lang.code === code && lang.enabled)
}

// Check if Web Speech API is available
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  return !!(
    (window as any).SpeechRecognition || 
    (window as any).webkitSpeechRecognition
  )
}

// Create a speech recognition instance
export function createSpeechRecognition(
  language: SupportedLanguage = DEFAULT_LANGUAGE,
  options: {
    continuous?: boolean
    interimResults?: boolean
    onResult?: (transcript: string, isFinal: boolean) => void
    onError?: (error: string) => void
    onEnd?: () => void
    onStart?: () => void
  } = {}
): SpeechRecognition | null {
  if (!isSpeechRecognitionSupported()) return null

  const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
  const recognition = new SpeechRecognition()

  recognition.continuous = options.continuous ?? false
  recognition.interimResults = options.interimResults ?? true
  recognition.lang = language

  recognition.onresult = (event: any) => {
    const results = event.results
    const lastResult = results[results.length - 1]
    const transcript = lastResult[0].transcript
    const isFinal = lastResult.isFinal
    options.onResult?.(transcript, isFinal)
  }

  recognition.onerror = (event: any) => {
    options.onError?.(event.error)
  }

  recognition.onend = () => {
    options.onEnd?.()
  }

  recognition.onstart = () => {
    options.onStart?.()
  }

  return recognition
}
