import{c as je,k as be,n as we,r as a,j as e,B as Z,d as Ce,l as E,p as Pe,e as Ie,s as ze,_ as g,I as Me,C as He,P as Fe,f as We,U as Le}from"./index-DCKmM0Iv.js";import{C as Ne,D as Ee}from"./context-menu-YrJYjT3U.js";import{A as $e}from"./alert-dialog-CeXFIyRs.js";import{S as Oe,a as Ve,b as Ke,G as Ge}from"./layout-B6xMC8gh.js";import{T as qe}from"./data-tools-BcVvhp0i.js";import{B as _e,A as Ue,T as Je}from"./display-DHIKAL7q.js";import{N as Xe}from"./native-select-Cl80G3Bu.js";import{E as Ye,S as Qe,a as Ze,P as et,A as tt}from"./feedback-Bdv5M-vF.js";import{S as it}from"./switch-1dxlskdx.js";import{C as st}from"./card-g_3iUUjb.js";import{D as nt}from"./dropdown-menu-CeL46qmR.js";import"./dialog-DLVpoX8n.js";import"./search-input-DjPiELnK.js";import"./use-virtual-window-p7-gPASV.js";import"./virtualizer-Uvicuun7.js";const rt=[["line",{x1:"6",x2:"6",y1:"3",y2:"15",key:"17qcm7"}],["circle",{cx:"18",cy:"6",r:"3",key:"1h7g24"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}],["path",{d:"M18 9a9 9 0 0 1-9 9",key:"n2h4wq"}]],at=je("git-branch",rt);const ot=[["path",{d:"M12 20h.01",key:"zekei9"}],["path",{d:"M2 8.82a15 15 0 0 1 20 0",key:"dnpr2z"}],["path",{d:"M5 12.859a10 10 0 0 1 14 0",key:"1x1e6c"}],["path",{d:"M8.5 16.429a5 5 0 0 1 7 0",key:"1bycff"}]],lt=je("wifi",ot);function dt(t,i,s){if(i<=5+s*2)return Array.from({length:i},(p,f)=>f+1);const n=Math.max(2,t-s),r=Math.min(i-1,t+s),u=n>2,o=r<i-1,l=[1];if(u)l.push("ellipsis-left");else for(let p=2;p<n;p+=1)l.push(p);for(let p=n;p<=r;p+=1)l.push(p);if(o)l.push("ellipsis-right");else for(let p=r+1;p<i;p+=1)l.push(p);return l.push(i),l}function ct({page:t,totalPages:i,onPageChange:s,total:n,pageSize:r,pageSizeOptions:u,onPageSizeChange:o,siblingCount:l=1,showQuickJumper:p=!1,compact:f=!1,ariaLabel:L,className:C}){const T=be(),R=L??T("pagination"),{messages:$}=we(),N=Math.max(1,i),S=Math.max(1,Math.min(N,t)),[J,H]=a.useState(""),D=dt(S,N,l),I=()=>{const v=Number.parseInt(J.trim(),10);if(!Number.isNaN(v)){const z=Math.max(1,Math.min(N,v));s(z)}H("")},X=v=>{v.key==="Enter"&&(v.preventDefault(),I())};return e.jsxs("nav",{"aria-label":R,"data-wii-pagination":"","data-compact":f?"":void 0,className:E("wii-pagination",C),children:[n!==void 0&&e.jsx("span",{className:"wii-pagination-total",children:T("total",n)}),e.jsx(Z,{size:"sm",variant:"outline",disabled:S<=1,onClick:()=>s(S-1),children:$.previousPage}),f?e.jsxs("span",{className:"wii-pagination-compact","aria-current":"page",children:[S," / ",N]}):D.map(v=>typeof v=="number"?e.jsx(Z,{size:"sm",variant:v===S?"primary":"outline","aria-current":v===S?"page":void 0,onClick:()=>s(v),children:v},v):e.jsx("span",{className:"wii-pagination-ellipsis","aria-hidden":"true",children:"…"},v)),e.jsx(Z,{size:"sm",variant:"outline",disabled:S>=N,onClick:()=>s(S+1),children:$.nextPage}),r!==void 0&&u&&u.length>0&&o&&e.jsx(Xe,{size:"sm","aria-label":T("pageSize"),className:"wii-pagination-size",value:r,onChange:v=>o(Number(v.target.value)),children:u.map(v=>e.jsx("option",{value:v,children:T("perPage",v)},v))}),p&&e.jsxs("span",{className:"wii-pagination-jumper",children:[e.jsx("span",{children:T("jump")}),e.jsx(Ce,{type:"text",size:"sm",inputMode:"numeric","aria-label":T("jumpInput"),className:"wii-pagination-jump-input",value:J,placeholder:String(S),onChange:v=>H(v.target.value.replace(/[^\d]/g,"")),onKeyDown:X,onBlur:I}),e.jsx("span",{children:T("pageSuffix")})]})]})}function ut({label:t,value:i,delta:s,deltaTone:n="neutral",hint:r,className:u,...o}){return e.jsxs("div",{...o,"data-wii-statistic":"",className:E("wii-statistic",u),children:[e.jsx("div",{className:"wii-statistic-label",children:t}),e.jsxs("div",{className:"wii-statistic-value-row",children:[e.jsx("span",{className:"wii-statistic-value",children:i}),s!==void 0&&e.jsx("span",{className:"wii-statistic-delta","data-tone":n,children:s})]}),r&&e.jsx("div",{className:"wii-statistic-hint",children:r})]})}function pt({items:t,columns:i=2,className:s,style:n,...r}){return e.jsx("dl",{...r,"data-wii-description":"",className:E("wii-description",s),style:{gridTemplateColumns:`repeat(${i}, minmax(0, 1fr))`,...n},children:t.map(u=>e.jsxs("div",{className:"wii-description-item",style:u.span?{gridColumn:`span ${u.span}`}:void 0,children:[e.jsx("dt",{className:"wii-description-label",children:u.label}),e.jsx("dd",{className:"wii-description-value",children:u.value})]},u.key))})}function mt({status:t="info",title:i,description:s,actions:n,icon:r,className:u,...o}){return e.jsxs("section",{...o,role:t==="error"?"alert":"status","data-wii-result":"","data-status":t,className:E("wii-result",u),children:[r&&e.jsx("div",{className:"wii-result-icon","aria-hidden":"true",children:r}),e.jsx("h3",{className:"wii-result-title",children:i}),s&&e.jsx("p",{className:"wii-result-description",children:s}),n&&e.jsx("div",{className:"wii-result-actions",children:n})]})}function gt({items:t,separator:i="/",maxItems:s,className:n,...r}){const u=be(),[o,l]=a.useState(!1),p=!o&&s!==void 0&&s>=2&&t.length>s,f=p?[t[0],...t.slice(-(s-1))]:t,L=p?t.length-s:0;return e.jsx("nav",{...r,"aria-label":r["aria-label"]??u("breadcrumbNav"),"data-wii-breadcrumb":"",className:E("wii-breadcrumb",n),children:e.jsx("ol",{className:"wii-breadcrumb-list",children:f.map((C,T)=>{const R=T===f.length-1,$=p&&T===0;return e.jsxs("li",{className:"wii-breadcrumb-item",children:[R?e.jsx("span",{"aria-current":"page",className:"wii-breadcrumb-current",children:C.label}):C.href?e.jsx("a",{href:C.href,className:"wii-breadcrumb-link",onClick:C.onClick,children:C.label}):e.jsx("button",{type:"button",className:"wii-breadcrumb-link",onClick:C.onClick,children:C.label}),!R&&e.jsx("span",{className:"wii-breadcrumb-sep","aria-hidden":"true",children:i}),$&&e.jsxs(e.Fragment,{children:[e.jsx("button",{type:"button",className:"wii-breadcrumb-link wii-breadcrumb-ellipsis","aria-label":u("expandCollapsedPath",L),onClick:()=>l(!0),children:"…"}),e.jsx("span",{className:"wii-breadcrumb-sep","aria-hidden":"true",children:i})]})]},C.id)})})})}function ht({items:t,className:i,onKeyDown:s,...n}){const r=a.useRef(null),u=o=>{if(s?.(o),o.defaultPrevented)return;const l=Array.from(r.current?.querySelectorAll('[role="menuitem"]:not([disabled])')??[]);if(l.length===0)return;const p=l.indexOf(document.activeElement);o.key==="ArrowDown"?(o.preventDefault(),l[(p+1)%l.length]?.focus()):o.key==="ArrowUp"?(o.preventDefault(),l[(p-1+l.length)%l.length]?.focus()):o.key==="Home"?(o.preventDefault(),l[0]?.focus()):o.key==="End"&&(o.preventDefault(),l[l.length-1]?.focus())};return e.jsx("div",{...n,ref:r,role:"menu","data-wii-menu":"",className:E("wii-menu-list",i),onKeyDown:u,children:t.map(o=>e.jsxs("button",{type:"button",role:"menuitem",disabled:o.disabled,"data-danger":o.danger?"":void 0,className:"wii-menu-item",onClick:o.onSelect,children:[e.jsx("span",{children:o.label}),o.shortcut&&e.jsx("kbd",{className:"wii-kbd",children:o.shortcut})]},o.id))})}function xt({trigger:t,content:i,openDelay:s=120,closeDelay:n=150,className:r}){const{dir:u}=we(),o=Pe(),[l,p]=a.useState(!1),f=a.useRef(null),L=a.useRef(null),C=a.useRef(null),T=a.useId(),R=a.useId(),[$,N]=a.useState(0),[S,J]=a.useState({top:8,left:8,side:"bottom",maxHeight:320,transformOrigin:"top left"}),H=(D,I)=>{if(f.current&&(clearTimeout(f.current),f.current=null),I<=0){p(D);return}f.current=setTimeout(()=>{f.current=null,p(D)},I)};return a.useEffect(()=>{if(!l)return;o.pushOverlay(R);const D=()=>{N(o.getOverlayIndex(R));const z=L.current?.getBoundingClientRect(),O=C.current?.getBoundingClientRect();z&&J(ze(z,{width:O?.width||240,height:O?.height||100},{width:window.innerWidth,height:window.innerHeight},{preferredSide:"bottom",align:"start",sideOffset:6,padding:8,direction:u}))},I=requestAnimationFrame(D);window.addEventListener("scroll",D,!0),window.addEventListener("resize",D);const X=z=>{z.key==="Escape"&&o.isTopOverlay(R)&&(z.preventDefault(),z.stopPropagation(),f.current&&(clearTimeout(f.current),f.current=null),p(!1))},v=z=>{if(!o.isTopOverlay(R))return;const O=z.target;O&&(L.current?.contains(O)||C.current?.contains(O))||p(!1)};return document.addEventListener("keydown",X,!0),document.addEventListener("pointerdown",v,!0),()=>{cancelAnimationFrame(I),window.removeEventListener("scroll",D,!0),window.removeEventListener("resize",D),document.removeEventListener("keydown",X,!0),document.removeEventListener("pointerdown",v,!0),o.popOverlay(R)}},[o,l,R,u]),e.jsxs("span",{ref:L,"data-wii-hover-card":"",className:E("wii-hover-card-wrap",r),onPointerEnter:()=>H(!0,s),onPointerLeave:()=>H(!1,n),onFocusCapture:()=>H(!0,0),onBlurCapture:D=>{const I=D.relatedTarget;!D.currentTarget.contains(I)&&!C.current?.contains(I)&&H(!1,0)},children:[e.jsx("span",{"aria-describedby":l?T:void 0,children:t}),l&&e.jsx(Ie,{children:e.jsx("div",{ref:C,id:T,role:"dialog","data-side":S.side,className:"wii-hover-card-content",style:{position:"fixed",top:`${S.top}px`,left:`${S.left}px`,maxHeight:`${S.maxHeight}px`,overflowY:"auto",transformOrigin:S.transformOrigin,zIndex:118+$*10},onPointerEnter:()=>H(!0,0),onPointerLeave:()=>H(!1,n),children:i})})]})}const vt=g(tt,"Alert"),w=g($e,"AlertDialog","Root"),W=g(Ue,"Avatar"),j=g(_e,"Badge"),yt=g(gt,"Breadcrumb"),c=g(Z,"Button"),k=g(st,"Card","Root"),q=g(He,"Checkbox"),B=g(Ne,"ContextMenu","Root"),re=g(pt,"Description"),b=g(Ee,"Drawer","Root"),P=g(nt,"DropdownMenu","Root"),ae=g(Ye,"Empty"),ft=g(Ge,"Grid"),Se=g(xt,"HoverCard"),te=g(Me,"IconButton"),se=g(Ce,"Input"),ce=g(ht,"Menu"),jt=g(ct,"Pagination"),M=g(Fe,"Popover","Root"),oe=g(et,"Progress"),bt=g(mt,"Result"),ke=g(Ke,"ScrollArea"),ne=g(Ve,"Separator"),F=g(Ze,"Skeleton"),ee=g(Qe,"Spinner"),_=g(Oe,"Stack"),Be=g(ut,"Statistic"),Te=g(it,"Switch"),d=g(qe,"Table","Root"),V=g(Je,"Tag"),A=g(We,"Tooltip","Root"),wt=g(Le,"UIProvider"),m={display:"grid",gap:12,width:"100%",maxWidth:600,minWidth:0},y={display:"flex",alignItems:"center",flexWrap:"wrap",gap:8,minWidth:0},le={margin:0,color:"var(--wii-muted)",fontSize:"0.8125rem",lineHeight:1.6},x={color:"var(--wii-muted)",fontSize:"0.8125rem",lineHeight:1.5},K={display:"grid",gap:6,minWidth:0},G={color:"var(--wii-text)",fontSize:"0.8125rem",fontWeight:550},U={minWidth:0,padding:"10px 12px",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-control)",background:"var(--wii-surface)",color:"var(--wii-text)",font:"inherit",textAlign:"left"},De={display:"grid",gap:12,padding:16,border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container)",background:"var(--wii-surface)",minWidth:0},de=`data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0d8068"/><circle cx="32" cy="25" r="11" fill="#d7f3e8"/><path d="M12 64c2-15 11-22 20-22s18 7 20 22" fill="#d7f3e8"/></svg>')}`;function h({children:t}){return e.jsx("p",{"aria-live":"polite",style:le,children:t})}function Ct(){const[t,i]=a.useState(!1);return e.jsxs("div",{style:m,children:[e.jsx("div",{style:y,children:e.jsxs(A.Root,{delayDuration:120,children:[e.jsx(A.Trigger,{children:e.jsx(c,{variant:"outline",onClick:()=>i(!0),children:t?"已复制":"复制链接"})}),e.jsx(A.Content,{children:t?"链接已复制":"复制当前条目链接"})]})}),e.jsxs(h,{children:["最近操作：",t?"已复制链接":"尚未复制"]})]})}function St(){const[t,i]=a.useState(!1),[s,n]=a.useState("尚未选择"),r=a.useId();return e.jsxs("div",{style:m,children:[e.jsx("p",{id:r,style:le,children:"此处仅查看操作说明，不会修改数据。"}),e.jsxs("div",{style:y,children:[e.jsxs(A.Root,{delayDuration:120,children:[e.jsx(A.Trigger,{children:e.jsx(c,{variant:"outline","aria-describedby":r,onClick:()=>i(!0),children:"查看快捷键"})}),e.jsx(A.Content,{children:"⌘K 打开命令面板，⌘/ 查看全部快捷键"})]}),e.jsxs(P.Root,{children:[e.jsx(P.Trigger,{children:e.jsx(te,{"aria-label":"更多说明","aria-describedby":r,tooltip:"打开说明菜单",children:"⋯"})}),e.jsxs(P.Content,{children:[e.jsx(P.Item,{onSelect:()=>n("查看列表"),children:"查看列表"}),e.jsx(P.Item,{onSelect:()=>n("了解详情"),children:"了解详情"})]})]})]}),e.jsxs(h,{children:["最近操作：",t?"已打开快捷键列表":"尚未打开"," · ",s]})]})}function kt(){const[t,i]=a.useState(null),s="MacBook-Pro-Backend-"+"LongDeviceName".repeat(16)+" · 这是一段需要完整阅读的设备连接说明。";return e.jsxs("div",{style:m,children:[e.jsxs(A.Root,{delayDuration:120,children:[e.jsx(A.Trigger,{children:e.jsx(c,{variant:"outline","data-testid":"edge-anchor",children:"边缘设备提示"})}),e.jsx(A.Content,{children:s})]}),e.jsx("div",{ref:i,"data-testid":"local-tooltip-portal",style:{position:"relative",transform:"translate(14px, 8px) scale(.95)",height:0}}),e.jsx(wt,{portalContainer:t,children:e.jsx("div",{"data-testid":"tooltip-scroll-container",style:{overflow:"auto",height:136,border:"1px solid var(--wii-border)"},children:e.jsx("div",{style:{height:410,padding:18},children:e.jsxs(A.Root,{delayDuration:120,children:[e.jsx(A.Trigger,{children:e.jsx(c,{variant:"outline",children:"局部容器提示"})}),e.jsx(A.Content,{sideOffset:10,children:"滚动区域内的说明 · LongDeviceName"})]})})})}),e.jsx("p",{style:le,children:"提示在窗口边缘自动调整方位，长文本按可用空间换行。"})]})}const Bt=`
<Tooltip.Root>
  <Tooltip.Trigger>
    <Button variant="outline">边缘设备提示</Button>
  </Tooltip.Trigger>
  <Tooltip.Content sideOffset={6}>MacBook-Pro-Backend-LongDeviceName · 设备连接说明</Tooltip.Content>
</Tooltip.Root>
`,Tt=`
import { useState } from 'react'
import { Button, Tooltip } from '@weimin96/wiui'

function CopyLinkButton() {
  const [copied, setCopied] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Tooltip.Root delayDuration={120}>
        <Tooltip.Trigger>
          <Button variant="outline" onClick={() => setCopied(true)}>
            {copied ? '已复制' : '复制链接'}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>{copied ? '链接已复制' : '复制当前条目链接'}</Tooltip.Content>
      </Tooltip.Root>
      <p>最近操作：{copied ? '已复制链接' : '尚未复制'}</p>
    </div>
  )
}
`,Dt=`
import { useId, useState } from 'react'
import { Button, DropdownMenu, IconButton, Tooltip } from '@weimin96/wiui'

function ShortcutTooltip() {
  const [opened, setOpened] = useState(false)
  const [menuAction, setMenuAction] = useState('尚未选择')
  const description = useId()
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <p id={description}>此处仅查看操作说明，不会修改数据。</p>
      <Tooltip.Root delayDuration={120}>
        <Tooltip.Trigger>
          <Button variant="outline" aria-describedby={description} onClick={() => setOpened(true)}>
            查看快捷键
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>⌘K 打开命令面板，⌘/ 查看全部快捷键</Tooltip.Content>
      </Tooltip.Root>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <IconButton aria-label="更多说明" aria-describedby={description} tooltip="打开说明菜单">⋯</IconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => setMenuAction('查看列表')}>查看列表</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => setMenuAction('了解详情')}>了解详情</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <p>最近操作：{opened ? '已打开快捷键列表' : '尚未打开'} · {menuAction}</p>
    </div>
  )
}
`;function At(){const[t,i]=a.useState(!1),[s,n]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsxs(k.Root,{interactive:!0,selected:t,children:[e.jsxs(k.Header,{children:[e.jsx(k.Title,{children:e.jsx(k.PrimaryAction,{onClick:()=>n("打开规则"),children:"邮件通知"})}),e.jsx(k.Actions,{children:e.jsx(q,{"aria-label":"选择邮件通知",checked:t,onChange:r=>{const u=r.target.checked;i(u),n(u?"勾选卡片":"取消勾选")}})})]}),e.jsx(k.Content,{children:"收件人 24 人 · 模板 3 个 · 最近修改于 10:24"}),e.jsxs(k.Footer,{children:[e.jsx(j,{tone:"success",children:"已启用"}),e.jsx("span",{style:x,children:"类型：规则"})]})]}),e.jsxs(h,{children:["选中：",t?"是":"否"," · 最近操作：",s]})]})}function Rt(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsxs(k.Root,{padding:"none",gap:"none",children:[e.jsxs(k.Header,{appearance:"subtle",density:"compact",divider:!0,children:[e.jsxs(k.Heading,{leading:e.jsx(at,{}),children:[e.jsx(k.Title,{as:"h3",children:"每日构建摘要"}),e.jsx(k.Description,{truncate:!0,children:"main 分支 · 今天 09:42"})]}),e.jsxs(k.Actions,{children:[e.jsx(c,{size:"sm",variant:"ghost",onClick:()=>i("查看变更"),children:"查看变更"}),e.jsxs(P.Root,{children:[e.jsx(P.Trigger,{children:e.jsx(te,{"aria-label":"更多卡片操作",children:"⋯"})}),e.jsxs(P.Content,{children:[e.jsx(P.Item,{onSelect:()=>i("复制标识"),children:"复制标识"}),e.jsx(P.Separator,{}),e.jsx(P.Item,{danger:!0,onSelect:()=>i("归档卡片"),children:"归档"})]})]})]})]}),e.jsx(k.Content,{style:{padding:"0.75rem 1rem"},children:"12 个任务通过，耗时 4 分 18 秒。"}),e.jsx(k.Footer,{padding:"sm",children:e.jsx(j,{tone:"success",children:"构建成功"})})]}),e.jsxs(h,{children:["最近操作：",t]})]})}const Pt=`
import { useState } from 'react'
import { Badge, Card, Checkbox } from '@weimin96/wiui'

function RuleCard() {
  const [selected, setSelected] = useState(false)
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Card.Root interactive selected={selected}>
        <Card.Header>
          <Card.Title>
            <Card.PrimaryAction onClick={() => setLastAction('打开规则')}>邮件通知</Card.PrimaryAction>
          </Card.Title>
          <Card.Actions>
            <Checkbox
              aria-label="选择邮件通知"
              checked={selected}
              onChange={event => {
                const next = event.target.checked
                setSelected(next)
                setLastAction(next ? '勾选卡片' : '取消勾选')
              }}
            />
          </Card.Actions>
        </Card.Header>
        <Card.Content>收件人 24 人 · 模板 3 个 · 最近修改于 10:24</Card.Content>
        <Card.Footer>
          <Badge tone="success">已启用</Badge>
          <span>类型：规则</span>
        </Card.Footer>
      </Card.Root>
      <p>选中：{selected ? '是' : '否'} · 最近操作：{lastAction}</p>
    </div>
  )
}
`,It=`
import { useState } from 'react'
import { GitBranch } from 'lucide-react'
import { Badge, Button, Card, DropdownMenu, IconButton } from '@weimin96/wiui'

function BuildCard() {
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Card.Root padding="none" gap="none">
        <Card.Header appearance="subtle" density="compact" divider>
          <Card.Heading leading={<GitBranch />}>
            <Card.Title as="h3">每日构建摘要</Card.Title>
            <Card.Description truncate>main 分支 · 今天 09:42</Card.Description>
          </Card.Heading>
          <Card.Actions>
            <Button size="sm" variant="ghost" onClick={() => setLastAction('查看变更')}>查看变更</Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <IconButton aria-label="更多卡片操作">⋯</IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content>
                <DropdownMenu.Item onSelect={() => setLastAction('复制标识')}>复制标识</DropdownMenu.Item>
                <DropdownMenu.Separator />
                <DropdownMenu.Item danger onSelect={() => setLastAction('归档卡片')}>归档</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Card.Actions>
        </Card.Header>
        <Card.Content style={{ padding: '0.75rem 1rem' }}>12 个任务通过，耗时 4 分 18 秒。</Card.Content>
        <Card.Footer padding="sm">
          <Badge tone="success">构建成功</Badge>
        </Card.Footer>
      </Card.Root>
      <p>最近操作：{lastAction}</p>
    </div>
  )
}
`;function zt(){const t=i=>({"--wii-motion-segment-index":i});return e.jsxs("svg",{width:"14",height:"14",viewBox:"0 0 24 24",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",fill:"none",children:[e.jsx("circle",{cx:"12",cy:"20",r:"1","data-wii-motion-segment":"",style:t(0),fill:"currentColor",stroke:"none"}),e.jsx("path",{d:"M9 16a4 4 0 0 1 6 0","data-wii-motion-segment":"",style:t(1)}),e.jsx("path",{d:"M6 12.5a8.5 8.5 0 0 1 12 0","data-wii-motion-segment":"",style:t(2)}),e.jsx("path",{d:"M3 9a13 13 0 0 1 18 0","data-wii-motion-segment":"",style:t(3)})]})}function Mt(){return e.jsxs("div",{style:y,children:[e.jsx(j,{tone:"success",children:"运行中"}),e.jsx(j,{tone:"warning",children:"待同步"}),e.jsx(j,{tone:"danger",children:"已停用"}),e.jsx(j,{variant:"plain",tone:"success",dot:!0,pulse:!0,children:"协作中"}),e.jsx(j,{variant:"plain",tone:"warning",dot:!0,children:"待处理"}),e.jsx(j,{variant:"plain",tone:"danger",dot:!0,children:"异常"}),e.jsx(j,{variant:"plain",tone:"neutral",dot:!0,children:"离线"}),e.jsx(j,{variant:"plain",tone:"primary",dot:!0,children:"已就绪"}),e.jsx(j,{variant:"plain",tone:"primary",dot:!1,children:"已配置"}),e.jsx(j,{variant:"plain",tone:"success",indicator:e.jsx(lt,{size:14}),pulse:!0,children:"在线"}),e.jsx(j,{variant:"plain",tone:"success",indicator:e.jsx(zt,{}),pulse:!0,pulsePattern:"stagger",children:"信号在线"})]})}function Ht(){return e.jsxs("div",{style:y,children:[e.jsx(j,{tone:"primary",children:"v2.8"}),e.jsx(j,{tone:"neutral",children:"只读"}),e.jsx(j,{tone:"neutral",children:"共 12 项"})]})}const Ft=`
import { Badge } from '@weimin96/wiui'
import { Wifi } from 'lucide-react'
import type { CSSProperties } from 'react'

function SegmentedSignalIcon() {
  const order = (index: number) => ({ '--wii-motion-segment-index': index } as CSSProperties)
  return <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
    <circle cx="12" cy="20" r="1" data-wii-motion-segment="" style={order(0)} fill="currentColor" stroke="none" />
    <path d="M9 16a4 4 0 0 1 6 0" data-wii-motion-segment="" style={order(1)} />
    <path d="M6 12.5a8.5 8.5 0 0 1 12 0" data-wii-motion-segment="" style={order(2)} />
    <path d="M3 9a13 13 0 0 1 18 0" data-wii-motion-segment="" style={order(3)} />
  </svg>
}

export function ServiceBadges() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge tone="success">运行中</Badge>
      <Badge tone="warning">待同步</Badge>
      <Badge tone="danger">已停用</Badge>
      <Badge variant="plain" tone="success" dot pulse>协作中</Badge>
      <Badge variant="plain" tone="warning" dot>待处理</Badge>
      <Badge variant="plain" tone="danger" dot>异常</Badge>
      <Badge variant="plain" tone="neutral" dot>离线</Badge>
      <Badge variant="plain" tone="primary" dot>已就绪</Badge>
      <Badge variant="plain" tone="primary" dot={false}>已配置</Badge>
      <Badge variant="plain" tone="success" indicator={<Wifi size={14} />} pulse>在线</Badge>
      <Badge variant="plain" tone="success" indicator={<SegmentedSignalIcon />} pulse pulsePattern="stagger">信号在线</Badge>
    </div>
  )
}
`,Wt=`
import { Badge } from '@weimin96/wiui'

export function ReleaseBadges() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge tone="primary">v2.8</Badge>
      <Badge tone="neutral">只读</Badge>
      <Badge tone="neutral">共 12 项</Badge>
    </div>
  )
}
`,ie=["仅内部","含敏感字段","可导出"];function Lt(){const[t,i]=a.useState(ie);return e.jsxs("div",{style:m,children:[e.jsx("div",{style:y,children:t.length>0?t.map(s=>e.jsx(V,{removable:!0,removeLabel:`移除标签 ${s}`,onRemove:()=>i(n=>n.filter(r=>r!==s)),children:s},s)):e.jsx("span",{style:x,children:"标签已清空"})}),t.length<ie.length&&e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(ie),children:"恢复标签"})}),e.jsxs(h,{children:["剩余 ",t.length," 个标签"]})]})}function Nt(){return e.jsxs("div",{style:y,children:[e.jsx(V,{tone:"primary",children:"平台工程"}),e.jsx(V,{tone:"success",children:"已验证"}),e.jsx(V,{tone:"warning",children:"待复核"}),e.jsx(V,{tone:"danger",children:"已阻塞"}),e.jsx(V,{tone:"neutral",children:"只读"})]})}const Et=`
import { useState } from 'react'
import { Button, Tag } from '@weimin96/wiui'

