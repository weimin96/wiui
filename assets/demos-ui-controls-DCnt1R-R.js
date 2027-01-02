import{c as oe,k as he,r as a,j as t,B as H,l as pe,_ as b,d as be,z as fe,A as ve,D as xe,E as ge,g as ye,F as je,C as Se,G as Ce,I as ke}from"./index-DCKmM0Iv.js";import{T as we}from"./trash-2-DgsrsI0Q.js";import{L as Fe,S as Be,B as Ie,R as De}from"./actions-2y1VbjsJ.js";import{F as Ee}from"./data-tools-BcVvhp0i.js";import{F as $e}from"./form-SQyJ1Jgy.js";import{C as Pe}from"./combobox-rEndzaBX.js";import{N as Re}from"./native-select-Cl80G3Bu.js";import{S as Ve}from"./switch-1dxlskdx.js";import"./dropdown-menu-CeL46qmR.js";import"./display-DHIKAL7q.js";import"./feedback-Bdv5M-vF.js";import"./search-input-DjPiELnK.js";import"./use-virtual-window-p7-gPASV.js";import"./virtualizer-Uvicuun7.js";const Te=[["path",{d:"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",key:"1p45f6"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}]],Q=oe("rotate-cw",Te);const ze=[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]],Ne=oe("star",ze);function Me({accept:e,multiple:l=!0,onUpload:i,label:r,className:o}){const d=he(),s=r??d("chooseFilesUpload"),[n,c]=a.useState([]),[m,y]=a.useState(!1),j=a.useRef(0),v=a.useRef(null),B=async p=>{if(p.length!==0){y(!0);try{for(const I of p){c(F=>F.map(k=>k.id===I.id?{...k,status:"uploading",message:void 0}:k));try{const F=await i(I.file);c(k=>k.map(R=>R.id===I.id?{...R,status:F.status,message:F.message}:R))}catch(F){const k=F instanceof Error?F.message:d("uploadFailedShort");c(R=>R.map(L=>L.id===I.id?{...L,status:"failed",message:k}:L))}}}finally{y(!1)}}},w=p=>{const I=p.target.files;if(!I||I.length===0)return;const F=Array.from(I).map(k=>({id:`upload-${++j.current}`,file:k,status:"uploading"}));p.target.value="",c(k=>[...k,...F]),B(F)},x=n.filter(p=>p.status==="failed"),ce=n.filter(p=>p.status==="success").length,me=n.filter(p=>p.status==="skipped").length;return t.jsxs("div",{className:pe("wii-upload",o),"data-wii-file-upload":"",children:[t.jsxs("div",{className:"wii-upload-bar",children:[t.jsx("input",{ref:v,type:"file",accept:e,multiple:l,"aria-label":s,className:"wii-sr-only",onChange:w}),t.jsx(H,{variant:"outline",size:"sm",loading:m,onClick:()=>v.current?.click(),children:s}),x.length>0&&t.jsx(H,{variant:"primary",size:"sm",loading:m,onClick:()=>{B(x)},children:d("retryFailedOnly",x.length)})]}),n.length>0&&t.jsxs(t.Fragment,{children:[t.jsx("p",{className:"wii-upload-summary",role:"status","aria-live":"polite","data-testid":"upload-summary",children:d("uploadResultSummary",n.length,ce,me,x.length)}),t.jsx("ul",{className:"wii-upload-list",children:n.map(p=>t.jsxs("li",{className:"wii-upload-item","data-status":p.status,children:[t.jsx("span",{children:p.file.name}),t.jsxs("span",{className:"wii-upload-item-meta",children:[p.status==="uploading"&&d("uploading"),p.status==="success"&&d("statusSuccess"),p.status==="skipped"&&(p.message?d("skippedWithReason",p.message):d("statusSkipped")),p.status==="failed"&&(p.message?d("failedWithReason",p.message):d("statusFailed"))]})]},p.id))})]})]})}const S=b(H,"Button"),J=b(Ie,"ButtonGroup"),z=b(Se,"Checkbox"),O=b(ve,"ColorPicker"),K=b(Pe,"Combobox"),P=b(ge,"DatePicker"),Y=b(Me,"FileUpload"),X=b(Ee,"FilterBar"),N=b($e,"Form","Root"),M=b(ke,"IconButton"),D=b(be,"Input"),Z=b(Re,"NativeSelect"),ee=b(Fe,"Link"),E=b(De,"Radio","Group"),W=b(je,"Select"),A=b(ye,"Slider"),G=b(Be,"SplitButton"),te=b(Ve,"Switch"),q=b(Ce,"Textarea"),V=b(xe,"TimePicker"),Le=b(fe,"TreeSelect"),h={display:"flex",flexDirection:"column",gap:8,width:"100%",maxWidth:360},C={display:"flex",flexDirection:"column",gap:6,width:"100%",maxWidth:320},g={display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"},f={fontSize:13,fontWeight:500},de={color:"var(--wii-muted)",fontSize:12},T={color:"var(--wii-danger)",fontSize:12,margin:0};function $(e){return new Promise(l=>{setTimeout(l,e)})}function u({children:e,id:l}){return t.jsx("span",{id:l,role:"status",style:de,children:e})}function Oe({variant:e}){const[l,i]=a.useState(0),[r,o]=a.useState(!1),[d,s]=a.useState(0),[n,c]=a.useState(!1),[m,y]=a.useState(3),[j,v]=a.useState(!1),[B,w]=a.useState(!1);return e==="outline"?t.jsxs("div",{style:g,children:[t.jsx(S,{variant:"outline",onClick:()=>i(x=>x+1),children:"导出记录"}),t.jsx(S,{variant:"secondary",pressed:r,onClick:()=>o(x=>!x),children:"仅近期"}),t.jsx(S,{variant:"ghost",disabled:l===0,onClick:()=>i(0),children:"重置统计"}),t.jsxs(u,{children:["已导出 ",l," 次",r?" · 仅近期":""]}),t.jsxs(S,{variant:"outline",feedback:"rotate",loading:n,disabled:n,spinnerDelay:0,onClick:()=>{c(!0),$(20).then(()=>{s(x=>x+1),c(!1)})},children:[t.jsx(Q,{size:14,"data-wii-feedback-icon":""}),"刷新记录"]}),t.jsxs(u,{children:["刷新 ",d," 次"]})]}):e==="danger"?t.jsxs("div",{style:g,children:[t.jsx(S,{variant:"danger",disabled:m===0,onClick:()=>y(x=>x-1),children:"删除草稿"}),t.jsx(u,{children:m===0?"草稿已清空":`剩余 ${m} 条草稿`})]}):e==="loading"?t.jsxs("div",{style:g,children:[t.jsx(S,{variant:"primary",loading:j,onClick:()=>{v(!0),w(!1),$(900).then(()=>{v(!1),w(!0)})},children:"保存"}),t.jsx(u,{children:j?"保存中…":B?"已保存":"待保存"})]}):t.jsxs("div",{style:g,children:[t.jsx(S,{variant:"primary",onClick:()=>i(x=>x+1),children:"新建任务"}),t.jsxs(u,{children:["已创建 ",l," 个任务"]})]})}function We(e){return e==="outline"?`import { RotateCw } from 'lucide-react'

function Example() {
  const [count, setCount] = useState(0)
  const [filtered, setFiltered] = useState(false)
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="outline" onClick={() => setCount(c => c + 1)}>导出记录</Button>
      <Button variant="secondary" pressed={filtered} onClick={() => setFiltered(v => !v)}>仅近期</Button>
      <Button variant="ghost" disabled={count === 0} onClick={() => setCount(0)}>重置统计</Button>
      <span>已导出 {count} 次{filtered ? ' · 仅近期' : ''}</span>
      <Button variant="outline" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={async () => {
        setRefreshing(true)
        await new Promise(resolve => setTimeout(resolve, 20))
        setRefreshes(n => n + 1)
        setRefreshing(false)
      }}>
        <RotateCw size={14} data-wii-feedback-icon="" />刷新记录
      </Button>
      <span>刷新 {refreshes} 次</span>
    </div>
  )
}`:e==="danger"?`function Example() {
  const [drafts, setDrafts] = useState(3)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="danger" disabled={drafts === 0} onClick={() => setDrafts(d => d - 1)}>删除草稿</Button>
      <span>{drafts === 0 ? '草稿已清空' : '剩余 ' + drafts + ' 条草稿'}</span>
    </div>
  )
}`:e==="loading"?`function Example() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await new Promise(resolve => setTimeout(resolve, 900))
    setSaving(false)
    setSaved(true)
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="primary" loading={saving} onClick={() => void handleSave()}>保存</Button>
      <span>{saving ? '保存中…' : saved ? '已保存' : '待保存'}</span>
    </div>
  )
}`:`function Example() {
  const [count, setCount] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="primary" onClick={() => setCount(c => c + 1)}>新建任务</Button>
      <span>已创建 {count} 个任务</span>
    </div>
  )
}`}function Ae({variant:e}){const[l,i]=a.useState(!1),[r,o]=a.useState(0),[d,s]=a.useState(!1),[n,c]=a.useState(3);return e==="outline"?t.jsxs("div",{style:g,children:[t.jsx(M,{variant:"outline","aria-label":"刷新列表",feedback:"rotate",onClick:()=>o(m=>m+1),children:t.jsx(Q,{size:16,"data-wii-feedback-icon":""})}),t.jsx(M,{variant:"outline","aria-label":"后台刷新",feedback:"rotate",loading:d,disabled:d,spinnerDelay:0,onClick:()=>{s(!0),$(900).then(()=>{s(!1),o(m=>m+1)})},children:t.jsx(Q,{size:16,"data-wii-feedback-icon":""})}),t.jsxs(u,{children:["已刷新 ",r," 次"]})]}):e==="danger"?t.jsxs("div",{style:g,children:[t.jsx(M,{variant:"danger","aria-label":"删除条目",disabled:n===0,onClick:()=>c(m=>m-1),children:t.jsx(we,{size:16})}),t.jsx(u,{children:n===0?"条目已删除":`剩余 ${n} 个条目`})]}):t.jsxs("div",{style:g,children:[t.jsx(M,{variant:"ghost","aria-label":l?"取消收藏":"收藏",onClick:()=>i(m=>!m),children:t.jsx(Ne,{size:16,fill:l?"currentColor":"none"})}),t.jsx(u,{children:l?"已收藏":"未收藏"})]})}function Ge(e){return e==="outline"?`import { RotateCw } from 'lucide-react'

