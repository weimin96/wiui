import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CheckboxGroup,
  DateRangePicker,
  Dropzone,
  Form,
  FormSubmitError,
  Input,
  MultiSelect,
  NumberInput,
  RangeSlider,
  UIProvider,
  type DateRangeValue,
  type FormFieldRenderProps,
  type FormSchema,
  type FormSubmitHelpers,
  type FormValues,
  type MultiSelectOption,
} from '../packages/ui/src/index.js'

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

function fieldInput(field: FormFieldRenderProps) {
  return (
    <Input
      id={field.id}
      name={field.name}
      value={String(field.value ?? '')}
      invalid={field.invalid}
      required={field.required}
      disabled={field.disabled}
      readOnly={field.readOnly}
      aria-describedby={field['aria-describedby']}
      aria-errormessage={field['aria-errormessage']}
      aria-invalid={field['aria-invalid']}
      aria-required={field['aria-required']}
      onChange={event => field.onChange(event.target.value)}
      onBlur={field.onBlur}
    />
  )
}

const schema: FormSchema = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate(values) {
      const record = values as FormValues
      const issues: Array<{ message: string; path: Array<string> }> = []
      if (!String(record.name ?? '').trim()) issues.push({ message: '请输入项目名称', path: ['name'] })
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(record.email ?? ''))) {
        issues.push({ message: '请输入有效的邮箱地址', path: ['email'] })
      }
      return { value: values, issues: issues.length ? issues : undefined }
    },
  },
}

