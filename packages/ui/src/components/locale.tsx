import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { zhCN } from '../locales/zh-CN.js'

export type Phrase = keyof typeof zhCN
export type UIMessages = { [K in Phrase]: string }

export const zhCNMessages: UIMessages = zhCN

function localeLanguage(locale: string): string {
  return locale.toLowerCase().split('-')[0] ?? 'zh'
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur'])

export function getDefaultDirection(locale: string): 'ltr' | 'rtl' {
  return RTL_LANGS.has(localeLanguage(locale)) ? 'rtl' : 'ltr'
}

/**
 * Resolve the messages used by the current locale. Only the default zh-CN
 * catalog is bundled in core; pass an explicit bundle from
 * `@weimin96/wiui/locale/<tag>` for other languages.
 */
export function resolveLocaleMessages(
  locale: string,
  overrides?: Partial<UIMessages>,
): UIMessages {
  const language = localeLanguage(locale)
  if (language !== 'zh' && !overrides && typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    console.warn(`[wiui] Missing messages for "${locale}"; falling back to zh-CN.`)
  }
  return overrides ? { ...zhCNMessages, ...overrides } : zhCNMessages
}

/** Format positional placeholders such as {0} / {1}. */
function interpolate(template: string, args: Array<string | number>): string {
  if (args.length === 0) return template
  return template.replace(/\{(\d+)\}/g, (match, index) => {
    const value = args[Number(index)]
    return value === undefined ? match : String(value)
  })
}

type PluralBase = Extract<Phrase, `${string}_other`> extends `${infer Base}_other` ? Base : never

export type TextFunction = ((key: Phrase, ...args: Array<string | number>) => string) & {
  locale: string
  plural: (key: PluralBase, count: number, ...args: Array<string | number>) => string
}

/** Create a locale-aware translator for non-hook contexts (controllers, helpers). */
export function createTranslator(
  locale: string,
  messages: UIMessages = resolveLocaleMessages(locale),
): TextFunction {
  const pluralRules = new Intl.PluralRules(locale)
  const translate = ((key: Phrase, ...args: Array<string | number>) =>
    interpolate(messages[key] ?? zhCNMessages[key] ?? key, args)) as TextFunction
  translate.locale = locale
  translate.plural = (key: PluralBase, count: number, ...args: Array<string | number>) => {
    const category = pluralRules.select(count)
    const candidates = [
      `${key}_${category}`,
      `${key}_other`,
      key,
    ] as Phrase[]
    const resolved = (candidates.find(candidate => candidate in messages) ?? key) as Phrase
    return interpolate(messages[resolved] ?? zhCNMessages[resolved] ?? resolved, [count, ...args])
  }
  return translate
}

export type LocaleContextValue = {
  locale: string
  dir: 'ltr' | 'rtl'
  messages: UIMessages
  text: TextFunction
  formatNumber: (value: number | bigint, options?: Intl.NumberFormatOptions) => string
  formatCompactNumber: (value: number | bigint, options?: Intl.NumberFormatOptions) => string
  formatCurrency: (value: number | bigint, currency: string, options?: Intl.NumberFormatOptions) => string
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string
  /** Format a pure calendar date (YYYY-MM-DD) without local timezone off-by-one shifts. */
  formatPlainDate: (isoDate: string, options?: Intl.DateTimeFormatOptions) => string
  /** Format a timestamp in an explicit IANA timeZone (and optional calendar). */
  formatDateInTimeZone: (
    value: Date | number | string,
    timeZone: string,
    options?: Intl.DateTimeFormatOptions,
  ) => string
  formatRelativeTime: (value: number, unit: Intl.RelativeTimeFormatUnit, options?: Intl.RelativeTimeFormatOptions) => string
  formatList: (values: ReadonlyArray<string>, options?: Intl.ListFormatOptions) => string
}

export function createLocaleValue(
  locale: string,
  dir: 'ltr' | 'rtl',
  messages: UIMessages,
): LocaleContextValue {
  const text = createTranslator(locale, messages)
  return {
    locale,
    dir,
    messages,
    text,
    formatNumber: (value, options) => new Intl.NumberFormat(locale, options).format(value),
    formatCompactNumber: (value, options) =>
      new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1, ...options }).format(value),
    formatCurrency: (value, currency, options) =>
      new Intl.NumberFormat(locale, { style: 'currency', currency, ...options }).format(value),
    formatDate: (value, options) =>
      new Intl.DateTimeFormat(locale, options).format(value instanceof Date ? value : new Date(value)),
    formatPlainDate: (isoDate, options) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
      if (!m) {
        return new Intl.DateTimeFormat(locale, options).format(new Date(isoDate))
      }
      const utcDate = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
      return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(utcDate)
    },
    formatDateInTimeZone: (value, timeZone, options) =>
      new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(
        value instanceof Date ? value : new Date(value),
      ),
    formatRelativeTime: (value, unit, options) =>
      new Intl.RelativeTimeFormat(locale, options).format(value, unit),
    formatList: (values, options) => new Intl.ListFormat(locale, options).format(values),
  }
}

export const LocaleContext = createContext<LocaleContextValue>(
  createLocaleValue('zh-CN', 'ltr', zhCNMessages),
)

export type LocaleProviderProps = {
  locale: string
  dir?: 'ltr' | 'rtl'
  messages?: Partial<UIMessages>
  children: ReactNode
}

export function LocaleProvider({ locale, dir, messages, children }: LocaleProviderProps) {
  const value = useMemo<LocaleContextValue>(
    () =>
      createLocaleValue(
        locale,
        dir ?? getDefaultDirection(locale),
        resolveLocaleMessages(locale, messages),
      ),
    [locale, dir, messages],
  )
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext)
}

export function useText(): TextFunction {
  return useLocale().text
}
