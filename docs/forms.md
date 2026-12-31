# 表单体系

表单层由字段内核、强语义控件与提交恢复能力组成。既有 `Form.Root / Field / Submit` 用法继续可用；新代码通过 `name` 绑定字段并获取完整字段状态。

## 字段内核

```tsx
<Form.Root
  defaultValues={{ email: '', members: [{ name: '' }] }}
  schema={schema}
  validateOn="blur"
  reValidateOn="change"
  draft={{ key: 'settings-draft', debounceMs: 400 }}
  guardUnsavedChanges
  onSubmit={async (values, { idempotencyKey, signal }) => {
    await save(values, { idempotencyKey, signal })
  }}
>
  <Form.ErrorSummary />
  <Form.Field
    name="email"
    required
    validate={value => (String(value).endsWith('.invalid') ? '邮箱域名不可用' : undefined)}
  >
    <Form.Label>联系邮箱</Form.Label>
    <Form.Control>
      <Input placeholder="team@example.com" />
    </Form.Control>
    <Form.Description>用于接收通知</Form.Description>
    <Form.Error />
  </Form.Field>
  <Form.Field
    name="confirmEmail"
    label="确认邮箱"
    deps={['email']}
    validate={(value, values) => (value === values.email ? undefined : '两次邮箱不一致')}
  >
    <Form.Control>
      <Input placeholder="再次输入邮箱" />
    </Form.Control>
  </Form.Field>
  <Form.FieldArray name="members" defaultItem={{ name: '' }}>
    {array => array.items.map((_, index) => (
      <Form.Field key={index} name={`members.${index}.name`} label={`成员 ${index + 1}`} validate={requiredName}>
        {field => <Input {...bind(field)} />}
      </Form.Field>
    ))}
  </Form.FieldArray>
  <Form.Actions>
    <Form.Submit>保存</Form.Submit>
  </Form.Actions>
</Form.Root>
```

### 校验与提交

- **字段级细粒度订阅与强类型**：内核使用外部 `FormStore` + `useSyncExternalStore`，单个 `Form.Field` 或 `useFormField` 仅订阅自身字段快照，大表单（200–1000 字段）输入时无关字段零重渲染；可通过 `useFormSelector(selector)` 按需订阅局部状态，通过 `createForm<Values>()` 获取基于嵌套路径 `FormFieldPath<Values>` 与值类型 `FormPathValue<Values, P>` 的编译期类型推导。
- `schema` 接受 Standard Schema v1（Zod、Valibot、ArkType 等实现 `~standard.validate` 的 schema），也可同时传入自定义 `validate(values, { signal })`。字段路径支持点号嵌套，例如 `members.0.name`。
- `validateOn` 默认 `blur`，`reValidateOn` 默认 `change`；字段可通过 `validateOn` 覆盖。异步字段校验按字段代次丢弃过期结果，表单级校验中止前一次请求。
- 提交失败时 `Form.ErrorSummary` 汇总字段错误，点击条目跳转到对应字段；默认聚焦首个非法字段，可通过 `focusOnError="summary" | "none"` 调整。错误支持附加结构化恢复动作（`errorActions` 或 `FormSubmitError(..., { errorActions })`）。
- `onSubmit(values, { idempotencyKey, signal, event })` 抛出的 `FormSubmitError` 可携带 `{ fieldErrors, formError, errorActions }`，服务端错误自动落位到字段并在编辑后清除；也可通过 `serverErrors` 受控传入。支持 `cancelSubmit()` 主动取消进行中的提交及 `submitTimeoutMs` 自动超时中止。
- 同一份未变化的值在重试时复用同一幂等键；值变化或成功后生成新键。`submitting` 期间重复提交会被忽略，`Form.Submit` 自动呈现提交中状态。
- `draft={{ key, storage, adapter, debounceMs, version }}` 支持 `localStorage` / `sessionStorage` 及自定义异步 `adapter`（如 IndexedDB 或远端草稿），成功提交默认清除草稿；`onDraftRestore`、`useFormState().draftRestored` 与 `discardDraft()` 支持提示恢复与一键放弃草稿。`guardUnsavedChanges` 在脏表单关闭或刷新前触发浏览器确认。
- `Form.FieldArray` 提供稳定行键 `fields: Array<{ key, value, index }>`，在 `remove` / `move` 时自动重排对应下标的错误、触达与恢复动作，避免错误串行。
- `reset(nextValues?, { clearDraft? })`、`validateForm()`、`validateFields(names)`、`focusField(name)`、`setFieldError(name, message?)` 可通过 `useFormState()` 或表单上下文调用；分步表单可用 `validateFields` 仅校验当前步骤字段并保留跨步输入；自定义控件可使用 `useField()`（读取外层 `Form.Field` 上下文）或 `useFormField(name, { validate, validateOn, deps })`。
- `Form.Field` 同时支持声明式复合结构（`Form.Label / Control / Description / Error`）与既有 render-prop；`deps` 声明依赖字段变更时自动重校验；条件字段卸载时自动清理陈旧错误且不丢失值。
- `Form.Field` 不再输出悬空 hint 引用；错误同时通过 `aria-describedby` 与 `aria-errormessage` 关联，必填字段输出 `aria-required` 与可见星号加屏幕阅读器文字。字段错误不单独使用 `role="alert"`，由错误摘要与状态区统一播报。
- 基础表单控件（`Input`、`Textarea`、`Checkbox`、`Radio.Group`、`Switch`、`Slider`、`Select`、`Combobox`、`DatePicker`、`TimePicker`、`ColorPicker`、`TreeSelect`）已统一支持 `id / name / invalid / required / disabled / readOnly / aria-* / onBlur / ref` 与 `onValueChange`（布尔控件 `onCheckedChange`），可直接放入 `Form.Control` 自动绑定。

