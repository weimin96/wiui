import { useEffect, useRef, useState } from 'react'
import {
  Accordion,
  Banner,
  BottomSheet,
  Button,
  CheckboxGroup,
  Collapsible,
  DateRangePicker,
  DiffViewer,
  Dropzone,
  ExecutionPlan,
  Form,
  FormSubmitError,
  Input,
  InputGroup,
  KeyValue,
  MaskedInput,
  MessageBranch,
  MultiSelect,
  NumberInput,
  PasswordInput,
  PropertyGrid,
  RangeSlider,
  SearchInput,
  SegmentedControl,
  ShortcutRecorder,
  StreamingMarkdown,
  TagsInput,
  useFormState,
  type DateRangeValue,
  type FormSchema,
  type FormFieldRenderProps,
  type FormValues,
  type MultiSelectOption,
  type PropertyGridField,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- Form kernel showcase ---------- */

const formSchema: FormSchema = {
  '~standard': {
    version: 1,
    vendor: 'wii-demo',
    validate(values) {
      const issues: Array<{ message: string; path: Array<string> }> = []
      const record = values as FormValues
      if (!String(record.email ?? '').trim()) issues.push({ message: '请输入联系邮箱', path: ['email'] })
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(record.email))) issues.push({ message: '请输入有效的邮箱地址', path: ['email'] })
      if (!String(record.name ?? '').trim()) issues.push({ message: '请输入项目名称', path: ['name'] })
      const members = Array.isArray(record.members) ? record.members : []
      members.forEach((member, index) => {
        const name = member && typeof member === 'object' ? (member as Record<string, unknown>).name : ''
        if (!String(name ?? '').trim()) issues.push({ message: '请输入成员姓名', path: ['members', String(index), 'name'] })
      })
      return { value: values, issues: issues.length > 0 ? issues : undefined }
    },
  },
}

function FormDemoStatus({ submitted, onReset }: { submitted: string; onReset: () => void }) {
  const form = useFormState()
  return (
    <div className="browser-form-demo-status" aria-live="polite">
      <span>
        {submitted || (form.dirty ? '有未保存修改' : form.draftRestored ? '已恢复本地草稿' : '等待填写')}
        {form.submitError ? ` · ${form.submitError}` : ''}
      </span>
      <Button size="xs" variant="ghost" type="button" onClick={() => { form.reset(); onReset() }}>重置表单</Button>
    </div>
  )
}