const initialTags = ['仅内部', '含敏感字段', '可导出']

function EditableTags() {
  const [tags, setTags] = useState(initialTags)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {tags.length > 0 ? (
          tags.map(tag => (
            <Tag
              key={tag}
              removable
              removeLabel={'移除标签 ' + tag}
              onRemove={() => setTags(previous => previous.filter(item => item !== tag))}
            >
              {tag}
            </Tag>
          ))
        ) : (
          <span>标签已清空</span>
        )}
      </div>
      {tags.length < initialTags.length && (
        <Button size="sm" variant="outline" onClick={() => setTags(initialTags)}>
          恢复标签
        </Button>
      )}
      <p>剩余 {tags.length} 个标签</p>
    </div>
  )
}
`,$t=`
import { Tag } from '@weimin96/wiui'

export function TagTones() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Tag tone="primary">平台工程</Tag>
      <Tag tone="success">已验证</Tag>
      <Tag tone="warning">待复核</Tag>
      <Tag tone="danger">已阻塞</Tag>
      <Tag tone="neutral">只读</Tag>
    </div>
  )
}
`;function Ot(){const t=e.jsxs("svg",{width:"18",height:"18",viewBox:"0 0 24 24",stroke:"currentColor",strokeWidth:"1.7",fill:"none","aria-hidden":"true",children:[e.jsx("rect",{x:"3",y:"4",width:"18",height:"12",rx:"2"}),e.jsx("path",{d:"M8 20h8M12 16v4"})]});return e.jsxs(_,{direction:"horizontal",align:"center",gap:"sm",children:[e.jsx(W,{alt:"工作设备",fallback:t,size:"md",shape:"rounded",decorative:!0}),e.jsx("strong",{children:"工作设备"}),e.jsx(W,{alt:"备用设备",fallback:t,size:"lg",shape:"rounded"})]})}function Vt(){return e.jsxs("div",{style:y,children:[e.jsxs("span",{style:y,children:[e.jsx(W,{src:de,alt:"林安",size:"sm"}),e.jsx("span",{style:x,children:"林安"})]}),e.jsxs("span",{style:y,children:[e.jsx(W,{alt:"周屿",fallback:"周",size:"md"}),e.jsx("span",{style:x,children:"周屿"})]}),e.jsxs("span",{style:y,children:[e.jsx(W,{alt:"陈默",fallback:"陈",size:"lg"}),e.jsx("span",{style:x,children:"陈默"})]})]})}function Kt(){const[t,i]=a.useState(!1);return e.jsxs("div",{style:m,children:[e.jsxs("div",{style:y,children:[e.jsx(W,{src:t?"data:image/png;base64,invalid":de,alt:"林安",fallback:"林",size:"lg"},t?"broken":"ok"),e.jsxs("div",{style:{display:"grid",gap:2},children:[e.jsx("strong",{children:"林安"}),e.jsx("span",{style:x,children:"平台工程"})]})]}),e.jsx(Te,{checked:t,onCheckedChange:i,label:"模拟图片加载失败"}),e.jsxs(h,{children:["当前显示：",t?"姓名首字回退":"头像图片"]})]})}const Gt=`
import { Avatar } from '@weimin96/wiui'

