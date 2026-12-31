import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, BottomSheet, DataTable, Dialog, UIProvider, VirtualList } from '@wii/ui'
import '@wii/ui/styles.css'

const rows = Array.from({ length: 100_000 }, (_, i) => i)
const items = rows.slice(0, 10_000)
const columns = [{ id: 'id', header: 'ID', cell: String }]
const root = createRoot(document.getElementById('root')!)

function Fixture() {
  const [small, setSmall] = useState(false)
  return <UIProvider isolatedOverlays motion="reduced">
    <Button onClick={() => setSmall(!small)}>Resize</Button>
    <DataTable virtualized pageSize={rows.length} rows={small ? [0, 1, 2] : rows}
      maxHeight={350} getRowKey={String} columns={columns} />
    <VirtualList dynamicHeight height={300} itemHeight={40} items={items} getItemKey={String}
      renderItem={i => <div style={{ height: 30 + i % 21 }}>{i}</div>} />
    <Dialog.Root>
      <Dialog.Trigger><Button>Outer</Button></Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Review</Dialog.Title>
        <Nested />
      </Dialog.Content>
    </Dialog.Root>
  </UIProvider>
}

function Nested() {
  const [open, setOpen] = useState(false)
  return <>
    <Button onClick={() => setOpen(true)}>Inner</Button>
    <BottomSheet title="Confirm" open={open} onOpenChange={setOpen}>Confirm</BottomSheet>
  </>
}

document.addEventListener('mount-fixture', () => root.render(<Fixture />))
document.addEventListener('clear-fixture', () => root.render(null))
root.render(<Fixture />)
