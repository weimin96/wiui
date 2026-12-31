import { createContext, useContext, useMemo, type ReactNode } from 'react'

const phrases = {
  table: ['数据表格', 'Data table', 'データテーブル', 'جدول البيانات'],
  noMatches: ['没有匹配的数据', 'No matching data', '一致するデータがありません', 'لا توجد بيانات مطابقة'],
  columns: ['列显示', 'Columns', '表示列', 'الأعمدة'],
  toggleColumns: ['切换列显示', 'Toggle columns', '列の表示切替', 'تبديل الأعمدة'],
  selected: ['已选择 {0} 项（范围：{1}）', 'Selected: {0} ({1})', '選択数: {0}（{1}）', 'المحدد: {0} ({1})'],
  allFiltered: ['当前筛选全量', 'All matching results', '絞り込み結果すべて', 'كل النتائج المطابقة'],
  crossPage: ['跨页选择', 'Across pages', '複数ページ', 'عبر الصفحات'],
  currentPage: ['当前页', 'Current page', 'このページ', 'الصفحة الحالية'],
  hidden: ['另有 {0} 项被筛选隐藏', 'Hidden by filters: {0}', '絞り込みで非表示: {0}', 'مخفي بالتصفية: {0}'],
  clearHidden: ['清除隐藏选中', 'Clear hidden selections', '非表示の選択を解除', 'إلغاء التحديد المخفي'],
  selectAll: ['选择全部 {0} 项', 'Select all {0}', '全{0}件を選択', 'تحديد الكل ({0})'],
  clearSelection: ['清空选择', 'Clear selection', '選択を解除', 'إلغاء التحديد'],
  selectPage: ['选择当前页', 'Select current page', 'ページ内を全選択', 'تحديد الصفحة'],
  widen: ['加宽 {0} 列', 'Widen column {0}', '{0}列を広げる', 'توسيع العمود {0}'],
  resizeColumn: ['点击加宽或拖拽调整列宽', 'Click to widen or drag to resize', 'クリックで拡大、ドラッグで幅を調整', 'انقر للتوسيع أو اسحب لتغيير العرض'],
  retryLoad: ['重试加载', 'Retry loading', '再読み込み', 'إعادة التحميل'],
  selectRow: ['选择行 {0}', 'Select row {0}', '行 {0} を選択', 'تحديد الصف {0}'],
  expandRow: ['展开行 {0}', 'Expand row {0}', '行 {0} を展開', 'توسيع الصف {0}'],
  collapseRow: ['收起行 {0}', 'Collapse row {0}', '行 {0} を折りたたむ', 'طي الصف {0}'],
  pageSummary: ['第 {0} / {1} 页 · 共 {2} 条', 'Page {0} of {1} · Total: {2}', '{0} / {1} ページ · 全{2}件', 'صفحة {0} من {1} · المجموع {2}'],
  pagination: ['分页导航', 'Pagination', 'ページ移動', 'التنقل بين الصفحات'],
  total: ['共 {0} 条', 'Total: {0}', '全{0}件', 'المجموع: {0}'],
  pageSize: ['每页条数', 'Rows per page', 'ページあたりの件数', 'صفوف الصفحة'],
  perPage: ['{0} 条/页', '{0} per page', '{0}件/ページ', '{0} لكل صفحة'],
  jump: ['跳至', 'Go to page', '移動先', 'انتقل إلى'],
  jumpInput: ['跳转页码', 'Page number', 'ページ番号', 'رقم الصفحة'],
  pageSuffix: ['页', '', '', 'صفحة'],
  virtualList: ['虚拟列表', 'Virtual list', '仮想リスト', 'قائمة افتراضية'],
  commands: ['命令中心', 'Command center', 'コマンドセンター', 'مركز الأوامر'],
  commandSearch: ['搜索命令', 'Search commands', 'コマンド検索', 'بحث الأوامر'],
  commandPrompt: ['输入命令或搜索…', 'Type a command or search…', 'コマンドを入力または検索…', 'أدخل أمرًا أو ابحث…'],
  commandEmpty: ['没有匹配的命令', 'No matching commands', '一致するコマンドがありません', 'لا توجد أوامر مطابقة'],
  success: ['已完成', 'Done', '完了', 'تم'],
  retry: ['重试', 'Retry', '再試行', 'إعادة المحاولة'],
  timeout: ['操作超时，请重试', 'Timed out. Try again.', 'タイムアウトしました。再試行してください', 'انتهت المهلة، حاول مجددًا'],
  processing: ['正在处理', 'Processing', '処理中', 'جارٍ التنفيذ'],
  confirmAgain: ['请再次点击以确认：{0}', 'Click again to confirm: {0}', 'もう一度押して確認: {0}', 'انقر مجددًا للتأكيد: {0}'],
  actionFailed: ['操作失败', 'Action failed', '操作に失敗しました', 'فشلت العملية'],
  tryAgain: ['{0}，可{1}', '{0}. {1}', '{0}。{1}', '{0}، {1}'],
} as const

type Phrase = keyof typeof phrases

export function useText() {
  const { locale, messages } = useLocale()
  const language = locale.split('-')[0]?.toLowerCase()
  const index = language === 'en' ? 1 : language === 'ja' ? 2 : language === 'ar' ? 3 : 0
  return (key: Phrase, ...args: Array<string | number>) =>
    (messages[key] ?? phrases[key][index]).replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)]))
}

export type UIMessages = Partial<Record<Phrase, string>> & {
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