function Example() {
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton variant="outline" aria-label="刷新列表" feedback="rotate" onClick={() => setRefreshes(n => n + 1)}>
        <RotateCw size={16} data-wii-feedback-icon="" />
      </IconButton>
      <IconButton variant="outline" aria-label="后台刷新" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={async () => {
        setRefreshing(true)
        await new Promise(resolve => setTimeout(resolve, 900))
        setRefreshing(false)
        setRefreshes(n => n + 1)
      }}><RotateCw size={16} data-wii-feedback-icon="" /></IconButton>
      <span>已刷新 {refreshes} 次</span>
    </div>
  )
}`:e==="danger"?`import { Trash2 } from 'lucide-react'

function Example() {
  const [items, setItems] = useState(3)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton
        variant="danger"
        aria-label="删除条目"
        disabled={items === 0}
        onClick={() => setItems(n => n - 1)}
      >
        <Trash2 size={16} />
      </IconButton>
      <span>{items === 0 ? '条目已删除' : '剩余 ' + items + ' 个条目'}</span>
    </div>
  )
}`:`import { Star } from 'lucide-react'

function Example() {
  const [favorited, setFavorited] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton
        aria-label={favorited ? '取消收藏' : '收藏'}
        onClick={() => setFavorited(v => !v)}
      >
        <Star size={16} fill={favorited ? 'currentColor' : 'none'} />
      </IconButton>
      <span>{favorited ? '已收藏' : '未收藏'}</span>
    </div>
  )
}`}function qe({variant:e}){const l=a.useId(),[i,r]=a.useState(""),[o,d]=a.useState("wii@"),[s,n]=a.useState(0);if(e==="shape")return t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-rounded`,style:f,children:"面板输入"}),t.jsx(D,{id:`${l}-rounded`,shape:"rounded",placeholder:"输入名称"}),t.jsx("label",{htmlFor:`${l}-affixed`,style:f,children:"带操作输入"}),t.jsx(D,{id:`${l}-affixed`,shape:"rounded",type:"password",showPasswordToggle:!0,defaultValue:"sample"}),t.jsx("label",{htmlFor:`${l}-pill`,style:f,children:"圆角输入"}),t.jsx(D,{id:`${l}-pill`,shape:"pill",placeholder:"输入搜索词"})]});if(e==="invalid"){const c=o.length>0&&!/.+@.+\..+/.test(o),m=`${l}-error`;return t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-email`,style:f,children:"联系邮箱"}),t.jsx(D,{id:`${l}-email`,type:"email",value:o,invalid:c,"aria-describedby":c?m:void 0,onChange:y=>d(y.target.value)}),c&&t.jsx("p",{id:m,role:"alert",style:T,children:"请输入有效邮箱"})]})}return e==="disabled"?t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-id`,style:f,children:"项目标识"}),t.jsx(D,{id:`${l}-id`,value:"wii-ui",disabled:!0,readOnly:!0})]}):t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-name`,style:f,children:"项目名称"}),t.jsx(D,{id:`${l}-name`,value:i,maxLength:20,placeholder:"输入项目名称",onChange:c=>r(c.target.value),onEnter:()=>n(c=>c+1)}),t.jsxs(u,{children:["已输入 ",i.length,"/20 个字符",s>0?`，已确认 ${s} 次`:""]})]})}function _e(e){return e==="shape"?`<div>
  <Input shape="rounded" aria-label="面板输入" placeholder="输入名称" />
  <Input shape="rounded" aria-label="带操作输入" type="password" showPasswordToggle />
  <Input shape="pill" aria-label="圆角输入" placeholder="输入搜索词" />
