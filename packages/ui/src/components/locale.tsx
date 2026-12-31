import { createContext, useContext, useMemo, type ReactNode } from 'react'

export type UIMessages = {
  close: string
  cancel: string
  confirm: string
  clear: string
  searchPlaceholder: string
  loading: string
  empty: string
  showPassword: string
  hidePassword: string
  removeTag: string
  expand: string
  collapse: string
  previousPage: string
  nextPage: string
}

export const zhCNMessages: UIMessages = {
  close: '关闭',
  cancel: '取消',
  confirm: '确认',
  clear: '清空',
  searchPlaceholder: '搜索…',
  loading: '加载中…',
  empty: '暂无数据',
  showPassword: '显示密码',
  hidePassword: '隐藏密码',
  removeTag: '移除标签',
  expand: '展开',
  collapse: '收起',
  previousPage: '上一页',
  nextPage: '下一页',
}

export const enUSMessages: UIMessages = {
  close: 'Close',
  cancel: 'Cancel',
  confirm: 'Confirm',
  clear: 'Clear',
  searchPlaceholder: 'Search…',
  loading: 'Loading…',
  empty: 'No data',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  removeTag: 'Remove tag',
  expand: 'Expand',
  collapse: 'Collapse',
  previousPage: 'Previous page',
  nextPage: 'Next page',
}

export const jaJPMessages: UIMessages = {
  close: '閉じる',
  cancel: 'キャンセル',
  confirm: '確認',
  clear: 'クリア',
  searchPlaceholder: '検索…',
  loading: '読み込み中…',
  empty: 'データがありません',
  showPassword: 'パスワードを表示',
  hidePassword: 'パスワードを隠す',
  removeTag: 'タグを削除',
  expand: '展開',
  collapse: '折りたたむ',
  previousPage: '前のページ',
  nextPage: '次のページ',
}

export const arSAMessages: UIMessages = {
  close: 'إغلاق',
  cancel: 'إلغاء',
  confirm: 'تأكيد',
  clear: 'مسح',
  searchPlaceholder: 'بحث…',
  loading: 'جارٍ التحميل…',
  empty: 'لا توجد بيانات',
  showPassword: 'إظهار كلمة المرور',
  hidePassword: 'إخفاء كلمة المرور',
  removeTag: 'إزالة الوسم',
  expand: 'توسيع',
  collapse: 'طي',
  previousPage: 'الصفحة السابقة',
  nextPage: 'الصفحة التالية',
}

const BUILTIN_BUNDLES: Record<string, UIMessages> = {
  zh: zhCNMessages,
  'zh-cn': zhCNMessages,
  en: enUSMessages,
  'en-us': enUSMessages,
  ja: jaJPMessages,
  'ja-jp': jaJPMessages,
  ar: arSAMessages,
  'ar-sa': arSAMessages,
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur'])

export function getDefaultDirection(locale: string): 'ltr' | 'rtl' {
  const lang = locale.toLowerCase().split('-')[0] ?? 'zh'
  return RTL_LANGS.has(lang) ? 'rtl' : 'ltr'
}

export function resolveLocaleMessages(
  locale: string,
  overrides?: Partial<UIMessages>,
): UIMessages {
  const normalized = locale.toLowerCase()
  const baseLang = normalized.split('-')[0] ?? 'zh'
  const base = BUILTIN_BUNDLES[normalized] ?? BUILTIN_BUNDLES[baseLang] ?? zhCNMessages
  return overrides ? { ...base, ...overrides } : base
}

export type LocaleContextValue = {
  locale: string
  dir: 'ltr' | 'rtl'
  messages: UIMessages
}

export const LocaleContext = createContext<LocaleContextValue>({
  locale: 'zh-CN',
  dir: 'ltr',
  messages: zhCNMessages,
})

export type LocaleProviderProps = {
  locale: string
  dir?: 'ltr' | 'rtl'
  messages?: Partial<UIMessages>
  children: ReactNode
}

export function LocaleProvider({ locale, dir, messages, children }: LocaleProviderProps) {
  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir: dir ?? getDefaultDirection(locale),
      messages: resolveLocaleMessages(locale, messages),
    }),
    [locale, dir, messages],
  )
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext)
}