export function MemberAvatars() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
      <Avatar src="/avatar.png" alt="林安" fallback="林" size="sm" />
      <Avatar alt="周屿" fallback="周" size="md" />
      <Avatar alt="陈默" fallback="陈" size="lg" />
    </div>
  )
}
`,qt=`
import { useState } from 'react'
import { Avatar, Switch } from '@weimin96/wiui'

function AvatarFallback() {
  const [broken, setBroken] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Avatar
        key={broken ? 'broken' : 'ok'}
        src={broken ? 'data:image/png;base64,invalid' : '/avatar.png'}
        alt="林安"
        fallback="林"
        size="lg"
      />
      <Switch checked={broken} onCheckedChange={setBroken} label="模拟图片加载失败" />
      <p>当前显示：{broken ? '姓名首字回退' : '头像图片'}</p>
    </div>
  )
}
`;function _t(){const[t,i]=a.useState("week"),s=t==="week";return e.jsxs("div",{style:m,children:[e.jsxs("div",{style:y,children:[e.jsx(c,{size:"sm",variant:s?"primary":"outline",onClick:()=>i("week"),children:"本周"}),e.jsx(c,{size:"sm",variant:s?"outline":"primary",onClick:()=>i("month"),children:"本月"})]}),e.jsx(Be,{label:"已完成任务",value:s?"128 项":"542 项",delta:s?"+12.4%":"+8.1%",deltaTone:"positive",hint:s?"较上周":"较上月"})]})}function Ut(){const[t,i]=a.useState(!1);return e.jsxs("div",{style:m,children:[e.jsx(Be,{label:"同步成功率",value:t?"96.4%":"92.1%",delta:t?"+1.9%":"-2.3%",deltaTone:t?"positive":"negative",hint:t?"高于目标 95%":"目标 95%"}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(s=>!s),children:t?"查看异常样本":"查看正常样本"})}),e.jsxs(h,{children:["当前样本：",t?"正常":"异常"]})]})}const Jt=`
import { useState } from 'react'
import { Button, Statistic } from '@weimin96/wiui'

function TaskStatistic() {
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const weekly = period === 'week'
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button size="sm" variant={weekly ? 'primary' : 'outline'} onClick={() => setPeriod('week')}>本周</Button>
        <Button size="sm" variant={weekly ? 'outline' : 'primary'} onClick={() => setPeriod('month')}>本月</Button>
      </div>
      <Statistic
        label="已完成任务"
        value={weekly ? '128 项' : '542 项'}
        delta={weekly ? '+12.4%' : '+8.1%'}
        deltaTone="positive"
        hint={weekly ? '较上周' : '较上月'}
      />
    </div>
  )
}
`,Xt=`
import { useState } from 'react'
import { Button, Statistic } from '@weimin96/wiui'

function SuccessRateStatistic() {
  const [healthy, setHealthy] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Statistic
        label="同步成功率"
        value={healthy ? '96.4%' : '92.1%'}
        delta={healthy ? '+1.9%' : '-2.3%'}
        deltaTone={healthy ? 'positive' : 'negative'}
        hint={healthy ? '高于目标 95%' : '目标 95%'}
      />
      <Button size="sm" variant="outline" onClick={() => setHealthy(value => !value)}>
        {healthy ? '查看异常样本' : '查看正常样本'}
      </Button>
      <p>当前样本：{healthy ? '正常' : '异常'}</p>
    </div>
  )
}
`;function Yt(){return e.jsx(re,{columns:2,items:[{key:"project",label:"项目名称",value:"邮件通知"},{key:"env",label:"环境",value:"生产"},{key:"owner",label:"负责人",value:"林安"},{key:"synced",label:"最近同步",value:"今天 10:24"}]})}function Qt(){return e.jsx(re,{columns:3,items:[{key:"service",label:"服务",value:"notify-worker"},{key:"version",label:"版本",value:"v2.8.1"},{key:"status",label:"状态",value:"运行中"},{key:"trigger",label:"触发条件",value:"构建失败或部署完成",span:3}]})}const Zt=`
import { Description } from '@weimin96/wiui'

export function ProjectInfo() {
  return (
    <Description
      columns={2}
      items={[
        { key: 'project', label: '项目名称', value: '邮件通知' },
        { key: 'env', label: '环境', value: '生产' },
        { key: 'owner', label: '负责人', value: '林安' },
        { key: 'synced', label: '最近同步', value: '今天 10:24' },
      ]}
    />
  )
}
`,ei=`
import { Description } from '@weimin96/wiui'

export function ServiceInfo() {
  return (
    <Description
      columns={3}
      items={[
        { key: 'service', label: '服务', value: 'notify-worker' },
        { key: 'version', label: '版本', value: 'v2.8.1' },
        { key: 'status', label: '状态', value: '运行中' },
        { key: 'trigger', label: '触发条件', value: '构建失败或部署完成', span: 3 },
      ]}
    />
  )
}
`,ti={info:{title:"维护窗口",body:"今晚 23:00 至 23:30 进行数据库升级。",action:"查看安排",done:"已打开维护安排"},success:{title:"配置已发布",body:"4 个服务已更新，预发布环境校验通过。",action:"查看记录",done:"已打开发布记录"},warning:{title:"待确认变更",body:"有 2 条本地配置尚未发布。",action:"查看变更",done:"已查看 2 条待发布配置"},danger:{title:"同步失败",body:"无法连接数据源，最近一次重试仍然失败。",action:"重试",done:"已重新发起同步"}};function ii({kind:t}){const[i,s]=a.useState("未操作"),n=ti[t];return e.jsxs("div",{style:m,children:[e.jsx(vt,{variant:t,title:n.title,action:e.jsx(c,{size:"sm",variant:t==="danger"?"danger":"outline",onClick:()=>s(n.done),children:n.action}),children:n.body}),e.jsxs(h,{children:["最近操作：",i]})]})}const si=`
import { Alert, Button } from '@weimin96/wiui'

export function MaintenanceAlert() {
  return (
    <Alert
      variant="info"
      title="维护窗口"
      action={<Button size="sm" variant="outline">查看安排</Button>}
    >
      今晚 23:00 至 23:30 进行数据库升级。
    </Alert>
  )
}
`,ni=`
import { Alert, Button } from '@weimin96/wiui'

export function PublishedAlert() {
  return (
    <Alert
      variant="success"
      title="配置已发布"
      action={<Button size="sm" variant="outline">查看记录</Button>}
    >
      4 个服务已更新，预发布环境校验通过。
    </Alert>
  )
}
`,ri=`
import { Alert, Button } from '@weimin96/wiui'

export function PendingChangesAlert() {
  return (
    <Alert
      variant="warning"
      title="待确认变更"
      action={<Button size="sm" variant="outline">查看变更</Button>}
    >
      有 2 条本地配置尚未发布。
    </Alert>
  )
}
`,ai=`
import { Alert, Button } from '@weimin96/wiui'

export function SyncFailedAlert() {
  return (
    <Alert
      variant="danger"
      title="同步失败"
      action={<Button size="sm" variant="danger">重试</Button>}
    >
      无法连接数据源，最近一次重试仍然失败。
    </Alert>
  )
}
`;function oi(){const[t,i]=a.useState(42);return e.jsxs("div",{style:m,children:[e.jsx(oe,{label:"上传安装包",value:t,showValue:!0}),e.jsxs("div",{style:y,children:[e.jsx(c,{size:"sm",variant:"primary",disabled:t>=100,onClick:()=>i(s=>Math.min(100,s+18)),children:"推进 18%"}),e.jsx(c,{size:"sm",variant:"outline",disabled:t===42,onClick:()=>i(42),children:"重置"})]}),e.jsxs(h,{children:["当前阶段：",t>=100?"已完成":"上传中"]})]})}function li(){const[t,i]=a.useState(!1);return e.jsxs("div",{style:m,children:[t?e.jsx(h,{children:"统计已取消"}):e.jsx(oe,{label:"正在统计文件数"}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(s=>!s),children:t?"重新统计":"取消统计"})})]})}function di(){const[t,i]=a.useState(!1);return e.jsxs("div",{style:m,children:[e.jsx(oe,{label:"导出完成",value:100,showValue:!0}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",disabled:t,onClick:()=>i(!0),children:t?"已确认":"确认结果"})}),e.jsxs(h,{children:["导出 128 / 128 个文件",t?" · 已确认":""]})]})}const ci=`
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function UploadProgress() {
  const [value, setValue] = useState(42)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Progress label="上传安装包" value={value} showValue />
      <div style={{ display: 'flex', gap: 8 }}>
        <Button
          size="sm"
          variant="primary"
          disabled={value >= 100}
          onClick={() => setValue(current => Math.min(100, current + 18))}
        >
          推进 18%
        </Button>
        <Button size="sm" variant="outline" disabled={value === 42} onClick={() => setValue(42)}>
          重置
        </Button>
      </div>
      <p>当前阶段：{value >= 100 ? '已完成' : '上传中'}</p>
    </div>
  )
}
`,ui=`
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function CountingProgress() {
  const [cancelled, setCancelled] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      {cancelled ? <p>统计已取消</p> : <Progress label="正在统计文件数" />}
      <Button size="sm" variant="outline" onClick={() => setCancelled(value => !value)}>
        {cancelled ? '重新统计' : '取消统计'}
      </Button>
    </div>
  )
}
`,pi=`
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function ExportProgress() {
  const [confirmed, setConfirmed] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Progress label="导出完成" value={100} showValue />
      <Button
        size="sm"
        variant="outline"
        disabled={confirmed}
        onClick={() => setConfirmed(true)}
      >
        {confirmed ? '已确认' : '确认结果'}
      </Button>
      <p>导出 128 / 128 个文件{confirmed ? ' · 已确认' : ''}</p>
    </div>
  )
}
`,mi=[{id:"lin",name:"林安",action:"已更新通知模板"},{id:"zhou",name:"周屿",action:"已发布 v2.8.1"},{id:"chen",name:"陈默",action:"已创建发布计划"}];function gi({mode:t}){const[i,s]=a.useState(!0);return e.jsxs("div",{style:m,children:[e.jsx("div",{"aria-busy":i,style:De,children:t==="card"?i?e.jsxs(e.Fragment,{children:[e.jsxs("div",{style:y,children:[e.jsx(F,{width:36,height:36,circle:!0}),e.jsxs("div",{style:{display:"grid",gap:6,flex:1},children:[e.jsx(F,{width:"38%",height:12}),e.jsx(F,{width:"26%",height:10})]})]}),e.jsx(F,{height:72}),e.jsx(F,{width:"76%",height:12})]}):e.jsxs("div",{style:{display:"grid",gap:6},children:[e.jsx("strong",{children:"发布计划 v2.8"}),e.jsx("span",{style:x,children:"变更窗口：今晚 23:00"}),e.jsx("span",{style:x,children:"包含 6 个服务，3 项待确认"})]}):i?e.jsx("div",{style:{display:"grid",gap:12},children:[0,1,2].map(n=>e.jsxs("div",{style:y,children:[e.jsx(F,{width:28,height:28,circle:!0}),e.jsxs("div",{style:{display:"grid",gap:6,flex:1},children:[e.jsx(F,{width:"42%",height:12}),e.jsx(F,{width:"64%",height:10})]})]},n))}):e.jsx("div",{style:{display:"grid",gap:10},children:mi.map(n=>e.jsxs("div",{style:y,children:[e.jsx(W,{alt:n.name,fallback:n.name.slice(0,1),size:"sm"}),e.jsxs("span",{style:{fontSize:"0.875rem"},children:[n.name," · ",n.action]})]},n.id))})}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>s(n=>!n),children:i?"显示已加载内容":"重新显示占位"})})]})}const hi=`
import { useState } from 'react'
import { Button, Skeleton } from '@weimin96/wiui'

