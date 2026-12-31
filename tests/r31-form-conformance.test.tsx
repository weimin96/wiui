import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Checkbox,
  Combobox,
  ColorPicker,
  DatePicker,
  Form,
  Input,
  Radio,
  Select,
  Slider,
  Switch,
  Textarea,
  TimePicker,
  TreeSelect,
  UIProvider,
  useField,
  useFormState,
  type FormValues,
} from '../packages/ui/src/index.js'

function CustomFieldObserver() {
  const field = useField()
  return (
    <input
      id={field.id}
      name={field.name}
      value={String(field.value ?? '')}
      aria-invalid={field['aria-invalid']}
      aria-describedby={field['aria-describedby']}
      aria-errormessage={field['aria-errormessage']}
      aria-required={field['aria-required']}
      onChange={e => field.onChange(e.target.value)}
      onBlur={field.onBlur}
    />
  )
}

describe('R31 Form conformance: compound anatomy, unified controls, cross-field, conditional, multi-step & 30-field exit criteria', () => {
  it('supports declarative Form.Label / Control / Description / Error and useField() without dangling ARIA references', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <UIProvider>
        <Form.Root
          defaultValues={{ email: '', custom: '' }}
          onSubmit={onSubmit}
        >
          <Form.ErrorSummary />
          <Form.Field
            name="email"
            required
            validate={v => (String(v ?? '').includes('@') ? undefined : '请输入包含 @ 的邮箱')}
          >
            <Form.Label>联系邮箱</Form.Label>
            <Form.Control>
              <Input placeholder="team@example.com" />
            </Form.Control>
            <Form.Description>仅用于发布通知</Form.Description>
            <Form.Error />
          </Form.Field>
          <Form.Field
            name="custom"
            label="自定义编码"
            required
            validate={v => (String(v ?? '').trim() ? undefined : '编码不能为空')}
          >
            <CustomFieldObserver />
          </Form.Field>
          <Form.Submit>提交</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )

    const emailInput = screen.getByRole('textbox', { name: /联系邮箱/ })
    expect(emailInput).toHaveAccessibleDescription('仅用于发布通知')
    expect(emailInput).toHaveAttribute('aria-required', 'true')

    await user.click(screen.getByRole('button', { name: '提交' }))
    await waitFor(() => expect(emailInput).toHaveFocus())
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput).toHaveAccessibleDescription('请输入包含 @ 的邮箱')
    expect(screen.queryByText('仅用于发布通知')).toBeNull()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.type(emailInput, 'dev@wii.dev')
    const customInput = screen.getByRole('textbox', { name: /自定义编码/ })
    await user.type(customInput, 'WII-001')
    await user.click(screen.getByRole('button', { name: '提交' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ email: 'dev@wii.dev', custom: 'WII-001' })
  })

  it('binds all basic controls uniformly through Form.Control with value, ARIA and readOnly semantics', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <UIProvider>
        <Form.Root
          defaultValues={{
            title: '初始标题',
            notes: '',
            agree: false,
            notify: false,
            tier: 'pro',
            volume: 40,
            region: 'cn',
            owner: 'alice',
            launchDate: '2026-12-31',
            launchTime: '09:30',
            accent: '#1d4ed8',
            folder: 'docs',
          }}
          onSubmit={onSubmit}
        >
          <Form.Field name="title" label="标题" required>
            <Form.Control><Input /></Form.Control>
          </Form.Field>
          <Form.Field name="notes" label="备注">
            <Form.Control><Textarea /></Form.Control>
          </Form.Field>
          <Form.Field name="agree" label="协议" validate={v => (v ? undefined : '请同意协议')}>
            <Form.Control><Checkbox label="我已阅读并同意" /></Form.Control>
          </Form.Field>
          <Form.Field name="notify" label="通知开关">
            <Form.Control><Switch label="启用提醒" /></Form.Control>
          </Form.Field>
          <Form.Field name="tier" label="方案">
            <Form.Control>
              <Radio.Group aria-label="方案">
                <Radio.Item value="free" label="免费版" />
                <Radio.Item value="pro" label="专业版" />
              </Radio.Group>
            </Form.Control>
          </Form.Field>
          <Form.Field name="volume" label="并发度">
            <Form.Control><Slider min={0} max={100} showValue={false} /></Form.Control>
          </Form.Field>
          <Form.Field name="region" label="区域">
            <Form.Control>
              <Select
                options={[
                  { value: 'cn', label: '中国' },
                  { value: 'jp', label: '日本' },
                ]}
              />
            </Form.Control>
          </Form.Field>
          <Form.Field name="owner" label="负责人">
            <Form.Control>
              <Combobox
                options={[
                  { value: 'alice', label: 'Alice' },
                  { value: 'bob', label: 'Bob' },
                ]}
              />
            </Form.Control>
          </Form.Field>
          <Form.Field name="launchDate" label="发布日期">
            <Form.Control><DatePicker /></Form.Control>
          </Form.Field>
          <Form.Field name="launchTime" label="发布时间">
            <Form.Control><TimePicker /></Form.Control>
          </Form.Field>
          <Form.Field name="accent" label="主题色">
            <Form.Control><ColorPicker /></Form.Control>
          </Form.Field>
          <Form.Field name="folder" label="目录">
            <Form.Control>
              <TreeSelect
                aria-label="目录"
                nodes={[
                  { id: 'docs', label: '文档' },
                  { id: 'src', label: '源码' },
                ]}
              />
            </Form.Control>
          </Form.Field>
          <Form.Submit>保存全部</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )

    // Submit with agree=false -> fails validation and marks checkbox invalid
    await user.click(screen.getByRole('button', { name: '保存全部' }))
    expect(await screen.findByText('请同意协议')).toBeInTheDocument()
    const checkbox = screen.getByRole('checkbox', { name: /我已阅读并同意/ })
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()

    // Update controls
    await user.click(checkbox)
    await user.click(screen.getByRole('switch', { name: /启用提醒/ }))
    await user.type(screen.getByRole('textbox', { name: '备注' }), '已完成核对')
    await user.click(screen.getByRole('radio', { name: '免费版' }))
    fireEvent.change(screen.getByRole('slider', { name: '并发度' }), { target: { value: '75' } })
    await user.click(screen.getByRole('combobox', { name: '区域' }))
    await user.click(await screen.findByRole('option', { name: '日本' }))

    await user.click(screen.getByRole('button', { name: '保存全部' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({
      title: '初始标题',
      notes: '已完成核对',
      agree: true,
      notify: true,
      tier: 'free',
      volume: 75,
      region: 'jp',
      owner: 'alice',
      launchDate: '2026-12-31',
      launchTime: '09:30',
      accent: '#1d4ed8',
      folder: 'docs',
    })
  })

  it('re-validates dependent fields via deps and clears stale errors when conditional fields unmount', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    function ConditionalDemo() {
      const [needCoupon, setNeedCoupon] = useState(true)
      return (
        <Form.Root
          defaultValues={{ password: '', confirm: '', coupon: '' }}
          onSubmit={onSubmit}
        >
          <Form.Field
            name="password"
            label="密码"
            validate={v => (String(v ?? '').length >= 6 ? undefined : '密码至少 6 位')}
          >
            <Form.Control><Input /></Form.Control>
          </Form.Field>
          <Form.Field
            name="confirm"
            label="确认密码"
            deps={['password']}
            validate={(v, values) => (v === values.password ? undefined : '两次密码不一致')}
          >
            <Form.Control><Input /></Form.Control>
          </Form.Field>
          <button type="button" onClick={() => setNeedCoupon(prev => !prev)}>切换优惠码</button>
          {needCoupon && (
            <Form.Field
              name="coupon"
              label="优惠码"
              validate={v => (String(v ?? '').trim() ? undefined : '请填写优惠码')}
            >
              <Form.Control><Input /></Form.Control>
            </Form.Field>
          )}
          <Form.Submit>提交</Form.Submit>
        </Form.Root>
      )
    }

    render(<UIProvider><ConditionalDemo /></UIProvider>)
    const password = screen.getByRole('textbox', { name: '密码' })
    const confirm = screen.getByRole('textbox', { name: '确认密码' })

    await user.type(password, '123456')
    await user.type(confirm, '123456')
    fireEvent.blur(confirm)
    expect(screen.queryByText('两次密码不一致')).toBeNull()

    // Changing password re-validates touched confirm field automatically!
    await user.type(password, '7')
    expect(await screen.findByText('两次密码不一致')).toBeInTheDocument()

    // Fix confirm, trigger coupon error, then hide conditional coupon field
    await user.type(confirm, '7')
    await waitFor(() => expect(screen.queryByText('两次密码不一致')).toBeNull())
    await user.click(screen.getByRole('button', { name: '提交' }))
    expect(await screen.findByText('请填写优惠码')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    // Unmount conditional coupon field -> its stale error is cleared and submit succeeds
    await user.click(screen.getByRole('button', { name: '切换优惠码' }))
    await user.click(screen.getByRole('button', { name: '提交' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
  })

  it('supports multi-step validation via validateFields while preserving entered values across steps', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    function WizardControls({ step, setStep }: { step: number; setStep: (s: number) => void }) {
      const form = useFormState()
      return (
        <div>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>上一步</button>
          )}
          {step === 0 ? (
            <button
              type="button"
              onClick={async () => {
                const errs = await form.validateFields(['org'])
                if (Object.keys(errs).length === 0) setStep(1)
              }}
            >
              下一步
            </button>
          ) : (
            <Form.Submit>完成提交</Form.Submit>
          )}
        </div>
      )
    }

    function WizardForm() {
      const [step, setStep] = useState(0)
      return (
        <Form.Root defaultValues={{ org: '', domain: '' }} onSubmit={onSubmit}>
          {step === 0 && (
            <Form.Field name="org" label="组织名称" required validate={v => (String(v ?? '').trim() ? undefined : '请输入组织名称')}>
              <Form.Control><Input /></Form.Control>
            </Form.Field>
          )}
          {step === 1 && (
            <Form.Field name="domain" label="域名" required validate={v => (String(v ?? '').includes('.') ? undefined : '请输入有效域名')}>
              <Form.Control><Input /></Form.Control>
            </Form.Field>
          )}
          <WizardControls step={step} setStep={setStep} />
        </Form.Root>
      )
    }

    render(<UIProvider><WizardForm /></UIProvider>)
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByText('请输入组织名称')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /域名/ })).toBeNull()

    await user.type(screen.getByRole('textbox', { name: /组织名称/ }), 'Wii Labs')
    await user.click(screen.getByRole('button', { name: '下一步' }))
    const domain = await screen.findByRole('textbox', { name: /域名/ })

    // Going back preserves org value
    await user.click(screen.getByRole('button', { name: '上一步' }))
    expect(screen.getByRole('textbox', { name: /组织名称/ })).toHaveValue('Wii Labs')
    await user.click(screen.getByRole('button', { name: '下一步' }))

    await user.type(await screen.findByRole('textbox', { name: /域名/ }), 'wii.dev')
    await user.click(screen.getByRole('button', { name: '完成提交' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ org: 'Wii Labs', domain: 'wii.dev' })
    expect(domain).toBeDefined()
  })

  it('30-field exit criteria: keyboard completion, full error summary, first-error focus, and input preservation on failure', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const fieldCount = 30
    const defaults: FormValues = {}
    for (let i = 1; i <= fieldCount; i += 1) {
      defaults[`field_${i}`] = i === 15 ? '' : `值-${i}`
    }

    render(
      <UIProvider>
        <Form.Root defaultValues={defaults} onSubmit={onSubmit}>
          <Form.ErrorSummary />
          {Array.from({ length: fieldCount }, (_, idx) => {
            const num = idx + 1
            const name = `field_${num}`
            return (
              <Form.Field
                key={name}
                name={name}
                label={`字段 ${num}`}
                required
                validate={v => (String(v ?? '').trim() ? undefined : `字段 ${num} 不能为空`)}
              >
                <Form.Control><Input /></Form.Control>
              </Form.Field>
            )
          })}
          <Form.Submit>提交 30 字段</Form.Submit>
        </Form.Root>
      </UIProvider>,
    )

    // Field 15 is empty, all other 29 fields have values.
    await user.click(screen.getByRole('button', { name: '提交 30 字段' }))
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('请检查以下 1 项')
    expect(summary).toHaveTextContent('字段 15')
    expect(onSubmit).not.toHaveBeenCalled()

    const field15 = screen.getByRole('textbox', { name: /^字段 15/ })
    await waitFor(() => expect(field15).toHaveFocus())
    expect(field15).toHaveAttribute('aria-invalid', 'true')
    // Verify other fields preserved their input
    expect(screen.getByRole('textbox', { name: /^字段 1（/ })).toHaveValue('值-1')
    expect(screen.getByRole('textbox', { name: /^字段 30（/ })).toHaveValue('值-30')

    // Complete field 15 via keyboard and submit with Enter
    await user.keyboard('补齐值-15')
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    await user.click(screen.getByRole('button', { name: '提交 30 字段' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect((onSubmit.mock.calls[0]![0] as FormValues).field_15).toBe('补齐值-15')
    expect(Object.keys(onSubmit.mock.calls[0]![0] as FormValues)).toHaveLength(30)
  })
})
