export type AppLanguage = "en" | "hi" | "ta" | "te" | "kn"

export const SUPPORTED_LANGUAGES: AppLanguage[] = ["en", "hi", "ta", "te", "kn"]

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: "English",
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
}

export function resolveLanguage(value?: string): AppLanguage {
  if (value && SUPPORTED_LANGUAGES.includes(value as AppLanguage)) {
    return value as AppLanguage
  }

  return "en"
}

export function translate(
  language: AppLanguage,
  map: Record<AppLanguage, string>
) {
  return map[language] || map.en
}