describe('R30 Form kernel v2', () => {
  it('validates against Standard Schema, renders an error summary, focuses the first invalid field and preserves input', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <UIProvider>
        <Form.Root defaultValues={{ name: '', email: 'bad' }} schema={schema} onSubmit={onSubmit}>
          <Form.ErrorSummary />
          <Form.Field name="name" label="项目名称" required hint="请输入名称">
            {fieldInput}
          </Form.Field>
          <Form.Field name="email" label="联系邮箱" required>
            {fieldInput}
          </Form.Field>
          <Form.Submit>保存项目</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: '保存项目' }))
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('请检查以下 2 项')
    expect(summary).toHaveTextContent('项目名称')
    expect(summary).toHaveTextContent('请输入项目名称')
    expect(summary).toHaveTextContent('联系邮箱')
    expect(onSubmit).not.toHaveBeenCalled()

    const nameInput = screen.getByRole('textbox', { name: /项目名称/ })
    const emailInput = screen.getByRole('textbox', { name: /联系邮箱/ })
    await waitFor(() => expect(nameInput).toHaveFocus())
    expect(nameInput).toHaveAttribute('aria-invalid', 'true')
    expect(nameInput).toHaveAttribute('aria-required', 'true')
    expect(nameInput).toHaveAccessibleDescription('请输入项目名称')
    expect(screen.queryByText('请输入名称')).toBeNull()
    expect(emailInput).toHaveValue('bad')

    await user.type(nameInput, '发布工作台')
    await user.clear(emailInput)
    await user.type(emailInput, 'team@example.com')
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(nameInput).not.toHaveAttribute('aria-invalid')
    await user.click(screen.getByRole('button', { name: '保存项目' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: '发布工作台', email: 'team@example.com' })
    expect(typeof onSubmit.mock.calls[0]![1].idempotencyKey).toBe('string')
  })

  it('maps thrown FormSubmitError field errors to fields and reuses idempotency keys until values change', async () => {
    const user = userEvent.setup()
    const keys: string[] = []
    let call = 0
    const onSubmit = vi.fn(async (_values: FormValues, helpers: FormSubmitHelpers) => {
      keys.push(helpers.idempotencyKey)
      call += 1
      if (call === 1) throw new FormSubmitError('保存失败', { fieldErrors: { name: '服务端已存在同名项目' }, formError: '保存失败，请重试。' })
    })
    render(
      <UIProvider>
        <Form.Root defaultValues={{ name: '重复项目' }} onSubmit={onSubmit}>
          <Form.ErrorSummary />
          <Form.Field name="name" label="项目名称" required>
            {fieldInput}
          </Form.Field>
          <Form.Submit>保存项目</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )
    const input = screen.getByRole('textbox', { name: /项目名称/ })
    await user.click(screen.getByRole('button', { name: '保存项目' }))
    await waitFor(() => expect(input).toHaveFocus())
    expect((await screen.findAllByText('服务端已存在同名项目')).length).toBeGreaterThan(0)
    expect(screen.getByRole('alert')).toHaveTextContent('请检查以下 1 项')
    expect(input).toHaveValue('重复项目')

    await user.click(screen.getByRole('button', { name: '保存项目' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    expect(keys[1]).toBe(keys[0])
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())

    await user.clear(input)
    await user.type(input, '新的项目')
    await user.click(screen.getByRole('button', { name: '保存项目' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(3))
    expect(keys[2]).not.toBe(keys[0])
  })

  it('ignores stale async field validation results', async () => {
    const user = userEvent.setup()
    const resolvers: Array<(message: string | undefined) => void> = []
    render(
      <UIProvider>
        <Form.Root defaultValues={{ username: 'taken' }} validateOn="blur">
          <Form.Field
            name="username"
            label="用户名"
            validate={() => new Promise<string | undefined>(resolve => {
              resolvers.push(message => resolve(message))
            })}
          >
            {fieldInput}
          </Form.Field>
        </Form.Root>
      </UIProvider>,
    )
    const input = screen.getByRole('textbox', { name: '用户名' })
    fireEvent.blur(input)
    await waitFor(() => expect(resolvers).toHaveLength(1))
    await user.clear(input)
    await user.type(input, 'free-name')
    fireEvent.blur(input)
    await waitFor(() => expect(resolvers).toHaveLength(2))
    await act(async () => {
      resolvers[1]?.(undefined)
    })
    await act(async () => {
      resolvers[0]?.('用户名已被占用')
    })
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(screen.queryByText('用户名已被占用')).toBeNull()

    fireEvent.blur(input)
    await waitFor(() => expect(resolvers).toHaveLength(3))
    await act(async () => {
      resolvers[2]?.('用户名已被占用')
    })
    expect(await screen.findByText('用户名已被占用')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('restores autosaved drafts and invokes onDraftRestore', async () => {
    const onRestore = vi.fn()
    const first = render(
      <UIProvider>
        <Form.Root defaultValues={{ title: '' }} draft={{ key: 'wii-test-draft', debounceMs: 5 }}>
          <Form.Field name="title" label="草稿标题">{fieldInput}</Form.Field>
        </Form.Root>
      </UIProvider>,
    )
    fireEvent.change(screen.getByRole('textbox', { name: '草稿标题' }), { target: { value: '未完成的方案' } })
    await waitFor(() => expect(window.localStorage.getItem('wii-test-draft')).toContain('未完成的方案'))
    first.unmount()

    render(
      <UIProvider>
        <Form.Root defaultValues={{ title: '' }} draft={{ key: 'wii-test-draft', debounceMs: 5 }} onDraftRestore={onRestore}>
          <Form.Field name="title" label="草稿标题">{fieldInput}</Form.Field>
        </Form.Root>
      </UIProvider>,
    )
    expect(screen.getByRole('textbox', { name: '草稿标题' })).toHaveValue('未完成的方案')
    await waitFor(() => expect(onRestore).toHaveBeenCalledWith({ title: '未完成的方案' }))
  })

  it('supports dynamic FieldArray append, move and remove and submits nested values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <UIProvider>
        <Form.Root defaultValues={{ members: [{ name: '林溪' }] }} onSubmit={onSubmit}>
          <Form.FieldArray name="members">
            {array => (
              <div>
                {array.items.map((_, index) => (
                  <div key={index}>
                    <Form.Field name={`members.${index}.name`} label={`成员 ${index + 1}`} required>
                      {fieldInput}
                    </Form.Field>
                    <button type="button" onClick={() => array.remove(index)}>移除第{index + 1}位</button>
                    <button type="button" disabled={index === array.items.length - 1} onClick={() => array.move(index, index + 1)}>下移第{index + 1}位</button>
                  </div>
                ))}
                <button type="button" onClick={() => array.append({ name: '' })}>添加成员</button>
              </div>
            )}
          </Form.FieldArray>
          <Form.Submit>保存</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )
    expect(screen.getByRole('textbox', { name: /成员 1/ })).toHaveValue('林溪')
    await user.click(screen.getByRole('button', { name: '添加成员' }))
    expect(screen.getByRole('textbox', { name: /成员 1/ })).toHaveValue('林溪')
    await user.type(screen.getByRole('textbox', { name: /成员 2/ }), '周岚')
    await user.click(screen.getByRole('button', { name: '下移第1位' }))
    expect(screen.getByRole('textbox', { name: /成员 1/ })).toHaveValue('周岚')
    expect(screen.getByRole('textbox', { name: /成员 2/ })).toHaveValue('林溪')
    await user.click(screen.getByRole('button', { name: '移除第1位' }))
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    expect(screen.getByRole('textbox', { name: /成员 1/ })).toHaveValue('林溪')
    await user.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ members: [{ name: '林溪' }] })
  })
})

describe('R30 advanced form controls', () => {
  it('NumberInput formats locale values, parses edits, nudges and clamps with keyboard', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <NumberInput defaultValue={1234.5} onValueChange={onValueChange} locale="en-US" precision={2} min={0} max={5000} step={5} aria-label="金额" prefix="¥" />
      </UIProvider>,
    )
    const input = screen.getByRole('spinbutton', { name: '金额' })
    expect(input).toHaveValue('1,234.5')
    expect(input).toHaveAttribute('aria-valuenow', '1234.5')
    await user.click(input)
    await user.clear(input)
    await user.type(input, '2,000.25')
    fireEvent.blur(input)
    expect(onValueChange).toHaveBeenLastCalledWith(2000.25)
    expect(input).toHaveValue('2,000.25')

    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(onValueChange).toHaveBeenLastCalledWith(2005.25)
    fireEvent.keyDown(input, { key: 'End' })
    expect(onValueChange).toHaveBeenLastCalledWith(5000)
    fireEvent.keyDown(input, { key: 'Home' })
    expect(onValueChange).toHaveBeenLastCalledWith(0)
    await user.clear(input)
    fireEvent.blur(input)
    expect(onValueChange).toHaveBeenLastCalledWith(null)

    rerender(
      <UIProvider>
        <NumberInput value={12.345} precision={1} min={0} max={10} invalid disabled onValueChange={onValueChange} locale="en-US" aria-label="金额" />
      </UIProvider>,
    )
    expect(screen.getByRole('spinbutton', { name: '金额' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '增加' })).toBeDisabled()
  })

  it('RangeSlider keeps low <= high and exposes accessible thumb names', () => {
    const onValueChange = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <RangeSlider label="预算" min={0} max={100} step={10} defaultValue={[20, 60]} onValueChange={onValueChange} />
      </UIProvider>,
    )
    const low = screen.getByRole('slider', { name: '预算最小值' })
    const high = screen.getByRole('slider', { name: '预算最大值' })
    expect(low).toHaveValue('20')
    expect(high).toHaveValue('60')
    fireEvent.change(low, { target: { value: '70' } })
    expect(onValueChange).toHaveBeenLastCalledWith([60, 60])
    fireEvent.change(high, { target: { value: '40' } })
    expect(onValueChange).toHaveBeenLastCalledWith([60, 60])
    rerender(
      <UIProvider>
        <RangeSlider label="预算" min={0} max={100} step={10} defaultValue={[20, 60]} invalid disabled onValueChange={onValueChange} />
      </UIProvider>,
    )
    expect(screen.getByRole('group', { name: '预算' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('slider', { name: '预算最小值' })).toBeDisabled()
  })

  it('CheckboxGroup supports select-all, indeterminate and individual toggles', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <UIProvider>
        <CheckboxGroup
          label="通知渠道"
          selectAll
          options={[
            { value: 'email', label: '邮件', description: '发布摘要' },
            { value: 'im', label: '即时消息' },
            { value: 'sms', label: '短信' },
            { value: 'locked', label: '已停用', disabled: true },
          ]}
          defaultValue={['email']}
          onValueChange={onValueChange}
        />
      </UIProvider>,
    )
    const group = screen.getByRole('group', { name: '通知渠道' })
    expect(group).toBeInTheDocument()
    const email = screen.getByRole('checkbox', { name: '邮件' })
    const im = screen.getByRole('checkbox', { name: '即时消息' })
    const all = screen.getByRole('checkbox', { name: '全选' })
    expect(email).toBeChecked()
    expect(im).not.toBeChecked()
    expect(all).toHaveProperty('indeterminate', true)
    await user.click(im)
    expect(onValueChange).toHaveBeenLastCalledWith(['email', 'im'])
    await user.click(all)
    expect(onValueChange).toHaveBeenLastCalledWith(['email', 'im', 'sms'])
    await user.click(all)
    expect(onValueChange).toHaveBeenLastCalledWith([])
    expect(screen.getByRole('checkbox', { name: '已停用' })).toBeDisabled()
  })

  const regions: MultiSelectOption[] = [
    { value: 'cn', label: '中国大陆' },
    { value: 'jp', label: '日本东京' },
    { value: 'sg', label: '新加坡' },
    { value: 'de', label: '德国法兰克福' },
  ]

  it('MultiSelect searches locally, toggles options, removes chips and closes with Escape', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <UIProvider>
        <MultiSelect options={regions} placeholder="选择地区" aria-label="部署地区" maxSelected={2} onValueChange={onValueChange} />
      </UIProvider>,
    )
    const trigger = screen.getByRole('button', { name: '部署地区，已选 0 项' })
    await user.click(trigger)
    const search = await screen.findByRole('combobox', { name: '搜索选项…' })
    await waitFor(() => expect(search).toHaveFocus())
    await user.type(search, '日本')
    await waitFor(() => expect(screen.queryByRole('option', { name: /新加坡/ })).toBeNull())
    const japan = screen.getByRole('option', { name: /日本东京/ })
    await user.click(japan)
    expect(onValueChange).toHaveBeenLastCalledWith(['jp'])
    expect(screen.getByRole('button', { name: '部署地区，已选 1 项' })).toBeInTheDocument()
    await user.clear(search)
    await user.type(search, '德国')
    await user.click(await screen.findByRole('option', { name: /德国法兰克福/ }))
    expect(onValueChange).toHaveBeenLastCalledWith(['jp', 'de'])
    expect(screen.getByRole('option', { name: /德国法兰克福/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: '移除 日本东京' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '移除 日本东京' }))
    expect(onValueChange).toHaveBeenLastCalledWith(['de'])
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    await waitFor(() => expect(trigger).toHaveFocus())
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('button', { name: '清空选择' }))
    expect(onValueChange).toHaveBeenLastCalledWith([])
  })

  it('MultiSelect supports async search and keeps selected labels after the result set changes', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn(async (query: string) => {
      await new Promise(resolve => setTimeout(resolve, 20))
      return query
        ? regions.filter(option => option.label.includes(query))
        : regions
    })
    function Demo() {
      const [value, setValue] = useState<string[]>([])
      return <MultiSelect options={[]} onSearch={onSearch} value={value} onValueChange={setValue} aria-label="部署地区" />
    }
    render(<UIProvider><Demo /></UIProvider>)
    await user.click(screen.getByRole('button', { name: '部署地区，已选 0 项' }))
    const singapore = await screen.findByRole('option', { name: '新加坡' })
    await user.click(singapore)
    expect(screen.getByRole('button', { name: '移除 新加坡' })).toBeInTheDocument()
    const search = screen.getByRole('combobox', { name: '搜索选项…' })
    await user.type(search, '日本')
    await waitFor(() => expect(screen.queryByRole('option', { name: '新加坡' })).toBeNull(), { timeout: 1000 })
    expect(screen.getByRole('option', { name: '日本东京' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '移除 新加坡' })).toBeInTheDocument()
    expect(onSearch).toHaveBeenLastCalledWith('日本')
  })

  it('DateRangePicker selects ranges, navigates days with keyboard, respects disabled dates and clears', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    function Demo() {
      const [value, setValue] = useState<DateRangeValue>({ start: '2026-12-10', end: '2026-12-18' })
      return (
        <DateRangePicker
          value={value}
          onValueChange={next => {
            setValue(next)
            onValueChange(next)
          }}
          min="2026-01-01"
          max="2027-12-31"
          disabledDates={date => date.getDay() === 0}
          locale="zh-CN"
          aria-label="上线窗口"
        />
      )
    }
    render(<UIProvider><Demo /></UIProvider>)
    const trigger = screen.getByRole('button', { name: /上线窗口/ })
    expect(trigger).toHaveTextContent('2026')
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: '选择日期范围' })
    expect(within(dialog).getByRole('gridcell', { name: /2026年12月20日/ })).toBeDisabled()
    const day22 = dialog.querySelector<HTMLButtonElement>('[data-date="2026-12-22"]')!
    await user.click(day22)
    const day24 = dialog.querySelector<HTMLButtonElement>('[data-date="2026-12-24"]')!
    fireEvent.mouseEnter(day22)
    fireEvent.mouseEnter(day24)
    await user.click(day24)
    expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-22', end: '2026-12-24' })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '选择日期范围' })).toBeNull())
    await waitFor(() => expect(trigger).toHaveFocus())

    await user.click(trigger)
    const reopened = await screen.findByRole('dialog', { name: '选择日期范围' })
    const focused = reopened.querySelector<HTMLButtonElement>('[data-date="2026-12-22"]')!
    await waitFor(() => expect(focused).toHaveFocus())
    fireEvent.keyDown(focused, { key: 'ArrowRight' })
    await waitFor(() => expect(reopened.querySelector('[data-date="2026-12-23"]')).toHaveFocus())
    fireEvent.keyDown(reopened.querySelector('[data-date="2026-12-23"]')!, { key: 'PageDown' })
    await waitFor(() => expect(reopened.querySelector('[data-date="2027-01-23"]')).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: '清除日期范围' }))
    expect(onValueChange).toHaveBeenLastCalledWith({ start: null, end: null })
  })

  it('Dropzone validates files, reports progress, retries only failed entries and cancels uploads', async () => {
    const user = userEvent.setup()
    type Pending = { resolve: () => void; reject: (error: Error) => void; onProgress?: (value: number) => void; signal: AbortSignal }
    const calls: Pending[] = []
    const onUpload = vi.fn((_file: File, helpers: { onProgress: (value: number) => void; signal: AbortSignal }) => new Promise<void>((resolve, reject) => {
      calls.push({ resolve, reject, onProgress: helpers.onProgress, signal: helpers.signal })
    }))
    render(
      <UIProvider>
        <Dropzone label="上传附件" accept="image/*,.pdf" maxSize={100} onUpload={onUpload} />
      </UIProvider>,
    )
    const input = screen.getByLabelText('上传附件')
    const small = new File(['a'], 'cover.png', { type: 'image/png' })
    const big = new File(['x'.repeat(200)], 'big.png', { type: 'image/png' })
    const badType = new File(['x'], 'script.exe', { type: 'application/octet-stream' })
    fireEvent.change(input, { target: { files: [small, big, badType] } })
    expect(onUpload).toHaveBeenCalledTimes(1)
    expect(screen.getByText('文件不能超过 100 B')).toBeInTheDocument()
    expect(screen.getByText('文件类型不受支持')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '移除 cover.png' })).toBeInTheDocument()

    await act(async () => {
      calls[0]?.onProgress?.(0.5)
    })
    expect(screen.getByRole('progressbar', { name: 'cover.png 上传进度' })).toHaveAttribute('aria-valuenow', '50')
    await act(async () => {
      calls[0]?.reject(new Error('网络中断'))
    })
    expect(screen.getByText('网络中断')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重试上传 cover.png' }))
    expect(onUpload).toHaveBeenCalledTimes(2)
    await act(async () => {
      calls[1]?.resolve()
    })
    expect(screen.getByText('已上传')).toBeInTheDocument()

    const second = new File(['b'], 'notes.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [second] } })
    expect(onUpload).toHaveBeenCalledTimes(3)
    await user.click(screen.getByRole('button', { name: '取消上传 notes.pdf' }))
    expect(calls[2]?.signal.aborted).toBe(true)
    expect(screen.getByText('已取消')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '移除 notes.pdf' })).toBeInTheDocument()
  })
})
