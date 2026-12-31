import Controls from './controls'

export default async function Page({ searchParams }) {
  const { view } = await searchParams
  return <main>
    <h1>{view === 'detail' ? '数据详情' : '数据列表'}</h1>
    <Controls rows={view === 'detail' ? ['版本记录'] : ['项目目录', '成员']} />
  </main>
}
