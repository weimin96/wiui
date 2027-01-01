import { createContext, useContext, useMemo, type ReactNode } from 'react'

/**
 * Built-in message catalog.
 *
 * Every entry stores [zh-CN, en-US, ja-JP, ar-SA]. Component code must read
 * user-visible text through `useText()` / `translate()` so all four bundles stay
 * in sync (validated by scripts/check-i18n.mjs and unit tests).
 */
const phrases = {
  /* Shared actions */
  close: ['关闭', 'Close', '閉じる', 'إغلاق'],
  cancel: ['取消', 'Cancel', 'キャンセル', 'إلغاء'],
  confirm: ['确认', 'Confirm', '確認', 'تأكيد'],
  ok: ['确定', 'OK', '確認', 'موافق'],
  clear: ['清空', 'Clear', 'クリア', 'مسح'],
  searchPlaceholder: ['搜索…', 'Search…', '検索…', 'بحث…'],
  loading: ['加载中…', 'Loading…', '読み込み中…', 'جارٍ التحميل…'],
  empty: ['暂无数据', 'No data', 'データがありません', 'لا توجد بيانات'],
  showPassword: ['显示密码', 'Show password', 'パスワードを表示', 'إظهار كلمة المرور'],
  hidePassword: ['隐藏密码', 'Hide password', 'パスワードを隠す', 'إخفاء كلمة المرور'],
  removeTag: ['移除标签', 'Remove tag', 'タグを削除', 'إزالة الوسم'],
  removeTagNamed: ['移除标签 {0}', 'Remove tag {0}', 'タグ {0} を削除', 'إزالة الوسم {0}'],
  inlineLabel: ['{0}：', '{0}: ', '{0}：', '{0}: '],
  requestFailed: ['请求失败', 'Request failed', 'リクエストに失敗しました', 'فشل الطلب'],
  actionFailedRolledBack: ['操作失败，已回滚', 'Action failed and was rolled back', '操作に失敗したためロールバックしました', 'فشل الإجراء وتم التراجع عنه'],
  submitFailedShort: ['提交失败', 'Submission failed', '送信に失敗しました', 'فشل الإرسال'],
  saveFailedRetry: ['保存失败，请重试。', 'Save failed. Please try again.', '保存に失敗しました。もう一度お試しください。', 'فشل الحفظ. يرجى المحاولة مرة أخرى.'],
  expand: ['展开', 'Expand', '展開', 'توسيع'],
  collapse: ['收起', 'Collapse', '折りたたむ', 'طي'],
  previousPage: ['上一页', 'Previous page', '前のページ', 'الصفحة السابقة'],
  nextPage: ['下一页', 'Next page', '次のページ', 'الصفحة التالية'],
  remove: ['移除', 'Remove', '削除', 'إزالة'],
  removeNamed: ['移除 {0}', 'Remove {0}', '{0} を削除', 'إزالة {0}'],
  copy: ['复制', 'Copy', 'コピー', 'نسخ'],
  copyNamed: ['复制 {0}', 'Copy {0}', '{0} をコピー', 'نسخ {0}'],
  copied: ['已复制', 'Copied', 'コピーしました', 'تم النسخ'],
  copyFailed: ['复制失败', 'Copy failed', 'コピーに失敗しました', 'فشل النسخ'],
  save: ['保存', 'Save', '保存', 'حفظ'],
  saveNamed: ['保存{0}', 'Save {0}', '{0} を保存', 'حفظ {0}'],
  edit: ['编辑', 'Edit', '編集', 'تعديل'],
  reset: ['重置', 'Reset', 'リセット', 'إعادة تعيين'],
  retry: ['重试', 'Retry', '再試行', 'إعادة المحاولة'],
  retryNamed: ['重试「{0}」({1})', 'Retry “{0}” ({1})', '「{0}」を再試行 ({1})', 'إعادة محاولة «{0}» ({1})'],
  more: ['更多', 'More', 'その他', 'المزيد'],
  optional: ['可选', 'Optional', '任意', 'اختياري'],
  play: ['播放', 'Play', '再生', 'تشغيل'],
  pause: ['暂停', 'Pause', '一時停止', 'إيقاف مؤقت'],
  undoSort: ['撤销排序', 'Undo sort', '並べ替えを元に戻す', 'التراجع عن الفرز'],
  selectAll: ['选择全部 {0} 项', 'Select all {0}', '全{0}件を選択', 'تحديد الكل ({0})'],
  selectAllPlain: ['全选', 'Select all', 'すべて選択', 'تحديد الكل'],
  clearSelection: ['清空选择', 'Clear selection', '選択を解除', 'إلغاء التحديد'],
  clearSelectionPlain: ['取消选择', 'Deselect', '選択を解除', 'إلغاء التحديد'],
  selectPage: ['选择当前页', 'Select current page', 'ページ内を全選択', 'تحديد الصفحة'],
  statusSuccess: ['成功', 'Success', '成功', 'نجاح'],
  statusSkipped: ['跳过', 'Skipped', 'スキップ', 'تم التخطي'],
  statusFailed: ['失败', 'Failed', '失敗', 'فشل'],
  statusPending: ['等待中', 'Pending', '待機中', 'قيد الانتظار'],
  statusRunning: ['执行中', 'Running', '実行中', 'قيد التنفيذ'],
  statusCompleted: ['已完成', 'Completed', '完了', 'مكتمل'],
  statusPartial: ['部分完成', 'Partially completed', '一部完了', 'مكتمل جزئيًا'],
  statusDenied: ['已拒绝', 'Denied', '拒否', 'مرفوض'],
  statusApproved: ['已批准', 'Approved', '承認済み', 'تمت الموافقة'],
  statusWaitingApproval: ['等待审批', 'Awaiting approval', '承認待ち', 'بانتظار الموافقة'],
  statusInProgress: ['进行中', 'In progress', '進行中', 'قيد التنفيذ'],
  statusInterrupted: ['已中断', 'Interrupted', '中断', 'متوقف'],
  statusQueued: ['排队中', 'Queued', '待機中', 'في قائمة الانتظار'],
  statusUploaded: ['已上传', 'Uploaded', 'アップロード済み', 'تم الرفع'],
  statusCancelled: ['已取消', 'Cancelled', 'キャンセル済み', 'تم الإلغاء'],
  statusReady: ['就绪', 'Ready', '準備完了', 'جاهز'],
  statusSaved: ['已保存', 'Saved', '保存しました', 'تم الحفظ'],
  compositeLabel: ['{0}：{1}', '{0}: {1}', '{0}：{1}', '{0}: {1}'],
  labelWithBadge: ['{0}，{1}', '{0}, {1}', '{0}、{1}', '{0}، {1}'],
  labelColon: ['{0}：', '{0}: ', '{0}：', '{0}: '],

  /* Data table / pagination / command center / virtual list */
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
  jump: ['跳至', 'Go to', '移動', 'انتقل إلى'],
  jumpInput: ['跳转页码', 'Page number', 'ページ番号', 'رقم الصفحة'],
  pageSuffix: ['页', 'page', 'ページ', 'صفحة'],
  virtualList: ['虚拟列表', 'Virtual list', '仮想リスト', 'قائمة افتراضية'],
  commands: ['命令中心', 'Command center', 'コマンドセンター', 'مركز الأوامر'],
  commandSearch: ['搜索命令', 'Search commands', 'コマンド検索', 'بحث الأوامر'],
  commandPrompt: ['输入命令或搜索…', 'Type a command or search…', 'コマンドを入力または検索…', 'أدخل أمرًا أو ابحث…'],
  commandEmpty: ['没有匹配的命令', 'No matching commands', '一致するコマンドがありません', 'لا توجد أوامر مطابقة'],
  success: ['已完成', 'Done', '完了', 'تم'],
  timeout: ['操作超时，请重试', 'Timed out. Try again.', 'タイムアウトしました。再試行してください', 'انتهت المهلة، حاول مجددًا'],
  processing: ['正在处理', 'Processing', '処理中', 'جارٍ التنفيذ'],
  confirmAgain: ['请再次点击以确认：{0}', 'Click again to confirm: {0}', 'もう一度押して確認: {0}', 'انقر مجددًا للتأكيد: {0}'],
  actionFailed: ['操作失败', 'Action failed', '操作に失敗しました', 'فشلت العملية'],
  tryAgain: ['{0}，可{1}', '{0}. {1}', '{0}。{1}', '{0}، {1}'],

  /* Links & actions */
  newWindowSuffix: ['（在新窗口打开）', ' (opens in a new window)', '（新しいウィンドウで開く）', ' (يفتح في نافذة جديدة)'],
  moreActions: ['更多操作', 'More actions', 'その他の操作', 'مزيد من الإجراءات'],

  /* Adaptive panel */
  closePanel: ['关闭面板', 'Close panel', 'パネルを閉じる', 'إغلاق اللوحة'],

  /* Agent blocks */
  citations: ['引用来源', 'Sources', '引用元', 'المصادر'],
  approvalRequest: ['审批请求：{0}', 'Approval request: {0}', '承認リクエスト：{0}', 'طلب موافقة: {0}'],
  approvalPendingTitle: ['待授权操作', 'Action awaiting authorization', '承認待ちの操作', 'إجراء بانتظار التفويض'],
  approvalTarget: ['对象：', 'Target: ', '対象：', 'الهدف: '],
  approvalImpact: ['影响：', 'Impact: ', '影響：', 'التأثير: '],
  approvalDiff: ['变更预览', 'Change preview', '変更プレビュー', 'معاينة التغييرات'],
  reject: ['拒绝', 'Reject', '拒否', 'رفض'],
  approve: ['批准执行', 'Approve and run', '承認して実行', 'الموافقة والتنفيذ'],
  agentTimeline: ['执行时间线', 'Execution timeline', '実行タイムライン', 'الجدول الزمني للتنفيذ'],

  /* AI workbench */
  reasoningSummary: ['思考过程', 'Reasoning', '思考プロセス', 'مسار الاستدلال'],
  toolResult: ['工具结果 {0}', 'Tool result {0}', 'ツール結果 {0}', 'نتيجة الأداة {0}'],
  cancelTask: ['取消任务', 'Cancel task', 'タスクをキャンセル', 'إلغاء المهمة'],
  retryTask: ['重试任务', 'Retry task', 'タスクを再試行', 'إعادة محاولة المهمة'],
  viewSources: ['查看来源', 'View sources', '出典を表示', 'عرض المصادر'],
  removeAttachmentName: ['移除附件 {0}', 'Remove attachment {0}', '添付ファイル {0} を削除', 'إزالة المرفق {0}'],
  tokenInput: ['输入: {0}', 'Input: {0}', '入力: {0}', 'المدخلات: {0}'],
  tokenOutput: ['输出: {0}', 'Output: {0}', '出力: {0}', 'المخرجات: {0}'],
  tokenTotal: ['总计: {0}', 'Total: {0}', '合計: {0}', 'الإجمالي: {0}'],
  tokenQuota: ['Token 配额使用率', 'Token quota usage', 'トークン配额使用率', 'استخدام حصة الرموز'],
  codeBlockName: ['代码块 {0}', 'Code block {0}', 'コードブロック {0}', 'كتلة الشيفرة {0}'],
  expandLines: ['展开 ({0} 行)', 'Expand ({0} lines)', '展開（{0} 行）', 'توسيع ({0} أسطر)'],
  wrapOff: ['取消换行', 'Disable wrapping', '折り返しを解除', 'إيقاف التفاف النص'],
  wrapOn: ['自动换行', 'Wrap lines', '自動折り返し', 'التفاف النص'],
  copyCode: ['复制代码', 'Copy code', 'コードをコピー', 'نسخ الشيفرة'],
  conversationList: ['会话列表', 'Conversations', '会話一覧', 'قائمة المحادثات'],
  deleteConversation: ['删除会话 {0}', 'Delete conversation {0}', '会話 {0} を削除', 'حذف المحادثة {0}'],
  noConversations: ['暂无会话', 'No conversations yet', '会話はまだありません', 'لا توجد محادثات بعد'],

  /* Audio player */
  audioUnsupported: ['当前环境无法播放此音频，请重试。', 'Audio cannot be played in this environment. Try again.', 'この環境では音声を再生できません。再試行してください。', 'تعذر تشغيل الصوت في هذه البيئة. حاول مجددًا.'],
  audioLoadFailed: ['音频加载失败，请检查文件或网络。', 'Audio failed to load. Check the file or connection.', '音声の読み込みに失敗しました。ファイルまたはネットワークを確認してください。', 'فشل تحميل الصوت. تحقق من الملف أو الاتصال.'],
  reload: ['重新加载', 'Reload', '再読み込み', 'إعادة التحميل'],
  playbackProgress: ['播放进度', 'Playback progress', '再生位置', 'تقدم التشغيل'],
  playbackRate: ['播放速度 {0} 倍，点击切换', 'Playback speed {0}×, click to change', '再生速度 {0} 倍、クリックで切替', 'سرعة التشغيل {0}×، انقر للتغيير'],

  /* Bulk actions & selection plural forms */
  bulkError: ['批量执行异常', 'Bulk action failed unexpectedly', '一括実行で異常が発生しました', 'حدث خطأ غير متوقع في الإجراء الجماعي'],
  selectionCount_zero: ['已选 {0} 项', 'Selected {0} items', '選択数: {0}', 'لم يتم تحديد أي عنصر'],
  selectionCount_one: ['已选 {0} 项', 'Selected {0} item', '選択数: {0}', 'تم تحديد عنصر واحد'],
  selectionCount_two: ['已选 {0} 项', 'Selected {0} items', '選択数: {0}', 'تم تحديد عنصرين'],
  selectionCount_few: ['已选 {0} 项', 'Selected {0} items', '選択数: {0}', 'تم تحديد {0} عناصر'],
  selectionCount_many: ['已选 {0} 项', 'Selected {0} items', '選択数: {0}', 'تم تحديد {0} عنصرًا'],
  selectionCount_other: ['已选 {0} 项', 'Selected {0} items', '選択数: {0}', 'تم تحديد {0} عنصر'],
  bulkActionFailed: ['「{0}」执行失败：{1}', '“{0}” failed: {1}', '「{0}」の実行に失敗しました：{1}', 'فشل «{0}»: {1}'],
  requestError: ['请求异常', 'Request error', 'リクエストエラー', 'خطأ في الطلب'],
  bulkSummary: ['批量结果（共 {0} 项）：成功 {1}，跳过 {2}，失败 {3}', 'Bulk results ({0}): {1} succeeded, {2} skipped, {3} failed', '一括結果（全 {0} 件）：成功 {1}、スキップ {2}、失敗 {3}', 'نتائج الإجراء الجماعي ({0}): نجح {1}، تم التخطي {2}، فشل {3}'],
  retryFailedOnly: ['仅重试失败项 ({0})', 'Retry failed only ({0})', '失敗項目のみ再試行 ({0})', 'إعادة محاولة الفاشل فقط ({0})'],
  skippedWithReason: ['跳过：{0}', 'Skipped: {0}', 'スキップ：{0}', 'تم التخطي: {0}'],
  failedWithReason: ['失败：{0}', 'Failed: {0}', '失敗：{0}', 'فشل: {0}'],

  /* Chat & chat turn */
  roleYou: ['你', 'You', 'あなた', 'أنت'],
  roleUser: ['用户', 'User', 'ユーザー', 'المستخدم'],
  roleSystem: ['系统', 'System', 'システム', 'النظام'],
  roleAssistant: ['助手', 'Assistant', 'アシスタント', 'المساعد'],
  messageOf: ['{0}的消息', 'Message from {0}', '{0} のメッセージ', 'رسالة {0}'],
  replyOf: ['{0}的回复', 'Reply from {0}', '{0} の返信', 'رد {0}'],
  messageAttachments: ['消息附件', 'Message attachments', 'メッセージの添付ファイル', 'مرفقات الرسالة'],
  replyAttachments: ['回复附件', 'Reply attachments', '返信の添付ファイル', 'مرفقات الرد'],
  generating: ['生成中', 'Generating', '生成中', 'جارٍ الإنشاء'],
  messageActions: ['消息操作', 'Message actions', 'メッセージ操作', 'إجراءات الرسالة'],
  copyReply: ['复制回答', 'Copy reply', '回答をコピー', 'نسخ الرد'],
  regenerate: ['重新生成', 'Regenerate', '再生成', 'إعادة الإنشاء'],
  helpfulAria: ['回答有帮助', 'Mark reply as helpful', '回答は役に立った', 'اعتبار الرد مفيدًا'],
  helpful: ['有帮助', 'Helpful', '役に立った', 'مفيد'],
  unhelpfulAria: ['回答没有帮助', 'Mark reply as not helpful', '回答は役に立たなかった', 'اعتبار الرد غير مفيد'],
  unhelpful: ['没有帮助', 'Not helpful', '役に立たなかった', 'غير مفيد'],
  readAloudAria: ['朗读回答', 'Read reply aloud', '回答を読み上げる', 'قراءة الرد بصوت مسموع'],
  readAloud: ['朗读', 'Read aloud', '読み上げ', 'قراءة'],
  streamingStopped: ['（已停止）', ' (stopped)', '（停止しました）', ' (متوقف)'],
  streamingFailed: ['（生成失败）', ' (generation failed)', '（生成に失敗しました）', ' (فشل الإنشاء)'],
  messageAria: ['{0}消息', '{0} message', '{0} のメッセージ', 'رسالة {0}'],
  generatingEllipsis: ['生成中…', 'Generating…', '生成中…', 'جارٍ الإنشاء…'],
  generationFailed: ['生成失败', 'Generation failed', '生成に失敗しました', 'فشل الإنشاء'],
  composerPlaceholder: ['输入问题，Enter 发送，Shift+Enter 换行，输入 / 唤起快捷指令…', 'Ask a question. Enter to send, Shift+Enter for a new line, / for commands…', '質問を入力。Enter で送信、Shift+Enter で改行、/ でコマンド…', 'اكتب سؤالك. Enter للإرسال، Shift+Enter لسطر جديد، / للأوامر…'],
  attachmentUploadFailed: ['附件上传失败', 'Attachment upload failed', '添付ファイルのアップロードに失敗しました', 'فشل رفع المرفق'],
  unsupportedFileType: ['文件类型不支持', 'File type not supported', 'このファイル形式には対応していません', 'نوع الملف غير مدعوم'],
  exceedsMaxSize: ['超出大小限制（最大 {0}）', 'Exceeds size limit (max {0})', 'サイズ上限を超えています（最大 {0}）', 'يتجاوز حد الحجم (الحد الأقصى {0})'],
  exceedsMaxFiles: ['超出数量限制（最多 {0} 个）', 'Exceeds file count limit (max {0})', 'ファイル数の上限を超えています（最大 {0}）', 'يتجاوز حد عدد الملفات (الحد الأقصى {0})'],
  sendFailed: ['发送失败', 'Send failed', '送信に失敗しました', 'فشل الإرسال'],
  suggestions: ['快捷提问建议', 'Suggested prompts', 'おすすめの質問', 'اقتراحات الأسئلة'],
  slashCommands: ['快捷指令', 'Slash commands', 'スラッシュコマンド', 'الأوامر السريعة'],
  quotedPrefix: ['引用：{0}', 'Quote: {0}', '引用：{0}', 'اقتباس: {0}'],
  cancelQuote: ['取消引用', 'Remove quote', '引用を解除', 'إزالة الاقتباس'],
  uploading: ['上传中…', 'Uploading…', 'アップロード中…', 'جارٍ الرفع…'],
  attachmentFailed: ['失败：{0}', 'Failed: {0}', '失敗：{0}', 'فشل: {0}'],
  pleaseRetry: ['请重试', 'Please retry', '再試行してください', 'يرجى إعادة المحاولة'],
  retryAttachment: ['重试附件', 'Retry attachment', '添付ファイルを再試行', 'إعادة محاولة المرفق'],
  retrySend: ['重试', 'Retry', '再試行', 'إعادة المحاولة'],
  restoreDraft: ['恢复草稿', 'Restore draft', '下書きを復元', 'استعادة المسودة'],
  inputMessage: ['输入消息', 'Message input', 'メッセージ入力', 'إدخال الرسالة'],
  addAttachment: ['添加附件', 'Add attachment', '添付ファイルを追加', 'إضافة مرفق'],
  chooseModel: ['选择模型', 'Choose model', 'モデルを選択', 'اختيار النموذج'],
  chooseModelLabel: ['选择模型：{0}', 'Choose model: {0}', 'モデルを選択：{0}', 'اختيار النموذج: {0}'],
  capabilityModes: ['能力开关', 'Capability toggles', '機能スイッチ', 'مفاتيح القدرات'],
  stopVoice: ['停止语音输入', 'Stop voice input', '音声入力を停止', 'إيقاف الإدخال الصوتي'],
  startVoice: ['开始语音输入', 'Start voice input', '音声入力を開始', 'بدء الإدخال الصوتي'],
  voiceInput: ['语音输入', 'Voice input', '音声入力', 'الإدخال الصوتي'],
  dictating: ['听写中…', 'Listening…', '聞き取り中…', 'جارٍ الاستماع…'],
  promptDictating: ['正在听写', 'Listening…', '聞き取り中…', 'جارٍ الاستماع…'],
  voice: ['语音', 'Voice', '音声', 'صوت'],
  stopGenerating: ['停止生成', 'Stop generating', '生成を停止', 'إيقاف الإنشاء'],
  send: ['发送', 'Send', '送信', 'إرسال'],
  backToBottom: ['回到底部', 'Back to bottom', '最下部へ戻る', 'العودة إلى الأسفل'],
  promptPlaceholder: ['描述你想完成的任务…', 'Describe what you want to accomplish…', 'やりたいことを入力…', 'صف ما تريد إنجازه…'],
  promptLabel: ['输入提示词', 'Prompt input', 'プロンプト入力', 'إدخال الموجّه'],
  promptAttachments: ['已添加附件', 'Added attachments', '追加済みの添付ファイル', 'المرفقات المضافة'],
  attachmentReady: ['就绪', 'Ready', '準備完了', 'جاهز'],

  /* Combinbox / selects */
  searchAndSelect: ['搜索并选择…', 'Search and select…', '検索して選択…', 'ابحث واختر…'],
  noMatchingOptions: ['没有匹配项', 'No matching options', '一致する項目がありません', 'لا توجد خيارات مطابقة'],
  searchOptionsPlaceholder: ['搜索选项…', 'Search options…', 'オプションを検索…', 'ابحث في الخيارات…'],
  selectPlaceholder: ['请选择…', 'Select…', '選択してください…', 'اختر…'],
  selectPlaceholderShort: ['请选择…', 'Select…', '選択…', 'اختر…'],
  noMatchingItems: ['无匹配项', 'No matching items', '一致する項目がありません', 'لا توجد عناصر مطابقة'],
  loadingText: ['正在加载…', 'Loading…', '読み込み中…', 'جارٍ التحميل…'],
  optionsLoadFailed: ['选项加载失败，请重试。', 'Failed to load options. Try again.', 'オプションの読み込みに失敗しました。再試行してください。', 'فشل تحميل الخيارات. حاول مجددًا.'],
  createOption: ['创建「{0}」', 'Create “{0}”', '「{0}」を作成', 'إنشاء «{0}»'],
  selectedCountAria: ['选择选项，已选 {0} 项', 'Select options, {0} selected', 'オプションを選択、{0} 件選択済み', 'اختر الخيارات، تم تحديد {0}'],
  selectedCountWithLabel: ['{0}，已选 {1} 项', '{0}, {1} selected', '{0}、{1} 件選択済み', '{0}، تم تحديد {1}'],
  optionsList: ['选项列表', 'Options list', 'オプション一覧', 'قائمة الخيارات'],
  loadMore: ['加载更多', 'Load more', 'さらに読み込む', 'تحميل المزيد'],

  /* Copy button */
  copiedToast: ['已复制到剪贴板', 'Copied to clipboard', 'クリップボードにコピーしました', 'تم النسخ إلى الحافظة'],
  copyFailedToast: ['复制失败，请手动复制', 'Copy failed. Please copy manually.', 'コピーに失敗しました。手動でコピーしてください。', 'فشل النسخ. يرجى النسخ يدويًا.'],

  /* Data tools */
  logLevelFilter: ['日志级别筛选', 'Log level filter', 'ログレベルの絞り込み', 'تصفية مستوى السجل'],
  searchLogs: ['搜索日志', 'Search logs', 'ログを検索', 'بحث في السجلات'],
  filterLogsPlaceholder: ['筛选日志内容...', 'Filter log content...', 'ログ内容を絞り込み...', 'تصفية محتوى السجل...'],
  noMatchingLogs: ['无匹配日志', 'No matching logs', '一致するログがありません', 'لا توجد سجلات مطابقة'],
  logList: ['日志列表', 'Log list', 'ログ一覧', 'قائمة السجلات'],
  chooseFile: ['选择文件', 'Choose file', 'ファイルを選択', 'اختيار ملف'],
  filePreview: ['文件预览 {0}', 'File preview {0}', 'ファイルプレビュー {0}', 'معاينة الملف {0}'],
  availableItems: ['可选项', 'Available', '選択肢', 'المتاح'],
  selectedItems: ['已选项', 'Selected', '選択済み', 'المحدد'],
  moveToSelected: ['移入已选项', 'Move to selected', '選択済みへ移動', 'نقل إلى المحدد'],
  moveBackToAvailable: ['移回可选项', 'Move back to available', '選択肢へ戻す', 'نقل إلى المتاح'],
  filterPlaceholder: ['筛选条件...', 'Filter...', '条件を絞り込み...', 'تصفية...'],
  filterSearch: ['条件搜索', 'Filter search', '条件検索', 'بحث بالتصفية'],
  activeFilters: ['已启用筛选条件', 'Active filters', '有効な絞り込み条件', 'عوامل التصفية النشطة'],
  removeFilter: ['移除筛选 {0}', 'Remove filter {0}', '絞り込み {0} を削除', 'إزالة عامل التصفية {0}'],
  clearFilters: ['清空筛选', 'Clear filters', '絞り込みをクリア', 'مسح عوامل التصفية'],

  /* Date range picker */
  dateRangePlaceholder: ['选择日期范围', 'Select date range', '日付範囲を選択', 'اختر نطاق التاريخ'],
  dateRangeOpen: ['{0} – 选择结束日期', '{0} – Select end date', '{0} – 終了日を選択', '{0} – اختر تاريخ الانتهاء'],
  dateRangeAria: ['日期范围：{0}', 'Date range: {0}', '日付範囲：{0}', 'نطاق التاريخ: {0}'],
  clearDateRange: ['清除日期范围', 'Clear date range', '日付範囲をクリア', 'مسح نطاق التاريخ'],
  quickDateRange: ['快捷日期范围', 'Quick date ranges', 'クイック日付範囲', 'نطاقات التاريخ السريعة'],
  previousMonth: ['上一月', 'Previous month', '前の月', 'الشهر السابق'],
  nextMonth: ['下一月', 'Next month', '次の月', 'الشهر التالي'],
  pickEndDate: ['选择结束日期', 'Select end date', '終了日を選択', 'اختر تاريخ الانتهاء'],
  rangeTo: ['{0} 至 {1}', '{0} to {1}', '{0} 〜 {1}', '{0} إلى {1}'],
  selectStartDate: ['请选择开始日期', 'Select a start date', '開始日を選択してください', 'اختر تاريخ البدء'],

  /* Diff viewer */
  diffDefaultTitle: ['差异对比', 'Diff', '差分', 'الفروقات'],
  diffStats: ['新增 {0} 行，删除 {1} 行', '{0} added, {1} removed', '{0} 行追加、{1} 行削除', 'أُضيف {0} سطرًا، حُذف {1} سطرًا'],
  diffContent: ['代码变更内容', 'Code changes', 'コードの変更内容', 'تغييرات الشيفرة'],
  diffFileContent: ['{0} 变更内容', '{0} changes', '{0} の変更内容', 'تغييرات {0}'],

  /* Display */
  morePeople: ['另有 {0} 人', '{0} more', '他に {0} 人', '{0} آخرون'],

  /* Dropzone */
  uploadFiles: ['上传文件', 'Upload files', 'ファイルをアップロード', 'رفع الملفات'],
  uploadFailedRetry: ['上传失败，请重试。', 'Upload failed. Try again.', 'アップロードに失敗しました。再試行してください。', 'فشل الرفع. حاول مجددًا.'],
  maxFiles: ['最多上传 {0} 个文件', 'Upload up to {0} files', '最大 {0} ファイルまでアップロードできます', 'يمكن رفع {0} ملفات كحد أقصى'],
  unsupportedType: ['文件类型不受支持', 'File type not supported', 'このファイル形式には対応していません', 'نوع الملف غير مدعوم'],
  fileTooLargeMax: ['文件不能超过 {0}', 'File cannot exceed {0}', 'ファイルは {0} を超えられません', 'يجب ألا يتجاوز الملف {0}'],
  uploadSummary: ['共 {0} 项：上传中 {1}，成功 {2}，失败 {3}', '{0} items: {1} uploading, {2} succeeded, {3} failed', '全 {0} 件：アップロード中 {1}、成功 {2}、失敗 {3}', '{0} عناصر: {1} قيد الرفع، {2} نجح، {3} فشل'],
  uploadSummaryCancelledSuffix: ['，已取消 {0}', ', {0} cancelled', '、キャンセル {0}', '، تم إلغاء {0}'],
  dropHint: ['拖拽、粘贴或点击选择文件', 'Drag, paste, or click to choose files', 'ドラッグ、貼り付け、またはクリックでファイルを選択', 'اسحب أو الصق أو انقر لاختيار الملفات'],
  uploadList: ['上传文件列表', 'Uploaded files', 'アップロードファイル一覧', 'قائمة الملفات المرفوعة'],
  uploadFailed: ['上传失败', 'Upload failed', 'アップロードに失敗しました', 'فشل الرفع'],
  uploadProgress: ['{0} 上传进度', '{0} upload progress', '{0} のアップロード進捗', 'تقدم رفع {0}'],
  cancelUpload: ['取消上传 {0}', 'Cancel upload {0}', '{0} のアップロードをキャンセル', 'إلغاء رفع {0}'],
  retryUpload: ['重试上传 {0}', 'Retry upload {0}', '{0} を再アップロード', 'إعادة رفع {0}'],

  /* Dynamic island */
  task: ['任务', 'Task', 'タスク', 'مهمة'],
  taskProgress: ['{0}进度', '{0} progress', '{0} の進捗', 'تقدم {0}'],

  /* Execution plan */
  planStatusPending: ['待执行', 'Pending', '実行待ち', 'بانتظار التنفيذ'],
  planStatusRunning: ['执行中', 'Running', '実行中', 'قيد التنفيذ'],
  planStatusCompleted: ['已完成', 'Completed', '完了', 'مكتمل'],
  planStatusFailed: ['失败', 'Failed', '失敗', 'فشل'],
  planStatusSkipped: ['已跳过', 'Skipped', 'スキップ済み', 'تم التخطي'],
  executionPlan: ['执行计划', 'Execution plan', '実行計画', 'خطة التنفيذ'],

  /* Feedback */
  dismissAlert: ['关闭提示', 'Dismiss alert', '通知を閉じる', 'إغلاق التنبيه'],
  progressLabel: ['进度', 'Progress', '進捗', 'التقدم'],
  spinnerLoading: ['加载中', 'Loading', '読み込み中', 'جارٍ التحميل'],

  /* File upload */
  chooseFilesUpload: ['选择文件上传', 'Choose files to upload', 'アップロードするファイルを選択', 'اختر الملفات للرفع'],
  uploadFailedShort: ['上传失败', 'Upload failed', 'アップロードに失敗しました', 'فشل الرفع'],
  uploadResultSummary: ['共 {0} 项：成功 {1}，跳过 {2}，失败 {3}', '{0} items: {1} succeeded, {2} skipped, {3} failed', '全 {0} 件：成功 {1}、スキップ {2}、失敗 {3}', '{0} عناصر: {1} نجح، {2} تم التخطي، {3} فشل'],

  /* Floating inspector / window / workspace */
  sideLeft: ['左侧', 'Left', '左側', 'يسار'],
  sideRight: ['右侧', 'Right', '右側', 'يمين'],
  sideBottom: ['底部', 'Bottom', '下側', 'أسفل'],
  dockedTo: ['已停靠到{0}', 'Docked to {0}', '{0} にドッキングしました', 'تم الإرساء في {0}'],
  floating: ['浮动', 'Float', 'フローティング', 'عائم'],
  dock: ['停靠', 'Dock', 'ドッキング', 'إرساء'],
  resetPosition: ['复位', 'Reset position', '位置をリセット', 'إعادة تعيين الموضع'],
  closeNamed: ['关闭 {0}', 'Close {0}', '{0} を閉じる', 'إغلاق {0}'],
  resizeNamed: ['调整 {0} 尺寸', 'Resize {0}', '{0} のサイズを変更', 'تغيير حجم {0}'],
  titleBarHint: ['{0} 标题栏（方向键移动）', '{0} title bar (use arrow keys to move)', '{0} のタイトルバー（矢印キーで移動）', 'شريط عنوان {0} (استخدم أسهم لوحة المفاتيح للتحريك)'],
  sizeDescription: ['宽 {0} 像素，高 {1} 像素', '{0} px wide, {1} px high', '幅 {0} ピクセル、高さ {1} ピクセル', 'العرض {0} بكسل، الارتفاع {1} بكسل'],
  leftDock: ['左侧停靠区', 'Left dock', '左ドック', 'منطقة الإرساء اليسرى'],
  rightDock: ['右侧停靠区', 'Right dock', '右ドック', 'منطقة الإرساء اليمنى'],
  bottomDock: ['底部停靠区', 'Bottom dock', '下ドック', 'منطقة الإرساء السفلية'],
  dockedAnnouncement: ['「{0}」已磁吸停靠到{1}', '“{0}” docked to {1}', '「{0}」を{1}にドッキングしました', 'تم إرساء «{0}» في {1}'],
  restoredFloating: ['「{0}」已恢复为浮动窗口', '“{0}” restored to a floating window', '「{0}」をフローティングウィンドウに戻しました', 'تمت استعادة «{0}» كنافذة عائمة'],

  /* Form */
  defaultSubmitError: ['提交失败，请重试。', 'Submit failed. Please try again.', '送信に失敗しました。再試行してください。', 'فشل الإرسال. يرجى المحاولة مجددًا.'],
  invalidInput: ['输入内容不符合要求。', 'Invalid input.', '入力内容が要件を満たしていません。', 'الإدخال غير صالح.'],
  validationFailed: ['表单校验失败，请稍后重试。', 'Form validation failed. Try again later.', 'フォームの検証に失敗しました。後でもう一度お試しください。', 'فشل التحقق من النموذج. حاول لاحقًا.'],
  validationRetry: ['校验失败，请重试。', 'Validation failed. Try again.', '検証に失敗しました。再試行してください。', 'فشل التحقق. حاول مجددًا.'],
  submitCancelled: ['已取消提交。', 'Submission cancelled.', '送信をキャンセルしました。', 'تم إلغاء الإرسال.'],
  formNeedsAttention: ['表单有 {0} 项需要处理。', 'Form needs attention for {0} field(s).', 'フォームに {0} 件の対応が必要です。', 'يتطلب النموذج معالجة {0} حقول.'],
  submitTimeout: ['提交超时，请重试。', 'Submission timed out. Try again.', '送信がタイムアウトしました。再試行してください。', 'انتهت مهلة الإرسال. حاول مجددًا.'],
  formSubmitted: ['表单已提交。', 'Form submitted.', 'フォームを送信しました。', 'تم إرسال النموذج.'],
  submitFailed: ['提交失败：{0}', 'Submission failed: {0}', '送信に失敗しました：{0}', 'فشل الإرسال: {0}'],
  pleaseRetryShort: ['请重试。', 'Please try again.', '再試行してください。', 'يرجى المحاولة مجددًا.'],
  formLabel: ['表单', 'Form', 'フォーム', 'النموذج'],
  requiredSuffix: ['（必填）', ' (required)', '（必須）', ' (مطلوب)'],
  checkFields: ['请检查以下 {0} 项', 'Please review the following {0} field(s)', '次の {0} 件を確認してください', 'يرجى مراجعة {0} حقول التالية'],

  /* Hold button */
  holdConfirm: ['按住确认，持续 {0} 秒', 'Hold to confirm for {0}s', '長押しで確認（{0} 秒）', 'اضغط مطولًا للتأكيد لمدة {0} ثانية'],
  releaseToCancel: ['；松开即取消', '; release to cancel', '、離すとキャンセル', '؛ أفلت للإلغاء'],

  /* Image gallery */
  galleryLabel: ['图片画廊', 'Image gallery', '画像ギャラリー', 'معرض الصور'],
  imageGenerating: ['{0}，生成中', '{0}, generating', '{0}、生成中', '{0}، قيد الإنشاء'],
  imageFailed: ['{0}，加载失败', '{0}, failed to load', '{0}、読み込みに失敗しました', '{0}، فشل التحميل'],
  imageLoadFailed: ['图片加载失败', 'Image failed to load', '画像の読み込みに失敗しました', 'فشل تحميل الصورة'],
  viewImage: ['查看大图：{0}', 'View image: {0}', '拡大表示：{0}', 'عرض الصورة: {0}'],
  closePreview: ['关闭图片预览', 'Close image preview', '画像プレビューを閉じる', 'إغلاق معاينة الصورة'],
  previousImage: ['上一张', 'Previous image', '前の画像', 'الصورة السابقة'],
  nextImage: ['下一张', 'Next image', '次の画像', 'الصورة التالية'],

  /* Inline edit */
  saveFailedKeep: ['保存失败，修改已保留。请重试。', 'Save failed. Your changes are kept. Try again.', '保存に失敗しました。変更は保持されています。再試行してください。', 'فشل الحفظ. تم الاحتفاظ بتغييراتك. حاول مجددًا.'],
  cancelEditNamed: ['取消编辑{0}', 'Cancel editing {0}', '{0} の編集をキャンセル', 'إلغاء تعديل {0}'],
  editCurrent: ['编辑{0}，当前值 {1}', 'Edit {0}, current value {1}', '{0} を編集、現在の値 {1}', 'تعديل {0}، القيمة الحالية {1}'],
  emptyValue: ['空', 'Empty', '空', 'فارغ'],

  /* Input / textarea */
  clearInput: ['清空输入', 'Clear input', '入力をクリア', 'مسح الإدخال'],
  charCount: ['已输入 {0} 个字符', '{0} characters entered', '{0} 文字入力済み', 'تم إدخال {0} حرفًا'],
  charCountLimit: ['已输入 {0} / {1} 个字符', '{0} of {1} characters entered', '{0} / {1} 文字入力済み', 'تم إدخال {0} من {1} حرفًا'],

  /* Logo loop / magnify dock / message branch / navigation */
  logoList: ['循环列表', 'Logo list', 'ロゴリスト', 'قائمة الشعارات'],
  quickToolbar: ['快捷工具栏', 'Quick toolbar', 'クイックツールバー', 'شريط الأدوات السريع'],
  branchNav: ['回复版本切换', 'Reply version navigation', '回答バージョンの切替', 'التنقل بين إصدارات الرد'],
  previousVersion: ['上一个版本', 'Previous version', '前のバージョン', 'الإصدار السابق'],
  nextVersion: ['下一个版本', 'Next version', '次のバージョン', 'الإصدار التالي'],
  breadcrumbNav: ['面包屑导航', 'Breadcrumb', 'パンくずリスト', 'مسار التنقل'],
  expandCollapsedPath: ['展开折叠的 {0} 级路径', 'Expand {0} collapsed levels', '折りたたまれた {0} 階層を展開', 'توسيع {0} مستويات مطوية'],

  /* Number / OTP / range / scroll / setup / shortcut / sidebar / sortable / spatial / split */
  increase: ['增加', 'Increase', '増やす', 'زيادة'],
  decrease: ['减少', 'Decrease', '減らす', 'إنقاص'],
  verificationCode: ['验证码', 'Verification code', '認証コード', 'رمز التحقق'],
  otpDigit: ['{0}第 {1} 位', '{0} digit {1}', '{0} の {1} 桁目', '{0} الرقم {1}'],
  rangeFallback: ['范围', 'Range', '範囲', 'النطاق'],
  minValueAria: ['{0}最小值', '{0} minimum', '{0} の最小値', 'الحد الأدنى لـ {0}'],
  maxValueAria: ['{0}最大值', '{0} maximum', '{0} の最大値', 'الحد الأعلى لـ {0}'],
  contentNavigation: ['内容导航', 'Content navigation', 'コンテンツナビゲーション', 'التنقل في المحتوى'],
  jumpTo: ['跳转到：{0}', 'Jump to: {0}', '移動先：{0}', 'الانتقال إلى: {0}'],
  setupGuide: ['设置向导', 'Setup guide', 'セットアップガイド', 'دليل الإعداد'],
  setupProgress: ['{0}进度', '{0} progress', '{0} の進捗', 'تقدم {0}'],
  setupCompletedCount: ['{0} / {1} 已完成', '{0} of {1} completed', '{0} / {1} 完了', 'اكتمل {0} من {1}'],
  expandNamed: ['展开{0}', 'Expand {0}', '{0} を展開', 'توسيع {0}'],
  collapseNamed: ['收起{0}', 'Collapse {0}', '{0} を折りたたむ', 'طي {0}'],
  statusDoneColon: ['已完成：', 'Completed: ', '完了：', 'مكتمل: '],
  statusCurrentColon: ['当前步骤：', 'Current step: ', '現在のステップ：', 'الخطوة الحالية: '],
  statusTodoColon: ['待完成：', 'To do: ', '未完了：', 'قيد الانتظار: '],
  shortcutPlaceholder: ['点击后按下快捷键…', 'Click, then press a shortcut…', 'クリックしてショートカットを入力…', 'انقر ثم اضغط اختصارًا…'],
  shortcutRecorder: ['快捷键录入', 'Shortcut recorder', 'ショートカット入力', 'تسجيل الاختصار'],
  shortcutRecording: ['请按下组合键（Esc 取消）…', 'Press a key combination (Esc to cancel)…', 'キーの組み合わせを押してください（Esc でキャンセル）…', 'اضغط تركيبة مفاتيح (Esc للإلغاء)…'],
  clearShortcut: ['清除快捷键', 'Clear shortcut', 'ショートカットをクリア', 'مسح الاختصار'],
  sidebarNavLabel: ['侧边栏导航', 'Sidebar navigation', 'サイドバーナビゲーション', 'تنقل الشريط الجانبي'],
  expandSidebar: ['展开侧边栏', 'Expand sidebar', 'サイドバーを展開', 'توسيع الشريط الجانبي'],
  collapseSidebar: ['收起侧边栏', 'Collapse sidebar', 'サイドバーを折りたたむ', 'طي الشريط الجانبي'],
  sideNavigation: ['侧边导航', 'Side navigation', 'サイドナビゲーション', 'التنقل الجانبي'],
  expandNav: ['展开导航', 'Expand navigation', 'ナビゲーションを展開', 'توسيع التنقل'],
  collapseNav: ['收起导航', 'Collapse navigation', 'ナビゲーションを折りたたむ', 'طي التنقل'],
  sortableList: ['可排序列表', 'Sortable list', '並べ替え可能なリスト', 'قائمة قابلة للفرز'],
  movedToPosition: ['已将「{0}」移动到第 {1} 位', 'Moved “{0}” to position {1}', '「{0}」を {1} 番目に移動しました', 'تم نقل «{0}» إلى الموضع {1}'],
  sortUndone: ['已撤销排序', 'Sort undone', '並べ替えを元に戻しました', 'تم التراجع عن الفرز'],
  sortCancelled: ['已取消拖动排序', 'Drag sort cancelled', 'ドラッグ並べ替えをキャンセルしました', 'تم إلغاء الفرز بالسحب'],
  grabbedItem: ['已抓取「{0}」，当前第 {1} 位。使用上下方向键移动，回车确认，Esc 取消。', 'Picked up “{0}”, position {1}. Use Up/Down to move, Enter to confirm, Esc to cancel.', '「{0}」を掴みました（現在 {1} 番目）。上下キーで移動、Enter で確定、Esc でキャンセル。', 'تم التقاط «{0}» في الموضع {1}. استخدم الأعلى/الأسفل للتحريك، Enter للتأكيد، Esc للإلغاء.'],
  confirmedPosition: ['已确认「{0}」位于第 {1} 位', 'Confirmed “{0}” at position {1}', '「{0}」を {1} 番目で確定しました', 'تم تأكيد «{0}» في الموضع {1}'],
  cancelledMove: ['已取消移动「{0}」', 'Cancelled moving “{0}”', '「{0}」の移動をキャンセルしました', 'تم إلغاء نقل «{0}»'],
  movedToIndex: ['「{0}」移至第 {1} 位', '“{0}” moved to position {1}', '「{0}」を {1} 番目に移動', 'نُقل «{0}» إلى الموضع {1}'],
  grabbedDrag: ['已抓取「{0}」，拖动到目标位置后松开，Esc 取消。', 'Picked up “{0}”. Drag to the target and release; Esc cancels.', '「{0}」を掴みました。目標位置までドラッグして離してください。Esc でキャンセル。', 'تم التقاط «{0}». اسحب إلى الموضع الهدف وأفلت؛ Esc للإلغاء.'],
  moveToPosition: ['将「{0}」移动到第 {1} 位', 'Move “{0}” to position {1}', '「{0}」を {1} 番目に移動', 'نقل «{0}» إلى الموضع {1}'],
  sortHint: ['支持拖拽、点击上移/下移或键盘空格抓取排序', 'Drag, use Move up/down, or press Space to pick up and sort with the keyboard', 'ドラッグ、上へ/下へ、またはスペースキーで掴んで並べ替えできます', 'اسحب أو استخدم أعلى/أسفل أو اضغط Space للالتقاط والفرز بلوحة المفاتيح'],
  sortNamed: ['排序 {0}', 'Sort {0}', '{0} を並べ替え', 'فرز {0}'],
  moveUpNamed: ['上移 {0}', 'Move {0} up', '{0} を上へ', 'نقل {0} لأعلى'],
  moveDownNamed: ['下移 {0}', 'Move {0} down', '{0} を下へ', 'نقل {0} لأسفل'],
  moveUp: ['上移', 'Move up', '上へ', 'أعلى'],
  moveDown: ['下移', 'Move down', '下へ', 'أسفل'],
  resizeSize: ['调整尺寸 ({0})', 'Resize ({0})', 'サイズ変更 ({0})', 'تغيير الحجم ({0})'],
  resizeSplit: ['调整分栏尺寸', 'Resize split panes', '分割ペインのサイズを変更', 'تغيير حجم الأقسام'],
  switchWorkspacePanel: ['切换工作区面板', 'Switch workspace panel', 'ワークスペースパネルを切替', 'تبديل لوحة مساحة العمل'],
  resetSplit: ['复位分栏', 'Reset split', '分割をリセット', 'إعادة تعيين التقسيم'],
  collapseSidePane: ['折叠侧栏', 'Collapse side pane', 'サイドペインを折りたたむ', 'طي اللوحة الجانبية'],
  expandSidePane: ['展开侧栏', 'Expand side pane', 'サイドペインを展開', 'توسيع اللوحة الجانبية'],

  /* Tags / task notifications / toast / tree / workspace tabs */
  tagsPlaceholder: ['输入标签后按回车…', 'Type a tag and press Enter…', 'タグを入力して Enter…', 'اكتب وسمًا واضغط Enter…'],
  tagsInputLabel: ['标签输入', 'Tag input', 'タグ入力', 'إدخال الوسوم'],
  addMoreTags: ['继续添加…', 'Add more…', 'さらに追加…', 'إضافة المزيد…'],
  interruptedTasks: ['有 {0} 个任务已中断，可继续', '{0} task(s) interrupted and can be resumed', '{0} 件のタスクが中断されました。再開できます', 'توقفت {0} مهام ويمكن استئنافها'],
  taskCompletedAnnouncement: ['「{0}」已完成', '“{0}” completed', '「{0}」が完了しました', 'اكتملت «{0}»'],
  taskFailed: ['任务执行失败', 'Task failed', 'タスクの実行に失敗しました', 'فشلت المهمة'],
  taskFailedAnnouncement: ['「{0}」失败，可重试', '“{0}” failed and can be retried', '「{0}」が失敗しました。再試行できます', 'فشلت «{0}» ويمكن إعادة المحاولة'],
  taskCancelledAnnouncement: ['已取消任务', 'Task cancelled', 'タスクをキャンセルしました', 'تم إلغاء المهمة'],
  missingResume: ['缺少恢复执行器，无法继续此任务', 'No resume handler available; this task cannot continue', '再開ハンドラがないため、このタスクを続行できません', 'لا يوجد معالج استئناف، لذا لا يمكن متابعة هذه المهمة'],
  taskNotifications: ['异步任务通知', 'Task notifications', '非同期タスク通知', 'إشعارات المهام'],
  taskLeftPage: ['页面离开时任务尚未完成', 'Task was still running when you left the page', 'ページを離れたときタスクは未完了でした', 'كانت المهمة لا تزال قيد التنفيذ عند مغادرة الصفحة'],
  continueTask: ['继续', 'Resume', '続行', 'متابعة'],
  closeTask: ['关闭任务 {0}', 'Close task {0}', 'タスク {0} を閉じる', 'إغلاق المهمة {0}'],
  closeNotification: ['关闭通知', 'Close notification', '通知を閉じる', 'إغلاق الإشعار'],
  notificationList: ['通知列表', 'Notifications', '通知一覧', 'قائمة الإشعارات'],
  treeLabel: ['目录树', 'Tree', 'ツリー', 'الشجرة'],
  searchDirectory: ['搜索目录', 'Search tree', 'ツリーを検索', 'بحث في الشجرة'],
  searchDirectoryPlaceholder: ['搜索目录…', 'Search tree…', 'ツリーを検索…', 'بحث في الشجرة…'],
  collapseNode: ['折叠 {0}', 'Collapse {0}', '{0} を折りたたむ', 'طي {0}'],
  expandNode: ['展开 {0}', 'Expand {0}', '{0} を展開', 'توسيع {0}'],
  fileTreeLabel: ['文件目录树', 'File tree', 'ファイルツリー', 'شجرة الملفات'],
  newTab: ['新建标签页', 'New tab', '新しいタブ', 'علامة تبويب جديدة'],
  workspaceTabs: ['工作区标签', 'Workspace tabs', 'ワークスペースタブ', 'علامات تبويب مساحة العمل'],
  scrollTabsLeft: ['向左滚动标签', 'Scroll tabs left', 'タブを左にスクロール', 'تمرير العلامات لليسار'],
  scrollTabsRight: ['向右滚动标签', 'Scroll tabs right', 'タブを右にスクロール', 'تمرير العلامات لليمين'],
  unsavedSuffix: ['{0}，未保存', '{0}, unsaved', '{0}、未保存', '{0}، غير محفوظ'],
  closeTab: ['关闭{0}', 'Close {0}', '{0} を閉じる', 'إغلاق {0}'],
  allTabs: ['全部标签', 'All tabs', 'すべてのタブ', 'كل العلامات'],

  /* Pickers */
  clearDate: ['清除日期', 'Clear date', '日付をクリア', 'مسح التاريخ'],
  openCalendar: ['打开日历', 'Open calendar', 'カレンダーを開く', 'فتح التقويم'],
  selectDate: ['选择日期', 'Select date', '日付を選択', 'اختيار التاريخ'],
  quickDate: ['快捷日期', 'Quick dates', 'クイック日付', 'تواريخ سريعة'],
  previousDecade: ['上一个十年', 'Previous decade', '前の 10 年', 'العقد السابق'],
  previousYear: ['上一年', 'Previous year', '前の年', 'السنة السابقة'],
  nextDecade: ['下一个十年', 'Next decade', '次の 10 年', 'العقد التالي'],
  nextYear: ['下一年', 'Next year', '次の年', 'السنة التالية'],
  yearText: ['{0}年', '{0}', '{0}年', '{0}'],
  yearMonthGrid: ['{0}年{1}月', '{0}-{1}', '{0}年{1}月', '{0}/{1}'],
  yearMonthsGrid: ['{0}年月份', 'Months of {0}', '{0}年の月', 'أشهر {0}'],
  selectYear: ['选择年份', 'Select year', '年を選択', 'اختيار السنة'],
  timeLabel: ['时间', 'Time', '時刻', 'الوقت'],
  selectHour: ['选择小时', 'Select hour', '時を選択', 'اختيار الساعة'],
  selectMinute: ['选择分钟', 'Select minute', '分を選択', 'اختيار الدقيقة'],
  hourOption: ['{0} 时', '{0}', '{0} 時', '{0}'],
  minuteOption: ['{0} 分', '{0}', '{0} 分', '{0}'],
  nowLabel: ['此刻', 'Now', '現在', 'الآن'],
  thisMonth: ['本月', 'This month', '今月', 'هذا الشهر'],
  thisYear: ['今年', 'This year', '今年', 'هذه السنة'],
  today: ['今天', 'Today', '今日', 'اليوم'],
  clearTime: ['清除时间', 'Clear time', '時刻をクリア', 'مسح الوقت'],
  selectTime: ['选择时间', 'Select time', '時刻を選択', 'اختيار الوقت'],
  quickTime: ['快捷时间', 'Quick times', 'クイック時刻', 'أوقات سريعة'],
  hours: ['小时', 'Hours', '時', 'الساعات'],
  minutes: ['分钟', 'Minutes', '分', 'الدقائق'],
  seconds: ['秒', 'Seconds', '秒', 'الثواني'],
  amPm: ['上午下午', 'AM/PM', '午前午後', 'صباحًا/مساءً'],
  selectColor: ['选择颜色', 'Select color', '色を選択', 'اختيار اللون'],
  saturationBrightness: ['{0}饱和度与明度', '{0} saturation and brightness', '{0} の彩度と明度', 'تشبع {0} وسطوعه'],
  saturationBrightnessValue: ['饱和度 {0}%，明度 {1}%', 'Saturation {0}%, brightness {1}%', '彩度 {0}%、明度 {1}%', 'التشبع {0}%، السطوع {1}%'],
  hueLabel: ['{0}色相', '{0} hue', '{0} の色相', 'درجة لون {0}'],
  alphaLabel: ['{0}透明度', '{0} opacity', '{0} の不透明度', 'شفافية {0}'],
  screenPicker: ['屏幕取色', 'Pick color from screen', '画面から色を取得', 'أخذ لون من الشاشة'],
  colorValueLabel: ['{0}色值', '{0} value', '{0} の値', 'قيمة {0}'],
  colorFormat: ['色彩格式', 'Color format', '色形式', 'صيغة اللون'],
  presetSwatches: ['预设色板', 'Preset swatches', 'プリセットカラー', 'لوحات الألوان الجاهزة'],
  selectColorHex: ['选择颜色 {0}', 'Select color {0}', '色 {0} を選択', 'اختيار اللون {0}'],
  colorCurrent: ['{0}，当前 {1}', '{0}, current {1}', '{0}、現在 {1}', '{0}، الحالي {1}'],
  selectNodePlaceholder: ['请选择节点', 'Select a node', 'ノードを選択', 'اختيار عقدة'],
  filterNamed: ['筛选 {0}', 'Filter {0}', '{0} を絞り込み', 'تصفية {0}'],
  filterNodesPlaceholder: ['筛选节点...', 'Filter nodes...', 'ノードを絞り込み...', 'تصفية العقد...'],
  noMatchingNodes: ['无匹配节点', 'No matching nodes', '一致するノードがありません', 'لا توجد عقد مطابقة'],

  /* Property grid */
  noMatchingProperties: ['没有匹配的属性', 'No matching properties', '一致するプロパティがありません', 'لا توجد خصائص مطابقة'],
  general: ['常规', 'General', '一般', 'عام'],
  filterPropertiesPlaceholder: ['筛选属性…', 'Filter properties…', 'プロパティを絞り込み…', 'تصفية الخصائص…'],
  filterProperties: ['筛选属性', 'Filter properties', 'プロパティを絞り込み', 'تصفية الخصائص'],
  mixedValue: ['多值', 'Mixed', '複数値', 'قيم متعددة'],
  undo: ['撤销', 'Undo', '元に戻す', 'تراجع'],
  redo: ['重做', 'Redo', 'やり直し', 'إعادة'],
  dataGridLabel: ['可编辑数据网格', 'Editable data grid', '編集可能なデータグリッド', 'شبكة بيانات قابلة للتحرير'],
  dataGridClear: ['清空所选单元格', 'Clear selected cells', '選択セルをクリア', 'مسح الخلايا المحددة'],
  dataGridSelected: ['已选 {0} 个单元格', '{0} cells selected', '{0} セルを選択中', 'تم تحديد {0} خلية'],
  dataGridCopyFailed: ['复制到剪贴板失败', 'Copy to clipboard failed', 'クリップボードへのコピーに失敗しました', 'فشل النسخ إلى الحافظة'],
  dataGridPasted: ['已粘贴 {0} 个单元格', 'Pasted {0} cells', '{0} セルを貼り付けました', 'تم لصق {0} خلية'],
  dataGridPasteRejected: ['粘贴未写入：{0}', 'Paste not applied: {0}', '貼り付けを適用できません：{0}', 'لم يتم اللصق: {0}'],
  dataGridInvalidNumber: ['请输入有效数字', 'Enter a valid number', '有効な数値を入力してください', 'أدخل رقمًا صالحًا'],
  dataGridEditNamed: ['编辑第 {0} 行 {1}', 'Edit row {0}, {1}', '{0} 行目 {1} を編集', 'تحرير الصف {0}، {1}'],
  dockLayoutLabel: ['停靠面板布局', 'Docked panel layout', 'ドックパネルレイアウト', 'تخطيط اللوحات المثبتة'],
  dockPanelActions: ['调整「{0}」布局', 'Layout for {0}', '「{0}」のレイアウト', 'تخطيط {0}'],
  dockMoveLeft: ['停靠到左侧', 'Dock left', '左にドック', 'إرساء إلى اليسار'],
  dockMoveRight: ['停靠到右侧', 'Dock right', '右にドック', 'إرساء إلى اليمين'],
  dockMoveTop: ['停靠到上方', 'Dock top', '上にドック', 'إرساء إلى الأعلى'],
  dockMoveBottom: ['停靠到下方', 'Dock bottom', '下にドック', 'إرساء إلى الأسفل'],
  dockMergeGroup: ['合并到此组标签', 'Merge into tabs here', 'このタブグループに統合', 'دمج في هذه التبويبات'],
  floatPanel: ['浮动面板', 'Float panel', 'パネルをフロート表示', 'لوحة عائمة'],
  dockSeparatorLabel: ['调整分栏尺寸', 'Resize panes', '分割サイズを調整', 'تغيير حجم الأجزاء'],
  noDockPanels: ['没有停靠面板', 'No docked panels', 'ドックされたパネルがありません', 'لا توجد لوحات مثبتة'],
  dockLiveMoved: ['面板「{0}」已调整位置', 'Panel {0} repositioned', 'パネル「{0}」を移動しました', 'تم نقل اللوحة {0}'],
  inspectorTitle: ['对象属性', 'Object properties', 'オブジェクトのプロパティ', 'خصائص الكائن'],
  inspectorTargetsCount: ['已选 {0} 个对象', '{0} objects selected', '{0} 個のオブジェクトを選択中', 'تم تحديد {0} كائن'],
  inspectorUpdated: ['已更新 {0} 个对象', 'Updated {0} objects', '{0} 個のオブジェクトを更新しました', 'تم تحديث {0} كائن'],
  inspectorUndone: ['已撤销上次修改（{0} 个对象）', 'Undid last change ({0} objects)', '変更を元に戻しました（{0} 個）', 'تم التراجع عن التغيير ({0} كائن)'],
  inspectorRedone: ['已重做修改（{0} 个对象）', 'Redid change ({0} objects)', '変更をやり直しました（{0} 個）', 'تمت إعادة التغيير ({0} كائن)'],
  multipleValues: ['（多个值）', '(Multiple values)', '（複数の値）', '(قيم متعددة)'],
  multipleDifferentValues: ['多个不同值', 'Multiple different values', '複数の異なる値', 'قيم مختلفة متعددة'],
  resetField: ['重置 {0}', 'Reset {0}', '{0} をリセット', 'إعادة تعيين {0}'],
  recentCommands: ['最近使用', 'Recently used', '最近使ったコマンド', 'الأوامر الأخيرة'],
  commandNavigateHint: ['↑↓ 选择', '↑↓ to navigate', '↑↓ で選択', '↑↓ للتنقل'],
  commandRunHint: ['Enter 执行', 'Enter to run', 'Enter で実行', 'Enter للتشغيل'],
  commandCloseHint: ['Esc 关闭', 'Esc to close', 'Esc で閉じる', 'Esc للإغلاق'],
  searchConversations: ['搜索会话', 'Search conversations', '会話を検索', 'بحث في المحادثات'],
  searchConversationsPlaceholder: ['搜索会话…', 'Search conversations…', '会話を検索…', 'بحث في المحادثات…'],
  noMatchingConversations: ['没有匹配的会话', 'No matching conversations', '一致する会話がありません', 'لا توجد محادثات مطابقة'],
  loadEarlierMessages: ['加载更早消息', 'Load earlier messages', '以前のメッセージを読み込む', 'تحميل الرسائل الأقدم'],
  treeLoadFailed: ['加载子节点失败', 'Failed to load children', '子ノードの読み込みに失敗しました', 'تعذر تحميل العناصر الفرعية'],
  minimizeNamed: ['最小化 {0}', 'Minimize {0}', '{0} を最小化', 'تصغير {0}'],
  maximizeNamed: ['最大化 {0}', 'Maximize {0}', '{0} を最大化', 'تكبير {0}'],
  restoreDownNamed: ['还原 {0}', 'Restore {0}', '{0} を元に戻す', 'استعادة {0}'],
} as const