function PlanSkeleton() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div
        aria-busy={loading}
        style={{ display: 'grid', gap: 12, width: '100%', padding: 16, border: '1px solid var(--wii-border)', borderRadius: 12 }}
      >
        {loading ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={36} height={36} circle />
              <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                <Skeleton width="38%" height={12} />
                <Skeleton width="26%" height={10} />
              </div>
            </div>
            <Skeleton height={72} />
            <Skeleton width="76%" height={12} />
          </>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            <strong>发布计划 v2.8</strong>
            <span>变更窗口：今晚 23:00</span>
            <span>包含 6 个服务，3 项待确认</span>
          </div>
        )}
      </div>
      <Button size="sm" variant="outline" onClick={() => setLoading(value => !value)}>
        {loading ? '显示已加载内容' : '重新显示占位'}
      </Button>
    </div>
  )
}
`,xi=`
import { useState } from 'react'
import { Avatar, Button, Skeleton } from '@weimin96/wiui'

const people = [
  { id: 'lin', name: '林安', action: '已更新通知模板' },
  { id: 'zhou', name: '周屿', action: '已发布 v2.8.1' },
  { id: 'chen', name: '陈默', action: '已创建发布计划' },
]

function MemberListSkeleton() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div aria-busy={loading} style={{ display: 'grid', gap: 12, width: '100%' }}>
        {loading
          ? [0, 1, 2].map(index => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Skeleton width={28} height={28} circle />
                <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                  <Skeleton width="42%" height={12} />
                  <Skeleton width="64%" height={10} />
                </div>
              </div>
            ))
          : people.map(person => (
              <div key={person.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar alt={person.name} fallback={person.name.slice(0, 1)} size="sm" />
                <span>{person.name} · {person.action}</span>
              </div>
            ))}
      </div>
      <Button size="sm" variant="outline" onClick={() => setLoading(value => !value)}>
        {loading ? '显示已加载内容' : '重新显示占位'}
      </Button>
    </div>
  )
}
`;function vi(){return e.jsxs("div",{style:y,children:[e.jsxs("span",{style:y,children:[e.jsx(ee,{size:"sm",label:"检查更新中"}),e.jsx("span",{style:x,children:"检查更新"})]}),e.jsxs("span",{style:y,children:[e.jsx(ee,{size:"md",label:"正在同步配置"}),e.jsx("span",{style:x,children:"同步配置"})]}),e.jsxs("span",{style:y,children:[e.jsx(ee,{size:"lg",label:"正在初始化工作区"}),e.jsx("span",{style:x,children:"初始化工作区"})]})]})}function yi(){const[t,i]=a.useState(!0);return e.jsxs("div",{style:m,children:[e.jsxs("div",{style:{...De,gap:10},children:[e.jsxs("div",{style:y,children:[t?e.jsx(ee,{label:"正在获取成员列表"}):e.jsx("span",{"aria-hidden":"true",children:"✓"}),e.jsx("strong",{children:t?"正在获取成员列表":"成员列表已更新"})]}),e.jsx("span",{style:x,children:t?"最近更新于 10:24":"共 18 位成员"})]}),e.jsx(Te,{checked:t,onCheckedChange:i,label:"显示加载状态"})]})}const fi=`
import { Spinner } from '@weimin96/wiui'

export function LoadingSizes() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="sm" label="检查更新中" />检查更新
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="md" label="正在同步配置" />同步配置
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="lg" label="正在初始化工作区" />初始化工作区
      </span>
    </div>
  )
}
`,ji=`
import { useState } from 'react'
import { Spinner, Switch } from '@weimin96/wiui'

function MemberListLoading() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {loading ? <Spinner label="正在获取成员列表" /> : <span aria-hidden="true">✓</span>}
        <strong>{loading ? '正在获取成员列表' : '成员列表已更新'}</strong>
      </div>
      <span>{loading ? '最近更新于 10:24' : '共 18 位成员'}</span>
      <Switch checked={loading} onCheckedChange={setLoading} label="显示加载状态" />
    </div>
  )
}
`;function bi(){const[t,i]=a.useState(!1);return t?e.jsxs("div",{style:m,children:[e.jsxs("div",{style:{...U,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12},children:[e.jsxs("div",{style:{display:"grid",gap:2},children:[e.jsx("strong",{children:"未命名模板"}),e.jsx("span",{style:x,children:"刚刚创建"})]}),e.jsx(c,{size:"sm",variant:"ghost",onClick:()=>i(!1),children:"撤销"})]}),e.jsx(h,{children:"已创建 1 个模板"})]}):e.jsx("div",{style:m,children:e.jsx(ae,{variant:"initial",title:"还没有通知模板",description:"创建模板后，可复用到多个触发规则。",action:e.jsx(c,{size:"sm",variant:"primary",onClick:()=>i(!0),children:"新建模板"})})})}function wi(){const[t,i]=a.useState(!1);return t?e.jsxs("div",{style:m,children:[e.jsxs("div",{style:{...U,display:"grid",gap:6},children:[e.jsx("strong",{children:"2 条通知记录"}),e.jsx("span",{style:x,children:"发布成功 · 邮件通知"}),e.jsx("span",{style:x,children:"构建失败 · Webhook"})]}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(!1),children:"恢复筛选"})})]}):e.jsx("div",{style:m,children:e.jsx(ae,{variant:"filtered",title:"没有符合条件的通知",description:"当前筛选：最近 24 小时 · 仅失败",action:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(!0),children:"清除筛选"})})})}function Ci(){const[t,i]=a.useState(!1);return t?e.jsx("div",{style:m,children:e.jsxs("div",{style:{...U,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12},children:[e.jsxs("div",{style:{display:"grid",gap:2},children:[e.jsx("strong",{children:"最近通知"}),e.jsx("span",{style:x,children:"已加载 3 条记录"})]}),e.jsx(c,{size:"sm",variant:"ghost",onClick:()=>i(!1),children:"模拟失败"})]})}):e.jsx("div",{style:m,children:e.jsx(ae,{variant:"error",title:"通知记录加载失败",description:"服务暂时不可用，请稍后重试。",action:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i(!0),children:"重试"})})})}const Si=`
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function EmptyTemplates() {
  const [created, setCreated] = useState(false)
  if (created) {
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: 12, border: '1px solid var(--wii-border)', borderRadius: 8 }}>
          <div>
            <strong>未命名模板</strong>
            <p style={{ margin: 0 }}>刚刚创建</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setCreated(false)}>撤销</Button>
        </div>
      </div>
    )
  }
  return (
    <Empty
      variant="initial"
      title="还没有通知模板"
      description="创建模板后，可复用到多个触发规则。"
      action={
        <Button size="sm" variant="primary" onClick={() => setCreated(true)}>
          新建模板
        </Button>
      }
    />
  )
}
`,ki=`
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function FilteredNotifications() {
  const [cleared, setCleared] = useState(false)
  if (cleared) {
    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <strong>2 条通知记录</strong>
          <span>发布成功 · 邮件通知</span>
          <span>构建失败 · Webhook</span>
        </div>
        <Button size="sm" variant="outline" onClick={() => setCleared(false)}>
          恢复筛选
        </Button>
      </div>
    )
  }
  return (
    <Empty
      variant="filtered"
      title="没有符合条件的通知"
      description="当前筛选：最近 24 小时 · 仅失败"
      action={
        <Button size="sm" variant="outline" onClick={() => setCleared(true)}>
          清除筛选
        </Button>
      }
    />
  )
}
`,Bi=`
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function RetryNotifications() {
  const [loaded, setLoaded] = useState(false)
  if (loaded) {
    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
        <div>
          <strong>最近通知</strong>
          <p style={{ margin: 0 }}>已加载 3 条记录</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setLoaded(false)}>
          模拟失败
        </Button>
      </div>
    )
  }
  return (
    <Empty
      variant="error"
      title="通知记录加载失败"
      description="服务暂时不可用，请稍后重试。"
      action={
        <Button size="sm" variant="outline" onClick={() => setLoaded(true)}>
          重试
        </Button>
      }
    />
  )
}
`,Ti={success:{icon:"✓",title:"版本已发布",description:"v2.8.1 已部署到生产环境。",action:"查看发布记录",done:"已打开 v2.8.1 发布记录",color:"var(--wii-success)"},warning:{icon:"!",title:"部分资源未就绪",description:"3 项资源中有 1 项仍在校验。",action:"查看待处理项",done:"待处理：storage-bucket",color:"var(--wii-warning)"},error:{icon:"×",title:"配置校验失败",description:"2 个字段缺少必填值，未应用本次变更。",action:"返回修改",done:"已定位到 2 个缺失字段",color:"var(--wii-danger)"}};function Di({kind:t}){const[i,s]=a.useState("未操作"),n=Ti[t],r=e.jsx("span",{style:{display:"grid",placeItems:"center",width:36,height:36,borderRadius:999,background:`color-mix(in srgb, ${n.color} 14%, transparent)`,color:n.color,fontWeight:700},children:n.icon});return e.jsxs("div",{style:m,children:[e.jsx(bt,{status:t,icon:r,title:n.title,description:n.description,actions:e.jsx(c,{size:"sm",variant:t==="error"?"outline":"primary",onClick:()=>s(n.done),children:n.action})}),e.jsxs(h,{children:["最近操作：",i]})]})}const Ai=`
import { Button, Result } from '@weimin96/wiui'

export function PublishedResult() {
  return (
    <Result
      status="success"
      icon={<span aria-hidden="true">✓</span>}
      title="版本已发布"
      description="v2.8.1 已部署到生产环境。"
      actions={<Button size="sm" variant="primary">查看发布记录</Button>}
    />
  )
}
`,Ri=`
import { Button, Result } from '@weimin96/wiui'

export function PartialResult() {
  return (
    <Result
      status="warning"
      icon={<span aria-hidden="true">!</span>}
      title="部分资源未就绪"
      description="3 项资源中有 1 项仍在校验。"
      actions={<Button size="sm" variant="primary">查看待处理项</Button>}
    />
  )
}
`,Pi=`
import { Button, Result } from '@weimin96/wiui'

export function ValidationResult() {
  return (
    <Result
      status="error"
      icon={<span aria-hidden="true">×</span>}
      title="配置校验失败"
      description="2 个字段缺少必填值，未应用本次变更。"
      actions={<Button size="sm" variant="outline">返回修改</Button>}
    />
  )
}
`,Y=["工作台","配置中心","通知渠道","邮件通知"];function ue({separator:t}){const[i,s]=a.useState(Y.length),n=Y.slice(0,i),r=n.at(-1)??"工作台";return e.jsxs("div",{style:m,children:[e.jsx(yt,{separator:t,items:n.map((u,o)=>({id:u,label:u,onClick:()=>s(o+1)}))}),e.jsxs("div",{style:y,children:[e.jsxs(h,{children:["当前页：",r]}),i<Y.length&&e.jsx(c,{size:"sm",variant:"outline",onClick:()=>s(Y.length),children:"返回邮件通知"})]})]})}const Ii=`
import { useState } from 'react'
import { Breadcrumb, Button } from '@weimin96/wiui'

const trail = ['工作台', '配置中心', '通知渠道', '邮件通知']

function ChannelBreadcrumb() {
  const [depth, setDepth] = useState(trail.length)
  const visible = trail.slice(0, depth)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Breadcrumb
        separator="/"
        items={visible.map((label, index) => ({
          id: label,
          label,
          onClick: () => setDepth(index + 1),
        }))}
      />
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <p style={{ margin: 0 }}>当前页：{visible.at(-1) ?? '工作台'}</p>
        {depth < trail.length && (
          <Button size="sm" variant="outline" onClick={() => setDepth(trail.length)}>
            返回邮件通知
          </Button>
        )}
      </div>
    </div>
  )
}
`,zi=`
import { useState } from 'react'
import { Breadcrumb, Button } from '@weimin96/wiui'

const trail = ['工作台', '配置中心', '通知渠道', '邮件通知']

function ChannelBreadcrumb() {
  const [depth, setDepth] = useState(trail.length)
  const visible = trail.slice(0, depth)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Breadcrumb
        separator="›"
        items={visible.map((label, index) => ({
          id: label,
          label,
          onClick: () => setDepth(index + 1),
        }))}
      />
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <p style={{ margin: 0 }}>当前页：{visible.at(-1) ?? '工作台'}</p>
        {depth < trail.length && (
          <Button size="sm" variant="outline" onClick={() => setDepth(trail.length)}>
            返回邮件通知
          </Button>
        )}
      </div>
    </div>
  )
}
`;function pe({initialPage:t,totalPages:i,totalItems:s,pageSize:n}){const[r,u]=a.useState(t),o=(r-1)*n+1,l=Math.min(r*n,s);return e.jsxs("div",{style:m,children:[e.jsx(jt,{page:r,totalPages:i,onPageChange:u,ariaLabel:"通知列表分页"}),e.jsx("div",{style:U,children:e.jsxs("span",{style:x,"aria-live":"polite",children:["第 ",r," 页 · 第 ",o,"–",l," 条，共 ",s," 条"]})})]})}const Mi=`
import { useState } from 'react'
import { Pagination } from '@weimin96/wiui'

function NotificationPager() {
  const [page, setPage] = useState(1)
  const totalItems = 48
  const pageSize = 8
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Pagination page={page} totalPages={6} onPageChange={setPage} ariaLabel="通知列表分页" />
      <p>第 {page} 页 · 第 {start}–{end} 条，共 {totalItems} 条</p>
    </div>
  )
}
`,Hi=`
import { useState } from 'react'
import { Pagination } from '@weimin96/wiui'

function NotificationPager() {
  const [page, setPage] = useState(6)
  const totalItems = 96
  const pageSize = 8
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Pagination page={page} totalPages={12} onPageChange={setPage} ariaLabel="通知列表分页" />
      <p>第 {page} 页 · 第 {start}–{end} 条，共 {totalItems} 条</p>
    </div>
  )
}
`;function me({mode:t}){const[i,s]=a.useState("未操作"),[n,r]=a.useState("updated");if(t==="sort"){const o=[{id:"updated",label:n==="updated"?"✓ 按更新时间":"按更新时间",onSelect:()=>r("updated")},{id:"name",label:n==="name"?"✓ 按名称":"按名称",onSelect:()=>r("name")}];return e.jsxs("div",{style:{...m,maxWidth:280},children:[e.jsx(ce,{"aria-label":"排序方式",items:o}),e.jsxs(h,{children:["当前排序：",n==="updated"?"按更新时间":"按名称"]})]})}const u=[{id:"rename",label:"重命名",shortcut:"F2",onSelect:()=>s("重命名")},{id:"copy",label:"复制链接",shortcut:"⌘C",onSelect:()=>s("已复制链接")},{id:"archive",label:"归档",disabled:!0,onSelect:()=>s("归档不可用")},{id:"delete",label:"删除",danger:!0,onSelect:()=>s("已选择删除")}];return e.jsxs("div",{style:{...m,maxWidth:280},children:[e.jsx(ce,{"aria-label":"文件操作",items:u}),e.jsxs(h,{children:["最近操作：",i]})]})}const Fi=`
import { useState } from 'react'
import { Menu, type MenuItem } from '@weimin96/wiui'