</div>`:e==="invalid"?`function Example() {
  const [email, setEmail] = useState('wii@')
  const invalid = email.length > 0 && !/.+@.+\\..+/.test(email)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="contact-email">联系邮箱</label>
      <Input
        id="contact-email"
        type="email"
        value={email}
        invalid={invalid}
        onChange={e => setEmail(e.target.value)}
      />
      {invalid && <p role="alert">请输入有效邮箱</p>}
    </div>
  )
}`:e==="disabled"?`function Example() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="project-id">项目标识</label>
      <Input id="project-id" value="wii-ui" disabled readOnly />
    </div>
  )
}`:`function Example() {
  const [name, setName] = useState('')
  const [confirmed, setConfirmed] = useState(0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="project-name">项目名称</label>
      <Input
        id="project-name"
        value={name}
        maxLength={20}
        placeholder="输入项目名称"
        onChange={e => setName(e.target.value)}
        onEnter={() => setConfirmed(c => c + 1)}
      />
      <span>已输入 {name.length}/20 个字符{confirmed > 0 ? '，已确认 ' + confirmed + ' 次' : ''}</span>
    </div>
  )
}`}function Ue({variant:e}){const l=a.useId(),[i,r]=a.useState(""),[o,d]=a.useState(""),[s,n]=a.useState(e==="invalid"),[c,m]=a.useState(""),[y,j]=a.useState(0);if(e==="invalid"){const v=s&&o.trim().length<5?"至少填写 5 个字符":void 0,B=`${l}-error`;return t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-reason`,style:f,children:"驳回原因"}),t.jsx(q,{id:`${l}-reason`,rows:3,value:o,invalid:!!v,"aria-describedby":v?B:void 0,onBlur:()=>n(!0),onChange:w=>d(w.target.value)}),v&&t.jsx("p",{id:B,role:"alert",style:T,children:v})]})}return e==="shortcut"?t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-draft`,style:f,children:"处理意见"}),t.jsx(q,{id:`${l}-draft`,rows:3,value:c,placeholder:"输入处理意见",onChange:v=>m(v.target.value),onModEnter:()=>j(v=>v+1)}),t.jsxs(u,{children:["按 ⌘/Ctrl + Enter 提交，已提交 ",y," 次"]})]}):t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-note`,style:f,children:"发布说明"}),t.jsx(q,{id:`${l}-note`,rows:4,maxLength:120,value:i,placeholder:"说明本次变更",onChange:v=>r(v.target.value)}),t.jsxs(u,{children:[i.length,"/120"]})]})}function He(e){return e==="invalid"?`function Example() {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(true)
  const error = touched && reason.trim().length < 5 ? '至少填写 5 个字符' : undefined
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="reject-reason">驳回原因</label>
      <Textarea
        id="reject-reason"
        rows={3}
        value={reason}
        invalid={Boolean(error)}
        onBlur={() => setTouched(true)}
        onChange={e => setReason(e.target.value)}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  )
}`:e==="shortcut"?`function Example() {
  const [draft, setDraft] = useState('')
  const [submitted, setSubmitted] = useState(0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="reply-draft">处理意见</label>
      <Textarea
        id="reply-draft"
        rows={3}
        value={draft}
        placeholder="输入处理意见"
        onChange={e => setDraft(e.target.value)}
        onModEnter={() => setSubmitted(c => c + 1)}
      />
      <span>按 ⌘/Ctrl + Enter 提交，已提交 {submitted} 次</span>
    </div>
  )
}`:`function Example() {
  const [note, setNote] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="release-note">发布说明</label>
      <Textarea
        id="release-note"
        rows={4}
        maxLength={120}
        value={note}
        placeholder="说明本次变更"
        onChange={e => setNote(e.target.value)}
      />
      <span>{note.length}/120</span>
    </div>
  )
}`}const _=[{id:"spec",label:"设计规范"},{id:"code",label:"组件代码"},{id:"changelog",label:"变更记录"}];function Qe({variant:e}){const[l,i]=a.useState(!1),[r,o]=a.useState(["spec","code"]);if(e==="group"){const d=r.length===_.length;return t.jsxs("div",{style:h,children:[t.jsxs("div",{role:"group","aria-label":"导出内容",style:{...h,gap:4,maxWidth:240},children:[t.jsx(z,{label:"全选",size:"sm",checked:d,indeterminate:r.length>0&&!d,onChange:s=>o(s.target.checked?_.map(n=>n.id):[])}),_.map(s=>t.jsx(z,{size:"sm",label:s.label,checked:r.includes(s.id),onChange:n=>o(c=>n.target.checked?[...c,s.id]:c.filter(m=>m!==s.id))},s.id))]}),t.jsxs(u,{children:["已选 ",r.length," 项"]})]})}return e==="disabled"?t.jsxs("div",{style:g,children:[t.jsx(z,{label:"保留历史版本",size:"sm",defaultChecked:!0,disabled:!0}),t.jsx(u,{children:"当前不可修改"})]}):t.jsxs("div",{style:g,children:[t.jsx(z,{label:"接收构建完成通知",checked:l,onChange:d=>i(d.target.checked)}),t.jsx(u,{children:l?"通知已开启":"通知已关闭"})]})}function Je(e){return e==="group"?`function Example() {
  const options = [
    { id: 'spec', label: '设计规范' },
    { id: 'code', label: '组件代码' },
    { id: 'changelog', label: '变更记录' },
  ]
  const [selected, setSelected] = useState(['spec', 'code'])
  const allChecked = selected.length === options.length
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div role="group" aria-label="导出内容" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Checkbox
          label="全选"
          size="sm"
          checked={allChecked}
          indeterminate={selected.length > 0 && !allChecked}
          onChange={e => setSelected(e.target.checked ? options.map(o => o.id) : [])}
        />
        {options.map(option => (
          <Checkbox
            key={option.id}
            size="sm"
            label={option.label}
            checked={selected.includes(option.id)}
            onChange={e =>
              setSelected(prev =>
                e.target.checked ? [...prev, option.id] : prev.filter(id => id !== option.id),
              )
            }
          />
        ))}
      </div>
      <span>已选 {selected.length} 项</span>
    </div>
  )
}`:e==="disabled"?`function Example() {
  return <Checkbox label="保留历史版本" size="sm" defaultChecked disabled />
}`:`function Example() {
  const [notify, setNotify] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Checkbox
        label="接收构建完成通知"
        checked={notify}
        onChange={e => setNotify(e.target.checked)}
      />
      <span>{notify ? '通知已开启' : '通知已关闭'}</span>
    </div>
  )
}`}const le=[{value:"pdf",label:"PDF 文档"},{value:"markdown",label:"Markdown"},{value:"html",label:"静态 HTML"}],ae=[{value:"monthly",label:"按月订阅"},{value:"yearly",label:"按年订阅"}];function Ke({variant:e}){const[l,i]=a.useState("pdf"),[r,o]=a.useState("monthly");if(e==="card"){const s=ae.find(n=>n.value===r)?.label??"";return t.jsxs("div",{style:h,children:[t.jsx(E.Group,{"aria-label":"订阅周期",variant:"card",orientation:"horizontal",value:r,onValueChange:o,children:ae.map(n=>t.jsx(E.Item,{value:n.value,label:n.label},n.value))}),t.jsxs(u,{children:["已选择：",s]})]})}if(e==="disabled")return t.jsxs("div",{style:h,children:[t.jsxs(E.Group,{"aria-label":"数据区域",value:"east",disabled:!0,children:[t.jsx(E.Item,{value:"east",label:"华东"}),t.jsx(E.Item,{value:"north",label:"华北"})]}),t.jsx(u,{children:"当前不可修改"})]});const d=le.find(s=>s.value===l)?.label??"";return t.jsxs("div",{style:h,children:[t.jsx(E.Group,{"aria-label":"导出格式",value:l,onValueChange:i,children:le.map(s=>t.jsx(E.Item,{value:s.value,label:s.label},s.value))}),t.jsxs(u,{children:["当前格式：",d]})]})}function Ye(e){return e==="card"?`function Example() {
  const [plan, setPlan] = useState('monthly')
  return (
    <Radio.Group
      aria-label="订阅周期"
      variant="card"
      orientation="horizontal"
      value={plan}
      onValueChange={setPlan}
    >
      <Radio.Item value="monthly" label="按月订阅" />
      <Radio.Item value="yearly" label="按年订阅" />
    </Radio.Group>
  )
}`:e==="disabled"?`function Example() {
  return (
    <Radio.Group aria-label="数据区域" value="east" disabled>
      <Radio.Item value="east" label="华东" />
      <Radio.Item value="north" label="华北" />
    </Radio.Group>
  )
}`:`function Example() {
  const [format, setFormat] = useState('pdf')
  return (
    <Radio.Group aria-label="导出格式" value={format} onValueChange={setFormat}>
      <Radio.Item value="pdf" label="PDF 文档" />
      <Radio.Item value="markdown" label="Markdown" />
      <Radio.Item value="html" label="静态 HTML" />
    </Radio.Group>
  )
}`}function Xe({variant:e}){const[l,i]=a.useState(e==="on");return e==="disabled"?t.jsxs("div",{style:g,children:[t.jsx(te,{label:"自动同步",defaultChecked:!0,disabled:!0}),t.jsx(u,{children:"当前不可修改"})]}):t.jsxs("div",{style:g,children:[t.jsx(te,{label:"自动同步",checked:l,onCheckedChange:i}),t.jsx(u,{children:l?"已开启":"已关闭"})]})}function Ze(e){return e==="on"?`function Example() {
  const [checked, setChecked] = useState(true)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Switch label="自动同步" checked={checked} onCheckedChange={setChecked} />
      <span>{checked ? '已开启' : '已关闭'}</span>
    </div>
  )
}`:e==="disabled"?`function Example() {
  return <Switch label="自动同步" defaultChecked disabled />
}`:`function Example() {
  const [checked, setChecked] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Switch label="自动同步" checked={checked} onCheckedChange={setChecked} />
      <span>{checked ? '已开启' : '已关闭'}</span>
    </div>
  )
}`}function et({variant:e}){const l=a.useId(),i=e==="large"?"direct":"relay",[r,o]=a.useState(i);if(e==="multiple")return t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:l,style:f,children:"可用网络"}),t.jsxs(Z,{id:l,multiple:!0,size:3,defaultValue:["relay","direct"],children:[t.jsx("option",{value:"relay",children:"仅中继"}),t.jsx("option",{value:"direct",children:"直连优先"}),t.jsx("option",{value:"auto",children:"自动选择"})]})]});const d=e==="invalid";return t.jsxs("form",{style:C,onSubmit:s=>s.preventDefault(),onReset:()=>o(i),children:[t.jsx("label",{htmlFor:l,style:f,children:"网络模式"}),t.jsxs(Z,{id:l,name:"networkMode",defaultValue:d?"":i,required:!0,invalid:d,disabled:e==="disabled",size:e==="compact"?"sm":e==="large"?"lg":"md","aria-describedby":d?l+"-error":void 0,onChange:s=>o(s.currentTarget.value),children:[t.jsx("option",{value:"",disabled:!0,children:"请选择"}),t.jsxs("optgroup",{label:"连接方式",children:[t.jsx("option",{value:"relay",children:"仅中继"}),t.jsx("option",{value:"direct",children:e==="large"?"直连优先（跨网络时自动选择备用连接方式）":"直连优先"}),t.jsx("option",{value:"auto",disabled:!0,children:"自动选择（暂不可用）"})]})]}),d&&t.jsx("p",{id:l+"-error",style:T,children:"请选择连接方式"}),!d&&e!=="disabled"&&t.jsxs("div",{style:g,children:[t.jsx(S,{type:"reset",size:"sm",variant:"outline",children:"重置"}),t.jsx("span",{style:de,children:r==="direct"?"直连优先":"仅中继"})]})]})}function tt(e){return e==="multiple"?`<label htmlFor="modes">可用网络</label>
<NativeSelect id="modes" multiple size={3} defaultValue={['relay', 'direct']}>
  <option value="relay">仅中继</option>
  <option value="direct">直连优先</option>
  <option value="auto">自动选择</option>
</NativeSelect>`:`<label htmlFor="mode">网络模式</label>
<NativeSelect id="mode" name="networkMode" ${e==="invalid"?'required invalid defaultValue=""':e==="disabled"?'disabled defaultValue="relay"':e==="compact"?'size="sm" defaultValue="relay"':e==="large"?'size="lg" defaultValue="direct"':'defaultValue="relay"'}>
  <option value="" disabled>请选择</option>
  <option value="relay">仅中继</option>
  <option value="direct">${e==="large"?"直连优先（跨网络时自动选择备用连接方式）":"直连优先"}</option>
</NativeSelect>`}const U=[{value:"dev",label:"开发环境"},{value:"staging",label:"预发环境"},{value:"prod",label:"生产环境",disabled:!0}],lt=[{value:"zhang",label:"张伟"},{value:"li",label:"李娜"},{value:"wang",label:"王强"}];function at({variant:e}){const l=a.useId(),[i,r]=a.useState(""),[o,d]=a.useState("");if(e==="invalid"){const n=o==="",c=`${l}-error`;return t.jsxs("div",{style:{...h,maxWidth:320},children:[t.jsx("label",{htmlFor:`${l}-owner`,style:f,children:"负责人"}),t.jsx(W,{id:`${l}-owner`,options:lt,value:o,onValueChange:d,placeholder:"请选择负责人",invalid:n,"aria-describedby":n?c:void 0}),n&&t.jsx("p",{id:c,role:"alert",style:T,children:"请选择负责人"})]})}if(e==="disabled")return t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-env-disabled`,style:f,children:"部署环境"}),t.jsx(W,{id:`${l}-env-disabled`,options:U,value:"staging",disabled:!0})]});const s=U.find(n=>n.value===i)?.label;return t.jsxs("div",{style:h,children:[t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-env`,style:f,children:"部署环境"}),t.jsx(W,{id:`${l}-env`,options:U,value:i,onValueChange:r,placeholder:"请选择环境"})]}),t.jsx(u,{children:s?`当前环境：${s}`:"尚未选择环境"})]})}function st(e){return e==="invalid"?`function Example() {
  const options = [
    { value: 'zhang', label: '张伟' },
    { value: 'li', label: '李娜' },
    { value: 'wang', label: '王强' },
  ]
  const [owner, setOwner] = useState('')
  const invalid = owner === ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="owner">负责人</label>
      <Select
        id="owner"
        options={options}
        value={owner}
        onValueChange={setOwner}
        placeholder="请选择负责人"
        invalid={invalid}
      />
      {invalid && <p role="alert">请选择负责人</p>}
    </div>
  )
}`:e==="disabled"?`function Example() {
  const options = [
    { value: 'dev', label: '开发环境' },
    { value: 'staging', label: '预发环境' },
    { value: 'prod', label: '生产环境', disabled: true },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="deploy-env">部署环境</label>
      <Select id="deploy-env" options={options} value="staging" disabled />
    </div>
  )
}`:`function Example() {
  const options = [
    { value: 'dev', label: '开发环境' },
    { value: 'staging', label: '预发环境' },
    { value: 'prod', label: '生产环境', disabled: true },
  ]
  const [env, setEnv] = useState('')
  const current = options.find(option => option.value === env)?.label
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="deploy-env">部署环境</label>
      <Select
        id="deploy-env"
        options={options}
        value={env}
        onValueChange={setEnv}
        placeholder="请选择环境"
      />
      <span>{current ? '当前环境：' + current : '尚未选择环境'}</span>
    </div>
  )
}`}function nt({variant:e}){const[l,i]=a.useState(60),[r,o]=a.useState(8);return e==="disabled"?t.jsx(A,{label:"并发数",value:4,min:1,max:16,disabled:!0,unit:" 个"}):e==="range"?t.jsx(A,{label:"批量大小",value:r,onValueChange:o,min:1,max:16,step:1,unit:" 项"}):t.jsx(A,{label:"音量",value:l,onValueChange:i,min:0,max:100,step:1,unit:"%"})}function it(e){return e==="range"?`function Example() {
  const [batch, setBatch] = useState(8)
  return (
    <Slider
      label="批量大小"
      value={batch}
      onValueChange={setBatch}
      min={1}
      max={16}
      step={1}
      unit=" 项"
    />
  )
}`:e==="disabled"?`function Example() {
  return <Slider label="并发数" value={4} min={1} max={16} disabled unit=" 个" />
}`:`function Example() {
  const [volume, setVolume] = useState(60)
  return (
    <Slider
      label="音量"
      value={volume}
      onValueChange={setVolume}
      min={0}
      max={100}
      step={1}
      unit="%"
    />
  )
}`}const se=[{value:"shanghai",label:"上海",keywords:["shanghai","sh"]},{value:"beijing",label:"北京",keywords:["beijing","bj"]},{value:"shenzhen",label:"深圳",keywords:["shenzhen","sz"]},{value:"hangzhou",label:"杭州",keywords:["hangzhou","hz"]},{value:"chengdu",label:"成都",keywords:["chengdu","cd"]}],rt=[{value:"chen",label:"陈默"},{value:"lin",label:"林然"},{value:"zhou",label:"周屿",disabled:!0}];function ot({variant:e}){const l=a.useId(),[i,r]=a.useState(""),[o,d]=a.useState("");if(e==="invalid"){const n=o==="",c=`${l}-error`;return t.jsxs("div",{style:{...h,maxWidth:320},children:[t.jsx("label",{htmlFor:`${l}-member`,style:f,children:"评审人"}),t.jsx(K,{id:`${l}-member`,options:rt,value:o,onValueChange:d,placeholder:"搜索评审人",invalid:n,"aria-describedby":n?c:void 0}),n&&t.jsx("p",{id:c,role:"alert",style:T,children:"请选择评审人"})]})}const s=se.find(n=>n.value===i)?.label;return t.jsxs("div",{style:h,children:[t.jsxs("div",{style:C,children:[t.jsx("label",{htmlFor:`${l}-city`,style:f,children:"所在城市"}),t.jsx(K,{id:`${l}-city`,options:se,value:i,onValueChange:r,placeholder:"输入城市或拼音"})]}),t.jsx(u,{children:s?`已选择：${s}`:"未选择城市"})]})}function dt(e){return e==="invalid"?`function Example() {
  const options = [
    { value: 'chen', label: '陈默' },
    { value: 'lin', label: '林然' },
    { value: 'zhou', label: '周屿', disabled: true },
  ]
  const [member, setMember] = useState('')
  const invalid = member === ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="reviewer">评审人</label>
      <Combobox
        id="reviewer"
        options={options}
        value={member}
        onValueChange={setMember}
        placeholder="搜索评审人"
        invalid={invalid}
      />
      {invalid && <p role="alert">请选择评审人</p>}
    </div>
  )
}`:`function Example() {
  const options = [
    { value: 'shanghai', label: '上海', keywords: ['shanghai', 'sh'] },
    { value: 'beijing', label: '北京', keywords: ['beijing', 'bj'] },
    { value: 'shenzhen', label: '深圳', keywords: ['shenzhen', 'sz'] },
    { value: 'hangzhou', label: '杭州', keywords: ['hangzhou', 'hz'] },
    { value: 'chengdu', label: '成都', keywords: ['chengdu', 'cd'] },
  ]
  const [city, setCity] = useState('')
  const current = options.find(option => option.value === city)?.label
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="city">所在城市</label>
      <Combobox
        id="city"
        options={options}
        value={city}
        onValueChange={setCity}
        placeholder="输入城市或拼音"
      />
      <span>{current ? '已选择：' + current : '未选择城市'}</span>
    </div>
  )
}`}function ut({variant:e}){const[l,i]=a.useState("2026-12-31"),[r,o]=a.useState(""),[d,s]=a.useState("2026-12-31T10:30"),[n,c]=a.useState("2026-12"),[m,y]=a.useState("2026");return e==="datetime"?t.jsxs("div",{style:h,children:[t.jsx(P,{label:"定时发布时间",picker:"datetime",value:d,onValueChange:s}),t.jsx(u,{children:d?`已选：${d}`:"未选择日期时间"})]}):e==="month"?t.jsxs("div",{style:{...h,gap:14},children:[t.jsx(P,{label:"账单月份",picker:"month",value:n,onValueChange:c}),t.jsx(P,{label:"归档年份",picker:"year",value:m,onValueChange:y}),t.jsxs(u,{children:["月份：",n||"未选"," · 年份：",m||"未选"]})]}):e==="range"?t.jsxs("div",{style:h,children:[t.jsx(P,{label:"工作日截止日期",value:r,min:"2026-01-01",max:"2027-12-31",disabledDates:j=>j.getDay()===0||j.getDay()===6,onValueChange:o}),t.jsx(u,{children:r?`截止日期：${r}`:"仅限工作日可选（周末已禁用）"})]}):e==="disabled"?t.jsx(P,{label:"归档日期",defaultValue:"2026-01-15",disabled:!0}):t.jsxs("div",{style:h,children:[t.jsx(P,{label:"开始日期",value:l,presets:[{label:"今天",value:"2026-12-31"},{label:"元旦",value:"2027-01-01"},{label:"一周后",value:"2027-01-07"}],onValueChange:i}),t.jsx(u,{children:l?`开始日期：${l}`:"未设置开始日期"})]})}function ct(e){return e==="datetime"?'<DatePicker label="定时发布时间" picker="datetime" value={dt} onValueChange={setDt} />':e==="month"?`<DatePicker label="账单月份" picker="month" value={month} onValueChange={setMonth} />
<DatePicker label="归档年份" picker="year" value={year} onValueChange={setYear} />`:e==="range"?`<DatePicker
  label="工作日截止日期"
  min="2026-01-01"
  max="2027-12-31"
  disabledDates={date => date.getDay() === 0 || date.getDay() === 6}
  value={deadline}
  onValueChange={setDeadline}
/>`:e==="disabled"?'<DatePicker label="归档日期" defaultValue="2026-01-15" disabled />':`<DatePicker
  label="开始日期"
  value={start}
  presets={[
    { label: '今天', value: '2026-12-31' },
    { label: '元旦', value: '2027-01-01' },
    { label: '一周后', value: '2027-01-07' },
  ]}
  onValueChange={setStart}
/>`}function mt({variant:e}){const[l,i]=a.useState("09:30"),[r,o]=a.useState("14:25:30"),[d,s]=a.useState("15:00"),[n,c]=a.useState("10:30");return e==="seconds"?t.jsxs("div",{style:h,children:[t.jsx(V,{label:"精确触发时间",showSeconds:!0,minuteStep:1,secondStep:5,value:r,onValueChange:o}),t.jsx(u,{children:r?`触发时间：${r}`:"未设置"})]}):e==="ampm"?t.jsxs("div",{style:h,children:[t.jsx(V,{label:"12 小时制会议",use12Hours:!0,minuteStep:15,value:d,onValueChange:s}),t.jsx(u,{children:d?`24h 值：${d}`:"未设置"})]}):e==="range"?t.jsxs("div",{style:h,children:[t.jsx(V,{label:"工作时段预约",value:n,minTime:"09:00",maxTime:"18:00",minuteStep:15,onValueChange:c}),t.jsx(u,{children:n?`预约时间：${n}（限 09:00–18:00）`:"未设置预约时间"})]}):e==="disabled"?t.jsx(V,{label:"结束时间",defaultValue:"18:00",disabled:!0}):t.jsxs("div",{style:h,children:[t.jsx(V,{label:"提醒时间",value:l,presets:[{label:"上班 09:00",value:"09:00"},{label:"午后 14:00",value:"14:00"},{label:"日终 18:00",value:"18:00"}],onValueChange:i}),t.jsx(u,{children:l?`提醒时间：${l}`:"未设置提醒时间"})]})}function ht(e){return e==="seconds"?'<TimePicker label="精确触发时间" showSeconds minuteStep={1} secondStep={5} value={val} onValueChange={setVal} />':e==="ampm"?'<TimePicker label="12 小时制会议" use12Hours minuteStep={15} value={val} onValueChange={setVal} />':e==="range"?'<TimePicker label="工作时段预约" minTime="09:00" maxTime="18:00" minuteStep={15} value={val} onValueChange={setVal} />':e==="disabled"?'<TimePicker label="结束时间" defaultValue="18:00" disabled />':`<TimePicker
  label="提醒时间"
  value={remind}
  presets={[
    { label: '上班 09:00', value: '09:00' },
    { label: '午后 14:00', value: '14:00' },
    { label: '日终 18:00', value: '18:00' },
  ]}
  onValueChange={setRemind}
/>`}const pt=["#0f766e","#10b981","#0ea5e9","#6366f1","#f59e0b","#e11d48","#18181b"];function bt({variant:e}){const[l,i]=a.useState("#0f766e"),[r,o]=a.useState("#1d4ed8cc"),[d,s]=a.useState("#10b981");return e==="popover"?t.jsxs("div",{style:h,children:[t.jsx("span",{style:f,children:"弹层取色（含透明度）"}),t.jsx(O,{"aria-label":"弹层主题色",triggerMode:"popover",showAlpha:!0,value:r,onValueChange:o}),t.jsxs(u,{children:["当前色值：",r]})]}):e==="custom"?t.jsxs("div",{style:h,children:[t.jsx("span",{style:f,children:"品牌色板与透明度"}),t.jsx(O,{"aria-label":"强调色",showAlpha:!0,value:d,onValueChange:s,swatches:pt}),t.jsxs(u,{children:["当前色值：",d]})]}):t.jsxs("div",{style:h,children:[t.jsx("span",{style:f,children:"2D 色谱与格式切换"}),t.jsx(O,{"aria-label":"主题色",value:l,onValueChange:i}),t.jsxs(u,{children:["当前色值：",l]})]})}function ft(e){return e==="popover"?`<ColorPicker
  aria-label="弹层主题色"
  triggerMode="popover"
  showAlpha
  value={color}
  onValueChange={setColor}
/>`:e==="custom"?`<ColorPicker
  aria-label="强调色"
  showAlpha
  value={accent}
  onValueChange={setAccent}
  swatches={['#0f766e', '#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#e11d48', '#18181b']}
/>`:'<ColorPicker aria-label="主题色" value={color} onValueChange={setColor} />'}const ne=[{id:"design",label:"设计系统",children:[{id:"tokens",label:"令牌"},{id:"components",label:"组件",children:[{id:"button",label:"Button"},{id:"select",label:"Select"}]}]},{id:"docs",label:"文档",children:[{id:"guide",label:"接入指南"},{id:"changelog",label:"更新记录"}]}];function ue(e,l){for(const i of e){if(i.id===l)return i.label;if(i.children){const r=ue(i.children,l);if(r)return r}}}function vt({variant:e}){const[l,i]=a.useState(e==="selected"?"components":""),r=ue(ne,l);return t.jsxs("div",{style:h,children:[t.jsx("span",{style:f,children:"目标目录"}),t.jsx(Le,{nodes:ne,value:l,onValueChange:i,placeholder:"请选择目录","aria-label":"目标目录"}),t.jsx(u,{children:r?`已选择：${r}`:"未选择目录"})]})}function xt(e){return`function Example() {
  const nodes = [
    {
      id: 'design',
      label: '设计系统',
      children: [
        { id: 'tokens', label: '令牌' },
        {
          id: 'components',
          label: '组件',
          children: [
            { id: 'button', label: 'Button' },
            { id: 'select', label: 'Select' },
          ],
        },
      ],
    },
    {
      id: 'docs',
      label: '文档',
      children: [
        { id: 'guide', label: '接入指南' },
        { id: 'changelog', label: '更新记录' },
      ],
    },
  ]
  const [target, setTarget] = useState('${e==="selected"?"components":""}')
  return (
    <TreeSelect
      nodes={nodes}
      value={target}
      onValueChange={setTarget}
      placeholder="请选择目录"
      aria-label="目标目录"
    />
  )
}`}function gt({variant:e}){const[l,i]=a.useState(""),[r,o]=a.useState(e==="invalid"?"Wii UI":""),[d,s]=a.useState(e==="invalid"),[n,c]=a.useState(!1),[m,y]=a.useState(""),j=l.trim()===""?"请输入项目名称":void 0,v=r===""?"请输入项目标识":/^[a-z0-9-]+$/.test(r)?void 0:"仅支持小写字母、数字和连字符",B=()=>{if(s(!0),j||v){y("");return}c(!0),$(700).then(()=>{c(!1),y(l.trim())})};return t.jsxs(N.Root,{onSubmit:B,submitting:n,style:{...h,gap:16},children:[t.jsx(N.Field,{label:"项目名称",required:!0,error:d?j:void 0,children:w=>t.jsx(D,{...w,value:l,placeholder:"例如：文档中心",onChange:x=>i(x.target.value)})}),t.jsx(N.Field,{label:"项目标识",required:!0,error:d?v:void 0,hint:"用于访问路径，创建后不可修改",children:w=>t.jsx(D,{...w,value:r,placeholder:"例如：docs-center",onChange:x=>o(x.target.value)})}),t.jsxs("div",{style:g,children:[t.jsx(N.Submit,{loading:n,children:"创建项目"}),m&&t.jsxs(u,{children:["已创建项目：",m]})]})]})}function yt(e){return e==="invalid"?`function Example() {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('Wii UI')
  const [attempted, setAttempted] = useState(true)
  const nameError = name.trim() === '' ? '请输入项目名称' : undefined
  const slugError =
    slug === ''
      ? '请输入项目标识'
      : /^[a-z0-9-]+$/.test(slug)
        ? undefined
        : '仅支持小写字母、数字和连字符'
  return (
    <Form.Root onSubmit={() => setAttempted(true)}>
      <Form.Field label="项目名称" required error={attempted ? nameError : undefined}>
        {control => <Input {...control} value={name} onChange={e => setName(e.target.value)} />}
      </Form.Field>
      <Form.Field label="项目标识" required error={attempted ? slugError : undefined}>
        {control => <Input {...control} value={slug} onChange={e => setSlug(e.target.value)} />}
      </Form.Field>
      <Form.Submit>创建项目</Form.Submit>
    </Form.Root>
  )
}`:`function Example() {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const handleSubmit = async () => {
    if (name.trim() === '') return
    setSubmitting(true)
    await new Promise(resolve => setTimeout(resolve, 700))
    setSubmitting(false)
  }
  return (
    <Form.Root onSubmit={() => void handleSubmit()} submitting={submitting}>
      <Form.Field label="项目名称" required error={name.trim() === '' ? '请输入项目名称' : undefined}>
        {control => <Input {...control} value={name} onChange={e => setName(e.target.value)} />}
      </Form.Field>
      <Form.Field label="项目标识" required hint="用于访问路径，创建后不可修改">
        {control => <Input {...control} placeholder="例如：docs-center" />}
      </Form.Field>
      <Form.Submit loading={submitting}>创建项目</Form.Submit>
    </Form.Root>
  )
}`}function jt({variant:e}){return e==="single"?t.jsx(Y,{label:"选择配置文件",accept:".json",multiple:!1,onUpload:async l=>(await $(500),l.name.toLowerCase().endsWith(".json")?l.size>512*1024?{status:"failed",message:"超过 512 KB"}:{status:"success"}:{status:"skipped",message:"仅支持 JSON"})}):t.jsx(Y,{label:"批量上传图片或 PDF",accept:".png,.jpg,.jpeg,.pdf",multiple:!0,onUpload:async l=>{await $(600);const i=l.name.toLowerCase().split(".").pop()??"";return["png","jpg","jpeg","pdf"].includes(i)?l.size>2*1024*1024?{status:"failed",message:"超过 2 MB"}:{status:"success"}:{status:"skipped",message:"不支持的格式"}}})}function St(e){return e==="batch"?`function Example() {
  return (
    <FileUpload
      label="批量上传图片或 PDF"
      accept=".png,.jpg,.jpeg,.pdf"
      multiple
      onUpload={async file => {
        await new Promise(resolve => setTimeout(resolve, 600))
        const ext = file.name.toLowerCase().split('.').pop() ?? ''
        if (!['png', 'jpg', 'jpeg', 'pdf'].includes(ext)) {
          return { status: 'skipped', message: '不支持的格式' }
        }
        if (file.size > 2 * 1024 * 1024) {
          return { status: 'failed', message: '超过 2 MB' }
        }
        return { status: 'success' }
      }}
    />
  )
}`:`function Example() {
  return (
    <FileUpload
      label="选择配置文件"
      accept=".json"
      multiple={false}
      onUpload={async file => {
        await new Promise(resolve => setTimeout(resolve, 500))
        if (!file.name.toLowerCase().endsWith('.json')) {
          return { status: 'skipped', message: '仅支持 JSON' }
        }
        if (file.size > 512 * 1024) {
          return { status: 'failed', message: '超过 512 KB' }
        }
        return { status: 'success' }
      }}
    />
  )
}`}const Ct=[{id:"status",label:"状态",value:"进行中"},{id:"owner",label:"负责人",value:"林然"}];function kt({variant:e}){const[l,i]=a.useState(""),[r,o]=a.useState(Ct),[d,s]=a.useState(null);return e==="search"?t.jsxs("div",{style:{...h,maxWidth:520},children:[t.jsx(X,{query:l,onQueryChange:i,placeholder:"搜索任务",actions:t.jsx(S,{size:"sm",variant:"outline",disabled:l==="",onClick:()=>i(""),children:"清空"})}),t.jsx(u,{children:l?`正在搜索：${l}`:"输入关键词开始搜索"})]}):t.jsxs("div",{style:{...h,maxWidth:520},children:[t.jsx(X,{query:l,onQueryChange:n=>{i(n),s(null)},placeholder:"添加筛选条件",chips:r,onRemoveChip:n=>{o(c=>c.filter(m=>m.id!==n)),s(null)},onClearAll:()=>{o([]),i(""),s(null)},actions:t.jsx(S,{size:"sm",variant:"outline",onClick:()=>s(l),children:"保存筛选"})}),t.jsx(u,{children:d===null?"尚未保存筛选":`已保存筛选：${d||"全部条件"}`})]})}function wt(e){return e==="search"?`function Example() {
  const [query, setQuery] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 520 }}>
      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="搜索任务"
        actions={
          <Button size="sm" variant="outline" disabled={query === ''} onClick={() => setQuery('')}>
            清空
          </Button>
        }
      />
      <span>{query ? '正在搜索：' + query : '输入关键词开始搜索'}</span>
    </div>
  )
}`:`function Example() {
  const [query, setQuery] = useState('')
  const [chips, setChips] = useState([
    { id: 'status', label: '状态', value: '进行中' },
    { id: 'owner', label: '负责人', value: '林然' },
  ])
  const [saved, setSaved] = useState<string | null>(null)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 520 }}>
      <FilterBar
        query={query}
        onQueryChange={value => {
          setQuery(value)
          setSaved(null)
        }}
        placeholder="添加筛选条件"
        chips={chips}
        onRemoveChip={id => {
          setChips(prev => prev.filter(chip => chip.id !== id))
          setSaved(null)
        }}
        onClearAll={() => {
          setChips([])
          setQuery('')
          setSaved(null)
        }}
        actions={
          <Button size="sm" variant="outline" onClick={() => setSaved(query)}>
            保存筛选
          </Button>
        }
      />
      <span>{saved === null ? '尚未保存筛选' : '已保存筛选：' + (saved || '全部条件')}</span>
    </div>
  )
}`}const ie=[{value:"left",label:"左对齐"},{value:"center",label:"居中"},{value:"right",label:"右对齐"}],re=[{value:"manual",label:"手动发布"},{value:"schedule",label:"定时发布"},{value:"continuous",label:"持续部署"}];function Ft({variant:e}){const[l,i]=a.useState("left"),[r,o]=a.useState("schedule");if(e==="vertical"){const s=re.find(n=>n.value===r)?.label??"";return t.jsxs("div",{style:h,children:[t.jsx(J,{orientation:"vertical","aria-label":"发布方式",children:re.map(n=>t.jsx(S,{size:"sm",variant:r===n.value?"primary":"outline","aria-pressed":r===n.value,onClick:()=>o(n.value),children:n.label},n.value))}),t.jsxs(u,{children:["发布方式：",s]})]})}const d=ie.find(s=>s.value===l)?.label??"";return t.jsxs("div",{style:h,children:[t.jsx(J,{"aria-label":"文本对齐",children:ie.map(s=>t.jsx(S,{size:"sm",variant:l===s.value?"primary":"outline","aria-pressed":l===s.value,onClick:()=>i(s.value),children:s.label},s.value))}),t.jsxs(u,{children:["对齐方式：",d]})]})}function Bt(e){return e==="vertical"?`function Example() {
  const [mode, setMode] = useState('schedule')
  const modes = [
    { value: 'manual', label: '手动发布' },
    { value: 'schedule', label: '定时发布' },
    { value: 'continuous', label: '持续部署' },
  ]
  return (
    <ButtonGroup orientation="vertical" aria-label="发布方式">
      {modes.map(item => (
        <Button
          key={item.value}
          size="sm"
          variant={mode === item.value ? 'primary' : 'outline'}
          aria-pressed={mode === item.value}
          onClick={() => setMode(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}`:`function Example() {
  const [align, setAlign] = useState('left')
  const options = [
    { value: 'left', label: '左对齐' },
    { value: 'center', label: '居中' },
    { value: 'right', label: '右对齐' },
  ]
  return (
    <ButtonGroup aria-label="文本对齐">
      {options.map(item => (
        <Button
          key={item.value}
          size="sm"
          variant={align === item.value ? 'primary' : 'outline'}
          aria-pressed={align === item.value}
          onClick={() => setAlign(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}`}function It({variant:e}){const[l,i]=a.useState(!1),[r,o]=a.useState("");return e==="outline"?t.jsxs("div",{style:h,children:[t.jsx(G,{label:"发布版本",variant:"outline",size:"sm",onPrimaryClick:()=>o("已发布到预发环境"),items:[{id:"build",label:"仅构建，不发布",onSelect:()=>o("已完成构建")},{id:"prod",label:"发布到生产环境",danger:!0,onSelect:()=>o("已发布到生产环境")}]}),t.jsx(u,{children:r||"选择发布操作"})]}):e==="async"?t.jsxs("div",{style:h,children:[t.jsx(G,{label:"保存并发布",loading:l,onPrimaryClick:()=>{i(!0),o(""),$(900).then(()=>{i(!1),o("已保存并发布")})},items:[{id:"save-draft",label:"仅保存草稿",onSelect:()=>o("已保存草稿")},{id:"discard",label:"放弃更改",danger:!0,onSelect:()=>o("已放弃更改")}]}),t.jsx(u,{children:l?"发布中…":r||"待发布"})]}):t.jsxs("div",{style:h,children:[t.jsx(G,{label:"保存设置",onPrimaryClick:()=>o("已保存设置"),items:[{id:"export",label:"导出配置 JSON",onSelect:()=>o("已导出配置 JSON")},{id:"reset",label:"恢复默认值",danger:!0,onSelect:()=>o("已恢复默认值")}]}),t.jsx(u,{children:r||"选择保存操作"})]})}function Dt(e){return e==="outline"?`function Example() {
  const [message, setMessage] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="发布版本"
        variant="outline"
        size="sm"
        onPrimaryClick={() => setMessage('已发布到预发环境')}
        items={[
          { id: 'build', label: '仅构建，不发布', onSelect: () => setMessage('已完成构建') },
          {
            id: 'prod',
            label: '发布到生产环境',
            danger: true,
            onSelect: () => setMessage('已发布到生产环境'),
          },
        ]}
      />
      <span>{message || '选择发布操作'}</span>
    </div>
  )
}`:e==="async"?`function Example() {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const handlePublish = async () => {
    setSaving(true)
    setMessage('')
    await new Promise(resolve => setTimeout(resolve, 900))
    setSaving(false)
    setMessage('已保存并发布')
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="保存并发布"
        loading={saving}
        onPrimaryClick={() => void handlePublish()}
        items={[
          { id: 'save-draft', label: '仅保存草稿', onSelect: () => setMessage('已保存草稿') },
          {
            id: 'discard',
            label: '放弃更改',
            danger: true,
            onSelect: () => setMessage('已放弃更改'),
          },
        ]}
      />
      <span>{saving ? '发布中…' : message || '待发布'}</span>
    </div>
  )
}`:`function Example() {
  const [message, setMessage] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="保存设置"
        onPrimaryClick={() => setMessage('已保存设置')}
        items={[
          { id: 'export', label: '导出配置 JSON', onSelect: () => setMessage('已导出配置 JSON') },
          { id: 'reset', label: '恢复默认值', danger: true, onSelect: () => setMessage('已恢复默认值') },
        ]}
      />
      <span>{message || '选择保存操作'}</span>
    </div>
  )
}`}function Et({variant:e}){const l=`${a.useId()}-target`,[i,r]=a.useState(0);return e==="external"?t.jsx("div",{style:g,children:t.jsx(ee,{href:"https://react.dev/learn",external:!0,underline:"always",children:"React 学习指南"})}):t.jsxs("div",{style:g,children:[t.jsx(ee,{href:`#${l}`,underline:e==="always"?"always":"hover",onClick:()=>r(o=>o+1),children:"查看版本信息"}),t.jsxs(u,{id:l,children:["当前版本 0.0.0（点击 ",i," 次）"]})]})}function $t(e){return e==="external"?`function Example() {
  return (
    <Link href="https://react.dev/learn" external underline="always">
      React 学习指南
    </Link>
  )
}`:e==="always"?`function Example() {
  const [clicks, setClicks] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Link href="#version-info" underline="always" onClick={() => setClicks(c => c + 1)}>
        查看版本信息
      </Link>
      <span id="version-info">当前版本 0.0.0（点击 {clicks} 次）</span>
    </div>
  )
}`:`function Example() {
  const [clicks, setClicks] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Link href="#version-info" onClick={() => setClicks(c => c + 1)}>
        查看版本信息
      </Link>
      <span id="version-info">当前版本 0.0.0（点击 {clicks} 次）</span>
    </div>
  )
}`}const Ut={Button:{summary:"触发提交、保存或删除等操作，支持加载与禁用状态。",variants:[{id:"primary",label:"主要操作"},{id:"outline",label:"次要操作"},{id:"danger",label:"危险操作"},{id:"loading",label:"加载状态"}],compact:!0,render:e=>t.jsx(Oe,{variant:e},e),code:e=>We(e)},IconButton:{summary:"用图标表达单一操作，必须提供 aria-label。",variants:[{id:"ghost",label:"收藏切换"},{id:"outline",label:"刷新"},{id:"danger",label:"删除"}],compact:!0,render:e=>t.jsx(Ae,{variant:e},e),code:e=>Ge(e)},Input:{summary:"收集单行文本，支持尺寸、错误与禁用状态。",variants:[{id:"default",label:"基础输入"},{id:"invalid",label:"校验错误"},{id:"disabled",label:"禁用"},{id:"shape",label:"控件形状"}],render:e=>t.jsx(qe,{variant:e},e),code:e=>_e(e)},Textarea:{summary:"收集多行文本，支持错误态与快捷键提交。",variants:[{id:"default",label:"基础输入"},{id:"invalid",label:"校验错误"},{id:"shortcut",label:"快捷键提交"}],render:e=>t.jsx(Ue,{variant:e},e),code:e=>He(e)},Checkbox:{summary:"在一组独立选项中进行多选或勾选单项。",variants:[{id:"single",label:"单项勾选"},{id:"group",label:"多选组"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(Qe,{variant:e},e),code:e=>Je(e)},Radio:{summary:"在互斥选项中选择一项，支持卡片式分组。",variants:[{id:"default",label:"默认单选"},{id:"card",label:"卡片单选"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(Ke,{variant:e},e),code:e=>Ye(e)},Switch:{summary:"即时切换单个布尔设置，立即生效。",variants:[{id:"off",label:"默认关闭"},{id:"on",label:"默认开启"},{id:"disabled",label:"禁用"}],compact:!0,render:e=>t.jsx(Xe,{variant:e},e),code:e=>Ze(e)},NativeSelect:{summary:"原生表单选择、系统键盘和多选语义，使用统一输入框样式。",variants:[{id:"default",label:"默认"},{id:"compact",label:"紧凑"},{id:"large",label:"宽松长文本"},{id:"invalid",label:"校验错误"},{id:"disabled",label:"禁用"},{id:"multiple",label:"原生多选"}],render:e=>t.jsx(et,{variant:e},e),code:e=>tt(e)},Select:{summary:"从固定选项中选择一项，支持错误与禁用状态。",variants:[{id:"default",label:"默认"},{id:"invalid",label:"校验错误"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(at,{variant:e},e),code:e=>st(e)},Slider:{summary:"在连续区间内调整数值。",variants:[{id:"default",label:"百分比"},{id:"range",label:"数值区间"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(nt,{variant:e},e),code:e=>it(e)},Combobox:{summary:"在可搜索的选项列表中筛选并选择一项。",variants:[{id:"default",label:"搜索选择"},{id:"invalid",label:"校验错误"}],render:e=>t.jsx(ot,{variant:e},e),code:e=>dt(e)},DatePicker:{summary:"自绘弹出日历：支持日期、月份、年份、日期时间、快捷预设、范围与禁用日期。",variants:[{id:"default",label:"日期与预设"},{id:"datetime",label:"日期时间"},{id:"month",label:"月份与年份"},{id:"range",label:"禁用周末"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(ut,{variant:e},e),code:e=>ct(e)},TimePicker:{summary:"自绘多列时间面板：支持时分秒、12 小时制 AM/PM、步长、时间范围与快捷预设。",variants:[{id:"default",label:"时分与预设"},{id:"seconds",label:"含秒选择"},{id:"ampm",label:"12 小时制"},{id:"range",label:"工作时段"},{id:"disabled",label:"禁用"}],render:e=>t.jsx(mt,{variant:e},e),code:e=>ht(e)},ColorPicker:{summary:"2D HSV 色谱、色相/透明度滑块、HEX/RGB/HSL 格式切换、弹层模式与预设色板。",variants:[{id:"default",label:"2D 色谱面板"},{id:"popover",label:"弹层与透明度"},{id:"custom",label:"自定义色板"}],render:e=>t.jsx(bt,{variant:e},e),code:e=>ft(e)},TreeSelect:{summary:"从带层级的目录树中搜索并选择节点。",variants:[{id:"empty",label:"未选择"},{id:"selected",label:"预选节点"}],render:e=>t.jsx(vt,{variant:e},e),code:e=>xt(e)},Form:{summary:"组织带标签、提示与校验的表单字段并统一提交。",variants:[{id:"default",label:"基础表单"},{id:"invalid",label:"校验错误"}],render:e=>t.jsx(gt,{variant:e},e),code:e=>yt(e)},FileUpload:{summary:"选择本地文件并展示逐项上传结果与失败重试。",variants:[{id:"single",label:"单文件"},{id:"batch",label:"批量上传"}],render:e=>t.jsx(jt,{variant:e},e),code:e=>St(e)},FilterBar:{summary:"展示搜索框与已启用筛选条件，支持移除与清空。",variants:[{id:"chips",label:"筛选条件"},{id:"search",label:"仅搜索"}],render:e=>t.jsx(kt,{variant:e},e),code:e=>wt(e)},ButtonGroup:{summary:"将多个相关操作按钮组合排列。",variants:[{id:"horizontal",label:"水平分组"},{id:"vertical",label:"垂直分组"}],compact:!0,render:e=>t.jsx(Ft,{variant:e},e),code:e=>Bt(e)},SplitButton:{summary:"合并主操作与可选次要操作的下拉菜单。",variants:[{id:"primary",label:"主要操作"},{id:"outline",label:"次要操作"},{id:"async",label:"异步提交"}],compact:!0,render:e=>t.jsx(It,{variant:e},e),code:e=>Dt(e)},Link:{summary:"用于页面内或外部跳转的文本链接。",variants:[{id:"hover",label:"悬停下划线"},{id:"always",label:"始终下划线"},{id:"external",label:"外部链接"}],compact:!0,render:e=>t.jsx(Et,{variant:e},e),code:e=>$t(e)}};export{Ut as default,Ut as uiControlsDemos};
