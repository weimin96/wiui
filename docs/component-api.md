# TypeScript、React 与公共 API

## 组织方式

按组件内聚实现、类型、样式、故事和测试。目录 kebab-case，导出 PascalCase，Hook 以 use 开头。简单控件沿用原生属性和 ref，复合控件由 Root 管理共享状态，Title、Trigger、Body 等具名部件按需组合。避免万能配置对象与大量互斥布尔值。

下例是拟定的受控合同。受控值由宿主提交，关闭请求被拒绝时内容应继续可见。

```ts
type Reason = 'trigger' | 'escape' | 'outside' | 'close' | 'submit'
type Change = (next: boolean, detail: { reason: Reason }) => void
type OpenProps =
  | { open: boolean; onOpenChange: Change; defaultOpen?: never }
  | { open?: never; defaultOpen?: boolean; onOpenChange?: Change }
```

受控判断以 undefined 为界，不能把 false、0 或空字符串当未传值。defaultOpen 只读首次。一次意图只发一次请求，宿主回传属性不重复触发。onOpenChange 是请求，动画结束事件单独命名。可取消动作先执行调用者监听并尊重 defaultPrevented，清理逻辑不能被跳过。

## 编码边界

- 继承原生类型时只剔除冲突字段。禁止透传内部属性到 DOM。稳定公开 ref 指向实际控件，组合时合并必要 ref、事件及 ARIA 关联。用判别联合描述互斥配置，外部未知值先收窄。
- 业务数据用泛型和稳定键。禁止数组下标充当可排序项身份。禁止用 effect 复制可派生状态。清理定时器、观察器、指针捕获和异步订阅，验证重复挂载。
- 使用语义变体、data-state、data-disabled 与 CSS 变量。className 用于宿主布局，避免深层选择器、任意层级值和拼接动态 Tailwind 类。支持逻辑方向与长文本。
- 公共文案可本地化，格式化接收 locale。时间、文件大小和模型参数由宿主提供真实值。内容默认按文本展示，富文本单独界定允许元素和链接协议。
- 新增属性说明默认值、单位、优先级、受控关系、事件时机、键盘影响和不兼容组合。需用类型样例验证有效与无效调用。

## 服务端分页与跨页选择

服务端已分页时传入 `manualPagination`、当前页 `rows` 和 `totalCount`，服务端已排序或过滤时分别启用 `manualSorting`、`manualFiltering`。跨页勾选按稳定行键合并，取消本页全选仅移除本页的键。未加载的键不能据此认定为已删除或被筛选隐藏。切换查询或权限范围时，宿主通过受控 `selection` 确认仍可执行的键。组件不把单页全选扩展为服务端全集。

同一文档内的弹窗、抽屉和菜单共享关闭顺序与滚动锁。开启 `isolatedOverlays` 可单独统计该区域的浮层。Portal 继承相同语言下的消息覆盖。DataTable、Pagination、VirtualList、CommandCenter 和 AsyncButton 的内置消息支持中、英、日、阿拉伯语，可通过 Provider 的 messages 覆盖。业务列名、内容和操作名称由调用方提供。