### 状态结构

`useFormState()` 返回 `values`、`errors`、`touched`、`submitting`、`submitCount`、`submitError`、`dirty`、`draftRestored`、`validateForm`、`submitForm`、`reset` 等。`Form.Field` 的 render prop 返回 `id`、`value`、`error`、`invalid`、`required`、`disabled`、`readOnly`、ARIA 属性、`onChange`、`onBlur`。

## 控件能力

| 控件 | 关键能力 |
| --- | --- |
| `Input` / `Textarea` | `prefix`、`suffix`、`clearable` + `onClear`、`showPasswordToggle`、`showCount`；文本域 `autoGrow`、`maxRows`；保留 IME 合成保护 |
| `NumberInput` | `Intl.NumberFormat` 本地化显示与解析、`formatStyle`（`decimal/currency/percent`）、`precision`、`min/max/step`、空值、滚轮误触保护（`preventWheelChange`）、增减按钮、`role="spinbutton"` 键盘操作、完整字段合同 |
| `RangeSlider` | 双滑块范围值、步长、单位、刻度标记（`marks`）、水平/垂直方向、独立可访问名称、越界自动约束、完整字段合同 |
| `CheckboxGroup` | 选项说明、全选与半选、水平/垂直布局、禁用/只读项、受控/非受控数组值、完整字段合同 |
| `MultiSelect` | 本地搜索、异步 `onSearch`（防抖与过期结果丢弃）、选项分组（`group`）、允许创建项（`creatable`）、远程分页（`hasMore/onLoadMore`）、IME 保护、多选芯片与单项移除、清空、`maxSelected`、窗口化渲染、完整字段合同 |
| `DateRangePicker` | 自绘日历、ISO 日期范围值、快捷预设（`presets`）、`min/max/disabledDates`、`locale`、`weekStartsOn`、网格键盘导航、悬停预览区间、Portal 定位、清除、完整字段合同 |
| `Dropzone` | 点击/拖拽/粘贴上传、并发队列限制（`maxConcurrent`）、受控 `value/onValueChange` 接入 `Form.Control`、`accept`、`maxSize`、`maxFiles`、自定义 `validateFile`、进度、取消、单文件重试、图片预览、完整字段合同 |
| `MaskedInput` | 格式掩码（`9` 数字、`a` 字母、`*` 字母数字）、返回格式化值与原始值、IME 安全、完整字段合同 |
| `Form.FieldArray` | 嵌套路径、稳定 `fields[].key`、`append` / `remove` / `move` 自动重排字段错误与触达态 |

所有控件维持现有主题与 `UIProvider` 浮层栈；`studio` 密度预设下输入类控件使用较短圆角，Soft Mint 默认预设保持胶囊形状；窄屏输入字号提升到 16px 避免 iOS 聚焦缩放。

## 与表单引擎协作

内核保持 UI 层独立，Standard Schema 作为通用桥接。接入现有引擎时可直接把引擎的字段状态映射到 `Form.Field` render prop 或 `useFormField`：

```tsx
// React Hook Form
const { control } = useForm()
<Controller
  control={control}
  name="email"
  rules={{ required: '请输入邮箱' }}
  render={({ field, fieldState }) => (
    <Input
      ref={field.ref}
      name={field.name}
      value={field.value ?? ''}
      onChange={event => field.onChange(event.target.value)}
      onBlur={field.onBlur}
      invalid={Boolean(fieldState.error)}
      aria-describedby={fieldState.error ? `${field.name}-error` : undefined}
    />
  )}
/>

// TanStack Form
<form.Field name="email" validators={{ onChange: ({ value }) => (value ? undefined : '请输入邮箱') }}>
  {field => (
    <Input
      value={field.state.value ?? ''}
      onChange={event => field.handleChange(event.target.value)}
      onBlur={field.handleBlur}
      invalid={field.state.meta.errors.length > 0}
    />
  )}
</form.Field>
```

服务端错误统一由宿主映射到字段错误或抛出 `FormSubmitError`；幂等键建议直接使用内核提供的 `idempotencyKey`。这些 recipe 不引入额外运行依赖，也未在仓库中安装对应引擎包进行集成测试；当前已验证的是内核 + Standard Schema 形状的 schema。

## 验证范围

- 单元测试 `tests/r30-form-v2.test.tsx`、`tests/r31-form-conformance.test.tsx` 与 `tests/r32-form-architecture.test.tsx` 覆盖 Schema 校验、字段级细粒度订阅（200+ 字段输入无关字段零重渲染）、`createForm` 强类型、`FieldArray` 稳定键与错误重排、`cancelSubmit` / 超时中止 / 异步草稿适配器 / `discardDraft` / 结构化错误动作、全部 18 个表单控件合同与高级能力。
- Playwright `e2e/component-browser.spec.ts` 与 `e2e/form-conformance.spec.ts` 在真实 Chromium 中验证表单失败/成功提交、ARIA 无悬空引用审计、`dir="rtl"` 布局、`forced-colors` 强制颜色与 320px 窄屏无横向溢出。
- 尚未完成：真实读屏软件（VoiceOver/NVDA）人工验收、外部业务项目落地试点。相关控件维持 `preview` 成熟度。