function FileMenu() {
  const [lastAction, setLastAction] = useState('未操作')
  const items: MenuItem[] = [
    { id: 'rename', label: '重命名', shortcut: 'F2', onSelect: () => setLastAction('重命名') },
    { id: 'copy', label: '复制链接', shortcut: '⌘C', onSelect: () => setLastAction('已复制链接') },
    { id: 'archive', label: '归档', disabled: true, onSelect: () => setLastAction('归档不可用') },
    { id: 'delete', label: '删除', danger: true, onSelect: () => setLastAction('已选择删除') },
  ]
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 280 }}>
      <Menu aria-label="文件操作" items={items} />
      <p>最近操作：{lastAction}</p>
    </div>
  )
}
`,Wi=`
import { useState } from 'react'
import { Menu } from '@weimin96/wiui'

function SortMenu() {
  const [sort, setSort] = useState<'updated' | 'name'>('updated')
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 280 }}>
      <Menu
        aria-label="排序方式"
        items={[
          {
            id: 'updated',
            label: sort === 'updated' ? '✓ 按更新时间' : '按更新时间',
            onSelect: () => setSort('updated'),
          },
          {
            id: 'name',
            label: sort === 'name' ? '✓ 按名称' : '按名称',
            onSelect: () => setSort('name'),
          },
        ]}
      />
      <p>当前排序：{sort === 'updated' ? '按更新时间' : '按名称'}</p>
    </div>
  )
}
`;function Li(){const[t,i]=a.useState("https://hooks.example.com/notify"),[s,n]=a.useState("whsec_2f8c9a1d");return e.jsx("div",{style:{...m,maxWidth:440},children:e.jsxs(_,{gap:"md",children:[e.jsxs("div",{style:K,children:[e.jsx("label",{htmlFor:"demo-stack-webhook",style:G,children:"Webhook 地址"}),e.jsx(se,{id:"demo-stack-webhook",value:t,onChange:r=>i(r.target.value)})]}),e.jsxs("div",{style:K,children:[e.jsx("label",{htmlFor:"demo-stack-secret",style:G,children:"签名密钥"}),e.jsx(se,{id:"demo-stack-secret",value:s,onChange:r=>n(r.target.value)})]}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>{i("https://hooks.example.com/notify"),n("whsec_2f8c9a1d")},children:"恢复默认"})})]})})}const ge=[{id:"all",label:"全部 12",summary:"全部通知"},{id:"failed",label:"失败 2",summary:"仅失败"},{id:"pending",label:"待重试 1",summary:"待重试"}];function Ni(){const[t,i]=a.useState("all"),s=ge.find(n=>n.id===t);return e.jsx("div",{style:m,children:e.jsxs(_,{direction:"horizontal",gap:"sm",wrap:!0,align:"center",children:[ge.map(n=>e.jsx(c,{size:"sm",variant:t===n.id?"primary":"outline","aria-pressed":t===n.id,onClick:()=>i(n.id),children:n.label},n.id)),e.jsxs("span",{style:{...x,marginLeft:"auto"},children:["当前：",s?.summary??"全部通知"]})]})})}const Ei=`
import { useState } from 'react'
import { Button, Input, Stack } from '@weimin96/wiui'

function WebhookFields() {
  const [webhook, setWebhook] = useState('https://hooks.example.com/notify')
  const [secret, setSecret] = useState('whsec_2f8c9a1d')
  return (
    <Stack gap="md" style={{ maxWidth: 440 }}>
      <label style={{ display: 'grid', gap: 6 }}>
        Webhook 地址
        <Input value={webhook} onChange={event => setWebhook(event.target.value)} />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>
        签名密钥
        <Input value={secret} onChange={event => setSecret(event.target.value)} />
      </label>
      <div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setWebhook('https://hooks.example.com/notify')
            setSecret('whsec_2f8c9a1d')
          }}
        >
          恢复默认
        </Button>
      </div>
    </Stack>
  )
}
`,$i=`
import { useState } from 'react'
import { Button, Stack } from '@weimin96/wiui'

const filters = [
  { id: 'all', label: '全部 12', summary: '全部通知' },
  { id: 'failed', label: '失败 2', summary: '仅失败' },
  { id: 'pending', label: '待重试 1', summary: '待重试' },
] as const

function NotificationFilters() {
  const [scope, setScope] = useState<(typeof filters)[number]['id']>('all')
  const active = filters.find(item => item.id === scope)
  return (
    <Stack direction="horizontal" gap="sm" wrap align="center">
      {filters.map(item => (
        <Button
          key={item.id}
          size="sm"
          variant={scope === item.id ? 'primary' : 'outline'}
          aria-pressed={scope === item.id}
          onClick={() => setScope(item.id)}
        >
          {item.label}
        </Button>
      ))}
      <span style={{ marginLeft: 'auto' }}>当前：{active?.summary ?? '全部通知'}</span>
    </Stack>
  )
}
`,he=[{id:"requests",label:"请求量",value:"12.4k"},{id:"latency",label:"平均延迟",value:"84 ms"},{id:"errors",label:"错误率",value:"0.12%"},{id:"jobs",label:"运行中任务",value:"18"}];function xe({mode:t}){const[i,s]=a.useState(null),n=he.find(r=>r.id===i)?.label;return e.jsxs("div",{style:m,children:[e.jsx(ft,{columns:t==="fixed"?3:void 0,minItemWidth:t==="auto"?132:void 0,gap:"sm",children:he.map(r=>{const u=i===r.id;return e.jsxs("button",{type:"button","aria-pressed":u,onClick:()=>s(o=>o===r.id?null:r.id),style:{...U,display:"grid",gap:4,cursor:"pointer",borderColor:u?"var(--wii-primary)":"var(--wii-border)",background:u?"var(--wii-surface-selected)":"var(--wii-surface)"},children:[e.jsx("span",{style:x,children:r.label}),e.jsx("strong",{style:{fontSize:"1.25rem",fontVariantNumeric:"tabular-nums"},children:r.value})]},r.id)})}),e.jsxs(h,{children:["已选择：",n??"无"]})]})}const Oi=`
import { useState } from 'react'
import { Grid } from '@weimin96/wiui'

const metrics = [
  { id: 'requests', label: '请求量', value: '12.4k' },
  { id: 'latency', label: '平均延迟', value: '84 ms' },
  { id: 'errors', label: '错误率', value: '0.12%' },
  { id: 'jobs', label: '运行中任务', value: '18' },
]

function MetricGrid() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Grid columns={3} gap="sm">
        {metrics.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'grid',
              gap: 4,
              padding: 12,
              textAlign: 'left',
              border: '1px solid var(--wii-border)',
              borderRadius: 'var(--wii-radius-control)',
              background: 'var(--wii-surface)',
              color: 'var(--wii-text)',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </button>
        ))}
      </Grid>
      <p>已选择：{metrics.find(item => item.id === selected)?.label ?? '无'}</p>
    </div>
  )
}
`,Vi=`
import { useState } from 'react'
import { Grid } from '@weimin96/wiui'

const metrics = [
  { id: 'requests', label: '请求量', value: '12.4k' },
  { id: 'latency', label: '平均延迟', value: '84 ms' },
  { id: 'errors', label: '错误率', value: '0.12%' },
  { id: 'jobs', label: '运行中任务', value: '18' },
]

function MetricGrid() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Grid minItemWidth={132} gap="sm">
        {metrics.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'grid',
              gap: 4,
              padding: 12,
              textAlign: 'left',
              border: '1px solid var(--wii-border)',
              borderRadius: 'var(--wii-radius-control)',
              background: 'var(--wii-surface)',
              color: 'var(--wii-text)',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </button>
        ))}
      </Grid>
      <p>已选择：{metrics.find(item => item.id === selected)?.label ?? '无'}</p>
    </div>
  )
}
`,Q={margin:"4px 0 0",color:"var(--wii-muted)",fontSize:"0.875rem",lineHeight:1.65},ve={fontSize:"1.25rem",fontVariantNumeric:"tabular-nums"},ye=[{id:"v2.8.1",time:"今天 09:42",status:"部署成功"},{id:"v2.8.0",time:"昨天 18:10",status:"部署成功"},{id:"v2.7.9",time:"昨天 11:26",status:"部署成功"},{id:"v2.7.8",time:"12 月 28 日 16:05",status:"已回滚"},{id:"v2.7.7",time:"12 月 28 日 10:18",status:"部署成功"},{id:"v2.7.6",time:"12 月 27 日 20:40",status:"部署成功"},{id:"v2.7.5",time:"12 月 27 日 14:12",status:"部署成功"},{id:"v2.7.4",time:"12 月 26 日 17:33",status:"部署成功"},{id:"v2.7.3",time:"12 月 26 日 09:50",status:"构建取消"},{id:"v2.7.2",time:"12 月 25 日 15:28",status:"部署成功"}];function Ki(){const[t,i]=a.useState(null),s=ye.find(n=>n.id===t);return e.jsxs("div",{style:m,children:[e.jsx(ke,{maxHeight:190,tabIndex:0,"aria-label":"发布记录",style:{border:"1px solid var(--wii-border)",background:"var(--wii-surface)",borderRadius:"var(--wii-radius-control)"},children:ye.map(n=>{const r=n.id===t;return e.jsxs("button",{type:"button","aria-pressed":r,onClick:()=>i(n.id),style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,width:"100%",padding:"10px 12px",border:0,borderBottom:"1px solid var(--wii-border-subtle)",background:r?"var(--wii-surface-selected)":"transparent",color:"var(--wii-text)",font:"inherit",textAlign:"left",cursor:"pointer"},children:[e.jsxs("span",{style:{display:"grid",gap:2},children:[e.jsx("strong",{children:n.id}),e.jsx("span",{style:x,children:n.time})]}),e.jsx("span",{style:x,children:n.status})]},n.id)})}),e.jsxs(h,{children:["最近选择：",s?`${s.id} · ${s.status}`:"无"]})]})}function Gi(){return e.jsx("div",{style:m,children:e.jsx(ke,{maxHeight:176,tabIndex:0,"aria-label":"配置说明",style:{border:"1px solid var(--wii-border)",background:"var(--wii-surface)",borderRadius:"var(--wii-radius-control)",padding:"14px 16px"},children:e.jsxs("div",{style:{display:"grid",gap:14},children:[e.jsxs("div",{children:[e.jsx("strong",{children:"重试策略"}),e.jsx("p",{style:Q,children:"失败请求在 30 秒后重试，最多 3 次；超过阈值后暂停该通道并发出告警。"})]}),e.jsxs("div",{children:[e.jsx("strong",{children:"签名校验"}),e.jsx("p",{style:Q,children:"每次投递都在 X-Wii-Signature 中携带 HMAC-SHA256 签名，接收端应校验时间戳与摘要。"})]}),e.jsxs("div",{children:[e.jsx("strong",{children:"投递范围"}),e.jsx("p",{style:Q,children:"仅向订阅了对应事件的环境发送通知，预发布环境的失败不会触发生产告警。"})]}),e.jsxs("div",{children:[e.jsx("strong",{children:"限流"}),e.jsx("p",{style:Q,children:"单个通道每分钟最多发送 120 条消息，超出的部分进入延迟队列。"})]})]})})})}const qi=`
import { useState } from 'react'
import { ScrollArea } from '@weimin96/wiui'

const records = [
  { id: 'v2.8.1', time: '今天 09:42', status: '部署成功' },
  { id: 'v2.8.0', time: '昨天 18:10', status: '部署成功' },
  { id: 'v2.7.9', time: '昨天 11:26', status: '部署成功' },
  { id: 'v2.7.8', time: '12 月 28 日 16:05', status: '已回滚' },
  { id: 'v2.7.7', time: '12 月 28 日 10:18', status: '部署成功' },
  { id: 'v2.7.6', time: '12 月 27 日 20:40', status: '部署成功' },
  { id: 'v2.7.5', time: '12 月 27 日 14:12', status: '部署成功' },
  { id: 'v2.7.4', time: '12 月 26 日 17:33', status: '部署成功' },
  { id: 'v2.7.3', time: '12 月 26 日 09:50', status: '构建取消' },
  { id: 'v2.7.2', time: '12 月 25 日 15:28', status: '部署成功' },
]

function ReleaseHistory() {
  const [selected, setSelected] = useState<string | null>(null)
  const current = records.find(item => item.id === selected)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ScrollArea maxHeight={190} tabIndex={0} aria-label="发布记录" style={{ border: '1px solid var(--wii-border)' }}>
        {records.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              width: '100%',
              padding: '10px 12px',
              border: 0,
              borderBottom: '1px solid var(--wii-border-subtle)',
              background: selected === item.id ? 'var(--wii-surface-selected)' : 'transparent',
              color: 'var(--wii-text)',
              font: 'inherit',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <span>{item.id} · {item.time}</span>
            <span>{item.status}</span>
          </button>
        ))}
      </ScrollArea>
      <p>最近选择：{current ? current.id + ' · ' + current.status : '无'}</p>
    </div>
  )
}
`,_i=`
import { ScrollArea } from '@weimin96/wiui'