function FormDemoInner({ submitted, onReset }: { submitted: string; onReset: () => void }) {
  const fieldBind = (field: FormFieldRenderProps) => ({
    id: field.id,
    name: field.name,
    invalid: field.invalid,
    required: field.required,
    disabled: field.disabled,
    'aria-describedby': field['aria-describedby'],
    'aria-errormessage': field['aria-errormessage'],
    'aria-invalid': field['aria-invalid'],
    'aria-required': field['aria-required'],
  })
  return (
    <>
      <div className="browser-form-grid">
        <Form.Field
          name="name"
          label="项目名称"
          required
          hint="唯一名称，2–24 个字符；输入 admin 可看到异步占用校验"
          validate={async value => {
            const text = String(value ?? '').trim()
            if (!text) return undefined
            if (text.length < 2) return '名称至少 2 个字符'
            await new Promise(resolve => setTimeout(resolve, 180))
            return text.toLowerCase() === 'admin' ? '该项目名称已被占用，请换一个' : undefined
          }}
        >
          {field => (
            <Input
              {...fieldBind(field)}
              value={String(field.value ?? '')}
              placeholder="例如：发布工作台"
              clearable
              onClear={() => field.onChange('')}
              onChange={event => field.onChange(event.target.value)}
              onBlur={field.onBlur}
            />
          )}
        </Form.Field>
        <Form.Field name="email" label="联系邮箱" required hint="用于接收发布通知">
          {field => (
            <Input
              {...fieldBind(field)}
              type="email"
              value={String(field.value ?? '')}
              placeholder="name@company.com"
              onChange={event => field.onChange(event.target.value)}
              onBlur={field.onBlur}
            />
          )}
        </Form.Field>
        <Form.Field name="seats" label="团队席位" required>
          {field => (
            <NumberInput
              {...fieldBind(field)}
              value={typeof field.value === 'number' ? field.value : null}
              onValueChange={field.onChange}
              onBlur={() => field.onBlur()}
              min={1}
              max={500}
              step={1}
              precision={0}
              suffix="席"
            />
          )}
        </Form.Field>
        <Form.Field name="regions" label="部署地区" required hint="可多选，支持搜索与键盘操作">
          {field => (
            <MultiSelect
              id={field.id}
              invalid={field.invalid}
              disabled={field.disabled}
              aria-describedby={field['aria-describedby']}
              options={REGION_OPTIONS}
              value={Array.isArray(field.value) ? (field.value as string[]) : []}
              onValueChange={field.onChange}
              aria-label="部署地区"
              maxSelected={3}
              placeholder="选择地区"
            />
          )}
        </Form.Field>
        <Form.Field name="budget" label="灰度比例">
          {field => (
            <RangeSlider
              min={0}
              max={100}
              step={5}
              unit="%"
              value={Array.isArray(field.value) ? (field.value as [number, number]) : [0, 10]}
              onValueChange={field.onChange}
              aria-label="灰度比例"
            />
          )}
        </Form.Field>
        <Form.Field name="channels" label="通知渠道">
          {field => (
            <CheckboxGroup
              id={field.id}
              invalid={field.invalid}
              disabled={field.disabled}
              aria-describedby={field['aria-describedby']}
              label="通知渠道"
              options={CHANNEL_OPTIONS}
              value={Array.isArray(field.value) ? (field.value as string[]) : []}
              onValueChange={field.onChange}
              aria-label="通知渠道"
            />
          )}
        </Form.Field>
        <Form.Field name="range" label="上线窗口">
          {field => (
            <DateRangePicker
              id={field.id}
              invalid={field.invalid}
              disabled={field.disabled}
              aria-describedby={field['aria-describedby']}
              value={field.value as DateRangeValue | undefined}
              onValueChange={field.onChange}
              min="2026-01-01"
              max="2027-12-31"
            />
          )}
        </Form.Field>
      </div>

      <Form.FieldArray name="members" label="项目成员" defaultItem={{ name: '' }} hint="动态增删成员行，错误会归属到对应成员">
        {array => (
          <div className="browser-form-array">
            {array.items.map((_, index) => (
              <div key={index} className="browser-form-array-row">
                <Form.Field
                  name={`members.${index}.name`}
                  label={`成员 ${index + 1}`}
                  required
                  validate={value => (String(value ?? '').trim() ? undefined : '请输入成员姓名')}
                >
                  {field => (
                    <Input
                      {...fieldBind(field)}
                      value={String(field.value ?? '')}
                      placeholder="成员姓名"
                      onChange={event => field.onChange(event.target.value)}
                      onBlur={field.onBlur}
                    />
                  )}
                </Form.Field>
                <Button type="button" size="xs" variant="ghost" aria-label={`移除成员 ${index + 1}`} disabled={array.items.length <= 1} onClick={() => array.remove(index)}>
                  移除
                </Button>
                <Button type="button" size="xs" variant="ghost" aria-label={`下移成员 ${index + 1}`} disabled={index === array.items.length - 1} onClick={() => array.move(index, index + 1)}>
                  下移
                </Button>
              </div>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => array.append({ name: '' })}>添加成员</Button>
          </div>
        )}
      </Form.FieldArray>

      <Form.Field label="附件" hint="拖拽、粘贴或选择文件；上传失败可单独重试">
        {() => (
          <Dropzone
            label="上传项目附件"
            hint="支持图片与文档，单个文件不超过 2 MB"
            maxSize={2 * 1024 * 1024}
            onUpload={async (_file, { onProgress, signal }) => {
              for (const value of [0.25, 0.55, 0.85, 1]) {
                if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
                await new Promise(resolve => setTimeout(resolve, 90))
                onProgress(value)
              }
            }}
          />
        )}
      </Form.Field>

      <Form.Actions>
        <Form.Submit>保存项目</Form.Submit>
      </Form.Actions>
      <FormDemoStatus submitted={submitted} onReset={onReset} />
    </>
  )
}

function FormDemo({ variant }: { variant: string }) {
  const [submitted, setSubmitted] = useState('')
  const resilient = variant === 'resilient'
  const defaultValues: FormValues = {
    name: '',
    email: '',
    seats: 5,
    regions: ['cn'],
    budget: [10, 50],
    channels: ['email'],
    range: { start: null, end: null },
    members: [{ name: '' }],
  }
  return (
    <div className="browser-form-demo">
      <Form.Root
        key={variant}
        defaultValues={defaultValues}
        schema={formSchema}
        validateOn="blur"
        reValidateOn="change"
        draft={resilient ? { key: 'wii-form-demo-draft-v1', debounceMs: 250 } : undefined}
        guardUnsavedChanges={resilient}
        onSubmit={async (values, helpers) => {
          await new Promise(resolve => setTimeout(resolve, 420))
          if (helpers.signal.aborted) return
          if (resilient && values.name === 'server-error') {
            throw new FormSubmitError('保存失败，请检查标出的字段。', {
              fieldErrors: { name: '服务端已存在同名项目，请换一个名称。' },
              formError: '保存失败，请修正后重试。',
            })
          }
          setSubmitted(`已保存 · 幂等键 ${helpers.idempotencyKey.slice(0, 8)}`)
        }}
        onInvalid={() => setSubmitted('')}
        onDraftRestore={() => setSubmitted('已恢复本地草稿，继续编辑即可')}
      >
        <Form.ErrorSummary />
        <FormDemoInner submitted={submitted} onReset={() => setSubmitted('')} />
      </Form.Root>
    </div>
  )
}

/* ---------- Shared option fixtures ---------- */

const REGION_OPTIONS: MultiSelectOption[] = [
  { value: 'cn', label: '中国大陆', description: '上海 · 北京' },
  { value: 'sg', label: '新加坡', description: 'ap-southeast' },
  { value: 'jp', label: '日本东京', description: 'ap-northeast' },
  { value: 'de', label: '德国法兰克福', description: 'eu-central' },
  { value: 'us', label: '美国弗吉尼亚', description: 'us-east' },
  { value: 'us-west', label: '美国俄勒冈', description: 'us-west' },
]

const CHANNEL_OPTIONS = [
  { value: 'email', label: '邮件', description: '发布开始与完成摘要' },
  { value: 'im', label: '即时消息', description: '失败与审批提醒' },
  { value: 'sms', label: '短信', description: '仅在严重告警时发送' },
  { value: 'webhook', label: 'Webhook', description: '推送到自有系统' },
]

const REMOTE_OPTIONS: MultiSelectOption[] = [
  ...REGION_OPTIONS,
  { value: 'gb', label: '英国伦敦', description: 'eu-west' },
  { value: 'au', label: '澳大利亚悉尼', description: 'ap-southeast' },
  { value: 'ca', label: '加拿大蒙特利尔', description: 'ca-central' },
  { value: 'in', label: '印度孟买', description: 'ap-south' },
]

const asyncRegionSearch = async (query: string): Promise<MultiSelectOption[]> => {
  await new Promise(resolve => setTimeout(resolve, 260))
  const needle = query.trim().toLowerCase()
  if (!needle) return REMOTE_OPTIONS
  return REMOTE_OPTIONS.filter(option => `${option.label} ${option.value} ${option.description ?? ''}`.toLowerCase().includes(needle))
}

/* ---------- NumberInput ---------- */

function NumberInputDemo({ variant }: { variant: string }) {
  const currency = variant !== 'stepper'
  const [value, setValue] = useState<number | null>(currency ? 1280.5 : 3)
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box">
        {currency ? (
          <NumberInput
            key={variant}
            value={value}
            onValueChange={setValue}
            min={0}
            max={100000}
            step={10}
            precision={2}
            prefix="¥"
            suffix="CNY"
            locale="zh-CN"
            aria-label="预算金额"
            placeholder="请输入金额"
          />
        ) : (
          <NumberInput
            key={variant}
            value={value}
            onValueChange={setValue}
            min={1}
            max={20}
            step={1}
            precision={0}
            suffix="席"
            aria-label="增加席位"
          />
        )}
        <span className="browser-demo-feedback" aria-live="polite">
          值：{value === null ? '空值' : value}；支持 ↑/↓、Shift+↑/↓、Home/End、Esc 还原
        </span>
      </div>
    </div>
  )
}

/* ---------- RangeSlider ---------- */

function RangeSliderDemo({ variant }: { variant: string }) {
  const seats = variant === 'seats'
  const [value, setValue] = useState<[number, number]>(seats ? [5, 20] : [20, 60])
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box">
        <RangeSlider
          key={variant}
          label={seats ? '团队席位范围' : '预算区间'}
          min={seats ? 1 : 0}
          max={seats ? 50 : 100}
          step={seats ? 1 : 5}
          unit={seats ? ' 席' : '%'}
          value={value}
          onValueChange={setValue}
        />
        <span className="browser-demo-feedback" aria-live="polite">
          当前区间：{value[0]} – {value[1]}；两个滑块均可独立键盘调整
        </span>
      </div>
    </div>
  )
}