type PhraseTuple = readonly [string, string, string, string]
const catalog = phrases as unknown as Record<string, PhraseTuple>

export type Phrase = keyof typeof phrases
export type UIMessages = { [K in Phrase]: string }

const LOCALE_INDEX: Record<string, 0 | 1 | 2 | 3> = {
  zh: 0,
  en: 1,
  ja: 2,
  ar: 3,
}

function localeLanguage(locale: string): string {
  return locale.toLowerCase().split('-')[0] ?? 'zh'
}

function buildBundle(language: string): UIMessages {
  const index = LOCALE_INDEX[language] ?? 0
  const result: Record<string, string> = {}
  for (const [key, values] of Object.entries(catalog)) result[key] = values[index]
  return result as UIMessages
}

export const zhCNMessages: UIMessages = buildBundle('zh')
export const enUSMessages: UIMessages = buildBundle('en')
export const jaJPMessages: UIMessages = buildBundle('ja')
export const arSAMessages: UIMessages = buildBundle('ar')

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
  return RTL_LANGS.has(localeLanguage(locale)) ? 'rtl' : 'ltr'
}

export function resolveLocaleMessages(
  locale: string,
  overrides?: Partial<UIMessages>,
): UIMessages {
  const normalized = locale.toLowerCase()
  const language = localeLanguage(locale)
  const base = BUILTIN_BUNDLES[normalized] ?? BUILTIN_BUNDLES[language] ?? zhCNMessages
  return overrides ? { ...base, ...overrides } : base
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
  formatCurrency: (value: number | bigint, currency: string, options?: Intl.NumberFormatOptions) => string
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string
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
    formatCurrency: (value, currency, options) =>
      new Intl.NumberFormat(locale, { style: 'currency', currency, ...options }).format(value),
    formatDate: (value, options) =>
      new Intl.DateTimeFormat(locale, options).format(value instanceof Date ? value : new Date(value)),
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
