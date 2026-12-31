# 异步交互行为规范与 Hooks

组件库不把业务数据请求、路由或网络 SDK 强行封装进基础 UI 组件，而是通过一组零业务依赖的 React Hooks 与行为测试沉淀高频异步交互模式，供业务层和复合工作台复用。

## 七项核心模式

| 模式 | 导出原语 | 保障的不变量 | 失败恢复 |
| --- | --- | --- | --- |
| 请求取消 + 过期响应丢弃 | `useLatestAsync` | 快速切换对象（A → B）时，A 的 `AbortSignal` 立即中止；即使 A 晚于 B 返回，其结果与错误也绝不覆盖 B | 错误仅写入当前代次；卸载自动中止 |
| 乐观更新与回滚 | `useOptimisticAction` | 操作立即反映在 UI，服务端拒绝时精确回滚到操作前快照；乱序完成不覆盖新操作 | 保留错误信息供重试，不污染最新状态 |
| 重复提交保护与幂等键 | `useIdempotentAction` | 请求进行中重复点击全部忽略；未修改载荷重试复用同一 `idempotencyKey`，载荷变更或成功后生成新键 | 失败后自动解除锁并保留幂等键 |
| 异步弹窗关闭守卫 | `useAsyncDialog` | 提交中阻止遮罩/Escape 误关；成功自动关闭；失败保持打开并保留用户输入草稿 | 展示行内错误并允许重试或强制取消 |
| 分页状态恢复 | `usePaginatedState` | 删除末页最后一条数据时自动回退到有效末页；筛选条件变化时自动回到第 1 页并保留 `pageSize` | 页码始终落在 `[1, totalPages]` |
| 跨工作区状态隔离 | `useScopedState` | 按 `scopeKey`（工作区/租户/标签 ID）隔离草稿、筛选与选中态，切换后立即还原各自上下文 | 互不串扰；支持单域 `resetScope` 与全域 `clearAllScopes` |

## 典型用法

### 异步详情面板防竞态（快速切换对象）

```tsx
const detail = useLatestAsync<ItemDetail>()

useEffect(() => {
  void detail.run(signal => fetchItemDetail(selectedId, { signal }))
}, [selectedId, detail.run])
```

### 异步弹窗提交失败保留草稿

```tsx
const dialog = useAsyncDialog()

<Dialog.Root open={dialog.open} onOpenChange={dialog.onOpenChange}>
  <Dialog.Content>
    {/* 输入框草稿在 dialog.submit 失败后继续保留 */}
    {dialog.error && <p role="alert">{dialog.error}</p>}
    <Button loading={dialog.submitting} onClick={() => void dialog.submit(signal => saveDraft(draft, { signal }))}>
      保存
    </Button>
  </Dialog.Content>
</Dialog.Root>
```

### 跨工作区状态隔离

```tsx
const [draft, setDraft] = useScopedState(workspaceId, '')
```

## 非目标

- 不在 `@wii/ui` 内置 `fetch`、缓存框架、GraphQL/tRPC 客户端或全局状态管理库。
- 业务重试退避策略、鉴权刷新与错误码文案映射由宿主实现。

## 行为测试覆盖

- `tests/r33-async-interaction-patterns.test.tsx` 覆盖全部七项模式的真实 UI 组合测试（含异步详情面板乱序返回、乐观切换回滚、双击防重与幂等重试、异步弹窗提交中禁关与失败保留草稿、末行删除分页恢复与筛选复位、双工作区状态隔离）。