/* ---------- CheckboxGroup ---------- */

function CheckboxGroupDemo({ variant }: { variant: string }) {
  const horizontal = variant === 'horizontal'
  const [value, setValue] = useState<string[]>(['email', 'im'])
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box">
        <CheckboxGroup
          key={variant}
          label="通知渠道"
          options={CHANNEL_OPTIONS}
          orientation={horizontal ? 'horizontal' : 'vertical'}
          selectAll
          value={value}
          onValueChange={setValue}
          aria-label="通知渠道"
        />
        <span className="browser-demo-feedback" aria-live="polite">
          已选：{value.length > 0 ? value.join('、') : '无'}
        </span>
      </div>
    </div>
  )
}

/* ---------- MultiSelect ---------- */

function MultiSelectDemo({ variant }: { variant: string }) {
  const asyncMode = variant === 'async'
  const [value, setValue] = useState<string[]>(['cn'])
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box">
        <label className="browser-form-demo-label" htmlFor={asyncMode ? 'demo-remote-regions' : 'demo-local-regions'}>部署地区</label>
        <MultiSelect
          key={variant}
          id={asyncMode ? 'demo-remote-regions' : 'demo-local-regions'}
          options={asyncMode ? [] : REGION_OPTIONS}
          onSearch={asyncMode ? asyncRegionSearch : undefined}
          value={value}
          onValueChange={setValue}
          placeholder="选择部署地区"
          searchPlaceholder={asyncMode ? '输入地区名称远程搜索…' : '搜索地区…'}
          maxSelected={asyncMode ? undefined : 3}
          aria-label="部署地区"
        />
        <span className="browser-demo-feedback" aria-live="polite">
          已选 {value.length} 项：{value.length > 0 ? value.join('、') : '无'}；支持搜索、↑/↓、Enter、Esc 与移除
        </span>
      </div>
    </div>
  )
}

/* ---------- DateRangePicker ---------- */

function DateRangePickerDemo({ variant }: { variant: string }) {
  const weekends = variant === 'disabled'
  const [value, setValue] = useState<DateRangeValue>({ start: '2026-12-10', end: '2026-12-18' })
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box">
        <label className="browser-form-demo-label" htmlFor="demo-date-range">上线窗口</label>
        <DateRangePicker
          key={variant}
          id="demo-date-range"
          value={value}
          onValueChange={setValue}
          min="2026-01-01"
          max="2027-12-31"
          disabledDates={weekends ? date => date.getDay() === 0 || date.getDay() === 6 : undefined}
          locale="zh-CN"
          aria-label="上线窗口"
        />
        <span className="browser-demo-feedback" aria-live="polite">
          {value.start ? `${value.start} 至 ${value.end ?? '选择中'}` : '未选择日期'}；方向键移动、PageUp/PageDown 切换月份
        </span>
      </div>
    </div>
  )
}

/* ---------- Dropzone ---------- */

function DropzoneDemo({ variant }: { variant: string }) {
  const single = variant === 'single'
  const attemptsRef = useRef<Map<string, number>>(new Map())
  const [lastEvent, setLastEvent] = useState('等待上传')
  const upload = async (file: File, { onProgress, signal }: { onProgress: (value: number) => void; signal: AbortSignal }) => {
    const attempts = (attemptsRef.current.get(file.name) ?? 0) + 1
    attemptsRef.current.set(file.name, attempts)
    for (const value of [0.2, 0.45, 0.7, 0.9]) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      await new Promise(resolve => setTimeout(resolve, 110))
      onProgress(value)
    }
    if (!single && file.name.includes('fail') && attempts === 1) throw new Error('网络中断，首次上传失败')
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    onProgress(1)
    setLastEvent(`已上传 ${file.name}`)
  }
  return (
    <div className="browser-form-control-stage">
      <div className="browser-form-control-box browser-dropzone-demo">
        <Dropzone
          key={variant}
          label={single ? '上传项目封面' : '上传项目附件'}
          hint={single ? '单个文件，支持拖拽、粘贴或点击选择' : '支持多文件并发；文件名包含 fail 可体验首次失败后重试'}
          multiple={!single}
          maxSize={2 * 1024 * 1024}
          onUpload={upload}
        />
        <span className="browser-demo-feedback" aria-live="polite">{lastEvent}</span>
      </div>
    </div>
  )
}