export function ChannelNotes() {
  return (
    <ScrollArea
      maxHeight={176}
      tabIndex={0}
      aria-label="配置说明"
      style={{ padding: '14px 16px', border: '1px solid var(--wii-border)', borderRadius: 8 }}
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <section>
          <strong>重试策略</strong>
          <p>失败请求在 30 秒后重试，最多 3 次；超过阈值后暂停该通道并发出告警。</p>
        </section>
        <section>
          <strong>签名校验</strong>
          <p>每次投递都在 X-Wii-Signature 中携带 HMAC-SHA256 签名，接收端应校验时间戳与摘要。</p>
        </section>
        <section>
          <strong>投递范围</strong>
          <p>仅向订阅了对应事件的环境发送通知，预发布环境的失败不会触发生产告警。</p>
        </section>
        <section>
          <strong>限流</strong>
          <p>单个通道每分钟最多发送 120 条消息，超出的部分进入延迟队列。</p>
        </section>
      </div>
    </ScrollArea>
  )
}
`;function Ui(){return e.jsxs("div",{style:{...m,maxWidth:440},children:[e.jsxs("div",{style:K,children:[e.jsx("span",{style:G,children:"触发条件"}),e.jsx("span",{style:{fontSize:"0.875rem"},children:"构建失败或部署完成"})]}),e.jsx(ne,{}),e.jsxs("div",{style:K,children:[e.jsx("span",{style:G,children:"接收人"}),e.jsx("span",{style:{fontSize:"0.875rem"},children:"平台工程 · 4 人"})]}),e.jsx(ne,{}),e.jsxs("div",{style:K,children:[e.jsx("span",{style:G,children:"最近发送"}),e.jsx("span",{style:{fontSize:"0.875rem"},children:"今天 10:24 · 邮件通知"})]})]})}function Ji(){return e.jsx("div",{style:{...m,maxWidth:440},children:e.jsxs("div",{style:{display:"flex",alignItems:"stretch",gap:16,padding:"12px 14px",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container)",background:"var(--wii-surface)"},children:[e.jsxs("div",{style:{display:"grid",gap:4,flex:"1 1 0",minWidth:0},children:[e.jsx("span",{style:x,children:"成功率"}),e.jsx("strong",{style:ve,children:"99.2%"})]}),e.jsx(ne,{orientation:"vertical"}),e.jsxs("div",{style:{display:"grid",gap:4,flex:"1 1 0",minWidth:0},children:[e.jsx("span",{style:x,children:"平均延迟"}),e.jsx("strong",{style:ve,children:"84 ms"})]})]})})}const Xi=`
import { Separator } from '@weimin96/wiui'

export function RuleSections() {
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 440 }}>
      <div>
        <strong>触发条件</strong>
        <p style={{ margin: '4px 0 0' }}>构建失败或部署完成</p>
      </div>
      <Separator />
      <div>
        <strong>接收人</strong>
        <p style={{ margin: '4px 0 0' }}>平台工程 · 4 人</p>
      </div>
      <Separator />
      <div>
        <strong>最近发送</strong>
        <p style={{ margin: '4px 0 0' }}>今天 10:24 · 邮件通知</p>
      </div>
    </div>
  )
}
`,Yi=`
import { Separator } from '@weimin96/wiui'

export function ChannelMetrics() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        gap: 16,
        padding: '12px 14px',
        maxWidth: 440,
        border: '1px solid var(--wii-border)',
        borderRadius: 12,
      }}
    >
      <div style={{ display: 'grid', gap: 4, flex: '1 1 0' }}>
        <span>成功率</span>
        <strong>99.2%</strong>
      </div>
      <Separator orientation="vertical" />
      <div style={{ display: 'grid', gap: 4, flex: '1 1 0' }}>
        <span>平均延迟</span>
        <strong>84 ms</strong>
      </div>
    </div>
  )
}
`,Ae=[{id:"b-128",name:"邮件通知",env:"生产",status:"成功",duration:"1.8 秒",docs:24},{id:"b-129",name:"Webhook 重试",env:"预发布",status:"运行中",duration:"—",docs:8},{id:"b-130",name:"日报汇总",env:"生产",status:"成功",duration:"2.4 秒",docs:36},{id:"b-131",name:"附件清理",env:"测试",status:"待同步",duration:"—",docs:12}];function Re(t){return t==="成功"?"success":t==="运行中"?"primary":"warning"}function Qi(){return e.jsx("div",{style:m,children:e.jsxs(d.Root,{"aria-label":"最近任务",children:[e.jsx(d.Header,{children:e.jsxs(d.Row,{children:[e.jsx(d.Head,{scope:"col",children:"任务"}),e.jsx(d.Head,{scope:"col",children:"环境"}),e.jsx(d.Head,{scope:"col",children:"状态"}),e.jsx(d.Head,{scope:"col",children:"耗时"})]})}),e.jsx(d.Body,{children:Ae.map(t=>e.jsxs(d.Row,{children:[e.jsx(d.Cell,{children:t.name}),e.jsx(d.Cell,{children:t.env}),e.jsx(d.Cell,{children:e.jsx(j,{tone:Re(t.status),children:t.status})}),e.jsx(d.Cell,{children:t.duration})]},t.id))})]})})}function Zi(){const[t,i]=a.useState("docs"),[s,n]=a.useState("desc"),r=Ae.slice().sort((l,p)=>{const f=s==="asc"?1:-1;return t==="name"?l.name.localeCompare(p.name,"zh-CN")*f:(l.docs-p.docs)*f}),u=l=>{if(t===l){n(p=>p==="asc"?"desc":"asc");return}i(l),n(l==="docs"?"desc":"asc")},o=l=>t===l?s==="asc"?" ↑":" ↓":" ↕";return e.jsxs("div",{style:m,children:[e.jsxs(d.Root,{"aria-label":"最近任务（可排序）",children:[e.jsx(d.Header,{children:e.jsxs(d.Row,{children:[e.jsx(d.Head,{scope:"col","aria-sort":t==="name"?s==="asc"?"ascending":"descending":"none",children:e.jsxs(c,{size:"xs",variant:"ghost",onClick:()=>u("name"),children:["任务",o("name")]})}),e.jsx(d.Head,{scope:"col",children:"环境"}),e.jsx(d.Head,{scope:"col",children:"状态"}),e.jsx(d.Head,{scope:"col","aria-sort":t==="docs"?s==="asc"?"ascending":"descending":"none",children:e.jsxs(c,{size:"xs",variant:"ghost",onClick:()=>u("docs"),children:["文档数",o("docs")]})})]})}),e.jsx(d.Body,{children:r.map(l=>e.jsxs(d.Row,{children:[e.jsx(d.Cell,{children:l.name}),e.jsx(d.Cell,{children:l.env}),e.jsx(d.Cell,{children:e.jsx(j,{tone:Re(l.status),children:l.status})}),e.jsx(d.Cell,{children:l.docs})]},l.id))})]}),e.jsxs(h,{children:["排序：",t==="name"?"任务名称":"文档数"," · ",s==="asc"?"升序":"降序"]})]})}function es(){const t=[{id:"run-2041",name:"全量重建搜索索引",env:"生产",status:"运行中",queue:"high",started:"22:14:08",duration:"3.2 秒",docs:128,owner:"林溪",error:"—"},{id:"run-2040",name:"同步企业知识库目录",env:"生产",status:"成功",queue:"normal",started:"22:02:41",duration:"1.8 秒",docs:64,owner:"周岚",error:"—"},{id:"run-2039",name:"生成周报摘要附件",env:"预发布",status:"待同步",queue:"low",started:"21:58:12",duration:"—",docs:12,owner:"陈屿",error:"等待远端确认"},{id:"run-2038",name:"清理过期导出文件",env:"生产",status:"成功",queue:"low",started:"21:40:03",duration:"4.6 秒",docs:8,owner:"林溪",error:"—"},{id:"run-2037",name:"刷新权限快照",env:"测试",status:"成功",queue:"normal",started:"21:22:17",duration:"0.9 秒",docs:21,owner:"周岚",error:"—"},{id:"run-2036",name:"重试 Webhook 投递",env:"生产",status:"运行中",queue:"high",started:"21:10:54",duration:"—",docs:3,owner:"陈屿",error:"上次超时 1 次"}];return e.jsxs("div",{style:{...m,maxWidth:640},children:[e.jsxs(d.Root,{"aria-label":"宽表格：运行记录",style:{minWidth:1080},children:[e.jsx(d.Header,{children:e.jsxs(d.Row,{children:[e.jsx(d.Head,{scope:"col",children:"运行 ID"}),e.jsx(d.Head,{scope:"col",children:"任务名称"}),e.jsx(d.Head,{scope:"col",children:"环境"}),e.jsx(d.Head,{scope:"col",children:"状态"}),e.jsx(d.Head,{scope:"col",children:"队列"}),e.jsx(d.Head,{scope:"col",children:"开始时间"}),e.jsx(d.Head,{scope:"col",children:"耗时"}),e.jsx(d.Head,{scope:"col",children:"文档数"}),e.jsx(d.Head,{scope:"col",children:"负责人"}),e.jsx(d.Head,{scope:"col",children:"最近错误"})]})}),e.jsx(d.Body,{children:t.map(i=>e.jsxs(d.Row,{children:[e.jsx(d.Cell,{children:i.id}),e.jsx(d.Cell,{children:i.name}),e.jsx(d.Cell,{children:i.env}),e.jsx(d.Cell,{children:e.jsx(j,{tone:i.status==="成功"?"success":i.status==="运行中"?"primary":"warning",children:i.status})}),e.jsx(d.Cell,{children:i.queue}),e.jsx(d.Cell,{children:i.started}),e.jsx(d.Cell,{children:i.duration}),e.jsx(d.Cell,{children:i.docs}),e.jsx(d.Cell,{children:i.owner}),e.jsx(d.Cell,{children:i.error})]},i.id))})]}),e.jsx(h,{children:"内容宽于容器时，顶部会出现镜像横向滚动条并与底部滚动同步。"})]})}const ts=`
import { Badge, Table } from '@weimin96/wiui'

const rows = [
  { id: 'run-1', name: '全量索引同步', env: '生产', status: '成功', startedAt: '20:00', duration: '4.2s', owner: '平台组', lastError: '—' },
  { id: 'run-2', name: '向量增量更新', env: '预发布', status: '运行中', startedAt: '20:04', duration: '—', owner: '检索组', lastError: '—' },
]

export function WideRunsTable() {
  return (
    <div style={{ maxWidth: 640 }}>
      <Table.Root aria-label="运行记录" style={{ minWidth: 1080 }}>
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">运行 ID</Table.Head>
            <Table.Head scope="col">任务名称</Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head scope="col">开始时间</Table.Head>
            <Table.Head scope="col">耗时</Table.Head>
            <Table.Head scope="col">负责人</Table.Head>
            <Table.Head scope="col">最近错误</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.id}</Table.Cell>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={row.status === '成功' ? 'success' : 'primary'}>{row.status}</Badge>
              </Table.Cell>
              <Table.Cell>{row.startedAt}</Table.Cell>
              <Table.Cell>{row.duration}</Table.Cell>
              <Table.Cell>{row.owner}</Table.Cell>
              <Table.Cell>{row.lastError}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </div>
  )
}
`,is=`
import { Badge, Table } from '@weimin96/wiui'

const rows = [
  { id: 'b-128', name: '邮件通知', env: '生产', status: '成功', duration: '1.8 秒', docs: 24 },
  { id: 'b-129', name: 'Webhook 重试', env: '预发布', status: '运行中', duration: '—', docs: 8 },
  { id: 'b-130', name: '日报汇总', env: '生产', status: '成功', duration: '2.4 秒', docs: 36 },
  { id: 'b-131', name: '附件清理', env: '测试', status: '待同步', duration: '—', docs: 12 },
]

