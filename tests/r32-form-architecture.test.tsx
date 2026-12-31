import { memo } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  ColorPicker,
  createForm,
  DatePicker,
  DateRangePicker,
  Dropzone,
  Form,
  FormSubmitError,
  Input,
  MaskedInput,
  MultiSelect,
  NumberInput,
  RangeSlider,
  TimePicker,
  UIProvider,
  useFormSelector,
  useFormState,
  type FormDraftAdapter,
  type FormValues,
} from '../packages/ui/src/index.js'

describe('R32 Form architecture: fine-grained subscriptions, typed facade, resilience & advanced control depth', () => {
  it('fine-grained subscriptions: editing field_1 in a 200-field form triggers 0 re-renders on unrelated fields', async () => {
    const user = userEvent.setup()
    const renderCounts = new Map<string, number>()

    const TrackedField = memo(function TrackedField({ name, label }: { name: string; label: string }) {
      return (
        <Form.Field name={name} label={label}>
          {field => {
            renderCounts.set(name, (renderCounts.get(name) ?? 0) + 1)
            return (
              <Input
                id={field.id}
                name={field.name}
                value={String(field.value ?? '')}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
              />
            )
          }}
        </Form.Field>
      )
    })

    const count = 200
    const defaults: FormValues = {}
    for (let i = 1; i <= count; i += 1) defaults[`f_${i}`] = ''

    render(
      <UIProvider>
        <Form.Root defaultValues={defaults}>
          {Array.from({ length: count }, (_, idx) => {
            const name = `f_${idx + 1}`
            return <TrackedField key={name} name={name} label={`字段 ${idx + 1}`} />
          })}
        </Form.Root>
      </UIProvider>,
    )

    const beforeUnrelated = renderCounts.get('f_150') ?? 0
    const beforeTarget = renderCounts.get('f_1') ?? 0

    const firstInput = screen.getByRole('textbox', { name: '字段 1' })
    await user.type(firstInput, 'abc')

    expect(renderCounts.get('f_1') ?? 0).toBeGreaterThan(beforeTarget)
    // Unrelated field 150 MUST NOT re-render when typing into field 1!
    expect(renderCounts.get('f_150')).toBe(beforeUnrelated)
  })

  it('createForm<Values>() provides strongly typed fields and useFormSelector subscribes selectively', async () => {
    const user = userEvent.setup()
    type ProjectValues = {
      title: string
      owner: { email: string }
    }
    const ProjectForm = createForm<ProjectValues>()
    const onSubmit = vi.fn()

    function DirtyBadge() {
      const dirty = ProjectForm.useFormSelector(state => state.dirty)
      const isTitleFilled = useFormSelector<boolean, ProjectValues>(state => Boolean(state.values.title))
      return <span data-testid="meta">{dirty ? 'dirty' : 'clean'}:{isTitleFilled ? 'yes' : 'no'}</span>
    }

    render(
      <UIProvider>
        <ProjectForm.Root defaultValues={{ title: '', owner: { email: '' } }} onSubmit={onSubmit}>
          <DirtyBadge />
          <ProjectForm.Field name="title" label="标题" validate={v => (v.trim() ? undefined : '必填')}>
            <ProjectForm.Control><Input /></ProjectForm.Control>
          </ProjectForm.Field>
          <ProjectForm.Field name="owner.email" label="邮箱">
            <ProjectForm.Control><Input /></ProjectForm.Control>
          </ProjectForm.Field>
          <ProjectForm.Submit>保存</ProjectForm.Submit>
        </ProjectForm.Root>
      </UIProvider>,
    )

    expect(screen.getByTestId('meta')).toHaveTextContent('clean:no')
    await user.type(screen.getByRole('textbox', { name: '标题' }), 'Wii')
    await user.type(screen.getByRole('textbox', { name: '邮箱' }), 'a@b.com')
    expect(screen.getByTestId('meta')).toHaveTextContent('dirty:yes')

    await user.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ title: 'Wii', owner: { email: 'a@b.com' } })
  })

  it('FieldArray provides stable field keys and re-indexes field errors when removing or moving rows', async () => {
    const user = userEvent.setup()

    render(
      <UIProvider>
        <Form.Root defaultValues={{ members: [{ name: '' }, { name: '有效成员' }, { name: '' }] }}>
          <Form.FieldArray<{ name: string }> name="members" defaultItem={{ name: '' }}>
            {array => (
              <div>
                {array.fields.map(item => (
                  <div key={item.key} data-testid={`row-${item.index}`}>
                    <Form.Field
                      name={`members.${item.index}.name`}
                      label={`成员 ${item.index + 1}`}
                      validate={v => (String(v ?? '').trim() ? undefined : `缺少第 ${item.index + 1} 项`)}
                    >
                      <Form.Control><Input /></Form.Control>
                    </Form.Field>
                    <button type="button" onClick={() => array.remove(item.index)}>删除-{item.index}</button>
                    {item.index > 0 && (
                      <button type="button" onClick={() => array.move(item.index, item.index - 1)}>上移-{item.index}</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Form.FieldArray>
          <Form.Submit>校验</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )

    // Submit -> index 0 and index 2 are invalid, index 1 is valid
    await user.click(screen.getByRole('button', { name: '校验' }))
    expect(await screen.findByText('缺少第 1 项')).toBeInTheDocument()
    expect(screen.getByText('缺少第 3 项')).toBeInTheDocument()

    // Remove index 0 -> old index 1 ("有效成员") becomes index 0 with NO error, old index 2 error shifts to index 1!
    await user.click(screen.getByRole('button', { name: '删除-0' }))
    expect(screen.queryByText('缺少第 1 项')).toBeNull()
    expect(screen.getByRole('textbox', { name: '成员 1' })).toHaveValue('有效成员')
    expect(screen.getByRole('textbox', { name: '成员 1' })).not.toHaveAttribute('aria-invalid')
    expect(screen.getByRole('textbox', { name: '成员 2' })).toHaveAttribute('aria-invalid', 'true')
  })

  it('supports cancelSubmit, submitTimeoutMs, structured errorActions, async draft adapter and discardDraft', async () => {
    const user = userEvent.setup()
    const storageMap = new Map<string, unknown>([
      ['remote-draft', { version: 1, values: { title: '远端恢复草稿' } }],
    ])
    const adapter: FormDraftAdapter = {
      load: vi.fn(async key => storageMap.get(key)),
      save: vi.fn(async (key, payload) => {
        storageMap.set(key, payload)
      }),
      remove: vi.fn(async key => {
        storageMap.delete(key)
      }),
    }

    const fixAction = vi.fn()
    let mode: 'hang' | 'timeout' | 'conflict' = 'hang'
    const captured: { signal: AbortSignal | null } = { signal: null }

    function Controls() {
      const form = useFormState()
      return (
        <div>
          {form.submitting && (
            <button type="button" onClick={form.cancelSubmit}>取消提交</button>
          )}
          <button type="button" onClick={form.discardDraft}>放弃草稿</button>
          {form.submitError && <span data-testid="submit-err">{form.submitError}</span>}
        </div>
      )
    }

    render(
      <UIProvider>
        <Form.Root
          defaultValues={{ title: '默认标题' }}
          draft={{ key: 'remote-draft', adapter, debounceMs: 5 }}
          submitTimeoutMs={60}
          onSubmit={async (_values, { signal }) => {
            captured.signal = signal
            if (mode === 'hang') {
              await new Promise<void>(() => {})
            }
            if (mode === 'timeout') {
              await new Promise<void>(resolve => setTimeout(resolve, 250))
            }
            if (mode === 'conflict') {
              throw new FormSubmitError('版本冲突', {
                fieldErrors: { title: '服务端版本已更新' },
                errorActions: { title: { label: '采用最新值', onAction: fixAction } },
              })
            }
          }}
        >
          <Form.ErrorSummary />
          <Form.Field name="title" label="标题">
            <Form.Control><Input /></Form.Control>
          </Form.Field>
          <Controls />
          <Form.Submit>保存</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )

    // Async draft loads and restores value
    await waitFor(() => expect(screen.getByRole('textbox', { name: '标题' })).toHaveValue('远端恢复草稿'))

    // Discard draft restores defaultValues and removes draft
    await user.click(screen.getByRole('button', { name: '放弃草稿' }))
    expect(screen.getByRole('textbox', { name: '标题' })).toHaveValue('默认标题')
    expect(adapter.remove).toHaveBeenCalledWith('remote-draft')

    // Cancel hanging submit
    mode = 'hang'
    await user.click(screen.getByRole('button', { name: '保存' }))
    const cancelBtn = await screen.findByRole('button', { name: '取消提交' })
    await user.click(cancelBtn)
    expect(captured.signal?.aborted).toBe(true)
    await waitFor(() => expect(screen.queryByRole('button', { name: '取消提交' })).toBeNull())

    // Timeout aborts submit and shows timeout message
    mode = 'timeout'
    await user.click(screen.getByRole('button', { name: '保存' }))
    expect(await screen.findByTestId('submit-err')).toHaveTextContent('提交超时')

    // Structured error action renders inline recovery button
    mode = 'conflict'
    await user.click(screen.getByRole('button', { name: '保存' }))
    const recoveryButtons = await screen.findAllByRole('button', { name: '采用最新值' })
    expect(recoveryButtons.length).toBeGreaterThan(0)
    await user.click(recoveryButtons[0]!)
    expect(fixAction).toHaveBeenCalledTimes(1)
  })

  it('advanced controls: NumberInput wheel protection + currency, RangeSlider marks, MultiSelect groups/creatable/loadMore, DateRangePicker presets, Dropzone concurrency + Form.Control, MaskedInput', async () => {
    const user = userEvent.setup()

    // 1. NumberInput wheel protection & currency format
    const onNum = vi.fn()
    render(
      <UIProvider>
        <NumberInput defaultValue={1200} formatStyle="currency" currency="USD" locale="en-US" aria-label="价格" onValueChange={onNum} />
        <RangeSlider label="区间" min={0} max={100} defaultValue={[10, 80]} marks={[{ value: 0, label: '0%' }, { value: 100, label: '100%' }]} />
      </UIProvider>,
    )
    const price = screen.getByRole('spinbutton', { name: '价格' })
    expect(price).toHaveValue('$1,200.00')
    price.focus()
    expect(price).toHaveFocus()
    fireEvent.wheel(price, { deltaY: -100 })
    expect(price).not.toHaveFocus()
    expect(screen.getByText('0%')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()

    // 2. MultiSelect groups + creatable + loadMore
    const onCreate = vi.fn()
    const onLoadMore = vi.fn()
    const onMultiChange = vi.fn()
    render(
      <UIProvider>
        <MultiSelect
          aria-label="标签"
          options={[
            { value: 'fe', label: '前端', group: '研发' },
            { value: 'be', label: '后端', group: '研发' },
          ]}
          creatable
          onCreateOption={onCreate}
          hasMore
          onLoadMore={onLoadMore}
          onValueChange={onMultiChange}
        />
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: '标签，已选 0 项' }))
    expect(screen.getByText('研发')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '加载更多' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
    const search = screen.getByRole('combobox', { name: '搜索选项…' })
    await user.type(search, '设计系统')
    await user.click(await screen.findByRole('button', { name: '+ 创建「设计系统」' }))
    expect(onCreate).toHaveBeenCalledWith('设计系统')
    expect(onMultiChange).toHaveBeenLastCalledWith(['设计系统'])

    // 3. DateRangePicker presets
    const onRange = vi.fn()
    render(
      <UIProvider>
        <DateRangePicker
          aria-label="排期"
          presets={[{ label: '本周', value: { start: '2026-12-28', end: '2027-01-03' } }]}
          onValueChange={onRange}
        />
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: /排期/ }))
    await user.click(await screen.findByRole('button', { name: '本周' }))
    expect(onRange).toHaveBeenLastCalledWith({ start: '2026-12-28', end: '2027-01-03' })

    // 4. Dropzone maxConcurrent queue + Form.Control integration
    const resolvers: Array<() => void> = []
    const onUpload = vi.fn(() => new Promise<void>(resolve => { resolvers.push(resolve) }))
    const onFormSubmit = vi.fn()
    render(
      <UIProvider>
        <Form.Root defaultValues={{ attachments: [] }} onSubmit={onFormSubmit}>
          <Form.Field name="attachments" label="附件">
            <Form.Control>
              <Dropzone maxConcurrent={2} onUpload={onUpload} label="选择附件" />
            </Form.Control>
          </Form.Field>
          <Form.Submit>提交附件</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )
    const fileInput = screen.getByLabelText('选择附件')
    const f1 = new File(['1'], 'a.txt', { type: 'text/plain' })
    const f2 = new File(['2'], 'b.txt', { type: 'text/plain' })
    const f3 = new File(['3'], 'c.txt', { type: 'text/plain' })
    fireEvent.change(fileInput, { target: { files: [f1, f2, f3] } })
    // Only 2 concurrent uploads start immediately; 3rd waits in queue!
    expect(onUpload).toHaveBeenCalledTimes(2)
    expect(screen.getByText('排队中')).toBeInTheDocument()
    await act(async () => { resolvers[0]?.() })
    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(3))
    await act(async () => { resolvers[1]?.(); resolvers[2]?.() })
    await user.click(screen.getByRole('button', { name: '提交附件' }))
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1))
    expect((onFormSubmit.mock.calls[0]![0] as { attachments: File[] }).attachments).toHaveLength(3)

    // 5. MaskedInput
    const onMask = vi.fn()
    render(
      <UIProvider>
        <MaskedInput mask="999-9999-9999" aria-label="手机号" onValueChange={onMask} />
      </UIProvider>,
    )
    const phone = screen.getByRole('textbox', { name: '手机号' })
    await user.type(phone, '13812345678')
    expect(phone).toHaveValue('138-1234-5678')
    expect(onMask).toHaveBeenLastCalledWith('138-1234-5678', '13812345678')
  })

  it('upgraded custom DatePicker, TimePicker, and ColorPicker support rich panels, modes, presets, 12h/seconds, HSV, alpha and popover', async () => {
    const user = userEvent.setup()

    // DatePicker: popover calendar, presets, month/year/datetime modes
    const onDate = vi.fn()
    const onMonth = vi.fn()
    const onDateTime = vi.fn()
    render(
      <UIProvider>
        <DatePicker
          label="发布日"
          defaultValue="2026-12-10"
          presets={[{ label: '元旦', value: '2027-01-01' }]}
          onValueChange={onDate}
        />
        <DatePicker label="账单月" picker="month" defaultValue="2026-06" onValueChange={onMonth} />
        <DatePicker label="定时发布" picker="datetime" defaultValue="2026-12-10T09:00" onValueChange={onDateTime} />
      </UIProvider>,
    )
    await user.click(screen.getByLabelText('发布日'))
    expect(await screen.findByRole('dialog', { name: '选择日期' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '元旦' }))
    expect(onDate).toHaveBeenLastCalledWith('2027-01-01')

    await user.click(screen.getByLabelText('账单月'))
    await user.click(await screen.findByRole('button', { name: '10月' }))
    expect(onMonth).toHaveBeenLastCalledWith('2026-10')

    await user.click(screen.getByLabelText('定时发布'))
    const hourSelect = await screen.findByLabelText('选择小时')
    await user.selectOptions(hourSelect, '15')
    expect(onDateTime).toHaveBeenLastCalledWith('2026-12-10T15:00')

    // TimePicker: multi-column popover, seconds, 12h AM/PM & presets
    const onTime = vi.fn()
    render(
      <UIProvider>
        <TimePicker
          label="会议时间"
          showSeconds
          use12Hours
          defaultValue="09:15:00"
          presets={[{ label: '午后', value: '14:00:00' }]}
          onValueChange={onTime}
        />
      </UIProvider>,
    )
    await user.click(screen.getByLabelText('会议时间'))
    expect(await screen.findByRole('dialog', { name: '选择时间' })).toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'PM' }))
    expect(onTime).toHaveBeenLastCalledWith('21:15:00')
    await user.click(screen.getByRole('button', { name: '午后' }))
    expect(onTime).toHaveBeenLastCalledWith('14:00:00')

    // ColorPicker: HSV keyboard, RGB/HSL format switch, alpha & popover mode
    const onColor = vi.fn()
    render(
      <UIProvider>
        <ColorPicker aria-label="品牌色" triggerMode="popover" showAlpha defaultValue="#1d4ed8" onValueChange={onColor} />
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: /品牌色，当前 #1d4ed8/ }))
    expect(await screen.findByRole('dialog', { name: '品牌色' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'RGB' }))
    expect(screen.getByTestId('color-formatted-value')).toHaveTextContent('rgb(29, 78, 216)')
    const alphaSlider = screen.getByRole('slider', { name: '品牌色透明度' })
    fireEvent.change(alphaSlider, { target: { value: '50' } })
    expect(onColor).toHaveBeenLastCalledWith('#1d4ed880')
  })
})
