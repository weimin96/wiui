import { useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BottomSheet,
  Button,
  ChatMessage,
  ChatTranscript,
  ConversationList,
  DataTable,
  Dialog,
  LogViewer,
  MultiSelect,
  UIProvider,
  VirtualList,
} from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

const rows = Array.from({ length: 100_000 }, (_, i) => i)
const items = Array.from({ length: 10_000 }, (_, i) => i)
const columns = [{ id: 'id', header: 'ID', cell: String }]

const logs: Array<{ id: string; timestamp: string; level: 'info' | 'warn' | 'error'; message: string; source?: string }> = Array.from({ length: 20_000 }, (_, i) => ({
  id: `log-${i}`,
  timestamp: `2027-01-01T00:${String(Math.floor(i / 60) % 60).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`,
  level: (i % 5 === 0 ? 'error' : 'info') as 'error' | 'info',
  message: `日志条目 ${i}${i % 7 === 0 ? ' 这是一段用于触发换行测量的长日志文本，用来验证可变高度行在统一窗口中的偏移与缓冲行为。' : ''}`,
  source: i % 3 === 0 ? 'worker' : undefined,
}))
logs.push(
  { id: 'special-a', timestamp: '00:00:00', level: 'info', message: 'unique-two-logs alpha' },
  { id: 'special-b', timestamp: '00:00:01', level: 'warn', message: 'unique-two-logs beta' },
)

const conversations = Array.from({ length: 10_000 }, (_, i) => ({
  id: `conv-${i}`,
  title: `会话标题 ${i}`,
  preview: i % 2 === 0 ? `最近消息预览 ${i}` : undefined,
  updatedAt: '10:00',
}))

const options = Array.from({ length: 10_000 }, (_, i) => ({ value: `opt-${i}`, label: `选项 ${i}` }))
const baseMessages = Array.from({ length: 5_000 }, (_, i) => ({
  key: `msg-${i}`,
  text: `消息正文 ${i}${i % 5 === 0 ? '（带附加说明的第二行内容，形成可变高度消息块）' : ''}`,
}))

declare global {
  interface Window {
    __perfShow?: (name: string) => void
    __perfClear?: () => void
  }
}

const root = createRoot(document.getElementById('root')!)

function TableScenario() {
  const [mode, setMode] = useState<'full' | 'small' | 'empty'>('full')
  return (
    <>
      <Button size="xs" onClick={() => setMode(mode === 'small' ? 'full' : 'small')}>Resize</Button>
      <Button size="xs" onClick={() => setMode(mode === 'empty' ? 'full' : 'empty')}>Empty</Button>
      <DataTable
        virtualized
        pageSize={100_000}
        rows={mode === 'full' ? rows : mode === 'small' ? [0, 1, 2] : []}
        maxHeight={350}
        getRowKey={String}
        columns={columns}
      />
    </>
  )
}

function ListScenario() {
  return (
    <VirtualList
      dynamicHeight
      height={300}
      itemHeight={40}
      items={items}
      getItemKey={String}
      renderItem={i => <div style={{ height: 30 + (i % 21) }}>{i}</div>}
    />
  )
}

function LogScenario() {
  return <LogViewer entries={logs} height={320} virtualized itemHeight={24} />
}

function TranscriptScenario() {
  const [extra, setExtra] = useState<string[]>([])
  const [older, setOlder] = useState<Array<{ key: string; text: string }>>([])
  const messages = [...older, ...baseMessages, ...extra.map((text, i) => ({ key: `extra-${i}`, text }))]
  return (
    <>
      <Button size="xs" onClick={() => setExtra(prev => [...prev, `新增底部消息 ${prev.length}`])}>追加消息</Button>
      <ChatTranscript
        dependency={extra.length}
        height={320}
        virtualized
        itemHeight={96}
        hasEarlier
        onLoadEarlier={() => {
          setOlder(prev => [
            ...Array.from({ length: 50 }, (_, i) => ({
              key: `older-${prev.length}-${i}`,
              text: `更早历史消息 ${prev.length}-${i}`,
            })),
            ...prev,
          ])
        }}
      >
        {messages.map(m => (
          <ChatMessage key={m.key} role="assistant" content={m.text} />
        ))}
      </ChatTranscript>
    </>
  )
}

function ConversationScenario() {
  const [activeId, setActiveId] = useState<string | undefined>('conv-0')
  return <ConversationList items={conversations} activeId={activeId} onSelect={setActiveId} virtualized maxHeight={340} />
}

function MultiSelectScenario() {
  const [value, setValue] = useState<string[]>([])
  return <MultiSelect options={options} value={value} onValueChange={setValue} searchable />
}

function OverlayScenario() {
  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger><Button>Outer</Button></Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Review</Dialog.Title>
          <Nested />
        </Dialog.Content>
      </Dialog.Root>
    </>
  )
}

function Nested() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Inner</Button>
      <BottomSheet title="Confirm" open={open} onOpenChange={setOpen}>Confirm</BottomSheet>
    </>
  )
}

const scenarioMap: Record<string, () => ReactNode> = {
  table: TableScenario,
  list: ListScenario,
  log: LogScenario,
  transcript: TranscriptScenario,
  conv: ConversationScenario,
  multi: MultiSelectScenario,
}

function Fixture({ scenario }: { scenario: string }) {
  return (
    <UIProvider isolatedOverlays motion="reduced">
      {scenario === 'all' ? (
        <>
          <section data-scenario="table"><TableScenario /></section>
          <section data-scenario="list"><ListScenario /></section>
          <section data-scenario="log"><LogScenario /></section>
          <section data-scenario="transcript"><TranscriptScenario /></section>
          <section data-scenario="conv"><ConversationScenario /></section>
          <section data-scenario="multi"><MultiSelectScenario /></section>
          <OverlayScenario />
        </>
      ) : scenario === 'overlays' ? (
        <OverlayScenario />
      ) : (() => {
        const Comp = scenarioMap[scenario] ?? TableScenario
        return <section data-scenario={scenario}><Comp /></section>
      })()}
    </UIProvider>
  )
}

let mountSeq = 0
function mountScenario(name: string) {
  mountSeq += 1
  root.render(<Fixture key={`${name}-${mountSeq}`} scenario={name} />)
}
window.__perfShow = mountScenario
window.__perfClear = () => {
  root.render(null)
}
mountScenario('table')