export function RecentRunsTable() {
  return (
    <Table.Root aria-label="最近任务">
      <Table.Header>
        <Table.Row>
          <Table.Head scope="col">任务</Table.Head>
          <Table.Head scope="col">环境</Table.Head>
          <Table.Head scope="col">状态</Table.Head>
          <Table.Head scope="col">耗时</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map(row => (
          <Table.Row key={row.id}>
            <Table.Cell>{row.name}</Table.Cell>
            <Table.Cell>{row.env}</Table.Cell>
            <Table.Cell>
              <Badge tone={row.status === '成功' ? 'success' : row.status === '运行中' ? 'primary' : 'warning'}>
                {row.status}
              </Badge>
            </Table.Cell>
            <Table.Cell>{row.duration}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  )
}
`,ss=`
import { useState } from 'react'
import { Badge, Button, Table } from '@weimin96/wiui'

const rows = [
  { id: 'b-128', name: '邮件通知', env: '生产', status: '成功', docs: 24 },
  { id: 'b-129', name: 'Webhook 重试', env: '预发布', status: '运行中', docs: 8 },
  { id: 'b-130', name: '日报汇总', env: '生产', status: '成功', docs: 36 },
  { id: 'b-131', name: '附件清理', env: '测试', status: '待同步', docs: 12 },
]

function SortableRunsTable() {
  const [sortKey, setSortKey] = useState<'name' | 'docs'>('docs')
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc')
  const sortedRows = rows.slice().sort((left, right) => {
    const factor = direction === 'asc' ? 1 : -1
    if (sortKey === 'name') return left.name.localeCompare(right.name, 'zh-CN') * factor
    return (left.docs - right.docs) * factor
  })
  const toggleSort = (key: 'name' | 'docs') => {
    if (sortKey === key) {
      setDirection(current => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setDirection(key === 'docs' ? 'desc' : 'asc')
  }
  const arrowFor = (key: 'name' | 'docs') =>
    sortKey === key ? (direction === 'asc' ? ' ↑' : ' ↓') : ' ↕'
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Table.Root aria-label="最近任务（可排序）">
        <Table.Header>
          <Table.Row>
            <Table.Head
              scope="col"
              aria-sort={sortKey === 'name' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('name')}>
                任务{arrowFor('name')}
              </Button>
            </Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head
              scope="col"
              aria-sort={sortKey === 'docs' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('docs')}>
                文档数{arrowFor('docs')}
              </Button>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {sortedRows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={row.status === '成功' ? 'success' : row.status === '运行中' ? 'primary' : 'warning'}>
                  {row.status}
                </Badge>
              </Table.Cell>
              <Table.Cell>{row.docs}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <p>
        排序：{sortKey === 'name' ? '任务名称' : '文档数'} · {direction === 'asc' ? '升序' : '降序'}
      </p>
    </div>
  )
}
`;function ns(){const[t,i]=a.useState("尚未查看"),s=e.jsx(c,{variant:"outline",children:"林安"}),n=e.jsxs("div",{style:{display:"grid",gap:10,minWidth:0},children:[e.jsxs("div",{style:y,children:[e.jsx(W,{src:de,alt:"林安",size:"md"}),e.jsxs("div",{style:{display:"grid",gap:2},children:[e.jsx("strong",{children:"林安"}),e.jsx("span",{style:x,children:"平台工程"})]})]}),e.jsx("span",{style:x,children:"负责通知通道与构建流水线。"}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"primary",onClick:()=>i("林安"),children:"查看成员"})})]});return e.jsxs("div",{style:m,children:[e.jsx(Se,{trigger:s,content:n,openDelay:120,closeDelay:150}),e.jsxs(h,{children:["最近查看：",t]})]})}function rs(){const[t,i]=a.useState("尚未打开"),s=e.jsx(c,{variant:"outline",children:"v2.8.1"}),n=e.jsxs("div",{style:{display:"grid",gap:8,minWidth:0},children:[e.jsxs("div",{style:y,children:[e.jsx("strong",{children:"v2.8.1"}),e.jsx(j,{tone:"success",children:"已发布"})]}),e.jsx("span",{style:x,children:"今天 09:42 · 包含 6 项变更"}),e.jsx("div",{children:e.jsx(c,{size:"sm",variant:"outline",onClick:()=>i("发布说明"),children:"打开发布说明"})})]});return e.jsxs("div",{style:m,children:[e.jsx(Se,{trigger:s,content:n,openDelay:120,closeDelay:150}),e.jsxs(h,{children:["最近查看：",t]})]})}const as=`
import { useState } from 'react'
import { Avatar, Button, HoverCard } from '@weimin96/wiui'

function MemberHoverCard() {
  const [viewed, setViewed] = useState('尚未查看')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <HoverCard
        openDelay={120}
        closeDelay={150}
        trigger={<Button variant="outline">林安</Button>}
        content={
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar alt="林安" fallback="林" size="md" />
              <div>
                <strong>林安</strong>
                <div>平台工程</div>
              </div>
            </div>
            <span>负责通知通道与构建流水线。</span>
            <Button size="sm" variant="primary" onClick={() => setViewed('林安')}>
              查看成员
            </Button>
          </div>
        }
      />
      <p>最近查看：{viewed}</p>
    </div>
  )
}
`,os=`
import { useState } from 'react'
import { Badge, Button, HoverCard } from '@weimin96/wiui'

function ReleaseHoverCard() {
  const [viewed, setViewed] = useState('尚未打开')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <HoverCard
        openDelay={120}
        closeDelay={150}
        trigger={<Button variant="outline">v2.8.1</Button>}
        content={
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong>v2.8.1</strong>
              <Badge tone="success">已发布</Badge>
            </div>
            <span>今天 09:42 · 包含 6 项变更</span>
            <Button size="sm" variant="outline" onClick={() => setViewed('发布说明')}>
              打开发布说明
            </Button>
          </div>
        }
      />
      <p>最近查看：{viewed}</p>
    </div>
  )
}
`;function ls(t){return t.onlyFailed&&t.lastWeek?"仅失败 · 最近 7 天":t.onlyFailed?"仅失败":t.lastWeek?"最近 7 天":"全部通知"}function ds(){const[t,i]=a.useState({onlyFailed:!1,lastWeek:!1}),[s,n]=a.useState({onlyFailed:!1,lastWeek:!1});return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(M.Root,{onOpenChange:r=>{r&&n(t)},children:[e.jsx(M.Trigger,{children:e.jsx(c,{variant:"outline",children:"筛选条件"})}),e.jsxs(M.Content,{style:{display:"grid",gap:12},children:[e.jsx(q,{label:"仅看失败",checked:s.onlyFailed,onChange:r=>n(u=>({...u,onlyFailed:r.target.checked}))}),e.jsx(q,{label:"最近 7 天",checked:s.lastWeek,onChange:r=>n(u=>({...u,lastWeek:r.target.checked}))}),e.jsx("div",{style:{display:"flex",justifyContent:"flex-end"},children:e.jsx(M.Close,{children:e.jsx(c,{size:"sm",variant:"primary",onClick:()=>i(s),children:"应用"})})})]})]})}),e.jsxs(h,{children:["当前筛选：",ls(t)]})]})}function cs(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(M.Root,{children:[e.jsx(M.Trigger,{children:e.jsx(c,{variant:"outline",children:"更多操作"})}),e.jsxs(M.Content,{style:{display:"grid",gap:6},children:[e.jsx(M.Close,{children:e.jsx(c,{variant:"ghost",style:{width:"100%",justifyContent:"flex-start"},onClick:()=>i("已复制链接"),children:"复制链接"})}),e.jsx(M.Close,{children:e.jsx(c,{variant:"ghost",style:{width:"100%",justifyContent:"flex-start"},onClick:()=>i("已标记完成"),children:"标记完成"})}),e.jsx(M.Close,{children:e.jsx(c,{variant:"ghost",style:{width:"100%",justifyContent:"flex-start"},onClick:()=>i("已归档"),children:"归档"})})]})]})}),e.jsxs(h,{children:["最近操作：",t]})]})}const us=`
import { useState } from 'react'
import { Button, Checkbox, Popover } from '@weimin96/wiui'

function NotificationFilterPopover() {
  const [applied, setApplied] = useState({ onlyFailed: false, lastWeek: false })
  const [draft, setDraft] = useState({ onlyFailed: false, lastWeek: false })
  const summary = applied.onlyFailed && applied.lastWeek
    ? '仅失败 · 最近 7 天'
    : applied.onlyFailed
      ? '仅失败'
      : applied.lastWeek
        ? '最近 7 天'
        : '全部通知'
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Popover.Root onOpenChange={next => { if (next) setDraft(applied) }}>
        <Popover.Trigger>
          <Button variant="outline">筛选条件</Button>
        </Popover.Trigger>
        <Popover.Content style={{ display: 'grid', gap: 12 }}>
          <Checkbox
            label="仅看失败"
            checked={draft.onlyFailed}
            onChange={event => setDraft(previous => ({ ...previous, onlyFailed: event.target.checked }))}
          />
          <Checkbox
            label="最近 7 天"
            checked={draft.lastWeek}
            onChange={event => setDraft(previous => ({ ...previous, lastWeek: event.target.checked }))}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Popover.Close>
              <Button size="sm" variant="primary" onClick={() => setApplied(draft)}>
                应用
              </Button>
            </Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Root>
      <p>当前筛选：{summary}</p>
    </div>
  )
}
`,ps=`
import { useState } from 'react'
import { Button, Popover } from '@weimin96/wiui'

function RecordActionsPopover() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Popover.Root>
        <Popover.Trigger>
          <Button variant="outline">更多操作</Button>
        </Popover.Trigger>
        <Popover.Content style={{ display: 'grid', gap: 6 }}>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已复制链接')}
            >
              复制链接
            </Button>
          </Popover.Close>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已标记完成')}
            >
              标记完成
            </Button>
          </Popover.Close>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已归档')}
            >
              归档
            </Button>
          </Popover.Close>
        </Popover.Content>
      </Popover.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`;function ms(){const[t,i]=a.useState(!1),[s,n]=a.useState("通知服务"),[r,u]=a.useState("通知服务"),[o,l]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(b.Root,{side:"right",open:t,onOpenChange:p=>{i(p),p&&(n(r),l("已打开"))},children:[e.jsx(b.Trigger,{children:e.jsx(c,{variant:"outline",children:"查看实例详情"})}),e.jsxs(b.Content,{children:[e.jsxs(b.Header,{children:[e.jsx(b.Title,{children:"实例详情"}),e.jsx(b.Close,{children:e.jsx(te,{"aria-label":"关闭详情",children:"×"})})]}),e.jsx(b.Body,{children:e.jsxs(_,{gap:"md",children:[e.jsx(re,{columns:2,items:[{key:"id",label:"实例 ID",value:"notify-01"},{key:"region",label:"区域",value:"华东"},{key:"status",label:"状态",value:"运行中"},{key:"version",label:"版本",value:"v2.8.1"}]}),e.jsxs("div",{style:K,children:[e.jsx("label",{htmlFor:"demo-drawer-instance-label",style:G,children:"实例标签"}),e.jsx(se,{id:"demo-drawer-instance-label",value:s,onChange:p=>n(p.target.value)})]})]})}),e.jsxs(b.Footer,{children:[e.jsx(b.Close,{children:e.jsx(c,{variant:"outline",children:"取消"})}),e.jsx(b.Close,{children:e.jsx(c,{variant:"primary",onClick:()=>{const p=s.trim()||"未命名实例";u(p),n(p),l("已保存")},children:"保存"})})]})]})]})}),e.jsxs(h,{children:["当前标签：",r," · 最近操作：",o]})]})}function fe(t){return t.logs&&t.assets?"日志与附件":t.logs?"仅日志":t.assets?"仅附件":"未选择"}function gs(){const[t,i]=a.useState(!1),[s,n]=a.useState({logs:!0,assets:!1}),[r,u]=a.useState({logs:!0,assets:!1}),[o,l]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(b.Root,{side:"bottom",open:t,onOpenChange:p=>{i(p),p&&(n(r),l("已打开"))},children:[e.jsx(b.Trigger,{children:e.jsx(c,{variant:"outline",children:"选择导出内容"})}),e.jsxs(b.Content,{children:[e.jsxs(b.Header,{children:[e.jsx(b.Title,{children:"导出构建日志"}),e.jsx(b.Close,{children:e.jsx(te,{"aria-label":"关闭导出选项",children:"×"})})]}),e.jsx(b.Body,{children:e.jsxs(_,{gap:"sm",children:[e.jsx(q,{label:"包含运行日志",checked:s.logs,onChange:p=>n(f=>({...f,logs:p.target.checked}))}),e.jsx(q,{label:"包含附件",checked:s.assets,onChange:p=>n(f=>({...f,assets:p.target.checked}))})]})}),e.jsxs(b.Footer,{children:[e.jsx(b.Close,{children:e.jsx(c,{variant:"outline",children:"取消"})}),e.jsx(b.Close,{children:e.jsx(c,{variant:"primary",disabled:!s.logs&&!s.assets,onClick:()=>{u(s),l(`导出 ${fe(s)}`)},children:"导出"})})]})]})]})}),e.jsxs(h,{children:["导出范围：",fe(r)," · 最近操作：",o]})]})}const hs=`
import { useState } from 'react'
import { Button, Description, Drawer, IconButton, Input, Stack } from '@weimin96/wiui'

function InstanceDrawer() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('通知服务')
  const [saved, setSaved] = useState('通知服务')
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Drawer.Root
        side="right"
        open={open}
        onOpenChange={next => {
          setOpen(next)
          if (next) {
            setDraft(saved)
            setLastAction('已打开')
          }
        }}
      >
        <Drawer.Trigger>
          <Button variant="outline">查看实例详情</Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>实例详情</Drawer.Title>
            <Drawer.Close>
              <IconButton aria-label="关闭详情">×</IconButton>
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>
            <Stack gap="md">
              <Description
                columns={2}
                items={[
                  { key: 'id', label: '实例 ID', value: 'notify-01' },
                  { key: 'region', label: '区域', value: '华东' },
                  { key: 'status', label: '状态', value: '运行中' },
                  { key: 'version', label: '版本', value: 'v2.8.1' },
                ]}
              />
              <label style={{ display: 'grid', gap: 6 }}>
                实例标签
                <Input value={draft} onChange={event => setDraft(event.target.value)} />
              </label>
            </Stack>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close>
              <Button variant="outline">取消</Button>
            </Drawer.Close>
            <Drawer.Close>
              <Button
                variant="primary"
                onClick={() => {
                  const next = draft.trim() || '未命名实例'
                  setSaved(next)
                  setDraft(next)
                  setLastAction('已保存')
                }}
              >
                保存
              </Button>
            </Drawer.Close>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
      <p>当前标签：{saved} · 最近操作：{lastAction}</p>
    </div>
  )
}
`,xs=`
import { useState } from 'react'
import { Button, Checkbox, Drawer, IconButton, Stack } from '@weimin96/wiui'

type ExportScope = { logs: boolean; assets: boolean }

function scopeLabel(scope: ExportScope) {
  if (scope.logs && scope.assets) return '日志与附件'
  if (scope.logs) return '仅日志'
  if (scope.assets) return '仅附件'
  return '未选择'
}

function ExportDrawer() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ExportScope>({ logs: true, assets: false })
  const [selected, setSelected] = useState<ExportScope>({ logs: true, assets: false })
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Drawer.Root
        side="bottom"
        open={open}
        onOpenChange={next => {
          setOpen(next)
          if (next) {
            setDraft(selected)
            setLastAction('已打开')
          }
        }}
      >
        <Drawer.Trigger>
          <Button variant="outline">选择导出内容</Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>导出构建日志</Drawer.Title>
            <Drawer.Close>
              <IconButton aria-label="关闭导出选项">×</IconButton>
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>
            <Stack gap="sm">
              <Checkbox
                label="包含运行日志"
                checked={draft.logs}
                onChange={event => setDraft(previous => ({ ...previous, logs: event.target.checked }))}
              />
              <Checkbox
                label="包含附件"
                checked={draft.assets}
                onChange={event => setDraft(previous => ({ ...previous, assets: event.target.checked }))}
              />
            </Stack>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close>
              <Button variant="outline">取消</Button>
            </Drawer.Close>
            <Drawer.Close>
              <Button
                variant="primary"
                disabled={!draft.logs && !draft.assets}
                onClick={() => {
                  setSelected(draft)
                  setLastAction('导出 ' + scopeLabel(draft))
                }}
              >
                导出
              </Button>
            </Drawer.Close>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
      <p>导出范围：{scopeLabel(selected)} · 最近操作：{lastAction}</p>
    </div>
  )
}
`;function vs(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(w.Root,{onOpenChange:(s,n)=>{!s&&n.reason==="escape"&&i("已取消删除")},children:[e.jsx(w.Trigger,{children:e.jsx(c,{variant:"danger",children:"删除项目"})}),e.jsxs(w.Content,{children:[e.jsx(w.Header,{children:e.jsx(w.Title,{children:"删除「发布日志」？"})}),e.jsx(w.Description,{children:"项目内的 24 条记录会一并移除，无法恢复。"}),e.jsxs(w.Footer,{children:[e.jsx(w.Cancel,{children:e.jsx(c,{onClick:()=>i("已取消删除"),children:"保留项目"})}),e.jsx(w.Action,{children:e.jsx(c,{variant:"danger",onClick:()=>i("已删除「发布日志」"),children:"删除"})})]})]})]})}),e.jsxs(h,{children:["最近结果：",t]})]})}function ys(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsx("div",{children:e.jsxs(w.Root,{onOpenChange:(s,n)=>{!s&&n.reason==="escape"&&i("已取消发布")},children:[e.jsx(w.Trigger,{children:e.jsx(c,{variant:"primary",children:"发布变更"})}),e.jsxs(w.Content,{children:[e.jsx(w.Header,{children:e.jsx(w.Title,{children:"发布 3 项配置变更？"})}),e.jsx(w.Description,{children:"变更将立即在预发布环境生效。"}),e.jsxs(w.Footer,{children:[e.jsx(w.Cancel,{children:e.jsx(c,{onClick:()=>i("已取消发布"),children:"返回检查"})}),e.jsx(w.Action,{children:e.jsx(c,{variant:"primary",onClick:()=>i("已发布 3 项变更"),children:"确认发布"})})]})]})]})}),e.jsxs(h,{children:["最近结果：",t]})]})}const fs=`
import { useState } from 'react'
import { AlertDialog, Button } from '@weimin96/wiui'

