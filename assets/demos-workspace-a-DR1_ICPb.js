import{c as j,j as e,r,L as T,_ as v,B as F,d as A,I as W,C as $}from"./index-DCKmM0Iv.js";import{S as H}from"./settings-CCW-fHt2.js";import{S as _}from"./workbench-BgSqD99w.js";import{S as G}from"./sidebar-BCa4d8_r.js";import{T as M,F as E}from"./toolbar-Cr336RV0.js";import{D as O,S as U}from"./dock-CglFqury.js";import{D as K}from"./dock-layout-FQR55DMP.js";import"./dropdown-menu-CeL46qmR.js";import"./feedback-Bdv5M-vF.js";import"./native-select-Cl80G3Bu.js";import"./history-B6JJk0Dd.js";const q=[["path",{d:"M12 6v6l4 2",key:"mmk7yg"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]],Y=j("clock",q);const V=[["path",{d:"M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8",key:"14sh0y"}],["path",{d:"M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z",key:"1970lx"}],["path",{d:"M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1",key:"l4dndm"}]],J=j("files",V);const Q=[["rect",{width:"7",height:"9",x:"3",y:"3",rx:"1",key:"10lvy0"}],["rect",{width:"7",height:"5",x:"14",y:"3",rx:"1",key:"16une8"}],["rect",{width:"7",height:"9",x:"14",y:"12",rx:"1",key:"1hutg5"}],["rect",{width:"7",height:"5",x:"3",y:"16",rx:"1",key:"ldoo1y"}]],X=j("layout-dashboard",Q);const Z=[["path",{d:"M9 17H7A5 5 0 0 1 7 7h2",key:"8i5ue5"}],["path",{d:"M15 7h2a5 5 0 1 1 0 10h-2",key:"1b9ql8"}],["line",{x1:"8",x2:"16",y1:"12",y2:"12",key:"1jonct"}]],ee=j("link-2",Z);const te=[["circle",{cx:"12",cy:"8",r:"5",key:"1hypcn"}],["path",{d:"M20 21a8 8 0 0 0-16 0",key:"rfgkzh"}]],ie=j("user-round",te);const ae=[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],se=j("users",ae),x=v(F,"Button"),le=v($,"Checkbox"),I=v(O,"Dock"),oe=v(K,"DockLayout"),k=v(E,"FloatingWindow"),z=v(A,"Input"),re=v(W,"IconButton"),y=v(G,"Sidebar","Root"),h=v(U,"SplitPanel","Group"),p=v(_,"StatusBar","Section"),b=v(M,"Toolbar","Button"),B={width:"100%",border:"1px solid var(--wii-border)",borderRadius:12,overflow:"hidden",background:"var(--wii-surface)"},C={position:"relative",flex:"1 1 320px",width:"100%",maxWidth:760,height:360,overflow:"hidden",border:"1px solid var(--wii-border)",borderRadius:12,background:"var(--wii-surface-sunken)",backgroundImage:"radial-gradient(circle, var(--wii-border) 1px, transparent 1px)",backgroundSize:"18px 18px"},R={flex:"1 1 240px",minHeight:230,display:"grid",placeItems:"center",padding:20,border:"1px solid var(--wii-border)",borderRadius:12,background:"var(--wii-surface-sunken)"};function ne({vertical:t=!1}){const[i,m]=r.useState(t?"preview 62% · output 38%":"files 34% · editor 66%"),s=l=>m(Object.entries(l).map(([o,a])=>`${o} ${a}%`).join(" · "));return e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[t?e.jsxs(h.Group,{orientation:"vertical",style:{height:300,width:"100%"},onLayoutCommit:s,children:[e.jsxs(h.Pane,{id:"preview",label:"预览",defaultSize:62,minSize:100,children:[e.jsxs("div",{className:"browser-demo-row",children:[e.jsx(h.CollapseButton,{paneId:"output",collapseLabel:"收起输出",expandLabel:"展开输出"}),e.jsx(h.ResetButton,{})]}),e.jsx("p",{children:"渲染预览"})]}),e.jsx(h.Handle,{before:"preview",after:"output","aria-label":"调整预览与输出高度"}),e.jsx(h.Pane,{id:"output",label:"输出",defaultSize:38,minSize:80,collapsible:!0,children:e.jsx("code",{children:"构建完成，用时 1.8s"})})]}):e.jsxs(h.Group,{orientation:"horizontal",style:{height:300,width:"100%"},onLayoutCommit:s,children:[e.jsx(h.Pane,{id:"files",label:"文件",defaultSize:34,minSize:170,collapsible:!0,children:e.jsxs("div",{className:"browser-demo-stack",children:[e.jsx("span",{children:"设计规范.md"}),e.jsx("span",{children:"接口说明.md"}),e.jsx("span",{children:"发布清单.md"})]})}),e.jsx(h.Handle,{before:"files",after:"editor","aria-label":"调整文件列表与文档宽度"}),e.jsxs(h.Pane,{id:"editor",label:"文档",defaultSize:66,minSize:220,children:[e.jsxs("div",{className:"browser-demo-row",children:[e.jsx(h.CollapseButton,{paneId:"files",collapseLabel:"收起文件",expandLabel:"展开文件"}),e.jsx(h.ResetButton,{})]}),e.jsx("strong",{children:"接口说明"}),e.jsx("p",{children:"拖动分隔条，或聚焦后使用方向键。Home / End 定位边界，Enter 复位。"})]})]}),e.jsx("span",{className:"browser-demo-feedback","aria-live":"polite",children:i})]})}const N={left:"左侧",right:"右侧",bottom:"底部"};function de({dockable:t=!1}){const i=r.useRef(null),[m,s]=r.useState(!0),[l,o]=r.useState(null),[a]=r.useState(["背景网格","侧栏容器","标题文字"]),[n,d]=r.useState("侧栏容器"),[S,g]=r.useState(!0),u=e.jsxs("div",{className:"browser-demo-form",children:[e.jsxs("label",{className:"browser-demo-field",children:[e.jsx("span",{children:"对象名称"}),e.jsx(z,{value:n,onChange:c=>d(c.target.value)})]}),e.jsx(le,{size:"sm",label:"显示网格",checked:S,onCheckedChange:g})]});return t?e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:12,alignItems:"flex-start",width:"100%"},children:[e.jsx("div",{ref:i,style:C,children:l?e.jsx("div",{style:{display:"grid",placeItems:"center",height:"100%",padding:24,textAlign:"center"},children:e.jsxs("div",{className:"browser-demo-stack",style:{justifyItems:"center"},children:[e.jsxs("strong",{children:["已停靠至",N[l]]}),e.jsx("span",{className:"browser-demo-feedback",children:"可在右侧面板还原为浮窗。"})]})}):e.jsx(k,{id:"dockable-properties",title:"属性",boundsRef:i,onDock:o,defaultRect:{x:36,y:32,width:286,height:224},minWidth:240,minHeight:180,children:u})}),l&&e.jsx(I,{title:"属性",side:l,defaultSize:l==="bottom"?180:240,style:l==="bottom"?{width:300}:void 0,children:e.jsxs("div",{className:"browser-demo-stack",children:[u,e.jsx(x,{size:"sm",variant:"outline",onClick:()=>o(null),children:"还原浮窗"})]})},l)]}),e.jsx("span",{className:"browser-demo-feedback","aria-live":"polite",children:l?`当前停靠：${N[l]}`:"当前状态：浮动；拖向边缘或点击“停靠”"})]}):e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[e.jsxs("div",{className:"browser-demo-row",children:[e.jsx("strong",{children:"画布"}),!m&&e.jsx(x,{size:"sm",variant:"outline",onClick:()=>s(!0),children:"打开预览"})]}),e.jsxs("div",{ref:i,style:C,children:[e.jsx(k,{id:"floating-layers",title:"图层",boundsRef:i,minWidth:220,minHeight:170,defaultRect:{x:20,y:22,width:260,height:220},children:e.jsx("div",{className:"browser-demo-stack",children:a.map(c=>e.jsx(x,{size:"sm",variant:n===c?"primary":"outline",onClick:()=>d(c),children:c},c))})}),m&&e.jsx(k,{id:"floating-preview",title:"预览",boundsRef:i,minWidth:210,minHeight:160,defaultRect:{x:320,y:88,width:250,height:200},onOpenChange:s,children:e.jsxs("div",{className:"browser-demo-stack",children:[e.jsx("strong",{children:n}),e.jsx(x,{size:"sm",onClick:()=>g(c=>!c),"aria-pressed":S,children:S?"隐藏网格":"显示网格"}),e.jsx("span",{className:"browser-demo-feedback",children:S?"网格已显示":"网格已隐藏"})]})})]}),e.jsx("span",{className:"browser-demo-feedback",children:"拖动标题栏移动，拖右下角缩放；方向键微移，Esc 取消手势。"})]})}function ce({bottom:t=!1}){const[i,m]=r.useState("侧栏容器"),[s,l]=r.useState(["12:04 构建开始","12:04 已完成 18 个模块"]),o=["背景网格","侧栏容器","标题文字"];return t?e.jsxs("div",{style:{display:"grid",gap:12,width:"100%",maxWidth:820},children:[e.jsx("div",{style:{...R,minHeight:140},children:e.jsx("code",{children:s[s.length-1]??""})}),e.jsx(I,{title:"输出",side:"bottom",defaultSize:150,minSize:110,maxSize:220,style:{width:"100%"},children:e.jsxs("div",{className:"browser-demo-stack",children:[e.jsx("div",{style:{display:"grid",gap:4},"aria-live":"polite",children:s.map((a,n)=>e.jsx("code",{children:a},`${a}-${n}`))}),e.jsx(x,{size:"sm",variant:"outline",style:{justifySelf:"start"},onClick:()=>l(a=>[...a,`${new Date().toLocaleTimeString("zh-CN",{hour12:!1})} 已校验第 ${a.length} 批产物`]),children:"追加日志"})]})})]}):e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:12,alignItems:"stretch",width:"100%",maxWidth:820},children:[e.jsx("div",{style:R,children:e.jsxs("div",{className:"browser-demo-stack",style:{justifyItems:"center"},children:[e.jsx("span",{className:"browser-demo-feedback",children:"当前图层"}),e.jsx("strong",{children:i}),e.jsxs("span",{className:"browser-demo-feedback",children:["共 ",o.length," 个图层"]})]})}),e.jsx(I,{title:"检查器",side:"right",defaultSize:220,minSize:190,maxSize:300,children:e.jsx("div",{className:"browser-demo-stack",children:o.map(a=>e.jsx(x,{size:"sm",variant:i===a?"primary":"outline",onClick:()=>m(a),children:a},a))})})]})}function me({adaptive:t=!1}){const[i,m]=r.useState(!1),[s,l]=r.useState(!1),[o,a]=r.useState(!1),[n,d]=r.useState("等待操作"),S=[{id:"save",label:"保存",priority:"primary",onSelect:()=>d("已保存")},{id:"export",label:"导出",onSelect:()=>d("已导出")},{id:"share",label:"分享",onSelect:()=>d("已生成分享链接")},{id:"copy",label:"复制",onSelect:()=>d("已复制")},{id:"delete",label:"删除",danger:!0,onSelect:()=>d("已删除")}];return t?e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[e.jsxs("div",{className:"browser-demo-row",role:"group","aria-label":"容器宽度",children:[e.jsx(x,{size:"xs",variant:o?"outline":"primary",onClick:()=>a(!1),children:"宽容器"}),e.jsx(x,{size:"xs",variant:o?"primary":"outline",onClick:()=>a(!0),children:"230px"})]}),e.jsx("div",{style:{width:o?230:"100%",maxWidth:820,transition:"width 180ms ease"},children:e.jsx(b.Adaptive,{"aria-label":"文档操作",actions:S})}),e.jsxs("span",{className:"browser-demo-feedback","aria-live":"polite",children:["最近操作：",n,"；容器宽度 ",o?"230px":"自适应"]})]}):e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[e.jsxs(b.Root,{"aria-label":"文本格式",size:"md",variant:"plain",style:{width:"100%"},children:[e.jsxs(b.Group,{"aria-label":"文本样式",children:[e.jsx(b.Button,{variant:i?"primary":"outline","aria-pressed":i,onClick:()=>{m(g=>!g),d(i?"已关闭粗体":"已开启粗体")},children:"粗体"}),e.jsx(b.Button,{variant:s?"primary":"outline","aria-pressed":s,onClick:()=>{l(g=>!g),d(s?"已关闭斜体":"已开启斜体")},children:"斜体"}),e.jsx(b.Separator,{}),e.jsx(b.IconButton,{"aria-label":"插入链接",tooltip:"插入链接",onClick:()=>d("已插入链接"),children:e.jsx(ee,{})})]}),e.jsx(b.Spacer,{}),e.jsx(b.Group,{navigation:"native",align:"end","aria-label":"筛选",children:e.jsx(z,{size:"md","aria-label":"查找文本",placeholder:"查找文本",style:{width:120}})}),e.jsx(b.Group,{align:"end",children:e.jsx(b.Button,{variant:"outline",onClick:()=>d("已打开预览"),children:"预览"})})]}),e.jsx("div",{style:{width:"100%",minHeight:72,padding:"12px 14px",border:"1px solid var(--wii-border)",borderRadius:10},children:e.jsx("span",{style:{fontWeight:i?700:400,fontStyle:s?"italic":"normal"},children:"季度复盘草稿"})}),e.jsxs("span",{className:"browser-demo-feedback","aria-live":"polite",children:[n,"；方向键在按钮间移动"]})]})}const w=[{id:"overview",label:"概览",detail:"项目动态与近期变更"},{id:"documents",label:"文档",detail:"设计规范、接口说明与发布记录"},{id:"members",label:"成员",detail:"成员角色与待处理邀请"},{id:"settings",label:"设置",detail:"默认语言、导出格式与通知方式"}],pe={overview:X,documents:J,members:se,settings:H};function ue({collapsed:t=!1,rail:i=!1,plain:m=!1}){const[s,l]=r.useState("overview"),o=w.find(a=>a.id===s)??w[0];return e.jsxs("div",{className:"browser-demo-stack browser-demo-wide",children:[e.jsxs("div",{style:{display:"flex",alignItems:"stretch",width:"100%",minHeight:m?570:i?360:230,...B},children:[e.jsxs(y.Root,{defaultCollapsed:t,variant:i?"rail":"list",railAppearance:m?"plain":void 0,railAlign:m?"center":void 0,"aria-label":"项目导航",style:i?void 0:{borderRight:"1px solid var(--wii-border-subtle)",background:"var(--wii-surface-sunken)"},children:[e.jsx(y.Header,{children:i?e.jsx("span",{"aria-label":"项目",role:"img",style:{display:"grid",placeItems:"center",width:30,height:30,borderRadius:8,background:"var(--wii-primary)",color:"var(--wii-on-primary)"},children:e.jsx(T,{size:19,"aria-hidden":"true"})}):e.jsxs(e.Fragment,{children:[e.jsx("strong",{children:"项目"}),e.jsx(y.Toggle,{})]})}),e.jsxs(y.Nav,{"aria-label":"项目页面",children:[w.map(a=>{const n=pe[a.id];return e.jsx(y.Item,{icon:i?e.jsx(n,{strokeWidth:1.7}):void 0,active:s===a.id,onClick:()=>l(a.id),children:a.label},a.id)}),i&&e.jsx(y.Item,{icon:e.jsx(Y,{strokeWidth:1.7}),disabled:!0,children:"历史"})]}),i&&e.jsx(y.Footer,{children:e.jsx(re,{variant:"ghost","aria-label":"个人资料",size:"sm",children:e.jsx(ie,{size:18})})})]}),e.jsxs("div",{style:{flex:"1 1 0%",minWidth:0,padding:16},children:[e.jsx("strong",{children:o.label}),e.jsx("p",{style:{margin:"6px 0 0",color:"var(--wii-muted)",fontSize:"0.8125rem"},children:o.detail})]})]}),e.jsxs("span",{className:"browser-demo-feedback","aria-live":"polite",children:["当前页面：",o.label]})]})}const L=[{id:"brief",name:"需求简报.md",size:18},{id:"spec",name:"接口规范.md",size:32},{id:"notes",name:"会议记录.md",size:12}];function he({selection:t=!1}){const[i,m]=r.useState("接线稿"),[s,l]=r.useState("接线稿"),[o,a]=r.useState(""),[n,d]=r.useState(["brief"]),S=i!==s;if(t){const g=L.reduce((u,c)=>n.includes(c.id)?u+c.size:u,0);return e.jsxs("div",{style:{...B,maxWidth:820},children:[e.jsxs("div",{className:"browser-demo-stack",style:{padding:14},children:[L.map(u=>{const c=n.includes(u.id);return e.jsxs("div",{className:"browser-demo-row",children:[e.jsx(x,{size:"sm",variant:c?"primary":"outline","aria-pressed":c,onClick:()=>d(D=>c?D.filter(P=>P!==u.id):[...D,u.id]),children:u.name}),e.jsxs("span",{className:"browser-demo-feedback",children:[u.size," KB"]})]},u.id)}),e.jsx(x,{size:"xs",variant:"ghost",disabled:n.length===0,onClick:()=>d([]),children:"清空选择"})]}),e.jsxs(p.Root,{children:[e.jsxs(p.Section,{children:[e.jsxs(p.Item,{children:["已选 ",n.length," 项"]}),e.jsxs(p.Item,{children:[g," KB"]})]}),e.jsx(p.Section,{align:"end",children:e.jsx(p.Item,{children:n.length>0?"可导出":"未选择文件"})})]})]})}return e.jsxs("div",{style:{...B,maxWidth:820},children:[e.jsxs("div",{style:{padding:14},children:[e.jsxs("label",{className:"browser-demo-field",children:[e.jsx("span",{children:"文档标题"}),e.jsx(z,{value:i,onChange:g=>m(g.target.value)})]}),e.jsxs("div",{className:"browser-demo-row",style:{marginTop:10},children:[e.jsx(x,{size:"sm",variant:"primary",disabled:!S,onClick:()=>{l(i),a(new Date().toLocaleTimeString("zh-CN",{hour12:!1}))},children:"保存"}),e.jsx("span",{className:"browser-demo-feedback",children:S?"有未保存修改":o?`已保存 ${o}`:"当前内容已保存"})]})]}),e.jsxs(p.Root,{children:[e.jsxs(p.Section,{children:[e.jsxs(p.Item,{children:[i.length," 字符"]}),e.jsx(p.Item,{children:S?"未保存":"已保存"})]}),e.jsxs(p.Section,{align:"end",children:[e.jsx(p.Item,{children:"UTF-8"}),e.jsx(p.Item,{children:"第 1 行"})]})]})]})}const Re={SplitPanel:{summary:"可拖动、可键盘调节并支持折叠与窄容器切换的分栏布局。",variants:[{id:"horizontal",label:"横向分栏"},{id:"vertical",label:"纵向分栏"}],render:t=>e.jsx(ne,{vertical:t==="vertical"},t),code:t=>t==="vertical"?`<SplitPanel.Group orientation="vertical" style={{ height: 300 }} onLayoutCommit={log}>
  <SplitPanel.Pane id="preview" label="预览" defaultSize={62} minSize={100}>
    <SplitPanel.CollapseButton paneId="output" collapseLabel="收起输出" expandLabel="展开输出" />
    <SplitPanel.ResetButton />
    <Preview />
  </SplitPanel.Pane>
  <SplitPanel.Handle before="preview" after="output" />
  <SplitPanel.Pane id="output" label="输出" defaultSize={38} minSize={80} collapsible>
    <BuildLog />
  </SplitPanel.Pane>
</SplitPanel.Group>`:`<SplitPanel.Group orientation="horizontal" style={{ height: 300 }} onLayoutCommit={log}>
  <SplitPanel.Pane id="files" label="文件" defaultSize={34} minSize={170} collapsible>
    <FileList rows={[{ key: "readme", name: "README.md", kind: "file" }]} />
  </SplitPanel.Pane>
  <SplitPanel.Handle before="files" after="editor" />
  <SplitPanel.Pane id="editor" label="文档" defaultSize={66} minSize={220}>
    <SplitPanel.CollapseButton paneId="files" collapseLabel="收起文件" expandLabel="展开文件" />
    <SplitPanel.ResetButton />
    <Document />
  </SplitPanel.Pane>
</SplitPanel.Group>`},FloatingWindow:{summary:"边界内浮窗支持拖动、八向缩放、键盘移动与边缘停靠。",variants:[{id:"overlap",label:"双窗吸附"},{id:"dock",label:"停靠切换"}],render:t=>e.jsx(de,{dockable:t==="dock"},t),code:t=>t==="dock"?`const stageRef = useRef<HTMLDivElement>(null)
const [dock, setDock] = useState<FloatingDockSide | null>(null)

<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
  <div ref={stageRef} style={{ position: 'relative', flex: '1 1 320px', height: 360 }}>
    {!dock && (
      <FloatingWindow
        id="properties"
        title="属性"
        boundsRef={stageRef}
        onDock={setDock}
        defaultRect={{ x: 36, y: 32, width: 286, height: 230 }}
      >
        <PropertyForm />
      </FloatingWindow>
    )}
  </div>
  {dock && (
    <Dock title="属性" side={dock} defaultSize={dock === 'bottom' ? 180 : 240}>
      <PropertyForm />
      <Button size="sm" onClick={() => setDock(null)}>还原浮窗</Button>
    </Dock>
  )}
</div>`:`const stageRef = useRef<HTMLDivElement>(null)

<div ref={stageRef} style={{ position: 'relative', height: 360, overflow: 'hidden' }}>
  <FloatingWindow
    id="layers"
    title="图层"
    boundsRef={stageRef}
    defaultRect={{ x: 20, y: 22, width: 260, height: 220 }}
  >
    <LayerList />
  </FloatingWindow>
  <FloatingWindow
    id="preview"
    title="预览"
    boundsRef={stageRef}
    defaultRect={{ x: 320, y: 88, width: 250, height: 200 }}
    onOpenChange={setOpen}
  >
    <Preview />
  </FloatingWindow>
</div>`},DockLayout:{summary:"通过拖拽或下拉操作在标签组、四边分栏与浮动窗口之间编排面板，并持久化布局。",variants:[{id:"split",label:"左右分栏"}],render:()=>e.jsx(ve,{}),code:()=>Se},Dock:{summary:"可折叠的侧边或底部停靠区，适合检查器、日志等辅助内容。",variants:[{id:"right",label:"右侧检查器"},{id:"bottom",label:"底部输出"}],render:t=>e.jsx(ce,{bottom:t==="bottom"},t),code:t=>t==="bottom"?`<div style={{ display: 'grid', gap: 12 }}>
  <Canvas />
  <Dock
    title="输出"
    side="bottom"
    defaultSize={150}
    minSize={110}
    maxSize={220}
    style={{ width: '100%' }}
  >
    {lines.map(line => <code key={line}>{line}</code>)}
    <Button size="sm" onClick={appendLog}>追加日志</Button>
  </Dock>
</div>`:`<div style={{ display: 'flex', gap: 12 }}>
  <Canvas />
  <Dock title="检查器" side="right" defaultSize={220} minSize={190} maxSize={300}>
    {layers.map(layer => (
      <Button key={layer} onClick={() => setSelected(layer)}>{layer}</Button>
    ))}
  </Dock>
</div>`},Toolbar:{summary:"工具组支持方向键移动焦点，自适应形态会按容器宽度收纳次要操作。",variants:[{id:"format",label:"格式工具组"},{id:"adaptive",label:"自适应收纳"}],render:t=>e.jsx(me,{adaptive:t==="adaptive"},t),code:t=>t==="adaptive"?`const actions: AdaptiveToolbarAction[] = [
  { id: 'save', label: '保存', priority: 'primary', onSelect: save },
  { id: 'export', label: '导出', onSelect: exportDoc },
  { id: 'share', label: '分享', onSelect: share },
  { id: 'delete', label: '删除', danger: true, onSelect: remove },
]

<div style={{ width: narrow ? 230 : '100%' }}>
  <Toolbar.Adaptive aria-label="文档操作" actions={actions} />
</div>`:`<Toolbar.Root aria-label="文本格式" size="md" variant="plain">
  <Toolbar.Group aria-label="编辑操作">
    <Toolbar.Button variant={bold ? 'primary' : 'outline'} aria-pressed={bold} onClick={() => setBold(value => !value)}>粗体</Toolbar.Button>
    <Toolbar.Separator />
    <Toolbar.IconButton aria-label="插入链接" tooltip="插入链接" onClick={insertLink}><Link2 /></Toolbar.IconButton>
  </Toolbar.Group>
  <Toolbar.Spacer />
  <Toolbar.Group align="end" navigation="native">
    <Input size="md" aria-label="查找文本" />
  </Toolbar.Group>
</Toolbar.Root>`},Sidebar:{summary:"项目侧栏提供带选中态的页面入口，可切换折叠状态，也可选择固定窄栏图标导航。",variants:[{id:"expanded",label:"展开导航"},{id:"collapsed",label:"折叠态"},{id:"rail",label:"紧凑固定侧栏"},{id:"rail-plain",label:"极简居中侧栏"}],render:t=>e.jsx(ue,{collapsed:t==="collapsed",rail:t==="rail"||t==="rail-plain",plain:t==="rail-plain"},t),code:t=>t==="rail"||t==="rail-plain"?`import { useState } from 'react'
import { Sidebar, IconButton } from '@weimin96/wiui'
import { LayoutDashboard, Files, Settings, Layers, UserRound } from 'lucide-react'

export function CompactRail() {
  const [active, setActive] = useState('overview')
  return (
    <Sidebar.Root variant="rail"${t==="rail-plain"?' railAppearance="plain" railAlign="center"':""} aria-label="项目导航">
      <Sidebar.Header><Layers size={20} /></Sidebar.Header>
      <Sidebar.Nav aria-label="项目页面">
        <Sidebar.Item icon={<LayoutDashboard />} active={active === 'overview'} onClick={() => setActive('overview')}>概览</Sidebar.Item>
        <Sidebar.Item icon={<Files />} active={active === 'documents'} onClick={() => setActive('documents')}>文档</Sidebar.Item>
        <Sidebar.Item icon={<Settings />} active={active === 'settings'} onClick={() => setActive('settings')}>设置</Sidebar.Item>
      </Sidebar.Nav>
      <Sidebar.Footer><IconButton aria-label="个人资料"><UserRound /></IconButton></Sidebar.Footer>
    </Sidebar.Root>
  )
}`:t==="collapsed"?`<Sidebar.Root defaultCollapsed aria-label="项目导航">
  <Sidebar.Header>
    <strong>项目</strong>
    <Sidebar.Toggle />
  </Sidebar.Header>
  <Sidebar.Nav>
    {items.map(item => (
      <Sidebar.Item key={item.id} active={active === item.id} onClick={() => setActive(item.id)}>
        {item.label}
      </Sidebar.Item>
    ))}
  </Sidebar.Nav>
</Sidebar.Root>`:`<Sidebar.Root aria-label="项目导航">
  <Sidebar.Header>
    <strong>项目</strong>
    <Sidebar.Toggle />
  </Sidebar.Header>
  <Sidebar.Nav>
    {items.map(item => (
      <Sidebar.Item key={item.id} active={active === item.id} onClick={() => setActive(item.id)}>
        {item.label}
      </Sidebar.Item>
    ))}
  </Sidebar.Nav>
</Sidebar.Root>`},StatusBar:{summary:"复合状态栏分区展示左、右对齐的实时计数与结果。",variants:[{id:"editor",label:"编辑状态"},{id:"selection",label:"多选摘要"}],render:t=>e.jsx(he,{selection:t==="selection"},t),code:t=>t==="selection"?`<StatusBar.Root>
  <StatusBar.Section>
    <StatusBar.Item>已选 {selected.length} 项</StatusBar.Item>
    <StatusBar.Item>{total} KB</StatusBar.Item>
  </StatusBar.Section>
  <StatusBar.Section align="end">
    <StatusBar.Item>{selected.length ? '可导出' : '未选择文件'}</StatusBar.Item>
  </StatusBar.Section>
</StatusBar.Root>`:`<div>
  <Input value={draft} onChange={event => setDraft(event.target.value)} />
  <Button disabled={saved === draft} onClick={save}>保存</Button>
  <StatusBar.Root>
    <StatusBar.Section>
      <StatusBar.Item>{draft.length} 字符</StatusBar.Item>
      <StatusBar.Item>{saved === draft ? '已保存' : '未保存'}</StatusBar.Item>
    </StatusBar.Section>
    <StatusBar.Section align="end">
      <StatusBar.Item>UTF-8</StatusBar.Item>
      <StatusBar.Item>第 1 行</StatusBar.Item>
    </StatusBar.Section>
  </StatusBar.Root>
</div>`}},f={height:"100%",padding:12,fontSize:13,lineHeight:1.6},be=[{id:"navigator",title:"资源导航",content:e.jsxs("div",{style:f,children:[e.jsx("div",{children:"src/components"}),e.jsx("div",{children:"├── Button.tsx"}),e.jsx("div",{children:"├── DataGrid.tsx"}),e.jsx("div",{children:"└── DockLayout.tsx"})]})},{id:"outline",title:"大纲",content:e.jsxs("div",{style:f,children:[e.jsx("div",{children:"▸ 工作台框架"}),e.jsx("div",{children:"▸ 停靠容器"}),e.jsx("div",{children:"▾ 标签面板（3）"})]})},{id:"editor",title:"主编辑器",content:e.jsxs("div",{style:{...f,fontFamily:"ui-monospace, monospace"},children:[e.jsxs("div",{children:["export function Workspace() ","{"]}),e.jsx("div",{children:"  return <DockLayout />"}),e.jsx("div",{children:"}"})]})},{id:"terminal",title:"终端",content:e.jsxs("div",{style:{...f,fontFamily:"ui-monospace, monospace"},children:[e.jsx("div",{children:"$ pnpm test:e2e"}),e.jsx("div",{children:"✓ 全部浏览器契约通过"})]})}],xe={type:"split",id:"demo-split-main",direction:"row",sizes:[.32,.68],children:[{type:"group",id:"demo-group-left",panelIds:["navigator","outline"],activePanelId:"navigator"},{type:"group",id:"demo-group-main",panelIds:["editor","terminal"],activePanelId:"editor"}]};function ve(){return e.jsx(oe,{panels:be,defaultLayout:xe,height:360})}const Se=`import { DockLayout, type DockNode, type DockPanelDef } from '@weimin96/wiui'

const panels: DockPanelDef[] = [
  { id: 'navigator', title: '资源导航', content: <div>src/components</div> },
  { id: 'outline', title: '大纲', content: <div>工作台框架 / 停靠容器</div> },
  { id: 'editor', title: '主编辑器', content: <pre>export default function App() {}</pre> },
  { id: 'terminal', title: '终端', content: <div>pnpm dev — ready</div> },
]

const defaultLayout: DockNode = {
  type: 'split',
  id: 'main-split',
  direction: 'row',
  sizes: [0.32, 0.68],
  children: [
    { type: 'group', id: 'group-left', panelIds: ['navigator', 'outline'], activePanelId: 'navigator' },
    { type: 'group', id: 'group-main', panelIds: ['editor', 'terminal'], activePanelId: 'editor' },
  ],
}

export default function Example() {
  return <DockLayout panels={panels} defaultLayout={defaultLayout} height={360} />
}
`;export{Re as workspaceADemos};