/* ---------- Registry ---------- */

const reviewDiffLines = [
  { type: 'remove', oldLine: 10, text: '  "timeout": 1000,\r\n' },
  { type: 'add', newLine: 10, text: '  "timeout": 2000,\n' },
  { type: 'context', oldLine: 11, newLine: 11, text: '  "retries": 2,\n' },
  { type: 'context', oldLine: 12, newLine: 12, text: '  "region": "local",\n' },
  { type: 'context', oldLine: 13, newLine: 13, text: '  "encoding": "utf-8",\n' },
  { type: 'context', oldLine: 14, newLine: 14, text: '  "enabled": true,\n' },
  { type: 'remove', oldLine: 15, text: '  "mode": "legacy"\n' },
  { type: 'add', newLine: 15, text: '  "mode": "direct"' },
] as const

export const formV2Demos: DemoRegistry = {
  Form: {
    summary: '表单内核：标准 Schema 校验、异步字段校验、错误摘要与首错聚焦、动态字段数组、草稿恢复、幂等提交与服务端错误落位。',
    variants: [
      { id: 'standard', label: '字段与校验' },
      { id: 'resilient', label: '草稿与服务端错误' },
    ],
    render: variant => <FormDemo variant={variant} />,
    code: () => `const schema = {
  '~standard': {
    version: 1,
    vendor: 'app',
    validate: values => ({ value: values, issues: validateIssues(values) }),
  },
}

<Form.Root
  defaultValues={defaults}
  schema={schema}
  validateOn="blur"
  reValidateOn="change"
  draft={{ key: 'project-draft', debounceMs: 400 }}
  guardUnsavedChanges
  onSubmit={async (values, { idempotencyKey, signal }) => {
    await saveProject(values, { idempotencyKey, signal })
  }}
>
  <Form.ErrorSummary />
  <Form.Field name="email" label="联系邮箱" required>
    {field => (
      <Input
        value={String(field.value ?? '')}
        onChange={event => field.onChange(event.target.value)}
        onBlur={field.onBlur}
        id={field.id}
        invalid={field.invalid}
        aria-describedby={field['aria-describedby']}
        aria-errormessage={field['aria-errormessage']}
      />
    )}
  </Form.Field>
  <Form.FieldArray name="members">
    {array => array.items.map((_, index) => <MemberRow key={index} index={index} />)}
  </Form.FieldArray>
  <Form.Actions>
    <Form.Submit>保存项目</Form.Submit>
  </Form.Actions>
</Form.Root>`,
  },
  NumberInput: {
    summary: '本地化数字输入：千分位显示、小数精度、min/max/step、空值、增减按钮与完整 spinbutton 键盘操作。',
    variants: [
      { id: 'currency', label: '金额与小数' },
      { id: 'stepper', label: '整数与步进' },
    ],
    render: variant => <NumberInputDemo variant={variant} />,
    code: () => `<NumberInput
  value={amount}
  onValueChange={setAmount}
  min={0}
  max={100000}
  step={10}
  precision={2}
  prefix="¥"
  suffix="CNY"
  locale="zh-CN"
  aria-label="预算金额"
/>`,
  },
  RangeSlider: {
    summary: '双滑块范围选择，支持步长、单位、键盘独立调整与无效/禁用状态。',
    variants: [
      { id: 'percent', label: '预算区间' },
      { id: 'seats', label: '席位范围' },
    ],
    render: variant => <RangeSliderDemo variant={variant} />,
    code: () => `<RangeSlider
  label="预算区间"
  min={0}
  max={100}
  step={5}
  unit="%"
  value={range}
  onValueChange={setRange}
/>`,
  },
  CheckboxGroup: {
    summary: '复选框组：全选与半选状态、说明文字、水平/垂直布局与受控数组值。',
    variants: [
      { id: 'vertical', label: '带说明列表' },
      { id: 'horizontal', label: '水平排列' },
    ],
    render: variant => <CheckboxGroupDemo variant={variant} />,
    code: () => `<CheckboxGroup
  label="通知渠道"
  options={channels}
  selectAll
  value={selected}
  onValueChange={setSelected}
/>`,
  },
  MultiSelect: {
    summary: '可搜索多选：本地过滤或异步远程搜索、选项上限、芯片移除、键盘导航与大数据量窗口化渲染。',
    variants: [
      { id: 'local', label: '本地搜索多选' },
      { id: 'async', label: '异步远程搜索' },
    ],
    render: variant => <MultiSelectDemo variant={variant} />,
    code: () => `<MultiSelect
  options={regions}
  value={selected}
  onValueChange={setSelected}
  placeholder="选择部署地区"
  maxSelected={3}
  aria-label="部署地区"
/>`,
  },
  DateRangePicker: {
    summary: '自绘可访问日期范围日历：键盘网格导航、禁用日期、月份切换、悬停预览区间与清除。',
    variants: [
      { id: 'basic', label: '日期范围' },
      { id: 'disabled', label: '禁用周末' },
    ],
    render: variant => <DateRangePickerDemo variant={variant} />,
    code: () => `<DateRangePicker
  value={range}
  onValueChange={setRange}
  min="2026-01-01"
  max="2027-12-31"
  locale="zh-CN"
  aria-label="上线窗口"
/>`,
  },
  Dropzone: {
    summary: '拖拽/粘贴/点击上传：类型与大小校验、并发上传、进度、取消、失败重试与图片预览。',
    variants: [
      { id: 'single', label: '单文件上传' },
      { id: 'multi', label: '多文件并发与重试' },
    ],
    render: variant => <DropzoneDemo variant={variant} />,
    code: () => `<Dropzone
  label="上传项目附件"
  hint="支持拖拽、粘贴或点击选择"
  maxSize={2 * 1024 * 1024}
  maxConcurrent={3}
  onUpload={async (file, { onProgress, signal }) => {
    await uploadFile(file, { onProgress, signal })
  }}
/>`,
  },
  MaskedInput: {
    summary: '格式掩码输入：支持数字（9）、字母（a）与字母数字（*）占位符，实时格式化并返回原始值。',
    variants: [
      { id: 'phone', label: '手机号掩码' },
      { id: 'expiry', label: '有效期掩码' },
    ],
    render: variant => <MaskedInputDemo variant={variant} />,
    code: variant =>
      variant === 'expiry'
        ? `<MaskedInput mask="99/99" placeholder="MM/YY" aria-label="有效期" />`
        : `<MaskedInput mask="999-9999-9999" placeholder="138-0000-0000" aria-label="手机号" />`,
  },
  SegmentedControl: {
    summary: '分段切换控件：基于 radiogroup 语义与方向键漫游焦点，支持尺寸、图标与等宽分布。',
    variants: [
      { id: 'default', label: '默认切换' },
      { id: 'full', label: '等宽紧凑' },
    ],
    render: variant => <SegmentedControlDemo variant={variant} />,
    code: () => `<SegmentedControl
  aria-label="视图模式"
  defaultValue="list"
  options={[
    { value: 'list', label: '列表' },
    { value: 'grid', label: '网格' },
    { value: 'board', label: '看板' },
  ]}
/>`,
  },
  TagsInput: {
    summary: '多标签输入：支持回车/逗号添加、退格删除、批量粘贴、数量上限与中文输入法保护。',
    variants: [
      { id: 'default', label: '自由输入与粘贴' },
      { id: 'limited', label: '上限 4 项' },
    ],
    render: variant => <TagsInputDemo variant={variant} />,
    code: () => `<TagsInput
  defaultValue={['React', 'TypeScript']}
  maxTags={5}
  placeholder="输入标签后按回车…"
  aria-label="技术标签"
/>`,
  },
  Accordion: {
    summary: '手风琴折叠面板：支持单选/多选展开、可全部收起与 WAI-ARIA 键盘导航。',
    variants: [
      { id: 'single', label: '单选展开' },
      { id: 'multiple', label: '多选展开' },
    ],
    render: variant => <AccordionDemo variant={variant} />,
    code: () => `<Accordion.Root type="single" defaultValue="item-1" collapsible>
  <Accordion.Item value="item-1">
    <Accordion.Trigger>表单字段合同</Accordion.Trigger>
    <Accordion.Content>统一 value/onValueChange、invalid 与 aria-describedby。</Accordion.Content>
  </Accordion.Item>
  <Accordion.Item value="item-2">
    <Accordion.Trigger>无障碍键盘支持</Accordion.Trigger>
    <Accordion.Content>支持上下方向键、Home/End 与 Enter/Space 切换。</Accordion.Content>
  </Accordion.Item>
</Accordion.Root>`,
  },
  Collapsible: {
    summary: '轻量折叠容器：受控或非受控展开收起，支持 asChild 触发器组合。',
    variants: [
      { id: 'default', label: '默认按钮触发' },
      { id: 'asChild', label: 'asChild 组合' },
    ],
    render: variant => <CollapsibleDemo variant={variant} />,
    code: () => `<Collapsible.Root defaultOpen>
  <Collapsible.Trigger>展开高级参数</Collapsible.Trigger>
  <Collapsible.Content>可按需展开的补充配置或诊断日志。</Collapsible.Content>
</Collapsible.Root>`,
  },
  SearchInput: {
    summary: '搜索输入框：内置搜索图标、加载态、一键清空、Enter 提交与 Escape 清空，支持中文输入法保护。',
    variants: [
      { id: 'default', label: '标准搜索' },
      { id: 'loading', label: '加载中' },
    ],
    render: variant => <SearchInputDemo variant={variant} />,
    code: () => `<SearchInput placeholder="搜索组件或命令…" onSearch={q => console.log(q)} />`,
  },
  PasswordInput: {
    summary: '密码输入框：支持显隐切换按钮、国际化无障碍标签与表单校验状态。',
    variants: [
      { id: 'default', label: '默认隐藏' },
      { id: 'visible', label: '初始明文' },
    ],
    render: variant => <PasswordInputDemo variant={variant} />,
    code: () => `<PasswordInput placeholder="输入访问密钥" aria-label="访问密钥" />`,
  },
  InputGroup: {
    summary: '组合输入框：无缝拼接前缀、后缀与主输入控件，共享聚焦环与错误边框。',
    variants: [
      { id: 'url', label: '域名拼接' },
      { id: 'unit', label: '金额与单位' },
    ],
    render: variant => <InputGroupDemo variant={variant} />,
    code: () => `<InputGroup.Root>
  <InputGroup.Addon>https://</InputGroup.Addon>
  <InputGroup.Control><Input placeholder="docs.example.com" aria-label="域名" /></InputGroup.Control>
  <InputGroup.Addon>.dev</InputGroup.Addon>
</InputGroup.Root>`,
  },
  BottomSheet: {
    summary: '移动端底部面板：支持拖拽条、多档高度停靠、遮罩/Escape 关闭、安全区适配与焦点返回。',
    variants: [
      { id: 'auto', label: '自适应高度' },
      { id: 'half', label: '半屏停靠' },
    ],
    render: variant => <BottomSheetDemo variant={variant} />,
    code: () => `<BottomSheet open={open} onOpenChange={setOpen} title="筛选条件" snap="half">
  <p>移动端自适应底部操作面板。</p>
</BottomSheet>`,
  },
  Banner: {
    summary: '页面级通知横幅：支持多语义色调、吸顶、操作按钮与国际化关闭按钮。',
    variants: [
      { id: 'info', label: '版本提示' },
      { id: 'warning', label: '风险警告' },
    ],
    render: variant => (
      <Banner
        tone={variant === 'warning' ? 'warning' : 'info'}
        title={variant === 'warning' ? '配额即将耗尽' : '新版本工作台已就绪'}
        dismissible
        action={<Button size="xs" variant="secondary">查看详情</Button>}
      >
        {variant === 'warning'
          ? '当前工作区本月 Token 额度已使用 92%，建议提前调整限额。'
          : '支持 RTL 自动切换、Touch 触控预设与只读 MCP 组件检索。'}
      </Banner>
    ),
    code: () => `<Banner tone="info" title="新版本已就绪" dismissible action={<Button size="xs">查看</Button>}>
  支持 RTL 自动切换与 MCP 组件检索。
</Banner>`,
  },
  KeyValue: {
    summary: '结构化键值对元数据面板：支持多列布局、等宽数值对齐与一键复制。',
    variants: [
      { id: 'horizontal', label: '水平卡片' },
      { id: 'vertical', label: '双列纵向' },
    ],
    render: variant => (
      <div style={{ maxWidth: 460 }}>
        <KeyValue
          bordered
          layout={variant === 'vertical' ? 'vertical' : 'horizontal'}
          columns={variant === 'vertical' ? 2 : 1}
          items={[
            { key: 'version', label: '当前版本', value: 'v0.0.0-preview', mono: true },
            { key: 'commit', label: '构建提交', value: '3685d35', mono: true, copyText: '3685d35' },
            { key: 'components', label: '组件数量', value: '154 项' },
            { key: 'a11y', label: '对比度校验', value: '22 / 22 AA' },
          ]}
        />
      </div>
    ),
    code: () => `<KeyValue
  bordered
  items={[
    { key: 'commit', label: '提交', value: '3685d35', mono: true, copyText: '3685d35' },
    { key: 'status', label: '状态', value: '已验证' },
  ]}
/>`,
  },
  DiffViewer: {
    summary: '代码与配置差异对比视图：支持原文本或预计算差异、行号、上下文筛选与变更定位。',
    variants: [
      { id: 'code', label: '代码变更' },
      { id: 'json', label: '配置对比' },
      { id: 'precomputed', label: '预计算差异' },
      { id: 'precomputed-split', label: '预计算并排' },
    ],
    render: variant => variant.startsWith('precomputed') ? (
      <div style={{ width: '100%', minWidth: 0, maxWidth: 680 }}>
        <DiffViewer fileName="config.json" navigation pageSize={3} lines={reviewDiffLines} view={variant === 'precomputed-split' ? 'split' : 'unified'} />
      </div>
    ) : (
      <div style={{ maxWidth: 520 }}>
        <DiffViewer
          fileName={variant === 'json' ? 'theme.tokens.json' : 'overlay-stack.ts'}
          before={
            variant === 'json'
              ? '{\n  "preset": "clean",\n  "locale": "zh-CN"\n}'
              : 'const overlayStack = []\nexport function pushOverlay(id: string) {\n  overlayStack.push(id)\n}'
          }
          after={
            variant === 'json'
              ? '{\n  "preset": "touch",\n  "locale": "ar-SA",\n  "dir": "rtl"\n}'
              : 'export function createOverlayManager() {\n  const overlayStack: string[] = []\n  return { pushOverlay: (id: string) => overlayStack.push(id) }\n}'
          }
        />
      </div>
    ),
    code: variant => variant.startsWith('precomputed') ? `<DiffViewer
  fileName="config.json"
  lines={[
    { type: 'remove', oldLine: 10, text: 'const value = 1\\r\\n' },
    { type: 'add', newLine: 10, text: 'const value = 2\\n' },
  ]}
  navigation
  pageSize={3}
  view="${variant === 'precomputed-split' ? 'split' : 'unified'}"
/>` : `<DiffViewer fileName="config.json" before={oldText} after={newText} />`,
  },
  StreamingMarkdown: {
    summary: 'AI 流式安全 Markdown 渲染器：纯 React 节点渲染，支持未闭合代码块、列表、引用与安全链接过滤。',
    variants: [
      { id: 'streaming', label: '流式输出中' },
      { id: 'complete', label: '完整输出' },
    ],
    render: variant => <StreamingMarkdownDemo key={variant} variant={variant} />,
    code: () => `<StreamingMarkdown streaming content="## 结果\\n\\n- 支持 **加粗** 与 \`行内代码\`" />`,
  },
  PropertyGrid: {
    summary: '专业工作台属性网格：支持分组、多类型编辑器、多对象混合值标记、属性筛选与单行重置。',
    variants: [
      { id: 'default', label: '图层属性' },
      { id: 'mixed', label: '多选混合值' },
    ],
    render: variant => <PropertyGridDemo variant={variant} />,
    code: () => `<PropertyGrid fields={fields} onFieldChange={(id, v) => update(id, v)} onFieldReset={reset} />`,
  },
  ShortcutRecorder: {
    summary: '快捷键录入控件：捕获组合键、冲突检测提示、Esc 取消与一键清除。',
    variants: [
      { id: 'default', label: '命令快捷键' },
      { id: 'conflict', label: '冲突校验' },
    ],
    render: variant => <ShortcutRecorderDemo variant={variant} />,
    code: () => `<ShortcutRecorder defaultValue="Meta+K" checkConflict={k => k === 'Meta+S' ? '与保存冲突' : null} />`,
  },
  MessageBranch: {
    summary: 'AI 消息分支切换器：在多次重新生成或编辑分支之间平滑切换，展示版本计数。',
    variants: [{ id: 'default', label: '3 个候选版本' }],
    render: () => (
      <div style={{ maxWidth: 460 }}>
        <MessageBranch
          branches={[
            { id: 'v1', label: '简洁版', content: <p style={{ margin: 0 }}>建议先开启服务端分页，再为大表增加列固定与虚拟滚动。</p> },
            { id: 'v2', label: '详细版', content: <p style={{ margin: 0 }}>第一步配置 manualPagination 与 totalCount；第二步按列宽累计固定偏移；第三步结合 ResizeObserver 动态测量行高。</p> },
            { id: 'v3', label: '代码版', content: <code style={{ fontSize: 12 }}>{'<DataTable manualPagination totalCount={1000} />'}</code> },
          ]}
        />
      </div>
    ),
    code: () => `<MessageBranch branches={[{ id: 'v1', content: '版本 1' }, { id: 'v2', content: '版本 2' }]} />`,
  },
  ExecutionPlan: {
    summary: 'AI Agent 执行计划与断点视图：清晰展示步骤状态、耗时、详情与失败单步重试。',
    variants: [
      { id: 'running', label: '执行中' },
      { id: 'failed', label: '含失败重试' },
    ],
    render: variant => <ExecutionPlanDemo variant={variant} />,
    code: () => `<ExecutionPlan title="重构计划" steps={steps} onRetryStep={retry} />`,
  },
}