function DeleteProjectDialog() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <AlertDialog.Root
        onOpenChange={(next, detail) => {
          if (!next && detail.reason === 'escape') setResult('已取消删除')
        }}
      >
        <AlertDialog.Trigger>
          <Button variant="danger">删除项目</Button>
        </AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>删除「发布日志」？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>
            项目内的 24 条记录会一并移除，无法恢复。
          </AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button onClick={() => setResult('已取消删除')}>保留项目</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button variant="danger" onClick={() => setResult('已删除「发布日志」')}>
                删除
              </Button>
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
      <p>最近结果：{result}</p>
    </div>
  )
}
`,js=`
import { useState } from 'react'
import { AlertDialog, Button } from '@weimin96/wiui'

function PublishChangesDialog() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <AlertDialog.Root
        onOpenChange={(next, detail) => {
          if (!next && detail.reason === 'escape') setResult('已取消发布')
        }}
      >
        <AlertDialog.Trigger>
          <Button variant="primary">发布变更</Button>
        </AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>发布 3 项配置变更？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>
            变更将立即在预发布环境生效。
          </AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button onClick={() => setResult('已取消发布')}>返回检查</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button variant="primary" onClick={() => setResult('已发布 3 项变更')}>
                确认发布
              </Button>
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
      <p>最近结果：{result}</p>
    </div>
  )
}
`;function bs(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsxs(B.Root,{children:[e.jsx(B.Trigger,{children:e.jsxs("div",{tabIndex:0,role:"group","aria-label":"notify.config.ts，按 Shift+F10 打开操作菜单",style:{display:"grid",gap:4,padding:"14px 16px",border:"1px dashed var(--wii-border-strong)",borderRadius:"var(--wii-radius-container)",background:"var(--wii-surface)",cursor:"context-menu"},children:[e.jsx("strong",{children:"notify.config.ts"}),e.jsx("span",{style:x,children:"右键或按 Shift+F10 打开菜单"})]})}),e.jsxs(B.Content,{children:[e.jsx(B.Item,{onSelect:()=>i("已打开 notify.config.ts"),children:"打开"}),e.jsx(B.Item,{onSelect:()=>i("已复制文件路径"),children:"复制路径"}),e.jsx(B.Separator,{}),e.jsx(B.Item,{danger:!0,onSelect:()=>i("已删除 notify.config.ts"),children:"删除"})]})]}),e.jsxs(h,{children:["最近操作：",t]})]})}function ws(){const[t,i]=a.useState("未操作");return e.jsxs("div",{style:m,children:[e.jsxs(B.Root,{children:[e.jsx(B.Trigger,{children:e.jsxs("div",{tabIndex:0,role:"group","aria-label":"3 个已选项目，按 Shift+F10 打开操作菜单",style:{display:"grid",gap:4,padding:"14px 16px",border:"1px dashed var(--wii-border-strong)",borderRadius:"var(--wii-radius-container)",background:"var(--wii-surface)",cursor:"context-menu"},children:[e.jsx("strong",{children:"已选择 3 项"}),e.jsx("span",{style:x,children:"右键或按 Shift+F10 打开菜单"})]})}),e.jsxs(B.Content,{children:[e.jsx(B.Item,{onSelect:()=>i("已导出 3 项"),children:"导出所选"}),e.jsx(B.Item,{onSelect:()=>i("已移入归档"),children:"移入归档"}),e.jsx(B.Item,{disabled:!0,children:"添加到分组"}),e.jsx(B.Separator,{}),e.jsx(B.Item,{onSelect:()=>i("已取消选择"),children:"取消选择"})]})]}),e.jsxs(h,{children:["最近操作：",t]})]})}const Cs=`
import { useState } from 'react'
import { ContextMenu } from '@weimin96/wiui'

function FileContextMenu() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="notify.config.ts，按 Shift+F10 打开操作菜单"
            style={{ padding: '14px 16px', border: '1px dashed var(--wii-border-strong)', borderRadius: 12 }}
          >
            <strong>notify.config.ts</strong>
            <div>右键或按 Shift+F10 打开菜单</div>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已打开 notify.config.ts')}>打开</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已复制文件路径')}>复制路径</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item danger onSelect={() => setResult('已删除 notify.config.ts')}>
            删除
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`,Ss=`
import { useState } from 'react'
import { ContextMenu } from '@weimin96/wiui'

function BatchContextMenu() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="3 个已选项目，按 Shift+F10 打开操作菜单"
            style={{ padding: '14px 16px', border: '1px dashed var(--wii-border-strong)', borderRadius: 12 }}
          >
            <strong>已选择 3 项</strong>
            <div>右键或按 Shift+F10 打开菜单</div>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已导出 3 项')}>导出所选</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已移入归档')}>移入归档</ContextMenu.Item>
          <ContextMenu.Item disabled>添加到分组</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item onSelect={() => setResult('已取消选择')}>取消选择</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`;function ks(t,i,s){return t[i]??t[s]??""}function Bs(t){return t==="success"||t==="warning"||t==="danger"?t:"info"}function Ts(t){return t==="warning"||t==="error"?t:"success"}const Ds={info:si,success:ni,warning:ri,danger:ai},Ks={Tooltip:{summary:"为按钮、快捷键或图标操作补充次级提示。",variants:[{id:"hover",label:"悬停复制"},{id:"focus",label:"聚焦说明"},{id:"placement",label:"边缘与滚动定位"}],render:t=>t==="placement"?e.jsx(kt,{},"placement"):t==="focus"?e.jsx(St,{},"focus"):e.jsx(Ct,{},"hover"),code:t=>t==="placement"?Bt:t==="focus"?Dt:Tt},Card:{summary:"承载单个对象的摘要、状态与主要操作。",variants:[{id:"select",label:"可选卡片"},{id:"menu",label:"卡片菜单"}],render:t=>t==="menu"?e.jsx(Rt,{},"menu"):e.jsx(At,{},"select"),code:t=>t==="menu"?It:Pt},Badge:{summary:"在列表或详情中标记状态、计数与类别。",variants:[{id:"status",label:"状态标记"},{id:"meta",label:"元信息"}],render:t=>t==="meta"?e.jsx(Ht,{},"meta"):e.jsx(Mt,{},"status"),code:t=>t==="meta"?Wt:Ft,compact:!0},Tag:{summary:"展示可筛选、可移除或带语义色的轻量标签。",variants:[{id:"removable",label:"可移除标签"},{id:"tones",label:"语义色"}],render:t=>t==="tones"?e.jsx(Nt,{},"tones"):e.jsx(Lt,{},"removable"),code:t=>t==="tones"?$t:Et,compact:!0},Avatar:{summary:"展示头像，并在缺图时回退到姓名首字。",variants:[{id:"sizes",label:"尺寸"},{id:"fallback",label:"缺图回退"},{id:"icon",label:"图标头像"}],render:t=>t==="icon"?e.jsx(Ot,{}):t==="fallback"?e.jsx(Kt,{},"fallback"):e.jsx(Vt,{},"sizes"),code:t=>t==="icon"?`<Stack direction="horizontal" align="center" gap="sm">
  <Avatar alt="工作设备" fallback={<span>◫</span>} size="md" shape="rounded" decorative />
  <strong>工作设备</strong>
</Stack>`:t==="fallback"?qt:Gt,compact:!0},Statistic:{summary:"展示关键指标、变化幅度与统计口径。",variants:[{id:"overview",label:"周期切换"},{id:"target",label:"目标对比"}],render:t=>t==="target"?e.jsx(Ut,{},"target"):e.jsx(_t,{},"overview"),code:t=>t==="target"?Xt:Jt},Description:{summary:"以标签与值展示对象的只读属性。",variants:[{id:"two",label:"两列"},{id:"wide",label:"三列跨列"}],render:t=>t==="wide"?e.jsx(Qt,{},"wide"):e.jsx(Yt,{},"two"),code:t=>t==="wide"?ei:Zt},Alert:{summary:"在页面内呈现需要留意的状态、结果或风险。",variants:[{id:"info",label:"信息"},{id:"success",label:"成功"},{id:"warning",label:"警告"},{id:"danger",label:"危险"}],render:t=>{const i=Bs(t);return e.jsx(ii,{kind:i},i)},code:t=>ks(Ds,t,"info")},Progress:{summary:"展示任务进度或未知总量的进行中状态。",variants:[{id:"active",label:"上传中"},{id:"indeterminate",label:"等待统计"},{id:"complete",label:"已完成"}],render:t=>t==="indeterminate"?e.jsx(li,{},"indeterminate"):t==="complete"?e.jsx(di,{},"complete"):e.jsx(oi,{},"active"),code:t=>t==="indeterminate"?ui:t==="complete"?pi:ci},Skeleton:{summary:"在内容返回前保留稳定的布局占位。",variants:[{id:"card",label:"卡片"},{id:"list",label:"列表"}],render:t=>e.jsx(gi,{mode:t==="list"?"list":"card"},t==="list"?"list":"card"),code:t=>t==="list"?xi:hi},Spinner:{summary:"表示短暂的等待或加载过程。",variants:[{id:"sizes",label:"尺寸"},{id:"controlled",label:"加载开关"}],render:t=>t==="controlled"?e.jsx(yi,{},"controlled"):e.jsx(vi,{},"sizes"),code:t=>t==="controlled"?ji:fi,compact:!0},Empty:{summary:"说明没有内容的原因并给出下一步操作。",variants:[{id:"initial",label:"初次为空"},{id:"filtered",label:"筛选无结果"},{id:"error",label:"加载失败"}],render:t=>t==="filtered"?e.jsx(wi,{},"filtered"):t==="error"?e.jsx(Ci,{},"error"):e.jsx(bi,{},"initial"),code:t=>t==="filtered"?ki:t==="error"?Bi:Si},Result:{summary:"呈现流程结束后的结果、原因与后续操作。",variants:[{id:"success",label:"成功"},{id:"warning",label:"部分完成"},{id:"error",label:"失败"}],render:t=>{const i=Ts(t);return e.jsx(Di,{kind:i},i)},code:t=>t==="warning"?Ri:t==="error"?Pi:Ai},Breadcrumb:{summary:"展示当前页面的层级位置并支持返回上级。",variants:[{id:"slash",label:"斜杠分隔"},{id:"chevron",label:"箭头分隔"}],render:t=>t==="chevron"?e.jsx(ue,{separator:"›"},"chevron"):e.jsx(ue,{separator:"/"},"slash"),code:t=>t==="chevron"?zi:Ii,compact:!0},Pagination:{summary:"在多页数据间导航，并明确当前页。",variants:[{id:"first",label:"首页边界"},{id:"middle",label:"中段窗口"}],render:t=>t==="middle"?e.jsx(pe,{initialPage:6,totalPages:12,totalItems:96,pageSize:8},"middle"):e.jsx(pe,{initialPage:1,totalPages:6,totalItems:48,pageSize:8},"first"),code:t=>t==="middle"?Hi:Mi,compact:!0},Menu:{summary:"在一组操作或排序选项中进行选择。",variants:[{id:"actions",label:"操作菜单"},{id:"sort",label:"排序菜单"}],render:t=>t==="sort"?e.jsx(me,{mode:"sort"},"sort"):e.jsx(me,{mode:"actions"},"actions"),code:t=>t==="sort"?Wi:Fi},Stack:{summary:"控制一维子元素的排列方向、间距与对齐。",variants:[{id:"vertical",label:"纵向表单"},{id:"horizontal",label:"横向筛选"}],render:t=>t==="horizontal"?e.jsx(Ni,{},"horizontal"):e.jsx(Li,{},"vertical"),code:t=>t==="horizontal"?$i:Ei},Grid:{summary:"以固定列数或最小列宽组织二维内容。",variants:[{id:"fixed",label:"固定三列"},{id:"auto",label:"自适应列"}],render:t=>t==="auto"?e.jsx(xe,{mode:"auto"},"auto"):e.jsx(xe,{mode:"fixed"},"fixed"),code:t=>t==="auto"?Vi:Oi},ScrollArea:{summary:"在有限高度内滚动查看长内容，并在边缘提示可滚动区域。",variants:[{id:"records",label:"发布记录"},{id:"notes",label:"长说明"}],render:t=>t==="notes"?e.jsx(Gi,{},"notes"):e.jsx(Ki,{},"records"),code:t=>t==="notes"?_i:qi},Separator:{summary:"分隔相邻的内容组或工具栏信息。",variants:[{id:"horizontal",label:"水平分隔"},{id:"vertical",label:"垂直分隔"}],render:t=>t==="vertical"?e.jsx(Ji,{},"vertical"):e.jsx(Ui,{},"horizontal"),code:t=>t==="vertical"?Yi:Xi,compact:!0},Table:{summary:"以行列对齐展示多字段数据并支持比较；宽表在顶部镜像横向滚动条。",variants:[{id:"overview",label:"基础表格"},{id:"sortable",label:"按列排序"},{id:"wide",label:"宽表顶部滚动"}],render:t=>t==="sortable"?e.jsx(Zi,{},"sortable"):t==="wide"?e.jsx(es,{},"wide"):e.jsx(Qi,{},"overview"),code:t=>t==="sortable"?ss:t==="wide"?ts:is},HoverCard:{summary:"在悬停或聚焦时展示对象的补充摘要与操作。",variants:[{id:"profile",label:"成员名片"},{id:"release",label:"发布摘要"}],render:t=>t==="release"?e.jsx(rs,{},"release"):e.jsx(ns,{},"profile"),code:t=>t==="release"?os:as},Popover:{summary:"点击触发器后展示可交互的浮层内容。",variants:[{id:"filter",label:"筛选面板"},{id:"actions",label:"快捷操作"}],render:t=>t==="actions"?e.jsx(cs,{},"actions"):e.jsx(ds,{},"filter"),code:t=>t==="actions"?ps:us},Drawer:{summary:"从屏幕边缘打开保留部分上下文的辅助面板。",variants:[{id:"right",label:"右侧详情"},{id:"bottom",label:"底部导出"}],render:t=>t==="bottom"?e.jsx(gs,{},"bottom"):e.jsx(ms,{},"right"),code:t=>t==="bottom"?xs:hs},AlertDialog:{summary:"在重要或破坏性操作前要求明确确认。",variants:[{id:"delete",label:"删除确认"},{id:"publish",label:"发布确认"}],render:t=>t==="publish"?e.jsx(ys,{},"publish"):e.jsx(vs,{},"delete"),code:t=>t==="publish"?js:fs},ContextMenu:{summary:"在指针位置或键盘焦点附近提供对象级操作。",variants:[{id:"file",label:"文件菜单"},{id:"batch",label:"批量菜单"}],render:t=>t==="batch"?e.jsx(ws,{},"batch"):e.jsx(bs,{},"file"),code:t=>t==="batch"?Ss:Cs}};export{Ks as default,Ks as uiDisplayDemos};
