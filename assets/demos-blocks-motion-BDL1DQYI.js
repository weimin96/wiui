import{r as d,j as e,B as k,d as Z,F as X,y as ge,_ as K}from"./index-DCKmM0Iv.js";import{r as ve,F as ye,B as be,D as oe}from"./bulk-actions-D2UB01_z.js";import{S as U,D as je}from"./dock-CglFqury.js";import{A as Se,T as Ce,C as ke,a as we}from"./agent-blocks-CndE7LiP.js";import{E as le,B as Ee,a as Ie,K as Te,P as de,S as De}from"./execution-plan-DhXu_-hK.js";import{C as Ae,a as Me,b as Re}from"./chat-CGBnLG8C.js";import{S as We}from"./streaming-markdown-CklyV7F8.js";import{D as Q}from"./diff-viewer-BHLn-jCz.js";import{T as _e}from"./ai-workbench-C3hi8s_8.js";import{S as ze}from"./SettingsPage-B2fracn9.js";import{T as ee}from"./toolbar-Cr336RV0.js";import{C as q}from"./card-g_3iUUjb.js";import{S as Ne}from"./search-input-DjPiELnK.js";import{E as Le}from"./feedback-Bdv5M-vF.js";import{W as Oe}from"./workspace-tabs-H7_kdHrp.js";import{S as T}from"./workbench-BgSqD99w.js";import{f as Be,b as Fe,D as Pe,r as Ve,p as $e,d as He,a as Ke}from"./data-grid-BYEn9gaA.js";import{D as Ge}from"./dock-layout-FQR55DMP.js";import{C as Ue}from"./command-center-qQT89Kbi.js";import{A as qe,M as Ye,S as Xe,T as Je}from"./motion-lab-CI0bvxsl.js";import"./virtualizer-Uvicuun7.js";import"./display-DHIKAL7q.js";import"./native-select-Cl80G3Bu.js";import"./use-virtual-window-p7-gPASV.js";import"./tabs-yK0S9bqv.js";import"./form-SQyJ1Jgy.js";import"./layout-B6xMC8gh.js";import"./actions-2y1VbjsJ.js";import"./dropdown-menu-CeL46qmR.js";import"./switch-1dxlskdx.js";import"./history-B6JJk0Dd.js";function Qe(t){const n=t.split("+").map(p=>p.trim()).filter(Boolean),s=new Set;let i="";for(const p of n){const l=p.toLowerCase();l==="mod"||l==="cmdorctrl"?s.add("mod"):l==="ctrl"||l==="control"?s.add("ctrl"):l==="meta"||l==="cmd"||l==="command"?s.add("meta"):l==="alt"||l==="option"?s.add("alt"):l==="shift"?s.add("shift"):i=l}const o=["mod","ctrl","meta","alt","shift"].filter(p=>s.has(p));return i&&o.push(i),o.join("+")}function Ze(t,n){const s=Qe(n);if(!s)return!1;const i=s.split("+"),o=i[i.length-1],p=new Set(i.slice(0,-1));if(t.key.toLowerCase()!==o)return!1;const l=!!(t.metaKey||t.ctrlKey);if(p.has("mod")){if(!l)return!1}else if(!!t.ctrlKey!==p.has("ctrl")||!!t.metaKey!==p.has("meta"))return!1;return!(!!t.altKey!==p.has("alt")||!!t.shiftKey!==p.has("shift"))}function et(t){const n=new Map,s=new Map;let i=[],o=[];const p=new Set,l=()=>{for(const a of[...p])a()},c=a=>{o=[...o.slice(-99),a],l()},y=a=>{const r=a,h=[];if(typeof r?.scope=="string"&&r.scope&&h.push(r.scope),Array.isArray(r?.scopes))for(const j of r.scopes)typeof j=="string"&&j&&h.push(j);return h.length>0?[...i,...h]:i},f=(a,r)=>{if(!a.scope)return 0;const h=Array.isArray(a.scope)?a.scope:[a.scope];if(h.length===0||h.includes("global"))return 0;const j=y(r);let D=-1;for(const S of h){const A=j.lastIndexOf(S);A!==-1&&A+1>D&&(D=A+1)}return D},b=(a,r)=>f(a,r)<0?!1:a.when?!!a.when(r??{}):!0;return{register(a){return n.set(a.id,a),l(),()=>{n.get(a.id)===a&&(n.delete(a.id),l())}},unregister(a){const r=n.delete(a);return r&&l(),r},get(a){return n.get(a)},list(a){return Array.from(n.values()).map(r=>({...r,enabled:b(r,a)}))},canExecute(a,r){const h=n.get(a);return h?b(h,r):!1},async execute(a,r){const h=n.get(a);if(!h||!b(h,r)){const S={id:a,timestamp:Date.now(),status:"cancelled",error:h?"Command is disabled in current context":`Unknown command "${a}"`};return c(S),S}const j=s.get(a);j&&j.abort();const D=new AbortController;s.set(a,D);try{await h.run(r??{},{signal:D.signal});const S={id:a,timestamp:Date.now(),status:D.signal.aborted?"cancelled":"completed"};return c(S),S}catch(S){const A={id:a,timestamp:Date.now(),status:D.signal.aborted?"cancelled":"failed",error:S instanceof Error?S.message:String(S)};return c(A),A}finally{s.get(a)===D&&s.delete(a)}},cancel(a){const r=s.get(a);return r?(r.abort(),s.delete(a),!0):!1},matchShortcut(a,r){let h,j=-1,D=-1/0;for(const S of n.values()){if(!S.shortcut||!Ze(a,S.shortcut)||!b(S,r))continue;const A=f(S,r),_=S.priority??0;(A>j||A===j&&_>D)&&(h=S,j=A,D=_)}return h},pushScope(a){if(!a)return()=>{};i=[...i,a],l();let r=!1;return()=>{if(r)return;r=!0;const h=i.lastIndexOf(a);h!==-1&&(i=[...i.slice(0,h),...i.slice(h+1)],l())}},popScope(a){const r=i.lastIndexOf(a);return r===-1?!1:(i=[...i.slice(0,r),...i.slice(r+1)],l(),!0)},getActiveScopes(){return i},getHistory(){return o},subscribe(a){return p.add(a),()=>{p.delete(a)}}}}function tt(t){const n=Math.max(1,200);let s=[],i=-1,o=1;const p=new Set,l=()=>{for(const c of[...p])c()};return{execute(c){c.apply();const y={id:c.id??`tx-${o++}`,label:c.label,source:c.source,domain:c.domain,timestamp:Date.now()},f=s.slice(0,i+1);return f.push({entry:y,apply:c.apply,revert:c.revert}),f.length>n&&f.splice(0,f.length-n),s=f,i=s.length-1,l(),y},undo(){if(i<0)return null;const c=s[i];return c?(c.revert(),i-=1,l(),c.entry):null},redo(){if(i+1>=s.length)return null;const c=s[i+1];return c?(c.apply(),i+=1,l(),c.entry):null},canUndo(){return i>=0},canRedo(){return i+1<s.length},getEntries(){return s.map(c=>c.entry)},getCursor(){return i},clear(){s.length===0&&i===-1||(s=[],i=-1,l())},subscribe(c){return p.add(c),()=>{p.delete(c)}}}}function st(t){if(!(t instanceof HTMLElement))return!1;const n=t.tagName;return n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||t.isContentEditable}function at(t,n,s){const i=s?.bindShortcuts??!1,o=s?.allowInInputs??!1,p=d.useRef(0),l=d.useRef(n);d.useEffect(()=>{l.current=n},[n]);const c=d.useCallback(v=>t.subscribe(()=>{p.current+=1,v()}),[t]),y=d.useCallback(()=>p.current,[]),f=d.useSyncExternalStore(c,y,y),b=d.useMemo(()=>t.list(n),[t,n,f]),a=d.useMemo(()=>t.getHistory(),[t,f]);d.useEffect(()=>{if(!i||typeof window>"u")return;const v=R=>{if(!o&&st(R.target))return;const N=t.matchShortcut(R,l.current);N&&(R.preventDefault(),t.execute(N.id,l.current))};return window.addEventListener("keydown",v),()=>window.removeEventListener("keydown",v)},[t,i,o]);const r=d.useCallback(v=>t.execute(v,l.current),[t]),h=d.useCallback(v=>t.cancel(v),[t]),j=d.useCallback(v=>t.canExecute(v,l.current),[t]),D=d.useCallback(()=>b.map(v=>({id:v.id,label:v.title,description:v.description,group:v.group,shortcut:v.shortcut,keywords:v.keywords,disabled:!v.enabled,onSelect:()=>{t.execute(v.id,l.current)}})),[b,t]),S=d.useMemo(()=>t.getActiveScopes(),[t,f]),A=d.useCallback(v=>t.pushScope(v),[t]),_=d.useCallback(v=>t.popScope(v),[t]);return{commands:b,history:a,activeScopes:S,execute:r,cancel:h,canExecute:j,pushScope:A,popScope:_,toCommandCenterItems:D}}function it(t,n=1){return{schemaVersion:n,tree:t,savedAt:new Date().toISOString()}}function nt({tree:t,rows:n,onBulkSync:s}){const[i,o]=d.useState({scope:"page",selectedKeys:[]}),{visibleSelectedKeys:p}=d.useMemo(()=>ve(n,c=>c.id,i.selectedKeys),[n,i.selectedKeys]),l=[{id:"name",header:"文件名",sortable:!0,sortValue:c=>c.name,cell:c=>c.name},{id:"status",header:"状态",cell:c=>c.status}];return e.jsxs(U.Group,{storageKey:"wii-block-file-manager",children:[e.jsx(U.Pane,{id:"tree",label:"目录",defaultSize:32,minSize:160,children:e.jsx(ye,{nodes:t,height:220})}),e.jsx(U.Handle,{before:"tree",after:"files"}),e.jsx(U.Pane,{id:"files",label:"文件列表",defaultSize:68,minSize:240,children:e.jsxs("div",{style:{display:"grid",gap:"8px"},children:[s&&e.jsx(be,{selectedIds:p,onClearSelection:()=>o({scope:"page",selectedKeys:[]}),actions:[{id:"sync",label:"批量同步",onExecute:s}]}),e.jsx(oe,{rows:n,columns:l,getRowKey:c=>c.id,selection:i,onSelectionChange:o})]})})]})}function rt({messages:t,onSend:n,onApprove:s,onDeny:i,planSteps:o,pendingChange:p,onAcceptChange:l,onRejectChange:c,tokenUsage:y,artifact:f,onExportHistory:b,onRestoreHistory:a}){return e.jsxs("div",{style:{display:"grid",gap:"12px"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"},children:[e.jsx(Se,{steps:[{id:"session",title:`消息数：${t.length}`,status:"completed"}]}),(b||a)&&e.jsxs("div",{style:{display:"flex",gap:"6px"},children:[b&&e.jsx(k,{type:"button",size:"xs",variant:"outline",onClick:b,children:"保存会话快照"}),a&&e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:a,children:"恢复会话快照"})]})]}),o&&o.length>0&&e.jsx(le,{title:"Agent 执行计划",steps:o}),e.jsx(Ae,{dependency:t.length,height:260,children:t.map(r=>e.jsxs(Me,{role:r.role,content:r.role==="assistant"?"":r.content,streaming:r.status==="streaming",stopped:r.status==="stopped",children:[r.role==="assistant"&&r.content&&e.jsx(We,{content:r.content,streaming:r.status==="streaming"}),r.toolCalls.map(h=>e.jsx(Ce,{tool:h},h.id)),e.jsx(ke,{citations:r.citations}),r.approvals.map(h=>e.jsx(we,{approval:h,onApprove:j=>s?.(j),onDeny:j=>i?.(j)},h.id))]},r.id))}),p&&e.jsxs("section",{"aria-label":`代码变更审阅: ${p.fileName}`,style:{display:"grid",gap:"8px",padding:"10px",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 12px)",background:"var(--wii-layer-panel, var(--wii-surface))"},children:[e.jsx(Q,{fileName:p.fileName,before:p.before,after:p.after}),(l||c)&&e.jsxs("div",{style:{display:"flex",justifyContent:"flex-end",gap:"8px"},children:[c&&e.jsx(k,{type:"button",size:"xs",variant:"outline",onClick:()=>c(p.id),children:"拒绝修改"}),l&&e.jsx(k,{type:"button",size:"xs",variant:"primary",onClick:()=>l(p.id),children:"接受修改"})]})]}),f&&e.jsxs("section",{"aria-label":`产物预览: ${f.title}`,style:{display:"grid",gap:"6px",padding:"10px",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 12px)",background:"var(--wii-layer-panel, var(--wii-surface))"},children:[e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",fontSize:12},children:[e.jsx("strong",{children:f.title}),f.language&&e.jsx("span",{style:{color:"var(--wii-muted)"},children:f.language})]}),e.jsx("pre",{style:{margin:0,fontSize:12,overflowX:"auto"},children:e.jsx("code",{children:f.content})})]}),y&&e.jsx(_e,{promptTokens:y.promptTokens,completionTokens:y.completionTokens,limit:y.limit}),e.jsx(Re,{onSend:({text:r})=>n(r)})]})}function ot({metrics:t,tasks:n,onRefresh:s}){const i=[{id:"title",header:"任务",sortable:!0,sortValue:o=>o.title,cell:o=>o.title},{id:"status",header:"状态",cell:o=>o.status}];return e.jsxs("div",{style:{display:"grid",gap:"12px"},children:[e.jsx(ee.Root,{"aria-label":"仪表盘操作",children:e.jsx(ee.Button,{variant:"primary",onClick:()=>s?.(),children:"刷新概览"})}),e.jsx("div",{style:{display:"grid",gap:"8px",gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))"},children:t.map(o=>e.jsxs(q.Root,{children:[e.jsx(q.Header,{children:e.jsx(q.Title,{children:o.label})}),e.jsx(q.Content,{children:o.value})]},o.id))}),e.jsxs("div",{style:{display:"grid",gap:"12px",gridTemplateColumns:"minmax(0, 1fr) 220px"},children:[e.jsx(oe,{rows:n,columns:i,getRowKey:o=>o.id,pageSize:5}),e.jsxs(je,{title:"活动摘要",children:["共 ",n.length," 条任务"]})]})]})}function lt({items:t,onDecision:n}){const[s,i]=d.useState(t),[o,p]=d.useState("all"),[l,c]=d.useState(""),y=d.useMemo(()=>{const a=l.trim().toLowerCase();return s.filter(r=>o!=="all"&&r.status!==o?!1:a?r.title.toLowerCase().includes(a)||r.actor.toLowerCase().includes(a)||r.target.toLowerCase().includes(a):!0)},[s,o,l]),f=s.filter(a=>a.status==="pending").length,b=(a,r)=>{i(h=>h.map(j=>j.id===a?{...j,status:r}:j)),n?.(a,r)};return e.jsxs("section",{"aria-label":"审批中心",style:{display:"grid",gap:14},children:[f>0&&e.jsx(Ee,{tone:"warning",title:`待处理审批：${f} 项`,children:"高风险变更在批准前均展示完整代码差异与影响目标，宿主负责实际执行与审计落库。"}),e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",justifyContent:"space-between"},children:[e.jsx(Ie,{"aria-label":"审批状态筛选",value:o,onValueChange:a=>p(a),options:[{value:"all",label:`全部 (${s.length})`},{value:"pending",label:`待审批 (${f})`},{value:"approved",label:"已批准"},{value:"rejected",label:"已拒绝"}]}),e.jsx("div",{style:{minWidth:220,flex:"0 1 260px"},children:e.jsx(Ne,{value:l,onValueChange:c,placeholder:"搜索审批项或目标…","aria-label":"搜索审批项"})})]}),y.length===0?e.jsx(Le,{title:"暂无匹配审批",description:"尝试切换状态筛选或清空搜索关键词。"}):e.jsx("div",{style:{display:"grid",gap:12},children:y.map(a=>e.jsxs("article",{style:{display:"grid",gap:10,padding:14,border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 16px)",background:"var(--wii-surface)"},children:[e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8},children:[e.jsx("strong",{style:{fontSize:15},children:a.title}),e.jsx("span",{style:{fontSize:12,color:"var(--wii-muted)"},children:a.status==="pending"?"待审批":a.status==="approved"?"已批准":"已拒绝"})]}),e.jsx(Te,{columns:2,items:[{key:"actor",label:"发起方",value:a.actor},{key:"target",label:"影响对象",value:a.target,mono:!0}]}),e.jsx(Q,{fileName:a.target,before:a.before,after:a.after}),a.status==="pending"&&e.jsxs("div",{style:{display:"flex",justifyContent:"flex-end",gap:8},children:[e.jsx(k,{size:"sm",variant:"outline",onClick:()=>b(a.id,"rejected"),children:"拒绝"}),e.jsx(k,{size:"sm",variant:"primary",onClick:()=>b(a.id,"approved"),children:"批准执行"})]})]},a.id))})]})}const dt=[{id:"diff",label:"overlay-stack.ts",dirty:!0,closable:!1},{id:"plan",label:"agent-plan.json"}],te=[{id:"1",title:"静态类型与导出合同检查",status:"completed",durationMs:92},{id:"2",title:"WCAG 2.2 AA 对比度校验",status:"completed",durationMs:41},{id:"3",title:"Chromium 交互与 ARIA 回归",status:"pending",detail:"待运行（覆盖 205 项组件与模板）"}];function ct({workspaceName:t="Wii Studio Workbench",compactBreakpoint:n=640}){const s=d.useRef(null),[i,o]=d.useState(!1),[p,l]=d.useState(!1),[c,y]=d.useState(dt),[f,b]=d.useState("diff"),[a,r]=d.useState(te),[h,j]=d.useState("Meta+K"),D=a[a.length-1],S=()=>{r(w=>w.map(m=>m.id==="3"?{...m,status:m.status==="running"?"completed":"running",durationMs:m.status==="running"?128:void 0,detail:m.status==="running"?"已通过（205 项组件与模板）":"执行中：验证 205 项组件与模板"}:m))},A=()=>{r(w=>w.map(m=>m.id==="3"?{...m,status:"failed",durationMs:void 0,detail:"检测到 1 项回归失败，可重试恢复"}:m))},_=()=>{r(w=>w.map(m=>m.id==="3"?{...m,status:"skipped",durationMs:void 0,detail:"用户已取消当前回归任务"}:m))},v=()=>{r(te)},[R,N]=d.useState([{id:"preset",group:"工作区",label:"视觉预设",type:"select",value:"studio",defaultValue:"studio",options:[{value:"clean",label:"Clean"},{value:"studio",label:"Studio"},{value:"expressive",label:"Expressive"},{value:"touch",label:"Touch"}]},{id:"gridSize",group:"画布",label:"吸附网格",type:"number",value:8,defaultValue:8,min:2,max:32,unit:"px"},{id:"snap",group:"画布",label:"启用磁力吸附",type:"boolean",value:!0,defaultValue:!0}]);d.useEffect(()=>{const w=s.current;if(!w)return;const m=M=>{M>0&&o(M<n)};if(m(w.getBoundingClientRect().width),typeof ResizeObserver>"u")return;const E=new ResizeObserver(M=>{const O=M[0];O&&m(O.contentRect.width)});return E.observe(w),()=>E.disconnect()},[n]);const L=e.jsxs("aside",{"aria-label":"工作区属性面板","data-workbench-inspector":"",style:{display:"grid",gap:10,alignContent:"start",padding:i?"12px":"12px 12px 12px 14px",borderTop:i?"1px solid var(--wii-border)":void 0,borderLeft:i?void 0:"1px solid var(--wii-border)",background:"var(--wii-surface-subtle, var(--wii-surface))"},children:[e.jsx(de,{fields:R,onFieldChange:(w,m)=>N(E=>E.map(M=>M.id===w?{...M,value:m}:M)),onFieldReset:w=>N(m=>m.map(E=>E.id===w&&E.defaultValue!==void 0?{...E,value:E.defaultValue}:E))}),e.jsxs("div",{style:{display:"grid",gap:4},children:[e.jsx("span",{style:{fontSize:12,color:"var(--wii-muted)"},children:"命令面板快捷键"}),e.jsx(De,{value:h,onValueChange:j})]})]});return e.jsxs("section",{ref:s,"aria-label":t,"data-workbench-layout":i?"compact":"split",style:{display:"grid",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 12px)",background:"var(--wii-surface)",overflow:"hidden"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,padding:"6px 10px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-surface-subtle, var(--wii-surface))",minWidth:0},children:[e.jsx("div",{style:{minWidth:0,flex:"1 1 auto"},children:e.jsx(Oe,{tabs:c,activeId:f,onActiveChange:b,onClose:w=>y(m=>m.filter(E=>E.id!==w))})}),i&&e.jsx(k,{type:"button",variant:p?"secondary":"ghost",size:"xs","aria-expanded":p,onClick:()=>l(w=>!w),children:p?"返回编辑区":"属性面板"})]}),e.jsxs("div",{style:{display:"grid",gridTemplateColumns:i?"minmax(0, 1fr)":"minmax(0, 1.55fr) minmax(240px, 300px)",minWidth:0},children:[(!i||!p)&&e.jsx("div",{"data-workbench-primary":"",style:{minWidth:0,padding:12},children:f==="plan"?e.jsxs("div",{style:{display:"grid",gap:10},children:[e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:6},children:[e.jsx(k,{type:"button",size:"xs",variant:"primary",onClick:S,children:D?.status==="running"?"标记完成":"开始执行"}),e.jsx(k,{type:"button",size:"xs",variant:"outline",onClick:A,children:"模拟失败"}),e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:_,children:"取消任务"}),e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:v,children:"重试重置"})]}),e.jsx(le,{title:"工作台自动化任务",steps:a})]}):e.jsx(Q,{fileName:"packages/ui/src/components/overlay-stack.ts",before:`const overlayStack: string[] = []
export function pushOverlay(id: string) {
  overlayStack.push(id)
}`,after:`export function createOverlayManager() {
  const overlayStack: string[] = []
  return { pushOverlay: (id: string) => overlayStack.push(id) }
}`})}),(!i||p)&&L]}),e.jsxs(T.Root,{children:[e.jsxs(T.Section,{children:[e.jsx(T.Item,{children:t}),e.jsxs(T.Item,{children:["快捷键: ",h||"未绑定"]})]}),e.jsx(T.Section,{align:"end",children:e.jsx(T.Item,{children:i?"紧凑布局":"就绪"})})]})]})}const ut=[{id:"sku",header:"编号",width:110,editable:!1},{id:"name",header:"名称",width:180,editable:!0},{id:"category",header:"分类",width:120,editable:!0,type:"select",options:[{value:"Core",label:"Core"},{value:"Data",label:"Data"},{value:"Workspace",label:"Workspace"},{value:"AI",label:"AI"}]},{id:"latencyMs",header:"P95 (ms)",width:110,editable:!0,type:"number"},{id:"verified",header:"已验收",width:96,editable:!0,type:"boolean"}],pt=[{id:"1",sku:"WII-001",name:"DataGrid 双向虚拟化",category:"Data",latencyMs:14,verified:!0},{id:"2",sku:"WII-002",name:"StreamingMarkdown 缓存",category:"AI",latencyMs:9,verified:!0},{id:"3",sku:"WII-003",name:"DockLayout 空间布局",category:"Workspace",latencyMs:18,verified:!0},{id:"4",sku:"WII-004",name:"Form 并发状态内核",category:"Core",latencyMs:11,verified:!0},{id:"5",sku:"WII-005",name:"CommandRegistry 命令系统",category:"Workspace",latencyMs:6,verified:!1}],mt=[{value:"contains",label:"包含"},{value:"eq",label:"等于"},{value:"neq",label:"不等于"},{value:"gt",label:"大于"},{value:"gte",label:"大于等于"},{value:"lt",label:"小于"},{value:"lte",label:"小于等于"}];function ht({title:t="WiUI Data Studio",initialRows:n=pt,columns:s=ut,onRowsChange:i}){const[o,p]=d.useState(n),[l,c]=d.useState(""),[y,f]=d.useState("all"),[b,a]=d.useState("and"),[r,h]=d.useState([]),[j,D]=d.useState(1),[S,A]=d.useState(0),[_,v]=d.useState(!1),[R,N]=d.useState(""),[L,w]=d.useState([]),[m,E]=d.useState([]),[M,O]=d.useState(""),B=d.useMemo(()=>{const u=l.trim().toLowerCase(),C=o.filter(x=>y!=="all"&&String(x.category??"")!==y?!1:u?s.some(I=>String(x[I.id]??"").toLowerCase().includes(u)):!0);return r.length===0?C:Be(C,Ke(b,r))},[o,l,y,s,b,r]),Y=()=>{const u=$e(R);if(u.length===0)return;const C=u.map((x,I)=>{const g={id:`imp-${Date.now()}-${I}`};return s.forEach((V,xe)=>{const G=x[xe]??"";V.type==="number"?g[V.id]=Number(G)||0:V.type==="boolean"?g[V.id]=G.toLowerCase()==="true"||G==="1":g[V.id]=G}),g});p(x=>[...x,...C]),N(""),v(!1),O(`已导入 ${C.length} 行数据`)},P=()=>{const u=s.find(x=>x.editable!==!1&&x.type==="number")??s.find(x=>x.editable!==!1);if(!u||B.length===0)return;const C=B.slice(0,3).map((x,I)=>{const g=x[u.id],V=u.type==="number"?Math.max(1,Number(g??10)-2):`${String(g??"")} (优化)`;return{id:`ai-prop-${I+1}`,rowId:x.id,columnId:u.id,expectedBefore:g,after:V,approved:!0}});w(C),O(`已生成 ${C.length} 条 AI 变更建议`)},F=d.useMemo(()=>s.map(u=>({id:u.id,editable:u.editable,validate:u.validate?(C,x)=>u.validate?.(C??"",x):void 0})),[s]),ue=()=>{const u=He(o,F,L);u.committed?(p(u.nextRows),A(C=>C+u.applied.length),E(u.undoPatch),w([]),O(`已提交 ${u.applied.length} 项审批变更，跳过 ${u.rejected.length} 项`)):O(`未提交变更（${u.rejected.length} 项未通过审批或校验）`)},pe=()=>{if(m.length===0)return;const u=Ve(o,F,m);p(u.nextRows),E([]),O(u.conflicts.length>0?`已撤销 ${u.reverted.length} 项，${u.conflicts.length} 项因外部并发修改跳过`:`已统一撤销 ${u.reverted.length} 项批量变更`)},me=(u,C)=>{const x=new Map(u.map(g=>[g.id,g])),I=o.map(g=>x.get(g.id)??g);p(I),A(g=>g+C.cells.length),i?.(I,C)},he=()=>{const u=s[1]?.id??s[0]?.id??"name";h(C=>[...C,{id:`rule-${j}`,field:u,operator:"contains",value:""}]),D(C=>C+1)},fe=d.useMemo(()=>{const u=s.map(x=>x.header),C=B.map(x=>s.map(I=>{const g=x[I.id];return typeof g=="string"||typeof g=="number"||typeof g=="boolean"?g:g==null?"":String(g)}));return Fe([u,...C])},[s,B]);return e.jsxs("section",{"aria-label":t,style:{display:"grid",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 12px)",background:"var(--wii-surface)",overflow:"hidden"},children:[e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,padding:"10px 12px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-layer-panel, var(--wii-surface-subtle))"},children:[e.jsx("div",{style:{flex:"1 1 180px",minWidth:140},children:e.jsx(Z,{"aria-label":"筛选数据行",placeholder:"搜索名称、编号或分类…",value:l,onChange:u=>c(u.target.value)})}),e.jsx("div",{style:{width:140},children:e.jsx(X,{"aria-label":"按分类筛选",value:y,onValueChange:f,options:[{value:"all",label:"全部分类"},{value:"Core",label:"Core"},{value:"Data",label:"Data"},{value:"Workspace",label:"Workspace"},{value:"AI",label:"AI"}]})}),e.jsx(k,{type:"button",variant:"outline",size:"sm",onClick:he,children:"添加条件"}),(l||y!=="all"||r.length>0)&&e.jsx(k,{type:"button",variant:"ghost",size:"sm",onClick:()=>{c(""),f("all"),h([])},children:"重置筛选"}),e.jsx(k,{type:"button",variant:"outline",size:"sm",onClick:()=>v(u=>!u),children:"导入 TSV"}),e.jsx(k,{type:"button",variant:"secondary",size:"sm",onClick:P,children:"AI 批量建议"}),m.length>0&&e.jsx(k,{type:"button",variant:"outline",size:"sm",onClick:pe,children:"撤销批量变更"}),e.jsx(ge,{value:fe,label:"复制 TSV",copiedLabel:"已复制 TSV",size:"sm",variant:"outline"})]}),_&&e.jsxs("div",{"data-data-studio-import":"",style:{display:"grid",gap:8,padding:"10px 12px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-layer-surface, var(--wii-surface))"},children:[e.jsx("textarea",{"aria-label":"粘贴 TSV 数据",rows:3,value:R,onChange:u=>N(u.target.value),placeholder:"按列顺序粘贴 Tab 分隔的行数据…",style:{width:"100%",fontFamily:"monospace",fontSize:12,padding:8,borderRadius:6,border:"1px solid var(--wii-border)",background:"var(--wii-surface)",color:"var(--wii-fg)"}}),e.jsxs("div",{style:{display:"flex",justifyContent:"flex-end",gap:6},children:[e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:()=>v(!1),children:"取消"}),e.jsx(k,{type:"button",size:"xs",variant:"primary",onClick:Y,children:"确认导入"})]})]}),L.length>0&&e.jsxs("div",{"data-data-studio-proposals":"",style:{display:"grid",gap:8,padding:"10px 12px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-layer-panel, var(--wii-surface-subtle))"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8},children:[e.jsx("strong",{style:{fontSize:12},children:"AI 批量变更审批（勾选要提交的项）"}),e.jsxs("div",{style:{display:"flex",gap:6},children:[e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:()=>w([]),children:"放弃"}),e.jsx(k,{type:"button",size:"xs",variant:"primary",onClick:ue,children:"提交已审批变更"})]})]}),L.map(u=>e.jsxs("label",{style:{display:"flex",alignItems:"center",gap:8,fontSize:12},children:[e.jsx("input",{type:"checkbox",checked:u.approved!==!1,onChange:C=>w(x=>x.map(I=>I.id===u.id?{...I,approved:C.target.checked}:I))}),e.jsxs("span",{children:["行 ",u.rowId," · ",u.columnId,": ",String(u.expectedBefore??"")," → ",String(u.after??"")]})]},u.id))]}),r.length>0&&e.jsxs("div",{"data-data-studio-rules":"",style:{display:"grid",gap:8,padding:"8px 12px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-layer-surface, var(--wii-surface))"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"var(--wii-muted)"},children:[e.jsx("span",{children:"组合逻辑"}),e.jsx(k,{type:"button",size:"xs",variant:b==="and"?"secondary":"ghost",onClick:()=>a(u=>u==="and"?"or":"and"),children:b==="and"?"满足全部 (AND)":"满足任一 (OR)"})]}),r.map((u,C)=>e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6},children:[e.jsx("div",{style:{width:130},children:e.jsx(X,{"aria-label":`条件 ${C+1} 字段`,value:u.field,onValueChange:x=>h(I=>I.map(g=>g.id===u.id?{...g,field:x}:g)),options:s.map(x=>({value:x.id,label:x.header}))})}),e.jsx("div",{style:{width:112},children:e.jsx(X,{"aria-label":`条件 ${C+1} 运算符`,value:u.operator,onValueChange:x=>h(I=>I.map(g=>g.id===u.id?{...g,operator:x}:g)),options:mt})}),e.jsx("div",{style:{flex:"1 1 120px",minWidth:100},children:e.jsx(Z,{"aria-label":`条件 ${C+1} 值`,value:String(u.value??""),placeholder:"输入匹配值…",onChange:x=>h(I=>I.map(g=>g.id===u.id?{...g,value:x.target.value}:g))})}),e.jsx(k,{type:"button",size:"xs",variant:"ghost","aria-label":`删除条件 ${C+1}`,onClick:()=>h(x=>x.filter(I=>I.id!==u.id)),children:"×"})]},u.id))]}),e.jsx("div",{style:{padding:12},children:e.jsx(Pe,{rows:B,columns:s,height:280,onRowsChange:me})}),e.jsxs(T.Root,{children:[e.jsxs(T.Section,{children:[e.jsx(T.Item,{children:t}),e.jsxs(T.Item,{children:["显示 ",B.length," / ",o.length," 行"]})]}),e.jsxs(T.Section,{align:"end",children:[M&&e.jsx(T.Item,{children:M}),e.jsxs(T.Item,{children:["已修改单元格: ",S]})]})]})]})}const ft=[{id:"preset",group:"工作区",label:"预设模式",type:"select",value:"studio",defaultValue:"studio",options:[{value:"clean",label:"Clean"},{value:"studio",label:"Studio"},{value:"expressive",label:"Expressive"}]},{id:"grid",group:"画布",label:"对齐网格",type:"number",value:8,defaultValue:8,min:2,max:32,unit:"px"},{id:"snap",group:"画布",label:"磁力吸附",type:"boolean",value:!0,defaultValue:!0}];function xt({workspaceName:t="WiUI Professional Workspace"}){const n=d.useRef(null),[s]=d.useState(()=>tt()),[,i]=d.useState(0),[o,p]=d.useState(!1),[l,c]=d.useState(ft),[y,f]=d.useState([]),[b,a]=d.useState(null),[r]=d.useState(()=>et()),{activeScopes:h,pushScope:j,toCommandCenterItems:D}=at(r,void 0,{bindShortcuts:!1}),S=()=>{const m=n.current?.getTree()??null;m&&a(JSON.stringify(it(m)))},A=m=>{f(E=>[...E.slice(-4),`${m.panelId}:${m.phase}`])},_=(m,E,M,O)=>{const B=l.find(P=>P.id===m);if(!B||B.value===E)return;const Y=B.value;s.execute({label:O,source:M,domain:"inspector",apply:()=>c(P=>P.map(F=>F.id===m?{...F,value:E}:F)),revert:()=>c(P=>P.map(F=>F.id===m?{...F,value:Y}:F))}),i(P=>P+1)},v=()=>{_("grid",16,"ai","AI 建议：将对齐网格调整为 16px")},R=()=>{s.undo()&&i(m=>m+1)},N=()=>{s.redo()&&i(m=>m+1)},L=d.useRef({applyAiSuggestion:v,handleUndo:R,handleSaveLayout:S});d.useEffect(()=>{L.current={applyAiSuggestion:v,handleUndo:R,handleSaveLayout:S}}),d.useEffect(()=>{const m=j("workspace"),E=[r.register({id:"workspace.applyAi",title:"应用 AI 网格建议 (16px)",group:"AI",shortcut:"Mod+Shift+A",scope:"workspace",run:()=>L.current.applyAiSuggestion()}),r.register({id:"workspace.undo",title:"撤销上一次工作区事务",group:"编辑",shortcut:"Mod+Z",scope:"workspace",when:()=>s.canUndo(),run:()=>L.current.handleUndo()}),r.register({id:"workspace.saveLayout",title:"保存版本化布局快照",group:"布局",scope:"workspace",run:()=>L.current.handleSaveLayout()})];return()=>{E.forEach(M=>M()),m()}},[r,s,j]);const w=d.useMemo(()=>[{id:"canvas",title:"主画布",content:e.jsxs("div",{style:{padding:12,display:"grid",gap:8},children:[e.jsx("strong",{style:{fontSize:13},children:t}),e.jsxs("span",{style:{fontSize:12,color:"var(--wii-muted)"},children:["网格间距: ",String(l.find(m=>m.id==="grid")?.value??8),"px · 历史步数: ",s.getCursor()+1]})]})},{id:"inspector",title:"属性面板",content:e.jsx("div",{style:{padding:8},children:e.jsx(de,{fields:l,searchable:!1,onFieldChange:(m,E)=>_(m,E,"user",`修改属性 ${m}`)})})}],[t,l,s]);return e.jsxs("section",{"aria-label":t,style:{display:"grid",border:"1px solid var(--wii-border)",borderRadius:"var(--wii-radius-container, 12px)",background:"var(--wii-surface)",overflow:"hidden"},children:[e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6,padding:"8px 12px",borderBottom:"1px solid var(--wii-border)",background:"var(--wii-layer-panel, var(--wii-surface-subtle))"},children:[e.jsx(k,{type:"button",size:"xs",variant:"outline",disabled:!s.canUndo(),onClick:R,children:"撤销事务"}),e.jsx(k,{type:"button",size:"xs",variant:"outline",disabled:!s.canRedo(),onClick:N,children:"重做事务"}),e.jsx(k,{type:"button",size:"xs",variant:"secondary",onClick:v,children:"应用 AI 建议"}),e.jsx(k,{type:"button",size:"xs",variant:"outline",onClick:S,children:"保存布局快照"}),e.jsx(k,{type:"button",size:"xs",variant:"ghost",onClick:()=>p(!0),children:"命令面板"})]}),e.jsx(Ge,{ref:n,panels:w,onPanelLifecycle:A,height:320}),e.jsx(Ue,{open:o,onOpenChange:p,items:D()}),e.jsxs(T.Root,{children:[e.jsxs(T.Section,{children:[e.jsx(T.Item,{children:t}),e.jsxs(T.Item,{children:["作用域: ",h.join(" > ")||"global"]}),e.jsxs(T.Item,{children:["事务历史: ",s.getEntries().length]})]}),e.jsxs(T.Section,{align:"end",children:[b&&e.jsx(T.Item,{children:"已保存布局快照 (v1)"}),e.jsx(T.Item,{children:y.length>0?`面板事件: ${y[y.length-1]}`:"统一撤销总线就绪"})]})]})]})}const se=K(qe,"AnimatedNumber"),z=K(k,"Button"),ae=K(Ye,"MorphCard"),ie=K(Xe,"Spotlight"),J=K(Je,"TextEffect"),W={display:"grid",gap:"12px",width:"100%",minWidth:0},$={display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"},H={margin:0,fontSize:"0.8125rem",lineHeight:1.5,color:"var(--wii-muted, #606a76)"},gt=[{id:"design",label:"设计稿",kind:"folder",children:[{id:"home",label:"首页.fig",kind:"file"},{id:"tokens",label:"色彩令牌.json",kind:"file"}]},{id:"docs",label:"文档",kind:"folder",children:[{id:"changelog",label:"发布说明.md",kind:"file"},{id:"inventory",label:"组件清单.csv",kind:"file"}]}],ce=[{id:"home",name:"首页.fig",status:"待同步"},{id:"tokens",name:"色彩令牌.json",status:"已同步"},{id:"inventory",name:"组件清单.csv",status:"冲突"},{id:"changelog",name:"发布说明.md",status:"待同步"}],vt=[{id:"archive",label:"归档",kind:"folder",children:[{id:"2026-q3",label:"2026-Q3",kind:"folder",children:[{id:"summary",label:"季度摘要.md",kind:"file"}]},{id:"snapshot",label:"设计令牌快照.json",kind:"file"}]}],yt=[{id:"summary",name:"季度摘要.md",status:"只读"},{id:"snapshot",name:"设计令牌快照.json",status:"已归档"},{id:"inventory",name:"组件清单.csv",status:"已归档"}];async function bt(t){return await new Promise(n=>setTimeout(n,320)),t.map(n=>{const s=ce.find(i=>i.id===n);return!s||s.status==="已同步"?{id:n,status:"skipped",reason:"内容未变化"}:s.status==="冲突"?{id:n,status:"failed",reason:"本地副本已修改"}:{id:n,status:"success"}})}function jt({variant:t}){const n=t==="readonly";return e.jsx("div",{style:{...W,maxWidth:"760px"},children:e.jsx(nt,{tree:n?vt:gt,rows:n?yt:ce,onBulkSync:n?void 0:bt},t)})}const St=`// 安装（写入 src/blocks/）：pnpm wii add file-manager
import { FileManager } from './blocks/FileManager'
import type { TreeNode } from '@weimin96/wiui'

const tree: TreeNode[] = [
  {
    id: 'design',
    label: '设计稿',
    kind: 'folder',
    children: [{ id: 'home', label: '首页.fig', kind: 'file' }],
  },
]

export function FileManagerExample() {
  return (
    <FileManager
      tree={tree}
      rows={[
        { id: 'home', name: '首页.fig', status: '待同步' },
        { id: 'tokens', name: '色彩令牌.json', status: '冲突' },
      ]}
      onBulkSync={async ids =>
        ids.map(id =>
          id === 'home'
            ? { id, status: 'success' as const }
            : { id, status: 'failed' as const, reason: '本地副本已修改' },
        )
      }
    />
  )
}`,Ct=`// 安装（写入 src/blocks/）：pnpm wii add file-manager
import { FileManager } from './blocks/FileManager'
import type { TreeNode } from '@weimin96/wiui'

const tree: TreeNode[] = [
  {
    id: 'archive',
    label: '归档',
    kind: 'folder',
    children: [{ id: 'summary', label: '季度摘要.md', kind: 'file' }],
  },
]

export function ArchiveFileManager() {
  return (
    <FileManager
      tree={tree}
      rows={[{ id: 'summary', name: '季度摘要.md', status: '只读' }]}
    />
  )
}`;function kt(t){const n={id:"u1",sessionId:"demo",role:"user",status:"completed",lastSeq:1,chunks:[],content:"汇总本周新增的 3 个组件，写入发布说明。",citations:[],toolCalls:[],approvals:[]};return t==="stopped"?[n,{id:"a1",sessionId:"demo",role:"assistant",status:"stopped",lastSeq:2,chunks:[],content:"已定位到发布说明第 1 行，正在核对版本号引用…",citations:[],toolCalls:[{id:"t1",name:"read_file",status:"completed",summary:"读取发布说明",safeArgs:{path:"docs/发布说明.md"}},{id:"t2",name:"replace_text",status:"pending",summary:"等待继续生成"}],approvals:[]}]:[n,{id:"a1",sessionId:"demo",role:"assistant",status:"completed",lastSeq:3,chunks:[],content:"已核对组件清单，写入前需要你确认目标文件。",citations:[{id:"c1",title:"组件清单",source:"registry/registry.json"}],toolCalls:[{id:"t1",name:"read_file",status:"completed",summary:"读取组件清单",safeArgs:{path:"registry/registry.json"}},{id:"t2",name:"write_file",status:"pending",summary:"等待审批后更新发布说明"}],approvals:[{id:"ap1",target:"发布说明.md",impact:"覆盖第 2 节的组件列表",status:"pending"}]}]}function wt({variant:t}){const[n,s]=d.useState(()=>kt(t)),i=d.useRef(0),o=l=>{i.current+=1;const c={id:"sent-"+i.current,sessionId:"demo",role:"user",status:"completed",lastSeq:0,chunks:[],content:l,citations:[],toolCalls:[],approvals:[]};s(y=>[...y,c])},p=(l,c)=>{s(y=>y.map(f=>f.approvals.some(b=>b.id===l)?{...f,approvals:f.approvals.map(b=>b.id===l?{...b,status:c}:b)}:f))};return e.jsx("div",{style:{...W,maxWidth:"640px"},children:e.jsx(rt,{messages:n,onSend:o,onApprove:l=>p(l,"approved"),onDeny:l=>p(l,"denied")})})}const Et=`// 安装（写入 src/blocks/）：pnpm wii add chat-workspace
import { useState } from 'react'
import { ChatWorkspace } from './blocks/ChatWorkspace'
import type { AIMessage } from '@weimin96/wiui'

const sessionId = 'demo'

function initialMessages(): AIMessage[] {
  return [
    {
      id: 'm1',
      sessionId,
      role: 'assistant',
      status: 'completed',
      lastSeq: 1,
      chunks: [],
      content: '写入前需要确认目标文件。',
      citations: [],
      toolCalls: [],
      approvals: [
        { id: 'ap1', target: '发布说明.md', impact: '覆盖第 2 节', status: 'pending' },
      ],
    },
  ]
}

export function ChatExample() {
  const [messages, setMessages] = useState(initialMessages)

  const resolve = (approvalId: string, status: 'approved' | 'denied') => {
    setMessages(prev =>
      prev.map(message => ({
        ...message,
        approvals: message.approvals.map(item =>
          item.id === approvalId ? { ...item, status } : item,
        ),
      })),
    )
  }

  return (
    <ChatWorkspace
      messages={messages}
      onSend={text =>
        setMessages(prev => [
          ...prev,
          {
            id: String(prev.length + 1),
            sessionId,
            role: 'user',
            status: 'completed',
            lastSeq: 0,
            chunks: [],
            content: text,
            citations: [],
            toolCalls: [],
            approvals: [],
          },
        ])
      }
      onApprove={id => resolve(id, 'approved')}
      onDeny={id => resolve(id, 'denied')}
    />
  )
}`,It=`// 安装（写入 src/blocks/）：pnpm wii add chat-workspace
import { ChatWorkspace } from './blocks/ChatWorkspace'
import type { AIMessage } from '@weimin96/wiui'

const messages: AIMessage[] = [
  {
    id: 'm1',
    sessionId: 'demo',
    role: 'assistant',
    status: 'stopped',
    lastSeq: 2,
    chunks: [],
    content: '已定位到发布说明，生成被中断。',
    citations: [],
    toolCalls: [
      { id: 't1', name: 'read_file', status: 'completed', summary: '读取发布说明' },
      { id: 't2', name: 'replace_text', status: 'pending', summary: '等待继续生成' },
    ],
    approvals: [],
  },
]

export function ChatWorkspaceStoppedExample() {
  return <ChatWorkspace messages={messages} onSend={text => console.info(text)} />
}`;function Tt({variant:t}){const[n,s]=d.useState(""),i=t==="validation"?"":"Wii 设计系统";return e.jsxs("div",{style:{...W,maxWidth:"560px"},children:[e.jsx(ze,{initialWorkspaceName:i,onSave:o=>{s([o.name,"同步 "+o.syncInterval,"密度 "+o.density,o.autoSync?"自动同步开":"手动同步",o.notify?"通知开":"通知关",o.notes.trim()?"备注已填写":"备注为空"].join(" · "))}},t),n&&e.jsxs("p",{style:H,"aria-live":"polite",children:["onSave 载荷：",n]})]})}const Dt=`// 安装（写入 src/blocks/）：pnpm wii add settings-page
import { SettingsPage } from './blocks/SettingsPage'

export function SettingsExample() {
  return (
    <SettingsPage
      initialWorkspaceName="Wii 设计系统"
      onSave={payload => {
        console.log(payload)
      }}
    />
  )
}`,At=`// 安装（写入 src/blocks/）：pnpm wii add settings-page
import { SettingsPage } from './blocks/SettingsPage'

export function EmptyNameSettings() {
  return (
    <SettingsPage
      initialWorkspaceName=""
      onSave={payload => console.log(payload)}
    />
  )
}`,Mt=[{id:"running",label:"处理中",value:"3"},{id:"done",label:"今日完成",value:"9"},{id:"failed",label:"失败",value:"1"}],Rt=[{id:"t1",title:"索引刷新",status:"处理中"},{id:"t2",title:"文档快照",status:"排队中"},{id:"t3",title:"令牌校验",status:"已完成"},{id:"t4",title:"权限同步",status:"失败"},{id:"t5",title:"组件清单导出",status:"处理中"},{id:"t6",title:"发布说明生成",status:"排队中"}],Wt=[{id:"running",label:"处理中",value:"0"},{id:"done",label:"今日完成",value:"14"},{id:"failed",label:"失败",value:"0"}],_t=[{id:"t1",title:"索引刷新",status:"已完成"},{id:"t2",title:"文档快照",status:"已完成"},{id:"t3",title:"令牌校验",status:"已完成"},{id:"t4",title:"权限同步",status:"已完成"}];function zt({variant:t}){const[n,s]=d.useState(""),i=t==="healthy";return e.jsxs("div",{style:{...W,maxWidth:"820px"},children:[e.jsx(ot,{metrics:i?Wt:Mt,tasks:i?_t:Rt,onRefresh:()=>{s(new Date().toLocaleTimeString("zh-CN",{hour12:!1}))}}),e.jsx("p",{style:H,"aria-live":"polite",children:n?`最近刷新 ${n}`:"尚未刷新"})]})}const Nt=`// 安装（写入 src/blocks/）：pnpm wii add dashboard
import {
  Dashboard,
  type DashboardMetric,
  type DashboardTask,
} from './blocks/Dashboard'

const metrics: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '3' },
  { id: 'done', label: '今日完成', value: '9' },
]

const tasks: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '处理中' },
  { id: 't2', title: '文档快照', status: '排队中' },
]

export function DashboardExample() {
  return (
    <Dashboard
      metrics={metrics}
      tasks={tasks}
      onRefresh={() => console.log('refresh')}
    />
  )
}`,Lt=`// 安装（写入 src/blocks/）：pnpm wii add dashboard
import {
  Dashboard,
  type DashboardMetric,
  type DashboardTask,
} from './blocks/Dashboard'

const metrics: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '0' },
  { id: 'done', label: '今日完成', value: '14' },
]

const tasks: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '已完成' },
  { id: 't2', title: '文档快照', status: '已完成' },
]

export function HealthyDashboard() {
  return <Dashboard metrics={metrics} tasks={tasks} />
}`;function Ot({variant:t}){const[n,s]=d.useState(!1),[i,o]=d.useState(!1),p=e.jsxs("div",{style:{display:"grid",gap:"8px"},children:[e.jsx("span",{children:"增量上传 · 冲突时保留本地副本 · 单文件上限 50 MB"}),e.jsx("div",{children:e.jsx(z,{size:"xs",variant:n?"primary":"outline",onClick:()=>s(c=>!c),children:n?"已确认策略":"确认策略"})})]});if(t==="controlled")return e.jsxs("div",{style:{...W,maxWidth:"520px"},children:[e.jsxs("div",{style:$,children:[e.jsx(z,{size:"sm",variant:"outline",onClick:()=>o(c=>!c),children:i?"收起详情":"展开详情"}),e.jsx("span",{style:H,"aria-live":"polite",children:i?"受控状态：已展开":"受控状态：已收起"})]}),e.jsx(ae,{title:"同步策略",summary:"增量上传，冲突时保留本地副本。",detail:p,expanded:i,onExpandedChange:o})]});const l=t==="default-expanded";return e.jsx("div",{style:{...W,maxWidth:"520px"},children:e.jsx(ae,{title:l?"发布通道":"同步策略",summary:l?"稳定通道，每周二自动发布。":"增量上传，冲突时保留本地副本。",detail:p,defaultExpanded:l},t)})}const Bt=`import { MorphCard } from '@weimin96/wiui'

<MorphCard
  title="同步策略"
  summary="增量上传，冲突时保留本地副本。"
  detail={<p>单文件上限 50 MB。</p>}
/>`,Ft=`import { MorphCard } from '@weimin96/wiui'

<MorphCard
  defaultExpanded
  title="发布通道"
  summary="稳定通道，每周二自动发布。"
  detail={<p>发布窗口：周二 02:00。</p>}
/>`,Pt=`import { useState } from 'react'
import { Button, MorphCard } from '@weimin96/wiui'

export function ControlledCard() {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <Button onClick={() => setExpanded(value => !value)}>
        {expanded ? '收起详情' : '展开详情'}
      </Button>
      <MorphCard
        title="同步策略"
        summary="增量上传，冲突时保留本地副本。"
        detail={<p>单文件上限 50 MB。</p>}
        expanded={expanded}
        onExpandedChange={setExpanded}
      />
    </>
  )
}`;function ne(t){return t.toFixed(1)+"%"}function Vt({variant:t}){const n=t==="percent",[s,i]=d.useState(n?24.5:1280);return e.jsxs("div",{style:{...W,maxWidth:"420px"},children:[e.jsx("div",{style:{fontSize:"2rem",fontWeight:650,lineHeight:1.15},children:n?e.jsx(se,{value:s,durationMs:800,format:ne}):e.jsx(se,{value:s})}),e.jsx("div",{style:$,children:n?e.jsxs(e.Fragment,{children:[e.jsx(z,{size:"sm",variant:"outline",onClick:()=>i(o=>Math.max(0,Number((o-10).toFixed(1)))),children:"减 10%"}),e.jsx(z,{size:"sm",variant:"outline",onClick:()=>i(o=>Math.min(100,Number((o+10).toFixed(1)))),children:"加 10%"}),e.jsx(z,{size:"sm",variant:"ghost",onClick:()=>i(24.5),children:"重置"})]}):e.jsxs(e.Fragment,{children:[e.jsx(z,{size:"sm",variant:"outline",onClick:()=>i(o=>Math.max(0,o-100)),children:"减 100"}),e.jsx(z,{size:"sm",variant:"outline",onClick:()=>i(o=>o+100),children:"加 100"}),e.jsx(z,{size:"sm",variant:"ghost",onClick:()=>i(1280),children:"重置"})]})}),e.jsx("p",{style:H,children:n?"目标值 "+ne(s):"目标值 "+s.toLocaleString()})]})}const $t=`import { useState } from 'react'
import { AnimatedNumber, Button } from '@weimin96/wiui'

export function Counter() {
  const [value, setValue] = useState(1280)

  return (
    <>
      <AnimatedNumber value={value} />
      <Button onClick={() => setValue(current => current + 100)}>加 100</Button>
    </>
  )
}`,Ht=`import { useState } from 'react'
import { AnimatedNumber, Button } from '@weimin96/wiui'

export function Percent() {
  const [value, setValue] = useState(24.5)

  return (
    <>
      <AnimatedNumber value={value} durationMs={800} format={n => n.toFixed(1) + '%'} />
      <Button onClick={() => setValue(current => current + 10)}>加 10%</Button>
    </>
  )
}`,Kt={display:"grid",gap:"6px",alignContent:"center",width:"100%",minHeight:"148px",boxSizing:"border-box",padding:"20px",border:"1px solid var(--wii-border, #e4e4e7)",borderRadius:"12px",backgroundColor:"var(--wii-surface, #fff)"},Gt={display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",width:"100%",boxSizing:"border-box",padding:"12px 14px",border:"1px solid var(--wii-border, #e4e4e7)",borderRadius:"10px",backgroundColor:"var(--wii-surface, #fff)"},Ut=[{id:"build",label:"构建产物",status:"已完成"},{id:"preview",label:"文档预览",status:"排队中"},{id:"types",label:"类型检查",status:"已完成"}];function qt({variant:t}){return t==="list"?e.jsx("div",{style:{...W,maxWidth:"480px"},children:Ut.map(n=>e.jsxs(ie,{style:Gt,children:[e.jsx("span",{children:n.label}),e.jsx("span",{style:H,children:n.status})]},n.id))}):e.jsx("div",{style:{...W,maxWidth:"420px"},children:e.jsxs(ie,{role:"group","aria-label":"部署状态",style:Kt,children:[e.jsx("span",{style:H,children:"部署状态"}),e.jsx("strong",{style:{fontSize:"1.5rem",fontWeight:650,lineHeight:1.2},children:"3 / 3 节点在线"}),e.jsx("span",{style:H,children:"最近检查 2 分钟前"})]})})}const Yt=`import { Spotlight } from '@weimin96/wiui'

<Spotlight
  style={{
    padding: 20,
    border: '1px solid var(--wii-border)',
    borderRadius: 12,
  }}
>
  <strong>3 / 3 节点在线</strong>
  <p>最近检查 2 分钟前</p>
</Spotlight>`,Xt=`import { Spotlight } from '@weimin96/wiui'

const items = [
  { id: 'build', label: '构建产物', status: '已完成' },
  { id: 'preview', label: '文档预览', status: '排队中' },
]

export function SpotlightListExample() {
  return (
    <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
      {items.map(item => (
        <Spotlight
          key={item.id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderRadius: 10,
          }}
        >
          <span>{item.label}</span>
          <span>{item.status}</span>
        </Spotlight>
      ))}
    </div>
  )
}`,re={fontSize:"1.0625rem",fontWeight:600,lineHeight:1.6};function Jt({variant:t}){const[n,s]=d.useState(0),[i,o]=d.useState(!1),[p,l]=d.useState(!0);return t==="shimmer"?e.jsxs("div",{style:{...W,maxWidth:"480px"},children:[e.jsx("div",{style:i?{...$,"--wii-motion-scale":"4"}:$,children:e.jsx(J,{variant:"shimmer",style:re,children:"正在汇总 18 个来源…"})}),e.jsx("div",{style:$,children:e.jsx(z,{size:"sm",variant:i?"primary":"outline",onClick:()=>o(c=>!c),children:i?"慢放中 0.25x":"慢放 0.25x"})})]}):t==="highlight"?e.jsxs("div",{style:{...W,maxWidth:"480px"},children:[e.jsxs("p",{style:{margin:0,lineHeight:1.7},children:["部署窗口定于"," ",p?e.jsx(J,{variant:"highlight",children:"周四 02:00"}):e.jsx("span",{children:"周四 02:00"})," ","开始，预计持续 15 分钟。"]}),e.jsx("div",{style:$,children:e.jsx(z,{size:"sm",variant:"outline",onClick:()=>l(c=>!c),children:p?"取消高亮":"高亮时间"})})]}):e.jsx("div",{style:{...W,maxWidth:"480px"},children:e.jsxs("div",{style:$,children:[e.jsx(J,{variant:"reveal",style:re,children:"配置已同步到 3 个节点"},n),e.jsx(z,{size:"sm",variant:"outline",onClick:()=>s(c=>c+1),children:"重播"})]})})}const Qt=`import { useState } from 'react'
import { Button, TextEffect } from '@weimin96/wiui'

export function Reveal() {
  const [replayKey, setReplayKey] = useState(0)

  return (
    <>
      <TextEffect key={replayKey} variant="reveal">
        配置已同步到 3 个节点
      </TextEffect>
      <Button onClick={() => setReplayKey(key => key + 1)}>重播</Button>
    </>
  )
}`,Zt=`import { TextEffect } from '@weimin96/wiui'

{/* 外层容器设置 --wii-motion-scale: 4 可慢放至 0.25x */}
<TextEffect variant="shimmer" style={{ fontSize: '1.0625rem', fontWeight: 600 }}>
  正在汇总 18 个来源…
</TextEffect>`,es=`import { TextEffect } from '@weimin96/wiui'

<p>
  部署窗口定于 <TextEffect variant="highlight">周四 02:00</TextEffect> 开始，预计持续 15 分钟。
</p>`,Rs={FileManager:{summary:"目录树与文件表格并排，支持选择文件后批量同步。",variants:[{id:"sync",label:"可批量同步"},{id:"readonly",label:"只读归档"}],render:t=>e.jsx(jt,{variant:t},t),code:t=>t==="readonly"?Ct:St},ChatWorkspace:{summary:"把消息、工具调用与审批收在同一条对话流里。",variants:[{id:"approval",label:"工具调用与审批"},{id:"stopped",label:"中断后继续"}],render:t=>e.jsx(wt,{variant:t},t),code:t=>t==="stopped"?It:Et},SettingsPage:{summary:"按分组收集工作区配置，保存前校验必填项。",variants:[{id:"default",label:"标准工作区"},{id:"validation",label:"空名称校验"}],render:t=>e.jsx(Tt,{variant:t},t),code:t=>t==="validation"?At:Dt},Dashboard:{summary:"指标卡、任务表格与活动摘要组成的状态总览。",variants:[{id:"running",label:"运行中队列"},{id:"healthy",label:"全部完成"}],render:t=>e.jsx(zt,{variant:t},t),code:t=>t==="healthy"?Lt:Nt},ApprovalCenter:{summary:"AI 与企业审批中心模板：整合状态横幅、筛选、代码 Diff 与批准/拒绝工作流。",variants:[{id:"default",label:"待处理审批队列"}],render:()=>e.jsx("div",{style:{maxWidth:680},children:e.jsx(lt,{items:[{id:"ap-1",title:"更新生产环境对比度 Token",actor:"Agent · DesignAuditor",target:"packages/tokens/theme.css",risk:"medium",status:"pending",before:"--wii-control-border: light-dark(#dcded9, #3b423e);",after:"--wii-control-border: light-dark(#8f9690, #68756d);"}]})}),code:()=>"<ApprovalCenter items={approvalItems} onDecision={(id, decision) => submitDecision(id, decision)} />"},WorkbenchIDE:{summary:"专业工作台模板：组合多文档标签、代码 Diff、执行计划、属性网格与快捷键录入。",variants:[{id:"default",label:"标准工作台"}],render:()=>e.jsx("div",{style:{maxWidth:760},children:e.jsx(ct,{workspaceName:"Wii Studio"})}),code:()=>'<WorkbenchIDE workspaceName="Wii Studio" />'},DataStudio:{summary:"数据工作台模板：结合搜索筛选、双向虚拟化可编辑 DataGrid、变更统计状态栏与 TSV 导出。",variants:[{id:"default",label:"标准数据工作台"}],render:()=>e.jsx("div",{style:{maxWidth:760},children:e.jsx(ht,{title:"WiUI Data Studio"})}),code:()=>'<DataStudio title="WiUI Data Studio" />'},ProfessionalWorkspace:{summary:"专业工作台旗舰模板：结合可撤销 DockLayout、属性面板、命令中心与统一事务撤销总线。",variants:[{id:"default",label:"旗舰专业工作台"}],render:()=>e.jsx("div",{style:{maxWidth:760},children:e.jsx(xt,{workspaceName:"WiUI Professional Workspace"})}),code:()=>'<ProfessionalWorkspace workspaceName="WiUI Professional Workspace" />'},MorphCard:{summary:"单张卡片内切换摘要与详情，支持受控展开与 Esc 收起。",variants:[{id:"uncontrolled",label:"点击展开"},{id:"default-expanded",label:"默认展开"},{id:"controlled",label:"受控展开"}],render:t=>e.jsx(Ot,{variant:t},t),code:t=>t==="controlled"?Pt:t==="default-expanded"?Ft:Bt},AnimatedNumber:{summary:"数值变化时缓动过渡，减少动效时直接显示目标值。",variants:[{id:"counter",label:"整数增减"},{id:"percent",label:"百分比慢放"}],render:t=>e.jsx(Vt,{variant:t},t),code:t=>t==="percent"?Ht:$t},Spotlight:{summary:"指针移动时在容器内更新跟随光斑。",variants:[{id:"panel",label:"卡片跟随"},{id:"list",label:"列表行"}],render:t=>e.jsx(qt,{variant:t},t),code:t=>t==="list"?Xt:Yt},TextEffect:{summary:"为短文本提供渐显、流光和高亮三种强调方式。",variants:[{id:"reveal",label:"reveal 渐显"},{id:"shimmer",label:"shimmer 流光"},{id:"highlight",label:"highlight 高亮"}],render:t=>e.jsx(Jt,{variant:t},t),code:t=>t==="shimmer"?Zt:t==="highlight"?es:Qt}};export{Rs as blocksMotionDemos,Rs as default};