const STREAMING_MD_FULL =
  '## 诊断结论\n\n已定位到 **2 项** 可优化点：\n- 启用 `isolatedOverlays` 隔离多根节点\n- 使用 `pnpm check:contrast` 守卫对比度\n\n> 所有链接均过滤危险协议，零 `dangerouslySetInnerHTML`。\n\n```ts\nconst manager = createOverlayManager()\n```'

function StreamingMarkdownDemo({ variant }: { variant: string }) {
  const [streaming, setStreaming] = useState(variant === 'streaming')
  const [length, setLength] = useState(variant === 'streaming' ? 12 : STREAMING_MD_FULL.length)

  useEffect(() => {
    if (!streaming) return
    const timer = window.setInterval(() => {
      setLength(prev => {
        if (prev >= STREAMING_MD_FULL.length) {
          setStreaming(false)
          return STREAMING_MD_FULL.length
        }
        return prev + 3
      })
    }, 55)
    return () => window.clearInterval(timer)
  }, [streaming])

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <StreamingMarkdown
        streaming={streaming}
        content={STREAMING_MD_FULL.slice(0, length)}
      />
      <div style={{ display: 'flex', gap: 8 }}>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            if (streaming) {
              setStreaming(false)
            } else {
              setLength(0)
              setStreaming(true)
            }
          }}
        >
          {streaming ? '停止流式' : '重新流式输出'}
        </Button>
      </div>
    </div>
  )
}

