'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Button, DataTable, Dialog, UIProvider } from '@weimin96/wiui'

export default function Controls({ rows }) {
  const [count, setCount] = useState(0)
  return <UIProvider>
    <Button onClick={() => setCount(value => value + 1)}>计数 {count}</Button>
    <DataTable rows={rows} getRowKey={String} columns={[{ id: 'name', header: '名称', cell: String }]} />
    <Dialog.Root>
      <Dialog.Trigger><Button>打开</Button></Dialog.Trigger>
      <Dialog.Content><Dialog.Title>参数</Dialog.Title><Dialog.Close><Button>关闭</Button></Dialog.Close></Dialog.Content>
    </Dialog.Root>
    <Link href="/?view=detail" prefetch={false}>查看详情</Link>
  </UIProvider>
}