function PropertyGridDemo({ variant }: { variant: string }) {
  const [fields, setFields] = useState<PropertyGridField[]>([
    { id: 'name', group: '基础', label: '图层名称', type: 'text', value: '主画布', defaultValue: '主画布' },
    { id: 'opacity', group: '外观', label: '不透明度', type: 'number', value: 100, defaultValue: 100, min: 0, max: 100, unit: '%', mixed: variant === 'mixed' },
    { id: 'accent', group: '外观', label: '强调色', type: 'color', value: '#0b7f63', defaultValue: '#0b7f63' },
    { id: 'visible', group: '状态', label: '可见', type: 'boolean', value: true, defaultValue: true },
  ])
  return (
    <div style={{ maxWidth: 360 }}>
      <PropertyGrid
        fields={fields.map(f => (f.id === 'opacity' ? { ...f, mixed: variant === 'mixed' } : f))}
        onFieldChange={(id, val) => setFields(prev => prev.map(f => (f.id === id ? { ...f, value: val, mixed: false } : f)))}
        onFieldReset={id => setFields(prev => prev.map(f => (f.id === id && f.defaultValue !== undefined ? { ...f, value: f.defaultValue } : f)))}
      />
    </div>
  )
}

function ShortcutRecorderDemo({ variant }: { variant: string }) {
  const [combo, setCombo] = useState('Meta+K')
  return (
    <ShortcutRecorder
      value={combo}
      onValueChange={setCombo}
      checkConflict={
        variant === 'conflict'
          ? k => (k === 'Meta+S' || k === 'Ctrl+S' ? `快捷键 ${k} 已被“保存文档”占用` : null)
          : undefined
      }
    />
  )
}

function ExecutionPlanDemo({ variant }: { variant: string }) {
  const [retried, setRetried] = useState(false)
  return (
    <div style={{ maxWidth: 460 }}>
      <ExecutionPlan
        title="发布前自动检查"
        steps={[
          { id: 's1', title: '校验机器目录与文档链接', status: 'completed', durationMs: 120 },
          { id: 's2', title: '运行 WCAG 2.2 对比度校验', status: 'completed', durationMs: 85 },
          {
            id: 's3',
            title: '执行 Chromium E2E 回归',
            status: variant === 'failed' && !retried ? 'failed' : 'running',
            detail: variant === 'failed' && !retried ? '端口 4173 被占用，可点击重试' : '正在验证 158 项组件…',
          },
          { id: 's4', title: '打包并验证空白消费端', status: 'pending' },
        ]}
        onRetryStep={() => setRetried(true)}
      />
    </div>
  )
}

function SearchInputDemo({ variant }: { variant: string }) {
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  return (
    <div style={{ display: 'grid', gap: 10, maxWidth: 340 }}>
      <SearchInput
        value={query}
        onValueChange={setQuery}
        onSearch={setSubmitted}
        loading={variant === 'loading'}
        placeholder="搜索项目、文档或命令…"
        aria-label="搜索"
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--wii-muted)' }}>
        最近提交：{submitted || '（按 Enter 触发）'}
      </p>
    </div>
  )
}

function PasswordInputDemo({ variant }: { variant: string }) {
  const [val, setVal] = useState('wii-secret-2026')
  return (
    <div style={{ maxWidth: 320 }}>
      <PasswordInput
        key={variant}
        value={val}
        onValueChange={setVal}
        defaultVisible={variant === 'visible'}
        aria-label="访问密钥"
        placeholder="输入访问密钥"
      />
    </div>
  )
}

function InputGroupDemo({ variant }: { variant: string }) {
  return (
    <div style={{ maxWidth: 360 }}>
      {variant === 'unit' ? (
        <InputGroup.Root>
          <InputGroup.Addon>¥</InputGroup.Addon>
          <InputGroup.Control>
            <Input defaultValue="1280" aria-label="金额" />
          </InputGroup.Control>
          <InputGroup.Addon>CNY / 月</InputGroup.Addon>
        </InputGroup.Root>
      ) : (
        <InputGroup.Root>
          <InputGroup.Addon>https://</InputGroup.Addon>
          <InputGroup.Control>
            <Input defaultValue="wii-ui" aria-label="站点名称" />
          </InputGroup.Control>
          <InputGroup.Addon>.dev</InputGroup.Addon>
        </InputGroup.Root>
      )}
    </div>
  )
}

function BottomSheetDemo({ variant }: { variant: string }) {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  return (
    <div>
      <Button size="sm" onClick={() => setOpen(true)}>
        打开底部面板（{variant === 'half' ? '半屏' : '自适应'}）
      </Button>
      <BottomSheet
        open={open}
        onOpenChange={next => setOpen(next)}
        title="移动端快速筛选"
        description="支持安全区适配、焦点陷阱与 Escape 关闭"
        snap={variant === 'half' ? 'half' : 'auto'}
        footer={
          <Button size="sm" variant="primary" onClick={() => setOpen(false)}>
            应用筛选
          </Button>
        }
      >
        <Input aria-label="筛选关键词" placeholder="输入关键词" value={keyword}
          onChange={event => setKeyword(event.target.value)} />
      </BottomSheet>
    </div>
  )
}

function SegmentedControlDemo({ variant }: { variant: string }) {
  const [val, setVal] = useState('list')
  return (
    <div style={{ display: 'grid', gap: 10, maxWidth: 360 }}>
      <SegmentedControl
        aria-label="视图模式"
        value={val}
        onValueChange={setVal}
        size={variant === 'full' ? 'sm' : 'md'}
        fullWidth={variant === 'full'}
        options={[
          { value: 'list', label: '列表' },
          { value: 'grid', label: '网格' },
          { value: 'board', label: '看板' },
        ]}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--wii-muted)' }}>当前视图：{val}</p>
    </div>
  )
}

function TagsInputDemo({ variant }: { variant: string }) {
  const [tags, setTags] = useState(['React', 'TypeScript'])
  return (
    <div style={{ display: 'grid', gap: 10, maxWidth: 380 }}>
      <TagsInput
        value={tags}
        onValueChange={setTags}
        maxTags={variant === 'limited' ? 4 : undefined}
        aria-label="技术标签"
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--wii-muted)' }}>
        已输入 {tags.length} 项{variant === 'limited' ? '（上限 4 项）' : '（支持粘贴逗号分隔文本）'}
      </p>
    </div>
  )
}

function AccordionDemo({ variant }: { variant: string }) {
  return (
    <div style={{ maxWidth: 420 }}>
      <Accordion.Root
        key={variant}
        type={variant === 'multiple' ? 'multiple' : 'single'}
        defaultValue={variant === 'multiple' ? ['item-1', 'item-2'] : 'item-1'}
        collapsible
      >
        <Accordion.Item value="item-1">
          <Accordion.Trigger>表单字段合同</Accordion.Trigger>
          <Accordion.Content>统一 value/onValueChange、invalid、required 与 aria-describedby。</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="item-2">
          <Accordion.Trigger>无障碍键盘支持</Accordion.Trigger>
          <Accordion.Content>支持上下方向键、Home/End 与 Enter/Space 切换展开状态。</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="item-3">
          <Accordion.Trigger>细粒度订阅性能</Accordion.Trigger>
          <Accordion.Content>单字段更新仅重渲染关联订阅者，大型表单无卡顿。</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  )
}

function CollapsibleDemo({ variant }: { variant: string }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ maxWidth: 380 }}>
      <Collapsible.Root open={open} onOpenChange={setOpen}>
        {variant === 'asChild' ? (
          <Collapsible.Trigger asChild>
            <Button size="sm" variant="secondary">
              {open ? '收起高级参数' : '展开高级参数'}
            </Button>
          </Collapsible.Trigger>
        ) : (
          <Collapsible.Trigger>{open ? '收起高级参数' : '展开高级参数'}</Collapsible.Trigger>
        )}
        <Collapsible.Content>
          此处展示可按需折叠的补充配置、请求头或诊断信息，收起时不占用布局高度。
        </Collapsible.Content>
      </Collapsible.Root>
    </div>
  )
}

function MaskedInputDemo({ variant }: { variant: string }) {
  const [masked, setMasked] = useState('')
  const [raw, setRaw] = useState('')
  const isExpiry = variant === 'expiry'
  return (
    <div style={{ display: 'grid', gap: 10, maxWidth: 320 }}>
      <MaskedInput
        key={variant}
        mask={isExpiry ? '99/99' : '999-9999-9999'}
        placeholder={isExpiry ? 'MM/YY' : '138-0000-0000'}
        aria-label={isExpiry ? '有效期' : '手机号'}
        value={masked}
        onValueChange={(nextMasked, nextRaw) => {
          setMasked(nextMasked)
          setRaw(nextRaw)
        }}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--wii-muted)' }}>
        原始值：{raw || '（空）'}
      </p>
    </div>
  )
}
