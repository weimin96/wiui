import{k as Je,n as Qe,r as m,j as e,l as z,B as V,C as de,F as X,d as te,G as je,_ as L}from"./index-DCKmM0Iv.js";import{B as Ye,F as Ze,T as Xe,D as et}from"./bulk-actions-D2UB01_z.js";import{c as tt,i as it,a as Se,D as st}from"./data-grid-BYEn9gaA.js";import{a as at,b as lt,c as rt,L as nt,d as ot}from"./data-tools-BcVvhp0i.js";import{b as dt,v as ct,s as ut}from"./virtualizer-Uvicuun7.js";import{B as ke}from"./display-DHIKAL7q.js";import{S as Te}from"./search-input-DjPiELnK.js";import{N as mt}from"./native-select-Cl80G3Bu.js";import{S as pt}from"./streaming-markdown-CklyV7F8.js";import"./history-B6JJk0Dd.js";import"./feedback-Bdv5M-vF.js";import"./use-virtual-window-p7-gPASV.js";function ht({items:t,getItemKey:i,itemHeight:s,dynamicHeight:n=!1,estimateItemHeight:u,height:l,overscan:h=4,renderItem:g,onSelect:E,onRangeChange:b,ariaLabel:c,className:S,ref:v}){const o=Je(),{dir:d}=Qe(),w=c??o("virtualList"),[r,a]=m.useState(0),[p,y]=m.useState(()=>new Map),[k,T]=m.useState(()=>t.length>0?i(t[0],0):null),B=m.useRef(null),R=m.useRef(null),M=m.useRef(new Map),C=m.useRef(new Map),_=m.useId(),x=Number.isFinite(s)?Math.max(1,s):40,D=Number.isFinite(l)?Math.max(1,l):x,F=n||!!u,I=m.useMemo(()=>{if(!F)return{offsets:null,totalHeight:t.length*x};const f=dt(t.length,x,N=>{const j=i(t[N],N);return p.get(j)??u?.(t[N],N)});return{offsets:f,totalHeight:f[t.length]??0}},[F,t,x,i,p,u]),P=m.useMemo(()=>{const f=new Map;return t.forEach((N,j)=>f.set(i(N,j),j)),f},[t,i]),G=m.useCallback(f=>ct(t.length,x,D,f,h,I.offsets),[t.length,x,D,h,I.offsets]),K=m.useMemo(()=>G(r),[G,r]),{visibleStart:Y,visibleEnd:Ve,startIndex:ie,endIndex:pe}=K,se=m.useRef(null),ae=m.useRef(K),W=m.useCallback(f=>{if(t.length===0){se.current=null;return}const N=G(f).visibleStart,j=I.offsets?I.offsets[N]??0:N*x;se.current={key:i(t[N],N),offset:f-j,index:N}},[t,i,I.offsets,x,G]);m.useLayoutEffect(()=>{const f=B.current,N=se.current;if(!f)return;let j=f.scrollTop;if(N&&t.length>0){const A=P.get(N.key),O=A??Math.min(t.length-1,N.index);j=(I.offsets?.[O]??O*x)+(A===void 0?0:N.offset)}const $=Math.max(0,Math.min(I.totalHeight-D,j));Math.abs($-f.scrollTop)>.5&&(f.scrollTop=$),a(f.scrollTop),W(f.scrollTop)},[I,t.length,D,x,P,W]),m.useEffect(()=>{if(![...p.keys()].some(N=>!P.has(N)))return;const f=requestAnimationFrame(()=>{y(N=>new Map([...N].filter(([j])=>P.has(j))))});return()=>cancelAnimationFrame(f)},[P,p]),m.useEffect(()=>{if(!n||typeof ResizeObserver>"u")return;const f=new ResizeObserver(N=>{const j=[];for(const $ of N){const A=M.current.get($.target);if(A===void 0)continue;const O=Math.round($.target.getBoundingClientRect().height);O>0&&j.push([A,O])}j.length!==0&&y($=>{let A=!1,O=$;for(const[J,Z]of j)O.get(J)!==Z&&(A||(O=new Map($),A=!0),O.set(J,Z));return A?O:$})});R.current=f;for(const[N]of M.current)f.observe(N);return()=>{f.disconnect(),R.current=null}},[n]),m.useEffect(()=>{const f=M.current,N=C.current;for(const[j,$]of N)P.has(j)||(R.current?.unobserve($),f.delete($),N.delete(j))},[P]),m.useEffect(()=>{const f=ae.current;(f.visibleStart!==K.visibleStart||f.visibleEnd!==K.visibleEnd||f.startIndex!==K.startIndex||f.endIndex!==K.endIndex)&&(ae.current=K,b?.(K))},[K,b]);const H=m.useCallback((f,N)=>{const j=B.current;if(!j||t.length===0)return;const $=Math.max(0,Math.min(t.length-1,Math.floor(f))),A=N?.align??"auto",O=ut($,x,D,j.scrollTop,A,I.offsets);O!==j.scrollTop&&(j.scrollTop=O,a(O),W(O))},[t.length,I.offsets,x,D,W]);m.useImperativeHandle(v,()=>({scrollToIndex:H,scrollToKey:(f,N)=>{const j=P.get(f)??-1;return j===-1?!1:(H(j,N),!0)},getVisibleRange:()=>ae.current}),[H,P]);const q=m.useMemo(()=>{if(t.length===0)return-1;if(k!==null){const f=P.get(k)??-1;if(f!==-1)return f}return Math.min(Y,t.length-1)},[t,k,P,Y]),qe=m.useCallback(f=>{H(f,{align:"auto"})},[H]),Ge=f=>{if(a(f),W(f),t.length===0)return;const{visibleStart:N,visibleEnd:j}=G(f);if(q<N||q>j){const $=Math.max(0,Math.min(t.length-1,N));T(i(t[$],$))}},Ke=m.useCallback((f,N)=>{if(!n)return;const j=C.current.get(f);if(j&&j!==N&&(R.current?.unobserve(j),M.current.delete(j),C.current.delete(f)),!N)return;C.current.set(f,N),M.current.set(N,f),R.current?.observe(N);const $=Math.round(N.getBoundingClientRect().height);$>0&&y(A=>A.get(f)===$?A:new Map(A).set(f,$))},[n]),Ue=f=>{if(t.length===0)return;const N=q>=Y&&q<=Ve?q:Math.max(0,Math.min(t.length-1,Y));let j;if(f.key==="ArrowDown")f.preventDefault(),j=Math.min(t.length-1,N+1);else if(f.key==="ArrowUp")f.preventDefault(),j=Math.max(0,N-1);else if(f.key==="Home")f.preventDefault(),j=0;else if(f.key==="End")f.preventDefault(),j=t.length-1;else if(f.key==="PageDown")f.preventDefault(),j=Math.min(t.length-1,N+Math.max(1,Math.floor(D/x)));else if(f.key==="PageUp")f.preventDefault(),j=Math.max(0,N-Math.max(1,Math.floor(D/x)));else if(f.key==="Enter"||f.key===" "){f.preventDefault();const $=t[N];$!==void 0&&E?.($,N);return}else return;T(i(t[j],j)),qe(j)},We=t.slice(ie,pe),He=q>=ie&&q<pe&&q>=0&&t[q]!==void 0?`${_}-${i(t[q],q)}`:void 0;return e.jsx("div",{ref:B,role:"listbox",tabIndex:0,"aria-label":w,"aria-activedescendant":He,dir:d,"data-dir":d,"data-wii-virtual-list":"","data-total-count":t.length,className:z("wii-virtual-list",S),style:{height:`${D}px`},onScroll:f=>Ge(f.currentTarget.scrollTop),onKeyDown:Ue,children:e.jsx("div",{style:{position:"relative",height:`${I.totalHeight}px`,width:"100%"},children:We.map((f,N)=>{const j=ie+N,$=i(f,j),A=j===q,O=I.offsets?I.offsets[j]??0:j*x,J=I.offsets?(I.offsets[j+1]??O+x)-O:x;return e.jsx("div",{ref:n?Z=>Ke($,Z):void 0,id:`${_}-${$}`,role:"option","aria-selected":A,"aria-setsize":t.length,"aria-posinset":j+1,"data-wii-virtual-item":"","data-index":j,"data-active":A?"":void 0,className:"wii-virtual-item",style:{position:"absolute",top:`${O}px`,insetInline:0,...n?{}:{height:`${J}px`}},onClick:()=>{T($),E?.(f,j)},children:g(f,{index:j,active:A})},$)})})})}const ft=[{value:"contains",label:"Contains"},{value:"eq",label:"Equals"},{value:"neq",label:"Not equals"},{value:"starts_with",label:"Starts with"},{value:"gt",label:">"},{value:"gte",label:">="},{value:"lt",label:"<"},{value:"lte",label:"<="},{value:"is_empty",label:"Is empty"},{value:"is_not_empty",label:"Is not empty"}];function gt(t){return t!=="is_empty"&&t!=="is_not_empty"}function bt({fields:t,value:i,onChange:s,maxDepth:n=2,operators:u=ft,addRuleLabel:l="Add rule",addGroupLabel:h="Add group",andLabel:g="AND",orLabel:E="OR",valuePlaceholder:b="Value...",className:c,...S}){const v=m.useRef(1),o=r=>`${r}-${v.current++}`,d=t[0]?.id??"field",w=(r,a,p,y)=>{const k=()=>{const C=r.combinator==="and"?"or":"and";p({...r,combinator:C})},T=()=>{const C={id:o("rule"),field:d,operator:u[0]?.value??"contains",value:"",enabled:!0};p({...r,rules:[...r.rules,C]})},B=()=>{const C=Se(r.combinator==="and"?"or":"and",[{id:o("rule"),field:d,operator:u[0]?.value??"contains",value:"",enabled:!0}],o("group"));p({...r,rules:[...r.rules,C]})},R=(C,_)=>{p({...r,rules:r.rules.map((x,D)=>D===C?_:x)})},M=C=>{p({...r,rules:r.rules.filter((_,x)=>x!==C)})};return e.jsxs("div",{"data-wii-query-group":"","data-depth":a,className:"wii-query-builder-group",children:[e.jsxs("div",{className:"wii-query-builder-group-head",children:[e.jsx(V,{type:"button",size:"xs",variant:"secondary","data-combinator":r.combinator,onClick:k,children:r.combinator==="and"?g:E}),e.jsx(V,{type:"button",size:"xs",variant:"outline",onClick:T,children:l}),a<n&&e.jsx(V,{type:"button",size:"xs",variant:"ghost",onClick:B,children:h}),y&&e.jsx(V,{type:"button",size:"xs",variant:"ghost","aria-label":`Remove group ${r.id}`,onClick:y,children:"×"})]}),e.jsx("div",{className:"wii-query-builder-rules",children:r.rules.map((C,_)=>{if(it(C))return w(C,a+1,I=>R(_,I),()=>M(_));const x=t.find(I=>I.id===C.field),D=gt(C.operator),F=C.enabled!==!1;return e.jsxs("div",{"data-wii-query-rule":"","data-disabled":F?void 0:"",className:"wii-query-builder-rule",children:[e.jsx(de,{size:"sm","aria-label":`Toggle rule ${_+1}`,checked:F,className:"wii-query-builder-toggle",onCheckedChange:I=>R(_,{...C,enabled:I})}),e.jsx("div",{className:"wii-query-builder-field",children:e.jsx(X,{"aria-label":`Rule ${_+1} field`,value:C.field,onValueChange:I=>R(_,{...C,field:I}),options:t.map(I=>({value:I.id,label:I.label}))})}),e.jsx("div",{className:"wii-query-builder-op",children:e.jsx(X,{"aria-label":`Rule ${_+1} operator`,value:C.operator,onValueChange:I=>R(_,{...C,operator:I}),options:u})}),D&&e.jsx("div",{className:"wii-query-builder-val",children:x?.type==="select"&&x.options?e.jsx(X,{"aria-label":`Rule ${_+1} value`,value:String(C.value??""),onValueChange:I=>R(_,{...C,value:I}),options:x.options}):e.jsx(te,{"aria-label":`Rule ${_+1} value`,type:x?.type==="number"?"number":"text",placeholder:b,value:String(C.value??""),onChange:I=>R(_,{...C,value:I.target.value})})}),e.jsx(V,{type:"button",size:"xs",variant:"ghost","aria-label":`Remove rule ${_+1}`,onClick:()=>M(_),children:"×"})]},C.id)})})]},r.id)};return e.jsx("div",{...S,"data-wii-query-builder":"","data-active-rules":tt(i),className:z("wii-query-builder",c),children:w(i,0,s)})}function Ne({data:t,width:i=120,height:s=32,variant:n="area",tone:u="auto",showDelta:l=!1,ariaLabel:h="Trend sparkline",className:g,...E}){const b=`wii-spark-${m.useId().replace(/[^a-zA-Z0-9_-]/g,"")}`,c=t.filter(x=>Number.isFinite(x)),S=c[0]??0,v=c[c.length-1]??0,o=S!==0?(v-S)/Math.abs(S)*100:0,d=u==="auto"?v>=S?"positive":"negative":u,w=d==="positive"?"var(--wii-data-positive, #14794e)":d==="negative"?"var(--wii-data-negative, #b93b2f)":"var(--wii-chart-1, #0b7f63)",r=2,a=Math.max(1,i-r*2),p=Math.max(1,s-r*2),y=c.length>0?Math.min(...c):0,T=(c.length>0?Math.max(...c):0)-y||1,B=c.map((x,D)=>{const F=c.length===1?r+a/2:r+D/(c.length-1)*a,I=r+p-(x-y)/T*p;return{x:Number(F.toFixed(2)),y:Number(I.toFixed(2)),val:x}}),R=B.map((x,D)=>`${D===0?"M":"L"}${x.x} ${x.y}`).join(" "),M=B.length>0?`${R} L${B[B.length-1].x} ${s-r} L${B[0].x} ${s-r} Z`:"",C=c.length>0?a/c.length:a,_=Math.max(2,C*.72);return e.jsxs("div",{...E,"data-wii-sparkline":"","data-tone":d,"data-variant":n,className:z("wii-sparkline",g),children:[e.jsxs("svg",{width:i,height:s,viewBox:`0 0 ${i} ${s}`,role:"img","aria-label":h,className:"wii-sparkline-svg",children:[n==="area"&&e.jsx("defs",{children:e.jsxs("linearGradient",{id:b,x1:"0",y1:"0",x2:"0",y2:"1",children:[e.jsx("stop",{offset:"0%",stopColor:w,stopOpacity:"0.26"}),e.jsx("stop",{offset:"100%",stopColor:w,stopOpacity:"0.02"})]})}),n==="bar"?B.map((x,D)=>{const F=Math.max(2,s-r-x.y),I=r+D*C+(C-_)/2;return e.jsx("rect",{x:Number(I.toFixed(2)),y:Number((s-r-F).toFixed(2)),width:Number(_.toFixed(2)),height:Number(F.toFixed(2)),rx:1.5,fill:w},D)}):B.length>0&&e.jsxs(e.Fragment,{children:[n==="area"&&e.jsx("path",{d:M,fill:`url(#${b})`}),e.jsx("path",{d:R,fill:"none",stroke:w,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"})]})]}),l&&c.length>=2&&e.jsxs("span",{className:"wii-sparkline-delta","data-tone":d,children:[o>=0?"+":"",o.toFixed(1),"%"]})]})}function xt({label:t,value:i,delta:s,deltaSuffix:n="%",direction:u="auto",invertColors:l=!1,series:h,className:g,...E}){const b=u!=="auto"?u:s===void 0||s===0?"flat":s>0?"up":"down",c=b==="flat"?"neutral":b==="up"!==l?"positive":"negative",S=b==="up"?"▲":b==="down"?"▼":"•";return e.jsxs("div",{...E,"data-wii-trend":"","data-direction":b,"data-tone":c,className:z("wii-trend",g),children:[e.jsxs("div",{className:"wii-trend-main",children:[e.jsx("span",{className:"wii-trend-label",children:t}),e.jsxs("div",{className:"wii-trend-value-row",children:[e.jsx("strong",{className:"wii-trend-value",children:i}),s!==void 0&&e.jsxs("span",{className:"wii-trend-delta","data-tone":c,children:[e.jsx("span",{"aria-hidden":"true",children:S}),s>0?"+":"",s,n]})]})]}),h&&h.length>0&&e.jsx(Ne,{data:h,width:84,height:28,tone:c==="neutral"?"primary":c,ariaLabel:`${t} trend`})]})}function wt({title:t="Heatmap",rows:i,columns:s,values:n,min:u,max:l,emptyText:h="No heatmap data",onCellSelect:g,className:E,...b}){const[c,S]=m.useState(null),v=n.flat().filter(a=>Number.isFinite(a)),o=u??(v.length>0?Math.min(...v):0),w=(l??(v.length>0?Math.max(...v):1))-o||1,r=i.length===0||s.length===0||v.length===0;return e.jsxs("section",{...b,"aria-label":t,"data-wii-heatmap":"",className:z("wii-heatmap",E),children:[e.jsxs("header",{className:"wii-heatmap-head",children:[e.jsx("strong",{children:t}),c&&e.jsxs("span",{className:"wii-heatmap-selected",role:"status",children:[c.rowLabel," / ",c.colLabel,": ",c.value]})]}),r?e.jsx("div",{className:"wii-heatmap-empty",children:h}):e.jsxs("div",{className:"wii-heatmap-grid",role:"grid","aria-label":t,style:{gridTemplateColumns:`minmax(64px, auto) repeat(${s.length}, minmax(28px, 1fr))`},children:[e.jsxs("div",{role:"row",className:"wii-heatmap-row-group",style:{display:"contents"},children:[e.jsx("div",{className:"wii-heatmap-corner",role:"columnheader","aria-label":"Row"}),s.map(a=>e.jsx("div",{role:"columnheader",className:"wii-heatmap-col-label",children:a},a))]}),i.map((a,p)=>e.jsxs("div",{role:"row",className:"wii-heatmap-row-group",style:{display:"contents"},children:[e.jsx("div",{role:"rowheader",className:"wii-heatmap-row-label",children:a}),s.map((y,k)=>{const T=n[p]?.[k]??0,B=Math.max(0,Math.min(1,(T-o)/w)),R=B>=.5,M=Math.round(R?92+(B-.5)*16:8+B*36),C=c?.rowIndex===p&&c?.colIndex===k;return e.jsx("button",{type:"button",role:"gridcell","aria-label":`${a} ${y}: ${T}`,"aria-selected":C,className:"wii-heatmap-cell","data-selected":C?"":void 0,style:{background:R?`color-mix(in srgb, var(--wii-primary-active, #085c47) ${M}%, var(--wii-surface-sunken, #f1f2ef))`:`color-mix(in srgb, var(--wii-chart-1, #0b7f63) ${M}%, var(--wii-surface-sunken, #f1f2ef))`,color:R?"var(--wii-on-primary, #ffffff)":"var(--wii-text)"},onClick:()=>{const _={rowIndex:p,colIndex:k,rowLabel:a,colLabel:y,value:T};S(_),g?.(_)},children:T},`${p}-${k}`)})]},a))]})]})}function he(t,i){const s=[];let n=t;for(const u of i){const l=n?.find(h=>h.value===u);if(!l)break;s.push(l),n=l.children}return s}function Ee(t,i=[]){const s=[];for(const n of t){const u=[...i,n];n.children&&n.children.length>0?s.push(...Ee(n.children,u)):s.push({path:u.map(l=>l.value),options:u,label:u.map(l=>l.label).join(" / ")})}return s}function yt({options:t,value:i,defaultValue:s=[],onValueChange:n,placeholder:u="Select path...",separator:l=" / ",clearable:h=!0,searchable:g=!0,disabled:E=!1,ariaLabel:b="Cascader",className:c,...S}){const[v,o]=m.useState(s),[d,w]=m.useState(!1),[r,a]=m.useState(i??s),[p,y]=m.useState(""),k=i!==void 0,T=k?i:v,R=m.useMemo(()=>he(t,T),[t,T]).map(x=>x.label).join(l),M=m.useMemo(()=>{const x=[t];let D=t;for(const F of r){const I=D.find(P=>P.value===F);if(!I?.children||I.children.length===0)break;x.push(I.children),D=I.children}return x},[t,r]),C=m.useMemo(()=>{const x=p.trim().toLowerCase();return x?Ee(t).filter(D=>D.label.toLowerCase().includes(x)):[]},[t,p]),_=(x,D)=>{k||o(x),n?.(x,D),w(!1),y("")};return e.jsxs("div",{...S,"data-wii-cascader":"","data-open":d?"":void 0,className:z("wii-cascader",c),children:[e.jsxs("div",{className:"wii-cascader-trigger-row",children:[e.jsxs("button",{type:"button",className:"wii-cascader-trigger","aria-label":b?`${b} ${R||u}`:void 0,"aria-expanded":d,disabled:E,onClick:()=>{E||(a(T),w(x=>!x))},children:[e.jsx("span",{className:R?"wii-cascader-value":"wii-cascader-placeholder",children:R||u}),e.jsx("span",{"aria-hidden":"true",className:"wii-cascader-caret",children:"▾"})]}),h&&T.length>0&&!E&&e.jsx(V,{type:"button",size:"xs",variant:"ghost","aria-label":"Clear selection",onClick:()=>_([],[]),children:"×"})]}),d&&e.jsxs("div",{className:"wii-cascader-panel",role:"dialog","aria-label":b,children:[g&&e.jsx("div",{className:"wii-cascader-search-wrap",children:e.jsx(Te,{size:"sm",value:p,placeholder:"Search options...","aria-label":"Search cascader",className:"wii-cascader-search",onValueChange:y})}),p.trim()?e.jsxs("div",{className:"wii-cascader-search-results",role:"listbox",children:[C.map(x=>e.jsx("button",{type:"button",role:"option","aria-selected":x.path.join("/")===T.join("/"),className:"wii-cascader-option",onClick:()=>_(x.path,x.options),children:x.label},x.path.join("/"))),C.length===0&&e.jsx("div",{className:"wii-cascader-empty",children:"No matches"})]}):e.jsx("div",{className:"wii-cascader-columns",children:M.map((x,D)=>e.jsx("div",{className:"wii-cascader-column",role:"listbox","aria-label":`Level ${D+1}`,children:x.map(F=>{const I=r[D]===F.value,P=!!(F.children&&F.children.length>0);return e.jsxs("button",{type:"button",role:"option",disabled:F.disabled,"aria-selected":I,className:"wii-cascader-option",onClick:()=>{const G=[...r.slice(0,D),F.value];a(G),P||_(G,he(t,G))},children:[e.jsx("span",{children:F.label}),P&&e.jsx("span",{"aria-hidden":"true",children:"▸"})]},F.value)})},D))})]})]})}function fe(t){try{return{ok:!0,data:JSON.parse(t)}}catch(i){return{ok:!1,error:i instanceof Error?i.message:"Invalid JSON"}}}function vt({title:t="JSON Editor",value:i,defaultValue:s="{}",onChange:n,onValidJsonChange:u,readOnly:l=!1,rows:h=8,className:g,...E}){const[b,c]=m.useState(s),S=i!==void 0,v=S?i:b,o=m.useMemo(()=>fe(v),[v]),d=a=>{S||c(a),n?.(a);const p=fe(a);p.ok&&u?.(p.data)},w=()=>{o.ok&&d(JSON.stringify(o.data,null,2))},r=()=>{o.ok&&d(JSON.stringify(o.data))};return e.jsxs("section",{...E,"aria-label":t,"data-wii-json-editor":"","data-invalid":o.ok?void 0:"",className:z("wii-json-editor",g),children:[e.jsxs("header",{className:"wii-json-editor-head",children:[e.jsxs("div",{className:"wii-json-editor-title-row",children:[e.jsx("strong",{children:t}),e.jsx(ke,{size:"sm",tone:o.ok?"success":"danger",className:"wii-json-editor-badge","data-valid":o.ok?"true":"false",children:o.ok?"Valid JSON":"Syntax Error"})]}),!l&&e.jsxs("div",{className:"wii-json-editor-actions",children:[e.jsx(V,{type:"button",size:"xs",variant:"outline",disabled:!o.ok,onClick:w,children:"Format"}),e.jsx(V,{type:"button",size:"xs",variant:"ghost",disabled:!o.ok,onClick:r,children:"Minify"})]})]}),e.jsx(je,{"aria-label":t,invalid:!o.ok,className:"wii-json-editor-input",rows:h,readOnly:l,spellCheck:!1,value:v,onChange:a=>d(a.target.value)}),!o.ok&&e.jsx("div",{role:"alert",className:"wii-json-editor-error",children:o.error})]})}function jt({fields:t,defaultValues:i,onSubmit:s,submitLabel:n="Submit",className:u,...l}){const[h,g]=m.useState(()=>{const o={};for(const d of t)i&&d.name in i?o[d.name]=i[d.name]:d.defaultValue!==void 0?o[d.name]=d.defaultValue:o[d.name]=d.type==="boolean"?!1:"";return o}),[E,b]=m.useState({}),c=t.filter(o=>o.visibleWhen?o.visibleWhen(h):!0),S=(o,d)=>{g(w=>({...w,[o]:d})),b(w=>{if(!(o in w))return w;const r={...w};return delete r[o],r})},v=o=>{o.preventDefault();const d={};for(const r of c){const a=h[r.name];if(r.required&&(a===""||a===void 0)){d[r.name]=`${r.label} is required`;continue}const p=r.validate?.(a,h);p&&(d[r.name]=p)}if(b(d),Object.keys(d).length>0)return;const w={};for(const r of c)w[r.name]=h[r.name]??"";s?.(w)};return e.jsxs("form",{...l,noValidate:!0,"data-wii-schema-form":"",className:z("wii-schema-form",u),onSubmit:v,children:[c.map(o=>{const d=h[o.name],w=E[o.name],r=`wii-sf-${o.name}`;return e.jsxs("div",{className:"wii-schema-form-field","data-invalid":w?"":void 0,children:[e.jsxs("label",{htmlFor:r,className:"wii-schema-form-label",children:[e.jsx("span",{children:o.label}),o.required&&e.jsx("span",{className:"wii-schema-form-req",children:"*"})]}),o.type==="select"?e.jsx(X,{"aria-label":o.label,value:String(d??""),onValueChange:a=>S(o.name,a),options:o.options??[]}):o.type==="boolean"?e.jsx(de,{id:r,size:"sm",checked:!!d,className:"wii-schema-form-check",onCheckedChange:a=>S(o.name,a)}):e.jsx(te,{id:r,type:o.type==="number"?"number":o.type==="date"?"date":"text",placeholder:o.placeholder,"aria-invalid":w?!0:void 0,value:String(d??""),onChange:a=>S(o.name,o.type==="number"&&a.target.value!==""?Number(a.target.value):a.target.value)}),o.description&&e.jsx("span",{className:"wii-schema-form-desc",children:o.description}),w&&e.jsx("span",{role:"alert",className:"wii-schema-form-error",children:w})]},o.name)}),e.jsx("div",{className:"wii-schema-form-actions",children:e.jsx(V,{type:"submit",variant:"primary",size:"sm",children:n})})]})}function St(t){const i=[],s=n=>{for(const u of n)u.children?.length&&(i.push(u.id),s(u.children))};return s(t),i}function kt({title:t="Tree Grid",rows:i,columns:s,defaultExpandedIds:n,selectedId:u,onSelectRow:l,onLoadChildren:h,className:g,...E}){const[b,c]=m.useState(()=>new Set(n??[])),S=d=>{!b.has(d.id)&&d.hasChildren&&(!d.children||d.children.length===0)&&h&&h(d),c(r=>{const a=new Set(r);return a.has(d.id)?a.delete(d.id):a.add(d.id),a})},v=[],o=(d,w)=>{for(const r of d){const a=!!(r.children&&r.children.length>0||r.hasChildren),p=b.has(r.id);v.push({row:r,depth:w,expandable:a,isExpanded:p}),p&&r.children?.length&&o(r.children,w+1)}};return o(i,0),e.jsxs("section",{...E,"aria-label":t,"data-wii-tree-grid":"",className:z("wii-tree-grid",g),children:[e.jsxs("header",{className:"wii-tree-grid-head",children:[e.jsx("strong",{children:t}),e.jsxs("div",{className:"wii-tree-grid-controls",children:[e.jsx(V,{type:"button",size:"xs",variant:"ghost",onClick:()=>c(new Set(St(i))),children:"Expand all"}),e.jsx(V,{type:"button",size:"xs",variant:"ghost",onClick:()=>c(new Set),children:"Collapse all"})]})]}),e.jsx("div",{className:"wii-tree-grid-scroll",children:e.jsxs("table",{role:"treegrid","aria-label":t,className:"wii-tree-grid-table",children:[e.jsx("thead",{children:e.jsx("tr",{children:s.map(d=>e.jsx("th",{children:d.header},d.id))})}),e.jsx("tbody",{children:v.map(({row:d,depth:w,expandable:r,isExpanded:a})=>{const p=u===d.id;return e.jsx("tr",{"aria-level":w+1,"aria-expanded":r?a:void 0,"aria-selected":p,"data-selected":p?"":void 0,onClick:()=>l?.(d),children:s.map((y,k)=>e.jsx("td",{children:k===0?e.jsxs("div",{className:"wii-tree-grid-first-cell",style:{paddingInlineStart:w*18},children:[r?e.jsx("button",{type:"button",className:"wii-tree-grid-toggle","aria-label":a?`Collapse ${d.id}`:`Expand ${d.id}`,onClick:T=>{T.stopPropagation(),S(d)},children:a?"▾":"▸"}):e.jsx("span",{className:"wii-tree-grid-spacer","aria-hidden":"true"}),e.jsx("span",{children:y.cell(d)})]}):y.cell(d)},y.id))},d.id)})})]})})]})}function Tt({columns:t,rows:i,allowAdd:s=!0,allowDelete:n=!0,createRow:u,onChange:l,onSave:h,className:g,...E}){const[b,c]=m.useState(()=>new Set),[S,v]=m.useState({}),o=(a,p,y,k)=>{const T=k==="number"?y===""?"":Number(y):y,B=i.map(R=>R.id===a?{...R,[p]:T}:R);c(R=>new Set(R).add(a)),l?.(B)},d=()=>{const a=u?.()??{id:`row-${Date.now()}-${i.length+1}`,...Object.fromEntries(t.map(p=>[p.key,p.type==="number"?0:""]))};c(p=>new Set(p).add(a.id)),l?.([...i,a])},w=a=>{c(p=>{const y=new Set(p);return y.delete(a),y}),l?.(i.filter(p=>p.id!==a))},r=()=>{const a={};for(const p of i)for(const y of t)if(y.required){const k=p[y.key];(k==null||String(k).trim()==="")&&(a[`${p.id}:${y.key}`]=`${y.header} is required`)}v(a),Object.keys(a).length===0&&(c(new Set),h?.(i))};return e.jsxs("div",{className:z("wii-editable-table",g),...E,children:[e.jsxs("div",{className:"wii-editable-table-toolbar",children:[e.jsxs("span",{className:"wii-editable-table-meta",children:[i.length," rows",b.size>0?` · ${b.size} modified`:""]}),e.jsxs("div",{className:"wii-editable-table-actions",children:[s&&e.jsx(V,{size:"xs",variant:"outline",className:"wii-editable-table-btn",onClick:d,children:"+ Add Row"}),h&&e.jsx(V,{size:"xs",variant:"primary",className:"wii-editable-table-btn wii-editable-table-btn-primary",onClick:r,children:"Save"})]})]}),e.jsx("div",{className:"wii-editable-table-scroll",children:e.jsxs("table",{className:"wii-editable-table-grid",children:[e.jsx("thead",{children:e.jsxs("tr",{children:[t.map(a=>e.jsxs("th",{children:[a.header,a.required?" *":""]},a.key)),n&&e.jsx("th",{className:"wii-editable-table-action-col",children:"Actions"})]})}),e.jsx("tbody",{children:i.map(a=>e.jsxs("tr",{"data-dirty":b.has(a.id)?"":void 0,children:[t.map(p=>{const y=S[`${a.id}:${p.key}`],k=a[p.key]??"";return e.jsxs("td",{children:[p.readOnly?e.jsx("span",{className:"wii-editable-table-readonly",children:String(k)}):p.type==="select"?e.jsx(mt,{size:"sm","aria-label":`${p.header} ${a.id}`,className:"wii-editable-table-input",value:String(k),onChange:T=>o(a.id,p.key,T.target.value,"select"),children:(p.options??[]).map(T=>e.jsx("option",{value:T.value,children:T.label},T.value))}):e.jsx(te,{type:p.type==="number"?"number":"text",size:"sm","aria-label":`${p.header} ${a.id}`,invalid:!!y,className:"wii-editable-table-input",value:String(k),onChange:T=>o(a.id,p.key,T.target.value,p.type)}),y&&e.jsx("div",{className:"wii-editable-table-error",children:y})]},p.key)}),n&&e.jsx("td",{className:"wii-editable-table-action-col",children:e.jsx(V,{size:"xs",variant:"ghost",className:"wii-editable-table-del","aria-label":`Delete row ${a.id}`,onClick:()=>w(a.id),children:"Delete"})})]},a.id))})]})})]})}function ee(t){return String(t).padStart(2,"0")}function Nt(t,i,s){return`${t}-${ee(i+1)}-${ee(s)}`}const Et=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],Ct=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];function It({month:t,selectedDate:i,events:s=[],weekStartsOn:n=1,onSelectDate:u,onSelectEvent:l,className:h,...g}){const E=m.useMemo(()=>{if(t&&/^\d{4}-\d{2}$/.test(t)){const[k,T]=t.split("-").map(Number);return{year:k??2026,month:(T??1)-1}}const y=new Date;return{year:y.getFullYear(),month:y.getMonth()}},[t]),[b,c]=m.useState(E),[S,v]=m.useState(i??""),o=i??S,d=m.useMemo(()=>{const y=new Map;for(const k of s){const T=y.get(k.date)??[];T.push(k),y.set(k.date,T)}return y},[s]),w=m.useMemo(()=>{const k=(new Date(b.year,b.month,1).getDay()-n+7)%7,T=new Date(b.year,b.month+1,0).getDate(),B=Math.ceil((k+T)/7)*7,R=[];for(let M=0;M<B;M++){const C=new Date(b.year,b.month,1-k+M);R.push({key:Nt(C.getFullYear(),C.getMonth(),C.getDate()),day:C.getDate(),inMonth:C.getMonth()===b.month})}return R},[b,n]),r=y=>{const k=new Date(b.year,b.month+y,1);c({year:k.getFullYear(),month:k.getMonth()})},a=y=>{i===void 0&&v(y),u?.(y)},p=n===1?Ct:Et;return e.jsxs("section",{className:z("wii-calendar",h),"aria-label":"Calendar",...g,children:[e.jsxs("header",{className:"wii-calendar-head",children:[e.jsxs("strong",{className:"wii-calendar-title",children:[b.year,"-",ee(b.month+1)]}),e.jsxs("div",{className:"wii-calendar-nav",children:[e.jsx("button",{type:"button",className:"wii-calendar-nav-btn","aria-label":"Previous month",onClick:()=>r(-1),children:"‹"}),e.jsx("button",{type:"button",className:"wii-calendar-nav-btn","aria-label":"Next month",onClick:()=>r(1),children:"›"})]})]}),e.jsxs("div",{className:"wii-calendar-grid",role:"grid","aria-label":`${b.year}-${ee(b.month+1)}`,children:[e.jsx("div",{className:"wii-calendar-weekdays",role:"row",style:{display:"contents"},children:p.map(y=>e.jsx("div",{className:"wii-calendar-weekday",role:"columnheader",children:y},y))}),Array.from({length:Math.ceil(w.length/7)},(y,k)=>e.jsx("div",{role:"row",style:{display:"contents"},children:w.slice(k*7,k*7+7).map(T=>{const B=d.get(T.key)??[],R=o===T.key;return e.jsxs("div",{className:"wii-calendar-cell","data-outside":T.inMonth?void 0:"","data-selected":R?"":void 0,role:"gridcell",children:[e.jsx("button",{type:"button",className:"wii-calendar-day-btn","aria-label":`${T.day} (${T.key})`,"aria-pressed":R,onClick:()=>a(T.key),children:T.day}),B.length>0&&e.jsx("div",{className:"wii-calendar-events",children:B.map(M=>e.jsx("button",{type:"button",className:"wii-calendar-event","data-tone":M.tone??"primary",onClick:()=>l?.(M),children:M.title},M.id))})]},T.key)})},k))]})]})}function Ce(t,i){for(const s of t){if(s.id===i&&s.kind==="folder")return[s];if(s.children){const n=Ce(s.children,i);if(n)return[s,...n]}}return null}function Rt(t){return t===void 0?"—":t<1024?`${t} B`:`${(t/1024).toFixed(1)} KB`}function Dt({entries:t,selectedId:i,onSelectEntry:s,onOpenEntry:n,className:u,...l}){const[h,g]=m.useState(null),[E,b]=m.useState(""),[c,S]=m.useState("name"),v=m.useMemo(()=>h?Ce(t,h)??[]:[],[t,h]),o=v[v.length-1],d=m.useMemo(()=>{const a=o?o.children??[]:t,p=E.trim().toLowerCase();return[...p?a.filter(k=>k.name.toLowerCase().includes(p)):a].sort((k,T)=>k.kind!==T.kind?k.kind==="folder"?-1:1:c==="size"?(T.sizeBytes??0)-(k.sizeBytes??0):k.name.localeCompare(T.name))},[o,t,E,c]),w=m.useMemo(()=>t.filter(a=>a.kind==="folder"),[t]),r=a=>{a.kind==="folder"?g(a.id):n?.(a)};return e.jsxs("section",{className:z("wii-file-explorer",u),"aria-label":"File Explorer",...l,children:[e.jsxs("header",{className:"wii-file-explorer-head",children:[e.jsxs("nav",{className:"wii-file-explorer-crumbs","aria-label":"Path",children:[e.jsx("button",{type:"button",className:"wii-file-explorer-crumb",onClick:()=>g(null),children:"Root"}),v.map(a=>e.jsxs("button",{type:"button",className:"wii-file-explorer-crumb",onClick:()=>g(a.id),children:["/ ",a.name]},a.id))]}),e.jsxs("div",{className:"wii-file-explorer-tools",children:[e.jsx(Te,{size:"sm",className:"wii-file-explorer-search","aria-label":"Filter files",placeholder:"Filter...",value:E,onValueChange:b}),e.jsxs("button",{type:"button",className:"wii-file-explorer-sort",onClick:()=>S(a=>a==="name"?"size":"name"),children:["Sort: ",c]})]})]}),e.jsxs("div",{className:"wii-file-explorer-body",children:[e.jsxs("aside",{className:"wii-file-explorer-sidebar","aria-label":"Folders",children:[e.jsx("button",{type:"button",className:"wii-file-explorer-folder-btn","data-active":h===null?"":void 0,onClick:()=>g(null),children:"Root"}),w.map(a=>e.jsx("button",{type:"button",className:"wii-file-explorer-folder-btn","data-active":h===a.id?"":void 0,onClick:()=>g(a.id),children:a.name},a.id))]}),e.jsx("ul",{className:"wii-file-explorer-list",children:d.length===0?e.jsx("li",{className:"wii-file-explorer-empty",children:"No files found"}):d.map(a=>e.jsx("li",{className:"wii-file-explorer-row","data-selected":i===a.id?"":void 0,children:e.jsxs("button",{type:"button",className:"wii-file-explorer-row-btn",onClick:()=>s?.(a),onDoubleClick:()=>r(a),children:[e.jsx("span",{className:"wii-file-explorer-kind",children:a.kind==="folder"?"DIR":"FILE"}),e.jsx("span",{className:"wii-file-explorer-name",children:a.name}),e.jsx("span",{className:"wii-file-explorer-size",children:Rt(a.sizeBytes)})]})},a.id))})]})]})}function Lt({title:t="Mini Chart",data:i,variant:s="bar",unit:n="",height:u=120,className:l,...h}){const[g,E]=m.useState(null),b=Math.max(1,...i.map(o=>o.value)),c=Math.max(200,i.length*40),S=Math.max(40,u-28),v=g!==null?i[g]:void 0;return e.jsxs("section",{className:z("wii-mini-chart",l),"aria-label":t,...h,children:[e.jsxs("header",{className:"wii-mini-chart-head",children:[e.jsx("strong",{className:"wii-mini-chart-title",children:t}),e.jsx("span",{className:"wii-mini-chart-tooltip","aria-live":"polite",children:v?`${v.label}: ${v.value}${n}`:`${i.length} pts`})]}),i.length===0?e.jsx("div",{className:"wii-mini-chart-empty",children:"No chart data"}):e.jsx("svg",{className:"wii-mini-chart-svg",viewBox:`0 0 ${c} ${u}`,role:"img","aria-label":t,children:s==="bar"?i.map((o,d)=>{const w=Math.max(12,c/i.length-12),r=d*(c/i.length)+6,a=o.value/b*S,p=S-a+6;return e.jsxs("g",{onMouseEnter:()=>E(d),onMouseLeave:()=>E(null),children:[e.jsx("rect",{className:"wii-mini-chart-bar","data-active":g===d?"":void 0,x:r,y:p,width:w,height:Math.max(2,a),rx:3}),e.jsx("text",{x:r+w/2,y:u-4,textAnchor:"middle",className:"wii-mini-chart-axis",children:o.label})]},o.label)}):e.jsxs(e.Fragment,{children:[e.jsx("polyline",{className:"wii-mini-chart-line",fill:"none",points:i.map((o,d)=>{const w=d*(c/Math.max(1,i.length-1)),r=S-o.value/b*S+6;return`${w},${r}`}).join(" ")}),i.map((o,d)=>{const w=d*(c/Math.max(1,i.length-1)),r=S-o.value/b*S+6;return e.jsxs("g",{onMouseEnter:()=>E(d),onMouseLeave:()=>E(null),children:[e.jsx("circle",{cx:w,cy:r,r:4,className:"wii-mini-chart-dot"}),e.jsx("text",{x:w,y:u-4,textAnchor:"middle",className:"wii-mini-chart-axis",children:o.label})]},o.label)})]})})]})}function _t({resources:t,events:i,startHour:s=9,endHour:n=17,onSelectEvent:u,onCreateSlot:l,className:h,...g}){const E=m.useMemo(()=>{const c=[];for(let S=s;S<n;S++)c.push(S);return c},[s,n]),b=c=>i.some(S=>S.id!==c.id&&S.resourceId===c.resourceId&&S.startHour<c.endHour&&c.startHour<S.endHour);return e.jsx("section",{className:z("wii-scheduler",h),"aria-label":"Resource Scheduler",...g,children:e.jsx("div",{className:"wii-scheduler-scroll",children:e.jsxs("div",{className:"wii-scheduler-grid",style:{gridTemplateColumns:`140px repeat(${E.length}, minmax(72px, 1fr))`},children:[e.jsx("div",{className:"wii-scheduler-corner",children:"Resource"}),E.map(c=>e.jsxs("div",{className:"wii-scheduler-hour",children:[String(c).padStart(2,"0"),":00"]},c)),t.map(c=>{const S=i.filter(v=>v.resourceId===c.id);return e.jsxs("div",{className:"wii-scheduler-row",style:{display:"contents"},children:[e.jsxs("div",{className:"wii-scheduler-resource",children:[e.jsx("strong",{children:c.label}),c.role&&e.jsx("span",{className:"wii-scheduler-role",children:c.role})]}),E.map(v=>{const o=S.filter(d=>d.startHour===v);return e.jsx("div",{className:"wii-scheduler-slot",onClick:()=>{o.length===0&&l?.(c.id,v)},children:o.map(d=>e.jsxs("button",{type:"button",className:"wii-scheduler-event","data-tone":d.tone??"primary","data-conflict":b(d)?"":void 0,onClick:w=>{w.stopPropagation(),u?.(d)},children:[d.title," (",d.endHour-d.startHour,"h)"]},d.id))},`${c.id}-${v}`)})]},c.id)})]})})})}const $t=[{id:"bold",label:"B",prefix:"**",suffix:"**"},{id:"italic",label:"I",prefix:"_",suffix:"_"},{id:"heading",label:"H2",prefix:`
## `,suffix:""},{id:"list",label:"List",prefix:`
- `,suffix:""},{id:"quote",label:"Quote",prefix:`
> `,suffix:""},{id:"code",label:"Code",prefix:"`",suffix:"`"}];function Bt({value:t,defaultValue:i="",placeholder:s="Write structured content...",readOnly:n=!1,onChange:u,className:l,...h}){const[g,E]=m.useState(i),[b,c]=m.useState(!1),S=m.useRef(null),v=t??g,o=r=>{t===void 0&&E(r),u?.(r)},d=(r,a="")=>{if(n)return;const p=S.current;if(!p){o(`${v}${r}text${a}`);return}const y=p.selectionStart??v.length,k=p.selectionEnd??v.length,T=v.slice(y,k)||"text",B=`${v.slice(0,y)}${r}${T}${a}${v.slice(k)}`;o(B)},w=v.trim()?v.trim().split(/\s+/).length:0;return e.jsxs("section",{className:z("wii-rich-text",l),"aria-label":"Rich Text Editor",...h,children:[e.jsxs("header",{className:"wii-rich-text-toolbar",role:"toolbar","aria-label":"Formatting",children:[e.jsx("div",{className:"wii-rich-text-actions",children:$t.map(r=>e.jsx("button",{type:"button",className:"wii-rich-text-btn",disabled:n||b,onClick:()=>d(r.prefix,r.suffix),children:r.label},r.id))}),e.jsxs("div",{className:"wii-rich-text-right",children:[e.jsxs("span",{className:"wii-rich-text-count",children:[w," words"]}),e.jsx("button",{type:"button",className:"wii-rich-text-btn","aria-pressed":b,onClick:()=>c(r=>!r),children:b?"Edit":"Preview"})]})]}),b?e.jsx("div",{className:"wii-rich-text-preview",children:e.jsx(pt,{content:v||"_Empty document_"})}):e.jsx(je,{ref:S,className:"wii-rich-text-input","aria-label":"Rich text content",placeholder:s,value:v,readOnly:n,rows:6,onChange:r=>o(r.target.value)})]})}function Mt({items:t,orientation:i="horizontal",onToggleSeries:s,className:n,...u}){return e.jsx("div",{className:z("wii-chart-legend",n),"data-orientation":i,role:"group","aria-label":"Chart Legend",...u,children:t.map(l=>{const h=!!l.hidden;return e.jsxs("button",{type:"button",className:"wii-chart-legend-item","data-hidden":h?"":void 0,"aria-pressed":!h,onClick:()=>s?.(l.id,!h),children:[e.jsx("span",{className:"wii-chart-legend-swatch",style:{backgroundColor:l.color??"var(--wii-primary)"},"aria-hidden":"true"}),e.jsx("span",{className:"wii-chart-legend-label",children:l.label}),l.value!==void 0&&e.jsx("span",{className:"wii-chart-legend-value",children:l.value})]},l.id)})})}function Ft({title:t,rows:i,footer:s,className:n,...u}){return e.jsxs("div",{className:z("wii-chart-tooltip",n),role:"status","aria-live":"polite",...u,children:[t&&e.jsx("div",{className:"wii-chart-tooltip-title",children:t}),e.jsx("ul",{className:"wii-chart-tooltip-list",children:i.map(l=>e.jsxs("li",{className:"wii-chart-tooltip-row",children:[e.jsx("span",{className:"wii-chart-tooltip-dot",style:{backgroundColor:l.color??"var(--wii-primary)"},"aria-hidden":"true"}),e.jsx("span",{className:"wii-chart-tooltip-label",children:l.label}),e.jsx("strong",{className:"wii-chart-tooltip-value",children:l.value})]},l.id))}),s&&e.jsx("div",{className:"wii-chart-tooltip-footer",children:s})]})}const Ie=L(ke,"Badge"),Re=L(Ye,"BulkActions"),U=L(V,"Button"),At=L(It,"Calendar"),Ot=L(yt,"Cascader"),zt=L(Mt,"ChartLegend"),Pt=L(Ft,"ChartTooltip"),Vt=L(de,"Checkbox"),qt=L(Se,"createFilterGroup"),Gt=L(st,"DataGrid"),De=L(et,"DataTable"),Kt=L(Tt,"EditableTable"),Ut=L(Dt,"FileExplorer"),ce=L(rt,"FilePicker"),ue=L(lt,"FilePreview"),Le=L(Ze,"FileTree"),Wt=L(wt,"Heatmap"),Ht=L(te,"Input"),Jt=L(vt,"JSONEditor"),_e=L(nt,"LogViewer"),Qt=L(Lt,"MiniChart"),Yt=L(bt,"QueryBuilder"),Zt=L(Bt,"RichTextEditor"),Xt=L(_t,"Scheduler"),ei=L(jt,"SchemaForm"),ti=L(Ne,"Sparkline"),$e=L(ot,"Timeline"),Be=L(at,"TransferList"),me=L(Xe,"Tree"),ii=L(kt,"TreeGrid"),si=L(xt,"Trend"),Me=L(ht,"VirtualList"),Q=t=>new Promise(i=>{setTimeout(i,t)});function ge(t){return t<1024?`${t} B`:t<1024*1024?`${(t/1024).toFixed(1)} KB`:`${(t/(1024*1024)).toFixed(2)} MB`}function Fe(t,i){const s=document.createElement("a");s.href=i,s.download=t,s.click()}function ai(t,i){const s=URL.createObjectURL(new Blob([i],{type:"text/plain;charset=utf-8"}));Fe(t,s),setTimeout(()=>URL.revokeObjectURL(s),0)}const li=[{id:"doc-01",title:"发布流程升级说明",owner:"周岚",status:"待审核",updated:"2026-12-29 09:40"},{id:"doc-02",title:"结算对账字段口径",owner:"陈屿",status:"已通过",updated:"2026-12-28 17:12"},{id:"doc-03",title:"移动端表格适配记录",owner:"林溪",status:"待审核",updated:"2026-12-28 11:05"},{id:"doc-04",title:"权限中心接入指南",owner:"周岚",status:"已通过",updated:"2026-12-27 15:48"},{id:"doc-05",title:"导出任务失败排查",owner:"许禾",status:"已撤回",updated:"2026-12-27 10:22"},{id:"doc-06",title:"灰度发布检查清单",owner:"林溪",status:"待审核",updated:"2026-12-26 16:30"}],ri={待审核:"warning",已通过:"success",已撤回:"neutral"},le=[{id:"title",header:"文档标题",width:200,sortable:!0,sortValue:t=>t.title,cell:t=>t.title},{id:"owner",header:"负责人",width:100,cell:t=>t.owner},{id:"status",header:"状态",width:100,cell:t=>e.jsx(Ie,{tone:ri[t.status],children:t.status})},{id:"updated",header:"更新时间",width:150,sortable:!0,sortValue:t=>t.updated,cell:t=>t.updated.slice(5)}];function ni({simple:t=!1,mixed:i=!1,aligned:s=!1}){const[n,u]=m.useState("");return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},children:[e.jsx(Ht,{type:"search","aria-label":"筛选文档",placeholder:"按标题或负责人筛选",value:n,onChange:l=>u(l.target.value),style:{maxWidth:240}}),n&&e.jsx(U,{size:"sm",variant:"ghost",onClick:()=>u(""),children:"清空筛选"})]}),e.jsx(De,{rows:li,columns:s?le.map(l=>({...l,align:l.id==="status"?"center":l.id==="title"?"start":"end",headerAlign:l.id==="title"||l.id==="updated"?"center":void 0,resizable:l.id==="title"})):i?le.map((l,h)=>({...l,resizable:h===0,pinned:h===0||h===1?"left":void 0})):le,getRowKey:l=>l.id,pageSize:3,selectable:!t&&!i&&!s,pagination:!t&&!i&&!s,resizable:!t&&!i&&!s,filterQuery:n,filterPredicate:(l,h)=>l.title.includes(h)||l.owner.includes(h),emptyText:"没有匹配的文档",ariaLabel:"发布文档列表"})]})}const be=[{id:"inc-101",title:"支付回调重试堆积",level:"高",owner:"陈屿",status:"处理中"},{id:"inc-102",title:"报表导出偶发超时",level:"中",owner:"林溪",status:"待处理"},{id:"inc-103",title:"消息推送延迟升高",level:"高",owner:"周岚",status:"待处理"},{id:"inc-104",title:"移动端登录态失效",level:"中",owner:"许禾",status:"处理中"},{id:"inc-105",title:"搜索索引更新滞后",level:"低",owner:"林溪",status:"待处理"}],oi={高:"danger",中:"warning",低:"neutral"},di=[{id:"title",header:"事项",width:200,sortable:!0,sortValue:t=>t.title,cell:t=>t.title},{id:"level",header:"级别",width:92,cell:t=>e.jsx(Ie,{tone:oi[t.level],children:t.level})},{id:"owner",header:"负责人",width:110,cell:t=>t.owner},{id:"status",header:"状态",width:110,cell:t=>t.status}];function ci(){const[t,i]=m.useState(be),[s,n]=m.useState({scope:"page",selectedKeys:["inc-101","inc-103"]}),[u,l]=m.useState(""),h=new Set(s.selectedKeys),g=t.filter(c=>h.has(c.id)).map(c=>c.id),E=()=>{if(g.length===0)return;const c=new Set(g);i(S=>S.filter(v=>!c.has(v.id))),n({scope:"page",selectedKeys:[]}),l(`已关闭 ${c.size} 条事项`)},b=()=>{i(be),n({scope:"page",selectedKeys:["inc-101","inc-103"]}),l("已恢复示例事项")};return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(De,{rows:t,columns:di,getRowKey:c=>c.id,selection:s,onSelectionChange:n,pageSize:5,emptyText:"没有待处理事项",ariaLabel:"待处理事项"}),e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},children:[e.jsxs(U,{size:"sm",variant:"danger",disabled:g.length===0,onClick:E,children:["关闭所选（",g.length,"）"]}),t.length===0&&e.jsx(U,{size:"sm",variant:"outline",onClick:b,children:"恢复示例数据"}),u&&e.jsx("span",{role:"status",children:u})]})]})}const ui=`import { useState } from 'react'
import { Badge, Button, DataTable, Input, type DataTableColumn } from '@weimin96/wiui'

type DocRow = {
  id: string
  title: string
  owner: string
  status: '待审核' | '已通过' | '已撤回'
  updated: string
}

const rows: DocRow[] = [
  { id: 'doc-01', title: '发布流程升级说明', owner: '周岚', status: '待审核', updated: '2026-12-29 09:40' },
  { id: 'doc-02', title: '结算对账字段口径', owner: '陈屿', status: '已通过', updated: '2026-12-28 17:12' },
  { id: 'doc-03', title: '移动端表格适配记录', owner: '林溪', status: '待审核', updated: '2026-12-28 11:05' },
  { id: 'doc-04', title: '权限中心接入指南', owner: '周岚', status: '已通过', updated: '2026-12-27 15:48' },
]

const columns: DataTableColumn<DocRow>[] = [
  { id: 'title', header: '文档标题', width: 200, sortable: true, sortValue: row => row.title, cell: row => row.title },
  { id: 'owner', header: '负责人', width: 100, cell: row => row.owner },
  {
    id: 'status',
    header: '状态',
    width: 100,
    cell: row => (
      <Badge tone={row.status === '待审核' ? 'warning' : row.status === '已通过' ? 'success' : 'neutral'}>
        {row.status}
      </Badge>
    ),
  },
  { id: 'updated', header: '更新时间', width: 150, sortable: true, sortValue: row => row.updated, cell: row => row.updated.slice(5) },
]

export default function Example() {
  const [query, setQuery] = useState('')

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Input
          type="search"
          aria-label="筛选文档"
          placeholder="按标题或负责人筛选"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {query && (
          <Button size="sm" variant="ghost" onClick={() => setQuery('')}>
            清空筛选
          </Button>
        )}
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={row => row.id}
        pageSize={3}
        filterQuery={query}
        filterPredicate={(row, keyword) => row.title.includes(keyword) || row.owner.includes(keyword)}
        emptyText="没有匹配的文档"
      />
    </div>
  )
}
`,mi=`import { useState } from 'react'
import { Badge, Button, DataTable, type DataTableColumn, type SelectionState } from '@weimin96/wiui'

type IncidentRow = {
  id: string
  title: string
  level: '高' | '中' | '低'
  owner: string
  status: '待处理' | '处理中'
}

const initialRows: IncidentRow[] = [
  { id: 'inc-101', title: '支付回调重试堆积', level: '高', owner: '陈屿', status: '处理中' },
  { id: 'inc-102', title: '报表导出偶发超时', level: '中', owner: '林溪', status: '待处理' },
  { id: 'inc-103', title: '消息推送延迟升高', level: '高', owner: '周岚', status: '待处理' },
  { id: 'inc-104', title: '移动端登录态失效', level: '中', owner: '许禾', status: '处理中' },
]

const columns: DataTableColumn<IncidentRow>[] = [
  { id: 'title', header: '事项', sortable: true, sortValue: row => row.title, cell: row => row.title },
  {
    id: 'level',
    header: '级别',
    width: 92,
    cell: row => (
      <Badge tone={row.level === '高' ? 'danger' : row.level === '中' ? 'warning' : 'neutral'}>{row.level}</Badge>
    ),
  },
  { id: 'owner', header: '负责人', width: 110, cell: row => row.owner },
  { id: 'status', header: '状态', width: 110, cell: row => row.status },
]

export default function Example() {
  const [rows, setRows] = useState(initialRows)
  const [selection, setSelection] = useState<SelectionState>({
    scope: 'page',
    selectedKeys: ['inc-101', 'inc-103'],
  })
  const selectedSet = new Set(selection.selectedKeys)
  const selectedCount = rows.filter(row => selectedSet.has(row.id)).length

  const closeSelected = () => {
    setRows(prev => prev.filter(row => !selectedSet.has(row.id)))
    setSelection({ scope: 'page', selectedKeys: [] })
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={row => row.id}
        selection={selection}
        onSelectionChange={setSelection}
        emptyText="没有待处理事项"
      />
      <Button size="sm" variant="danger" disabled={selectedCount === 0} onClick={closeSelected}>
        关闭所选（{selectedCount}）
      </Button>
    </div>
  )
}
`,pi=[{id:"docs",label:"文档",kind:"folder",children:[{id:"docs-spec",label:"规范",kind:"folder",children:[{id:"spec-table",label:"数据表格.md",kind:"file"},{id:"spec-form",label:"表单校验.md",kind:"file"}]},{id:"docs-changelog",label:"更新记录.md",kind:"file"}]},{id:"src",label:"源码",kind:"folder",children:[{id:"src-table",label:"data-table.tsx",kind:"file"},{id:"src-tree",label:"tree.tsx",kind:"file"}]},{id:"readme",label:"README.md",kind:"file"}],hi={docs:"文档","docs-spec":"文档 / 规范","spec-table":"文档 / 规范 / 数据表格.md","spec-form":"文档 / 规范 / 表单校验.md","docs-changelog":"文档 / 更新记录.md",src:"源码","src-table":"源码 / data-table.tsx","src-tree":"源码 / tree.tsx",readme:"README.md"};function fi(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(me,{nodes:pi,selectedId:t?.id,onSelect:s=>i(s),height:220,ariaLabel:"项目文档"}),e.jsxs("p",{role:"status",style:{margin:0},children:["当前节点：",t?hi[t.id]??t.label:"未选择"]})]})}const gi=[{id:"svc-order",label:"order-service",kind:"folder",hasChildren:!0},{id:"svc-billing",label:"billing-service",kind:"folder",hasChildren:!0},{id:"svc-notify",label:"notify-service",kind:"folder",hasChildren:!0}],Ae={"svc-order":[{id:"order-api",label:"order-api.yaml",kind:"file"},{id:"order-worker",label:"order-worker.yaml",kind:"file"}],"svc-billing":[{id:"billing-api",label:"billing-api.yaml",kind:"file"},{id:"billing-cron",label:"billing-cron.yaml",kind:"file"}],"svc-notify":[{id:"notify-push",label:"push-provider.yaml",kind:"file"},{id:"notify-sms",label:"sms-provider.yaml",kind:"file"}]},bi=Object.values(Ae).flat();function xi(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(me,{nodes:gi,selectedId:t?.id,onSelect:s=>i(s),searchable:!0,height:220,ariaLabel:"服务配置目录",onLoadChildren:async s=>(await Q(180),Ae[s]??[]),onSearch:async s=>{await Q(140);const n=s.trim().toLowerCase();return bi.filter(u=>u.label.toLowerCase().includes(n))}}),e.jsxs("p",{role:"status",style:{margin:0},children:["当前文件：",t?t.label:"未选择"]})]})}const wi=[{id:"grp-order",label:"订单",kind:"folder",children:[{id:"perm-order-read",label:"查看订单",kind:"file"},{id:"perm-order-refund",label:"发起退款",kind:"file"},{id:"perm-order-export",label:"导出订单",kind:"file"}]},{id:"grp-member",label:"会员",kind:"folder",children:[{id:"perm-member-read",label:"查看会员",kind:"file"},{id:"perm-member-level",label:"调整等级",kind:"file"}]}],Oe={"perm-order-read":"查看订单","perm-order-refund":"发起退款","perm-order-export":"导出订单","perm-member-read":"查看会员","perm-member-level":"调整等级"},yi=Object.keys(Oe);function ze(t,i){return t.map(s=>({...s,label:s.kind==="file"?`${i.has(s.id)?"☑":"☐"} ${s.label}`:s.label,children:s.children?ze(s.children,i):void 0}))}function vi(){const[t,i]=m.useState(()=>new Set(["perm-order-read","perm-member-read"])),[s,n]=m.useState("perm-order-read"),u=ze(wi,t),l=yi.filter(g=>t.has(g)),h=g=>{n(g.id),g.kind==="file"&&i(E=>{const b=new Set(E);return b.has(g.id)?b.delete(g.id):b.add(g.id),b})};return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(me,{nodes:u,selectedId:s,onSelect:h,height:220,ariaLabel:"角色权限"}),e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},children:[e.jsxs("span",{role:"status",children:["已选 ",l.length," 项：",l.length>0?l.map(g=>Oe[g]??g).join("、"):"无"]}),l.length>0&&e.jsx(U,{size:"xs",variant:"ghost",onClick:()=>i(new Set),children:"清空"})]})]})}const ji=`import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'docs',
    label: '文档',
    kind: 'folder',
    children: [
      { id: 'spec-table', label: '数据表格.md', kind: 'file' },
      { id: 'spec-form', label: '表单校验.md', kind: 'file' },
    ],
  },
  { id: 'readme', label: 'README.md', kind: 'file' },
]

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={nodes} selectedId={selected?.id} onSelect={setSelected} height={200} />
      <p role="status" style={{ margin: 0 }}>
        当前节点：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`,Si=`import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const roots: TreeNode[] = [
  { id: 'svc-order', label: 'order-service', kind: 'folder', hasChildren: true },
  { id: 'svc-billing', label: 'billing-service', kind: 'folder', hasChildren: true },
]

const children: Record<string, TreeNode[]> = {
  'svc-order': [
    { id: 'order-api', label: 'order-api.yaml', kind: 'file' },
    { id: 'order-worker', label: 'order-worker.yaml', kind: 'file' },
  ],
  'svc-billing': [
    { id: 'billing-api', label: 'billing-api.yaml', kind: 'file' },
    { id: 'billing-cron', label: 'billing-cron.yaml', kind: 'file' },
  ],
}

const allFiles = Object.values(children).flat()

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree
        nodes={roots}
        selectedId={selected?.id}
        onSelect={setSelected}
        searchable
        height={220}
        onLoadChildren={async id => {
          await new Promise(resolve => setTimeout(resolve, 180))
          return children[id] ?? []
        }}
        onSearch={async query => {
          await new Promise(resolve => setTimeout(resolve, 140))
          const keyword = query.trim().toLowerCase()
          return allFiles.filter(node => node.label.toLowerCase().includes(keyword))
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`,ki=`import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'grp-order',
    label: '订单',
    kind: 'folder',
    children: [
      { id: 'perm-order-read', label: '查看订单', kind: 'file' },
      { id: 'perm-order-refund', label: '发起退款', kind: 'file' },
    ],
  },
  {
    id: 'grp-member',
    label: '会员',
    kind: 'folder',
    children: [{ id: 'perm-member-read', label: '查看会员', kind: 'file' }],
  },
]

const labels: Record<string, string> = {
  'perm-order-read': '查看订单',
  'perm-order-refund': '发起退款',
  'perm-member-read': '查看会员',
}

function markNodes(list: TreeNode[], selected: ReadonlySet<string>): TreeNode[] {
  return list.map(node => ({
    ...node,
    label: node.kind === 'file' ? (selected.has(node.id) ? '☑ ' : '☐ ') + node.label : node.label,
    children: node.children ? markNodes(node.children, selected) : undefined,
  }))
}

export default function Example() {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['perm-order-read']))
  const [activeId, setActiveId] = useState('perm-order-read')

  const handleSelect = (node: TreeNode) => {
    setActiveId(node.id)
    if (node.kind !== 'file') return
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(node.id)) next.delete(node.id)
      else next.add(node.id)
      return next
    })
  }

  const names = Array.from(selected).map(id => labels[id] ?? id)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={markNodes(nodes, selected)} selectedId={activeId} onSelect={handleSelect} height={220} />
      <p role="status" style={{ margin: 0 }}>
        已选 {selected.size} 项：{names.length > 0 ? names.join('、') : '无'}
      </p>
    </div>
  )
}
`,Ti=[{id:"note-01",title:"发布单 #1042 已进入灰度",time:"09:12"},{id:"note-02",title:"结算任务重试队列已清空",time:"09:26"},{id:"note-03",title:"库存服务扩容到 6 个实例",time:"09:41"},{id:"note-04",title:"搜索索引重建完成",time:"10:03"},{id:"note-05",title:"权限中心配置已刷新",time:"10:18"},{id:"note-06",title:"消息通道切换到备用线路",time:"10:35"}];function Ni(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Me,{items:Ti,getItemKey:s=>s.id,itemHeight:36,height:216,ariaLabel:"最近通知",onSelect:s=>i(s),renderItem:s=>e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",height:"100%",padding:"0 12px"},children:[e.jsx("span",{children:s.title}),e.jsx("span",{style:{color:"var(--wii-muted)"},children:s.time})]})}),e.jsxs("p",{role:"status",style:{margin:0},children:["当前项：",t?`${t.title} ${t.time}`:"未选择"]})]})}const xe=Array.from({length:2e3},(t,i)=>({id:`audit-${i+1}`,code:`AUD-${String(i+1).padStart(4,"0")}`,title:`操作审计记录 ${i+1}`}));function Ei(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Me,{items:xe,getItemKey:s=>s.id,itemHeight:32,height:224,overscan:4,ariaLabel:"操作审计记录",onSelect:s=>i(s),renderItem:(s,n)=>e.jsxs("div",{style:{display:"flex",gap:12,alignItems:"center",height:"100%",padding:"0 12px"},children:[e.jsx("span",{style:{color:"var(--wii-muted)",fontSize:12},children:String(n.index+1).padStart(4,"0")}),e.jsx("span",{children:s.code}),e.jsx("span",{children:s.title})]})}),e.jsxs("p",{role:"status",style:{margin:0},children:["共 ",xe.length," 条 · 当前：",t?`${t.code} ${t.title}`:"未选择"]})]})}const Ci=`import { useState } from 'react'
import { VirtualList } from '@weimin96/wiui'

type NoticeRow = { id: string; title: string; time: string }

const items: NoticeRow[] = [
  { id: 'note-01', title: '发布单 #1042 已进入灰度', time: '09:12' },
  { id: 'note-02', title: '结算任务重试队列已清空', time: '09:26' },
  { id: 'note-03', title: '库存服务扩容到 6 个实例', time: '09:41' },
  { id: 'note-04', title: '搜索索引重建完成', time: '10:03' },
]

export default function Example() {
  const [selected, setSelected] = useState<NoticeRow | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={items}
        getItemKey={item => item.id}
        itemHeight={36}
        height={144}
        onSelect={item => setSelected(item)}
        renderItem={item => (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span>{item.title}</span>
            <span style={{ color: 'var(--wii-muted)' }}>{item.time}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        当前项：{selected ? selected.title : '未选择'}
      </p>
    </div>
  )
}
`,Ii=`import { useState } from 'react'
import { VirtualList } from '@weimin96/wiui'

type AuditRow = { id: string; code: string; title: string }

const rows: AuditRow[] = Array.from({ length: 2000 }, (_, index) => ({
  id: 'audit-' + (index + 1),
  code: 'AUD-' + String(index + 1).padStart(4, '0'),
  title: '操作审计记录 ' + (index + 1),
}))

export default function Example() {
  const [selected, setSelected] = useState<AuditRow | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={rows}
        getItemKey={item => item.id}
        itemHeight={32}
        height={224}
        onSelect={item => setSelected(item)}
        renderItem={(item, meta) => (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span>{item.code}</span>
            <span>{item.title}</span>
            <span>{meta.index + 1}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        共 {rows.length} 条 · 当前：{selected ? selected.code : '未选择'}
      </p>
    </div>
  )
}
`,Ri=[{id:"tl-1",title:"提交发布申请",time:"14:02",description:"变更单 CR-2841，影响范围：结算页与导出任务。",tone:"primary"},{id:"tl-2",title:"构建通过",time:"14:09",description:"单元测试 148 项通过，产物版本 2026.12.29-3。",tone:"success"},{id:"tl-3",title:"灰度发布至 10%",time:"14:21",description:"观察 15 分钟，错误率保持在 0.02%。",tone:"neutral"},{id:"tl-4",title:"全量发布完成",time:"14:52",description:"全部实例已切换到新版本。",tone:"success"}],Di=[{id:"al-1",title:"构建成功",time:"02:10",description:"镜像 ci-4821 推送完成。",tone:"success"},{id:"al-2",title:"灰度实例响应变慢",time:"02:24",description:"P95 延迟升至 1.8s，触发告警阈值。",tone:"warning"},{id:"al-3",title:"自动回滚失败",time:"02:27",description:"旧版本镜像校验不通过，已停止自动流程。",tone:"danger"},{id:"al-4",title:"人工回滚完成",time:"02:46",description:"流量切回上一稳定版本，延迟恢复至 210ms。",tone:"success"}];function Li(){return e.jsx($e,{items:Ri,"aria-label":"发布流程"})}function _i(){return e.jsx($e,{items:Di,"aria-label":"故障处理流程"})}const $i=`import { Timeline, type TimelineItem } from '@weimin96/wiui'

const items: TimelineItem[] = [
  { id: 'submit', title: '提交发布申请', time: '14:02', description: '变更单 CR-2841，影响结算页与导出任务。', tone: 'primary' },
  { id: 'build', title: '构建通过', time: '14:09', description: '单元测试 148 项通过。', tone: 'success' },
  { id: 'gray', title: '灰度发布至 10%', time: '14:21', description: '观察 15 分钟，错误率 0.02%。', tone: 'neutral' },
  { id: 'full', title: '全量发布完成', time: '14:52', description: '全部实例已切换到新版本。', tone: 'success' },
]

export default function Example() {
  return <Timeline items={items} aria-label="发布流程" />
}
`,Bi=`import { Timeline, type TimelineItem } from '@weimin96/wiui'

const items: TimelineItem[] = [
  { id: 'build', title: '构建成功', time: '02:10', description: '镜像 ci-4821 推送完成。', tone: 'success' },
  { id: 'slow', title: '灰度实例响应变慢', time: '02:24', description: 'P95 延迟升至 1.8s，触发告警阈值。', tone: 'warning' },
  { id: 'rollback-fail', title: '自动回滚失败', time: '02:27', description: '旧版本镜像校验不通过，已停止自动流程。', tone: 'danger' },
  { id: 'manual', title: '人工回滚完成', time: '02:46', description: '流量切回上一稳定版本，延迟恢复至 210ms。', tone: 'success' },
]

export default function Example() {
  return <Timeline items={items} aria-label="故障处理流程" />
}
`,Mi=[{id:"log-01",timestamp:"10:02:11",level:"info",source:"gateway",message:"服务启动完成，监听端口 8080"},{id:"log-02",timestamp:"10:02:14",level:"debug",source:"router",message:"加载路由表 42 条"},{id:"log-03",timestamp:"10:03:02",level:"info",source:"order",message:"创建订单 ORD-20481"},{id:"log-04",timestamp:"10:03:19",level:"info",source:"billing",message:"账单 B-7781 支付成功"},{id:"log-05",timestamp:"10:04:07",level:"warn",source:"inventory",message:"库存缓存未命中，回源查询耗时 380ms"},{id:"log-06",timestamp:"10:04:31",level:"info",source:"notify",message:"发送短信通知成功"}],Fi=[{id:"log-11",timestamp:"02:24:03",level:"warn",source:"gateway",message:"上游响应时间超过阈值：1850ms"},{id:"log-12",timestamp:"02:24:08",level:"error",source:"gateway",message:"转发失败：connection reset by peer"},{id:"log-13",timestamp:"02:24:12",level:"error",source:"order",message:"读取超时，重试第 2 次"},{id:"log-14",timestamp:"02:24:40",level:"warn",source:"deploy",message:"回滚任务排队中，等待实例释放"},{id:"log-15",timestamp:"02:25:02",level:"error",source:"deploy",message:"回滚镜像校验失败：digest mismatch"},{id:"log-16",timestamp:"02:27:15",level:"info",source:"deploy",message:"切换至手动回滚流程"},{id:"log-17",timestamp:"02:46:20",level:"info",source:"gateway",message:"流量恢复，错误率回落至 0.01%"}];function Ai(){return e.jsx(_e,{entries:Mi,height:220})}function Oi(){return e.jsx(_e,{entries:Fi,height:220})}const zi=`import { LogViewer, type LogEntry } from '@weimin96/wiui'

const entries: LogEntry[] = [
  { id: '1', timestamp: '10:02:11', level: 'info', source: 'gateway', message: '服务启动完成，监听端口 8080' },
  { id: '2', timestamp: '10:02:14', level: 'debug', source: 'router', message: '加载路由表 42 条' },
  { id: '3', timestamp: '10:04:07', level: 'warn', source: 'inventory', message: '库存缓存未命中，回源耗时 380ms' },
  { id: '4', timestamp: '10:04:31', level: 'info', source: 'notify', message: '发送短信通知成功' },
]

export default function Example() {
  return <LogViewer entries={entries} height={200} />
}
`,Pi=`import { LogViewer, type LogEntry } from '@weimin96/wiui'

const entries: LogEntry[] = [
  { id: '1', timestamp: '02:24:03', level: 'warn', source: 'gateway', message: '上游响应时间超过阈值：1850ms' },
  { id: '2', timestamp: '02:24:08', level: 'error', source: 'gateway', message: '转发失败：connection reset by peer' },
  { id: '3', timestamp: '02:25:02', level: 'error', source: 'deploy', message: '回滚镜像校验失败：digest mismatch' },
  { id: '4', timestamp: '02:46:20', level: 'info', source: 'gateway', message: '流量恢复，错误率回落至 0.01%' },
]

export default function Example() {
  return <LogViewer entries={entries} height={220} />
}
`,Vi=[{id:"repo-docs",label:"docs",kind:"folder",children:[{id:"file-readme",label:"README.md",kind:"file"},{id:"file-guide",label:"接入指南.md",kind:"file"}]},{id:"repo-src",label:"src",kind:"folder",children:[{id:"file-app",label:"App.tsx",kind:"file"},{id:"file-config",label:"config.ts",kind:"file"},{id:"file-api",label:"api.ts",kind:"file"}]},{id:"file-pkg",label:"package.json",kind:"file"}],qi={"repo-docs":"docs","file-readme":"docs / README.md","file-guide":"docs / 接入指南.md","repo-src":"src","file-app":"src / App.tsx","file-config":"src / config.ts","file-api":"src / api.ts","file-pkg":"package.json"};function Gi(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Le,{nodes:Vi,selectedId:t?.id,onSelect:s=>i(s),height:240}),e.jsxs("p",{role:"status",style:{margin:0},children:["当前文件：",t?qi[t.id]??t.label:"未选择"]})]})}const Ki=[{id:"pkg-1229",label:"2026-12-29 发布包",kind:"folder",hasChildren:!0},{id:"pkg-1228",label:"2026-12-28 发布包",kind:"folder",hasChildren:!0}],Ui={"pkg-1229":[{id:"pkg-1229-web",label:"web-dist.zip",kind:"file"},{id:"pkg-1229-notes",label:"发布说明.md",kind:"file"}],"pkg-1228":[{id:"pkg-1228-web",label:"web-dist.zip",kind:"file"},{id:"pkg-1228-notes",label:"发布说明.md",kind:"file"}]};function Wi(){const[t,i]=m.useState(null);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Le,{nodes:Ki,selectedId:t?.id,onSelect:s=>i(s),height:220,onLoadChildren:async s=>(await Q(180),Ui[s]??[])}),e.jsxs("p",{role:"status",style:{margin:0},children:["当前文件：",t?t.label:"未选择"]})]})}const Hi=`import { useState } from 'react'
import { FileTree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    kind: 'folder',
    children: [
      { id: 'app', label: 'App.tsx', kind: 'file' },
      { id: 'api', label: 'api.ts', kind: 'file' },
    ],
  },
  { id: 'pkg', label: 'package.json', kind: 'file' },
]

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree nodes={nodes} selectedId={selected?.id} onSelect={setSelected} height={200} />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`,Ji=`import { useState } from 'react'
import { FileTree, type TreeNode } from '@weimin96/wiui'

const roots: TreeNode[] = [
  { id: 'pkg-1229', label: '2026-12-29 发布包', kind: 'folder', hasChildren: true },
  { id: 'pkg-1228', label: '2026-12-28 发布包', kind: 'folder', hasChildren: true },
]

const files: Record<string, TreeNode[]> = {
  'pkg-1229': [
    { id: 'pkg-1229-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1229-notes', label: '发布说明.md', kind: 'file' },
  ],
  'pkg-1228': [
    { id: 'pkg-1228-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1228-notes', label: '发布说明.md', kind: 'file' },
  ],
}

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree
        nodes={roots}
        selectedId={selected?.id}
        onSelect={setSelected}
        height={200}
        onLoadChildren={async id => {
          await new Promise(resolve => setTimeout(resolve, 180))
          return files[id] ?? []
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`;function Qi(){const[t,i]=m.useState(null),[s,n]=m.useState(""),u=m.useRef(0),l=h=>{const g=h[0];if(!g)return;const E=++u.current;n(""),g.text().then(b=>{E===u.current&&i({name:g.name,mimeType:g.type||"text/plain",sizeBytes:g.size,previewText:b.slice(0,1200)})}).catch(()=>{E===u.current&&n("无法读取该文件，请选择文本文件")})};return e.jsxs("div",{style:{display:"grid",gap:10},children:[e.jsx(ce,{accept:".txt,.md,.json,text/plain",label:"选择说明文档",onFilesSelected:l}),s&&e.jsx("p",{role:"alert",style:{margin:0},children:s}),t&&e.jsx(ue,{name:t.name,mimeType:t.mimeType,sizeBytes:t.sizeBytes,previewText:t.previewText})]})}function Yi(){const[t,i]=m.useState([]),s=t.reduce((n,u)=>n+u.size,0);return e.jsxs("div",{style:{display:"grid",gap:10},children:[e.jsx(ce,{multiple:!0,accept:".md,.pdf,.png,.zip",label:"选择交付文件",onFilesSelected:n=>{i(n.map((u,l)=>({key:u.name+"-"+u.lastModified+"-"+l,name:u.name,type:u.type||"未知类型",size:u.size})))}}),t.length>0&&e.jsxs("div",{style:{display:"grid",gap:4},children:[e.jsxs("p",{role:"status",style:{margin:0},children:["本次选择 ",t.length," 个文件，共 ",ge(s)]}),e.jsx("ul",{style:{margin:0,paddingInlineStart:18},children:t.map(n=>e.jsxs("li",{children:[n.name," · ",ge(n.size)," · ",n.type]},n.key))})]})]})}function Zi(){return e.jsxs("div",{style:{display:"grid",gap:6},children:[e.jsx(ce,{accept:".csv",label:"选择 CSV 文件",disabled:!0,onFilesSelected:()=>{}}),e.jsx("p",{role:"status",style:{margin:0},children:"当前账号没有上传权限"})]})}const Xi=`import { useRef, useState } from 'react'
import { FilePicker, FilePreview } from '@weimin96/wiui'

type Picked = { name: string; mimeType: string; sizeBytes: number; previewText: string }

export default function Example() {
  const [picked, setPicked] = useState<Picked | null>(null)
  const [error, setError] = useState('')
  const requestSeq = useRef(0)

  const handleFiles = (files: File[]) => {
    const file = files[0]
    if (!file) return
    const seq = ++requestSeq.current
    setError('')
    void file.text()
      .then(text => {
        if (seq !== requestSeq.current) return
        setPicked({
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          previewText: text.slice(0, 1200),
        })
      })
      .catch(() => {
        if (seq !== requestSeq.current) return
        setError('无法读取该文件，请选择文本文件')
      })
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker accept=".txt,.md,.json,text/plain" label="选择说明文档" onFilesSelected={handleFiles} />
      {error && <p role="alert" style={{ margin: 0 }}>{error}</p>}
      {picked && (
        <FilePreview
          name={picked.name}
          mimeType={picked.mimeType}
          sizeBytes={picked.sizeBytes}
          previewText={picked.previewText}
        />
      )}
    </div>
  )
}
`,es=`import { useState } from 'react'
import { FilePicker } from '@weimin96/wiui'

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  return (bytes / 1024).toFixed(1) + ' KB'
}

export default function Example() {
  const [files, setFiles] = useState<File[]>([])

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker multiple accept=".md,.pdf,.png,.zip" label="选择交付文件" onFilesSelected={setFiles} />
      {files.length > 0 && (
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          {files.map((file, index) => (
            <li key={file.name + '-' + index}>
              {file.name} · {formatSize(file.size)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
`,ts=`import { FilePicker } from '@weimin96/wiui'

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <FilePicker accept=".csv" label="选择 CSV 文件" disabled onFilesSelected={() => undefined} />
      <p role="status" style={{ margin: 0 }}>
        当前账号没有上传权限
      </p>
    </div>
  )
}
`,re=["# deploy.yaml","service: checkout-api","replicas: 4","rollout:","  strategy: canary","  steps: [10, 50, 100]","  pauseSeconds: 60"].join(`
`);function is(){const[t,i]=m.useState("idle");return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(ue,{name:"deploy.yaml",mimeType:"text/yaml",sizeBytes:1284,previewText:re,actions:e.jsxs(e.Fragment,{children:[e.jsx(U,{size:"sm",variant:"outline",onClick:()=>{navigator.clipboard.writeText(re).then(()=>i("copied")).catch(()=>i("failed"))},children:"复制内容"}),e.jsx(U,{size:"sm",variant:"ghost",onClick:()=>ai("deploy.yaml",re),children:"下载"})]})}),t==="copied"&&e.jsx("p",{role:"status",style:{margin:0},children:"已复制到剪贴板"}),t==="failed"&&e.jsx("p",{role:"alert",style:{margin:0},children:"浏览器未允许写入剪贴板，请使用下载"})]})}const Pe=['<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">','  <rect width="480" height="240" fill="#f1f5f9"/>','  <rect x="32" y="40" width="128" height="72" rx="10" fill="#0f766e"/>','  <rect x="176" y="40" width="128" height="72" rx="10" fill="#14b8a6"/>','  <rect x="320" y="40" width="128" height="72" rx="10" fill="#99f6e4"/>','  <rect x="32" y="148" width="416" height="14" rx="7" fill="#cbd5e1"/>','  <rect x="32" y="178" width="288" height="14" rx="7" fill="#e2e8f0"/>','  <text x="32" y="132" font-family="system-ui, sans-serif" font-size="14" fill="#334155">Queue depth by shard</text>',"</svg>"].join(`
`),we=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(Pe)}`;function ss(){return e.jsx(ue,{name:"shard-queue.svg",mimeType:"image/svg+xml",sizeBytes:Pe.length,imageUrl:we,actions:e.jsx(U,{size:"sm",variant:"outline",onClick:()=>Fe("shard-queue.svg",we),children:"下载原图"})})}const as=`import { useState } from 'react'
import { Button, FilePreview } from '@weimin96/wiui'

const content = ['# deploy.yaml', 'service: checkout-api', 'replicas: 4', 'rollout:', '  strategy: canary'].join('\\n')

export default function Example() {
  const [copied, setCopied] = useState(false)

  const download = () => {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'deploy.yaml'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FilePreview
        name="deploy.yaml"
        mimeType="text/yaml"
        sizeBytes={1284}
        previewText={content}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(content).then(() => setCopied(true))
              }}
            >
              复制内容
            </Button>
            <Button size="sm" variant="ghost" onClick={download}>
              下载
            </Button>
          </>
        }
      />
      {copied && <p role="status" style={{ margin: 0 }}>已复制到剪贴板</p>}
    </div>
  )
}
`,ls=`import { Button, FilePreview } from '@weimin96/wiui'

const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">',
  '  <rect width="480" height="240" fill="#f1f5f9"/>',
  '  <rect x="32" y="40" width="128" height="72" rx="10" fill="#0f766e"/>',
  '  <rect x="176" y="40" width="128" height="72" rx="10" fill="#14b8a6"/>',
  '  <rect x="320" y="40" width="128" height="72" rx="10" fill="#99f6e4"/>',
  '</svg>',
].join('\\n')

const imageUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

export default function Example() {
  return (
    <FilePreview
      name="shard-queue.svg"
      mimeType="image/svg+xml"
      sizeBytes={svg.length}
      imageUrl={imageUrl}
      actions={
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const link = document.createElement('a')
            link.href = imageUrl
            link.download = 'shard-queue.svg'
            link.click()
          }}
        >
          下载原图
        </Button>
      }
    />
  )
}
`,ye=[{id:"inbox",label:"站内信"},{id:"email",label:"邮件通知"},{id:"sms",label:"短信通知"},{id:"webhook",label:"Webhook 回调"},{id:"digest",label:"每日摘要"}];function rs(){const[t,i]=m.useState(["inbox"]);return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Be,{items:ye,targetIds:t,onTargetIdsChange:i,sourceTitle:"可选渠道",targetTitle:"已选渠道"}),e.jsxs("p",{role:"status",style:{margin:0},children:["已启用 ",t.length," 项：",t.length>0?t.map(s=>ye.find(n=>n.id===s)?.label??s).join("、"):"无"]})]})}const ve=[{id:"orders",label:"订单库"},{id:"refunds",label:"退款单"},{id:"coupons",label:"优惠券"},{id:"settlement",label:"结算中心（只读）",disabled:!0},{id:"notices",label:"站内通知"}],ne=["orders","refunds"];function ns(){const[t,i]=m.useState(ne),[s,n]=m.useState(0),u=()=>{i(ne),n(l=>l+1)};return e.jsxs("div",{style:{display:"grid",gap:8},children:[e.jsx(Be,{items:ve,defaultTargetIds:ne,onTargetIdsChange:i,sourceTitle:"待迁移数据",targetTitle:"本次迁移"},s),e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},children:[e.jsxs("span",{role:"status",children:["已转移 ",t.length," 项：",t.length>0?t.map(l=>ve.find(h=>h.id===l)?.label??l).join("、"):"无"]}),e.jsx(U,{size:"xs",variant:"ghost",onClick:u,children:"恢复初始选择"})]})]})}const os=`import { useState } from 'react'
import { TransferList, type TransferItem } from '@weimin96/wiui'

const items: TransferItem[] = [
  { id: 'inbox', label: '站内信' },
  { id: 'email', label: '邮件通知' },
  { id: 'sms', label: '短信通知' },
  { id: 'webhook', label: 'Webhook 回调' },
]

export default function Example() {
  const [targetIds, setTargetIds] = useState<string[]>(['inbox'])

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        items={items}
        targetIds={targetIds}
        onTargetIdsChange={setTargetIds}
        sourceTitle="可选渠道"
        targetTitle="已选渠道"
      />
      <p role="status" style={{ margin: 0 }}>
        已启用 {targetIds.length} 项
      </p>
    </div>
  )
}
`,ds=`import { useState } from 'react'
import { Button, TransferList, type TransferItem } from '@weimin96/wiui'

const items: TransferItem[] = [
  { id: 'orders', label: '订单库' },
  { id: 'refunds', label: '退款单' },
  { id: 'coupons', label: '优惠券' },
  { id: 'settlement', label: '结算中心（只读）', disabled: true },
]
const initialTargets = ['orders', 'refunds']

export default function Example() {
  const [targetIds, setTargetIds] = useState<string[]>(initialTargets)
  const [resetKey, setResetKey] = useState(0)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        key={resetKey}
        items={items}
        defaultTargetIds={initialTargets}
        onTargetIdsChange={setTargetIds}
        sourceTitle="待迁移数据"
        targetTitle="本次迁移"
      />
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          setTargetIds(initialTargets)
          setResetKey(key => key + 1)
        }}
      >
        恢复初始选择（已转移 {targetIds.length} 项）
      </Button>
    </div>
  )
}
`,cs=[{id:"post-101",name:"年末结算说明",state:"待发布"},{id:"post-102",name:"搜索服务维护通知",state:"草稿"},{id:"post-103",name:"导出功能使用指引",state:"草稿"},{id:"post-104",name:"历史版本归档公告",state:"已归档"}],us={"post-101":"年末结算说明","post-102":"搜索服务维护通知","post-103":"导出功能使用指引","post-104":"历史版本归档公告"};function ms(){const[t,i]=m.useState(["post-101","post-102","post-103","post-104"]),s=m.useRef(new Set),n=l=>{i(h=>h.includes(l)?h.filter(g=>g!==l):[...h,l])},u={id:"publish",label:"批量发布",variant:"primary",onExecute:async l=>{await Q(320);const h=[];for(const g of l){const E=us[g]??g;g==="post-104"?h.push({id:g,label:E,status:"skipped",reason:"内容已归档"}):g==="post-103"&&!s.current.has(g)?(s.current.add(g),h.push({id:g,label:E,status:"failed",reason:"发布服务暂时不可用"})):h.push({id:g,label:E,status:"success"})}return h}};return e.jsxs("div",{style:{display:"grid",gap:10},children:[e.jsxs("fieldset",{style:{border:"1px solid var(--wii-border)",borderRadius:8,padding:"8px 12px",margin:0},children:[e.jsx("legend",{style:{padding:"0 4px"},children:"选择要发布的内容"}),e.jsx("div",{style:{display:"grid",gap:6},children:cs.map(l=>e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center"},children:[e.jsx(Vt,{size:"sm",label:l.name,checked:t.includes(l.id),onCheckedChange:()=>n(l.id)}),e.jsx("span",{style:{color:"var(--wii-muted)",fontSize:12},children:l.state})]},l.id))})]}),e.jsx(Re,{selectedIds:t,actions:[u],onClearSelection:()=>i([])})]})}const oe={alpha:{label:"项目 A",ids:["a-1","a-2","a-3"],names:{"a-1":"订单服务","a-2":"支付服务","a-3":"对账服务"},lockedId:"a-3"},beta:{label:"项目 B",ids:["b-1","b-2"],names:{"b-1":"会员服务","b-2":"通知服务"},lockedId:"b-2"}};function ps(){const[t,i]=m.useState("alpha"),s=oe[t],n={id:"sync",label:"批量同步配置",variant:"primary",onExecute:async u=>(await Q(260),u.map(l=>l===s.lockedId?{id:l,label:s.names[l]??l,status:"skipped",reason:"配置由上级项目托管"}:{id:l,label:s.names[l]??l,status:"success"}))};return e.jsxs("div",{style:{display:"grid",gap:10},children:[e.jsxs("div",{style:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},children:[e.jsx("span",{children:"当前范围："}),Object.keys(oe).map(u=>e.jsx(U,{size:"sm",variant:t===u?"primary":"outline",onClick:()=>i(u),children:oe[u].label},u))]}),e.jsx(Re,{scopeKey:t,selectedIds:s.ids,actions:[n]})]})}const hs=`import { useRef, useState } from 'react'
import { BulkActions, type BulkActionDef, type BulkActionOutcome } from '@weimin96/wiui'

const rows = [
  { id: 'post-101', name: '年末结算说明' },
  { id: 'post-102', name: '搜索服务维护通知' },
  { id: 'post-103', name: '导出功能使用指引' },
  { id: 'post-104', name: '历史版本归档公告' },
]
const names: Record<string, string> = {
  'post-101': '年末结算说明',
  'post-102': '搜索服务维护通知',
  'post-103': '导出功能使用指引',
  'post-104': '历史版本归档公告',
}

export default function Example() {
  const [selectedIds, setSelectedIds] = useState<string[]>(rows.map(row => row.id))
  const failedOnce = useRef<Set<string>>(new Set())

  const publish: BulkActionDef = {
    id: 'publish',
    label: '批量发布',
    variant: 'primary',
    onExecute: async ids => {
      await new Promise(resolve => setTimeout(resolve, 300))
      return ids.map<BulkActionOutcome>(id => {
        const label = names[id] ?? id
        if (id === 'post-104') return { id, label, status: 'skipped', reason: '内容已归档' }
        if (id === 'post-103' && !failedOnce.current.has(id)) {
          failedOnce.current.add(id)
          return { id, label, status: 'failed', reason: '发布服务暂时不可用' }
        }
        return { id, label, status: 'success' }
      })
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <fieldset style={{ border: '1px solid var(--wii-border)', borderRadius: 8, padding: '8px 12px', margin: 0 }}>
        <legend style={{ padding: '0 4px' }}>选择要发布的内容</legend>
        <div style={{ display: 'grid', gap: 6 }}>
          {rows.map(row => (
            <Checkbox
              key={row.id}
              size="sm"
              label={row.name}
              checked={selectedIds.includes(row.id)}
              onCheckedChange={() =>
                setSelectedIds(prev =>
                  prev.includes(row.id) ? prev.filter(id => id !== row.id) : [...prev, row.id],
                )
              }
            />
          ))}
        </div>
      </fieldset>
      <BulkActions
        selectedIds={selectedIds}
        actions={[publish]}
        onClearSelection={() => setSelectedIds([])}
      />
    </div>
  )
}
`,fs=`import { useState } from 'react'
import { BulkActions, Button, type BulkActionDef } from '@weimin96/wiui'

type ScopeKey = 'alpha' | 'beta'

const scopes: Record<
  ScopeKey,
  { label: string; ids: string[]; names: Record<string, string>; lockedId: string }
> = {
  alpha: {
    label: '项目 A',
    ids: ['a-1', 'a-2', 'a-3'],
    names: { 'a-1': '订单服务', 'a-2': '支付服务', 'a-3': '对账服务' },
    lockedId: 'a-3',
  },
  beta: {
    label: '项目 B',
    ids: ['b-1', 'b-2'],
    names: { 'b-1': '会员服务', 'b-2': '通知服务' },
    lockedId: 'b-2',
  },
}

export default function Example() {
  const [scope, setScope] = useState<ScopeKey>('alpha')
  const current = scopes[scope]

  const sync: BulkActionDef = {
    id: 'sync',
    label: '批量同步配置',
    variant: 'primary',
    onExecute: async ids => {
      await new Promise(resolve => setTimeout(resolve, 260))
      return ids.map(id =>
        id === current.lockedId
          ? { id, label: current.names[id] ?? id, status: 'skipped' as const, reason: '配置由上级项目托管' }
          : { id, label: current.names[id] ?? id, status: 'success' as const },
      )
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {(Object.keys(scopes) as ScopeKey[]).map(key => (
          <Button
            key={key}
            size="sm"
            variant={scope === key ? 'primary' : 'outline'}
            onClick={() => setScope(key)}
          >
            {scopes[key].label}
          </Button>
        ))}
      </div>
      <BulkActions scopeKey={scope} selectedIds={current.ids} actions={[sync]} />
    </div>
  )
}
`,$s={DataTable:{summary:"展示可排序、分页和筛选的结构化条目，支持受控选择与批量操作。",variants:[{id:"basic",label:"默认列表"},{id:"selected",label:"批量选择"},{id:"simple",label:"简洁列表"},{id:"mixed",label:"按列允许调整"},{id:"aligned",label:"列对齐"}],render:t=>t==="selected"?e.jsx(ci,{}):e.jsx(ni,{simple:t==="simple",mixed:t==="mixed",aligned:t==="aligned"}),code:t=>t==="selected"?mi:t==="simple"?`const rows = [{ id: '1', title: '文档' }]
<DataTable rows={rows} columns={[{ id: 'title', header: '文档标题', cell: row => row.title }]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />`:t==="mixed"?`const rows = [{ id: '1', title: '文档', owner: '作者' }]
<DataTable rows={rows} columns={[{ id: 'title', header: '文档标题', resizable: true, pinned: 'left', cell: row => row.title }, { id: 'owner', header: '负责人', pinned: 'left', cell: row => row.owner }]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />`:t==="aligned"?`const rows = [{ id: '1', title: '文档', count: 12 }]
<DataTable rows={rows} columns={[
  { id: 'title', header: '标题', align: 'start', cell: row => row.title },
  { id: 'count', header: '数量', align: 'end', headerAlign: 'center', cell: row => row.count },
]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />`:ui},Tree:{summary:"按层级浏览目录，支持键盘导航、异步加载子节点与搜索。",variants:[{id:"basic",label:"目录选择"},{id:"lazy",label:"懒加载与搜索"},{id:"multi",label:"权限多选"}],render:t=>t==="lazy"?e.jsx(xi,{}):t==="multi"?e.jsx(vi,{}):e.jsx(fi,{}),code:t=>t==="lazy"?Si:t==="multi"?ki:ji},VirtualList:{summary:"只渲染可视区域内的定高条目，适合长通知和审计记录。",variants:[{id:"small",label:"少量条目"},{id:"large",label:"两千条记录"}],render:t=>t==="large"?e.jsx(Ei,{}):e.jsx(Ni,{}),code:t=>t==="large"?Ii:Ci},Timeline:{summary:"按时间顺序呈现流程节点，通过 tone 区分正常、告警和失败。",variants:[{id:"release",label:"发布流程"},{id:"incident",label:"告警与回滚"}],render:t=>t==="incident"?e.jsx(_i,{}):e.jsx(Li,{}),code:t=>t==="incident"?Bi:$i},LogViewer:{summary:"展示带级别的运行日志，内置级别筛选和关键词过滤。",variants:[{id:"service",label:"服务日志"},{id:"incident",label:"故障排查"}],render:t=>t==="incident"?e.jsx(Oi,{}):e.jsx(Ai,{}),code:t=>t==="incident"?Pi:zi},FileTree:{summary:"以目录树方式选择文件，支持按需加载子目录。",variants:[{id:"browse",label:"项目文件"},{id:"lazy",label:"按需加载"}],render:t=>t==="lazy"?e.jsx(Wi,{}):e.jsx(Gi,{}),code:t=>t==="lazy"?Ji:Hi},FilePicker:{summary:"选择本地文件并把结果交给业务逻辑，可限定类型、数量或禁用。",variants:[{id:"single",label:"单选并预览"},{id:"multiple",label:"多选清单"},{id:"disabled",label:"无权限禁用"}],render:t=>t==="multiple"?e.jsx(Yi,{}):t==="disabled"?e.jsx(Zi,{}):e.jsx(Qi,{}),code:t=>t==="multiple"?es:t==="disabled"?ts:Xi},FilePreview:{summary:"预览文本或图片文件，并在头部提供文件信息与操作。",variants:[{id:"text",label:"文本配置"},{id:"image",label:"SVG 图片"}],render:t=>t==="image"?e.jsx(ss,{}):e.jsx(is,{}),code:t=>t==="image"?ls:as},TransferList:{summary:"在两组列表之间移动选项，支持受控目标、禁用项和初始已选项。",variants:[{id:"basic",label:"受控穿梭"},{id:"preset",label:"预设已转移"}],render:t=>t==="preset"?e.jsx(ns,{}):e.jsx(rs,{}),code:t=>t==="preset"?ds:os},DataGrid:{summary:"直接编辑单元格、框选矩形区域并整批复制粘贴，单次粘贴可一步撤销。",variants:[{id:"budget",label:"预算录入"}],render:()=>e.jsx(xs,{}),code:()=>ws},QueryBuilder:{summary:"递归 AND/OR 结构化条件构建器，支持字段类型运算符与嵌套条件分组。",variants:[{id:"default",label:"默认条件组"}],render:()=>e.jsx(ys,{}),code:()=>"<QueryBuilder fields={fields} value={filterGroup} onChange={setFilterGroup} />"},Sparkline:{summary:"轻量无依赖 SVG 数据趋势微图，支持面积、折线与柱状及涨跌百分比。",variants:[{id:"area",label:"面积趋势"},{id:"bar",label:"柱状微图"}],render:t=>e.jsx(ti,{data:[12,16,14,21,19,28],variant:t==="bar"?"bar":"area",showDelta:!0,ariaLabel:"延迟趋势"}),code:t=>`<Sparkline data={[12, 16, 14, 21, 19, 28]} variant="${t==="bar"?"bar":"area"}" showDelta />`},Trend:{summary:"KPI 指标趋势卡片，结合当前值、涨跌百分比、反转语义色与内联 Sparkline。",variants:[{id:"default",label:"延迟下降（正向）"}],render:()=>e.jsx(si,{label:"P95 延迟",value:"14ms",delta:-22.4,invertColors:!0,series:[22,19,18,16,14]}),code:()=>'<Trend label="P95 延迟" value="14ms" delta={-22.4} invertColors series={[22, 19, 18, 16, 14]} />'},Heatmap:{summary:"二维矩阵热力图，基于语义色阶展示密度并支持单元格交互选中。",variants:[{id:"default",label:"周活热力图"}],render:()=>e.jsx(Wt,{title:"构建耗时分布",rows:["UI","Tokens"],columns:["Mon","Tue","Wed"],values:[[12,28,19],[6,11,8]]}),code:()=>`<Heatmap title="构建耗时分布" rows={['UI', 'Tokens']} columns={['Mon', 'Tue', 'Wed']} values={[[12, 28, 19], [6, 11, 8]]} />`},Cascader:{summary:"多级级联路径选择器，支持分栏展开、搜索过滤与清空。",variants:[{id:"default",label:"地区级联"}],render:()=>e.jsx(Ot,{defaultValue:["cn","sh"],options:[{value:"cn",label:"中国",children:[{value:"sh",label:"上海"},{value:"bj",label:"北京"}]}]}),code:()=>"<Cascader options={regionOptions} value={path} onValueChange={setPath} />"},JSONEditor:{summary:"结构化 JSON 编辑器，提供实时语法校验与格式化/压缩。",variants:[{id:"default",label:"配置编辑"}],render:()=>e.jsx(Jt,{title:"wiui.config.json",defaultValue:`{
  "preset": "studio",
  "density": "compact"
}`}),code:()=>'<JSONEditor title="wiui.config.json" value={jsonText} onChange={setJsonText} />'},SchemaForm:{summary:"声明式配置表单，支持条件显隐与必填校验。",variants:[{id:"default",label:"工作区配置"}],render:()=>e.jsx(ei,{fields:[{name:"name",label:"项目名称",type:"text",required:!0,defaultValue:"WiUI Studio"},{name:"strict",label:"启用严格校验",type:"boolean",defaultValue:!0}]}),code:()=>"<SchemaForm fields={schemaFields} onSubmit={handleSubmit} />"},TreeGrid:{summary:"层级可展开树形表格，支持节点懒加载与批量展开收起。",variants:[{id:"default",label:"模块指标树"}],render:()=>e.jsx(ii,{title:"包体积树",defaultExpandedIds:["ui"],columns:[{id:"name",header:"模块",cell:t=>String(t.name??"")},{id:"size",header:"Gzip",cell:t=>String(t.size??"")}],rows:[{id:"ui",name:"@weimin96/wiui",size:"47 KiB",children:[{id:"btn",name:"Button",size:"1.3 KiB"}]}]}),code:()=>'<TreeGrid title="包体积树" columns={columns} rows={treeRows} />'},EditableTable:{summary:"支持行内编辑、增删行、脏标记与保存校验的企业级业务表格。",variants:[{id:"default",label:"服务配额表"}],render:()=>e.jsx(Kt,{rows:[{id:"1",service:"gateway",replicas:3},{id:"2",service:"billing",replicas:2}],columns:[{key:"service",header:"服务名",required:!0},{key:"replicas",header:"副本数",type:"number"}]}),code:()=>"<EditableTable rows={rows} columns={columns} onChange={setRows} onSave={saveRows} />"},Calendar:{summary:"月视图日程日历，支持月份切换、日期选择与事件标记。",variants:[{id:"default",label:"发布日程"}],render:()=>e.jsx(At,{month:"2026-06",selectedDate:"2026-06-15",events:[{id:"e1",date:"2026-06-15",title:"v1.0 正式发布",tone:"primary"},{id:"e2",date:"2026-06-22",title:"无障碍走查",tone:"success"}]}),code:()=>'<Calendar month="2026-06" events={events} onSelectDate={setDate} />'},FileExplorer:{summary:"双栏目录树与文件列表资源管理器，支持面包屑、搜索与排序。",variants:[{id:"default",label:"工作区目录"}],render:()=>e.jsx(Ut,{entries:[{id:"packages",name:"packages",kind:"folder",children:[{id:"ui",name:"index.tsx",kind:"file",sizeBytes:18420}]},{id:"readme",name:"README.md",kind:"file",sizeBytes:6420}]}),code:()=>"<FileExplorer entries={entries} onOpenEntry={openFile} />"},MiniChart:{summary:"轻量级柱状/折线数据图表，带坐标轴标签与交互式数值提示。",variants:[{id:"default",label:"柱状图"}],render:()=>e.jsx(Qt,{title:"每日活跃构建",unit:" 次",data:[{label:"Mon",value:48},{label:"Tue",value:64},{label:"Wed",value:52},{label:"Thu",value:78}]}),code:()=>'<MiniChart title="每日活跃构建" data={chartData} unit=" 次" />'},Scheduler:{summary:"多资源时段排班视图，支持日程块展示、冲突检测与空闲时段点击。",variants:[{id:"default",label:"团队排班"}],render:()=>e.jsx(Xt,{startHour:9,endHour:13,resources:[{id:"r1",label:"平台组",role:"Core"},{id:"r2",label:"AI 组",role:"Agents"}],events:[{id:"e1",resourceId:"r1",title:"发布评审",startHour:9,endHour:11,tone:"primary"},{id:"e2",resourceId:"r2",title:"流式基准压测",startHour:10,endHour:12,tone:"success"}]}),code:()=>"<Scheduler resources={resources} events={events} onSelectEvent={openEvent} />"},RichTextEditor:{summary:"带格式化工具栏、字数统计与安全预览切换的结构化文档编辑器。",variants:[{id:"default",label:"文档编辑"}],render:()=>e.jsx(Zt,{defaultValue:`## 发布说明

支持 **结构化格式** 与即时预览。`}),code:()=>"<RichTextEditor value={content} onChange={setContent} />"},ChartLegend:{summary:"可交互数据图表图例，支持语义色块与系列显隐切换。",variants:[{id:"default",label:"多系列图例"}],render:()=>e.jsx(zt,{items:[{id:"p50",label:"P50 延迟",value:"24ms",color:"#0f766e"},{id:"p95",label:"P95 延迟",value:"68ms",color:"#2563eb"}]}),code:()=>"<ChartLegend items={series} onToggleSeries={toggleSeries} />"},ChartTooltip:{summary:"结构化图表提示浮层，支持多指标等宽对齐与底部趋势说明。",variants:[{id:"default",label:"多指标浮层"}],render:()=>e.jsx(Pt,{title:"2026-06-15",rows:[{id:"r1",label:"构建吞吐",value:"1,240/h",color:"#0f766e"},{id:"r2",label:"失败率",value:"0.02%",color:"#dc2626"}],footer:"环比提升 14%"}),code:()=>'<ChartTooltip title="2026-06-15" rows={rows} footer="环比提升 14%" />'},BulkActions:{summary:"为选中项提供批量操作，展示成功、跳过、失败与仅重试失败项。",variants:[{id:"mixed",label:"混合结果与重试"},{id:"scope",label:"切换业务范围"}],render:t=>t==="scope"?e.jsx(ps,{}):e.jsx(ms,{}),code:t=>t==="scope"?fs:hs}},gs=[{id:"q1-rd",item:"研发基础设施扩容",team:"平台",budget:12e4,approved:!0},{id:"q1-qa",item:"兼容性真机测试",team:"质量",budget:45e3,approved:!1},{id:"q1-mkt",item:"春季发布会场地",team:"市场",budget:86e3,approved:!0},{id:"q1-ops",item:"客服工单系统席位",team:"运营",budget:3e4,approved:!1}],bs=[{id:"item",header:"预算项目",width:200,editable:!0},{id:"team",header:"负责团队",width:110,editable:!0,type:"select",options:[{value:"平台",label:"平台"},{value:"质量",label:"质量"},{value:"市场",label:"市场"},{value:"运营",label:"运营"}]},{id:"budget",header:"预算（元）",width:130,editable:!0,type:"number",validate:t=>typeof t=="number"&&t>=0?void 0:"预算不能为负数"},{id:"approved",header:"已审批",width:100,editable:!0,type:"boolean"}];function xs(){const[t,i]=m.useState(gs);return e.jsx("div",{style:{display:"grid",gap:8},children:e.jsx(Gt,{rows:t,columns:bs,onRowsChange:s=>i(s),height:260})})}const ws=`import { useState } from 'react'
import { DataGrid, type DataGridColumn, type DataGridRow } from '@weimin96/wiui'

const initialRows: DataGridRow[] = [
  { id: 'q1-rd', item: '研发基础设施扩容', team: '平台', budget: 120000, approved: true },
  { id: 'q1-qa', item: '兼容性真机测试', team: '质量', budget: 45000, approved: false },
  { id: 'q1-mkt', item: '春季发布会场地', team: '市场', budget: 86000, approved: true },
]

const columns: DataGridColumn[] = [
  { id: 'item', header: '预算项目', width: 200, editable: true },
  {
    id: 'team',
    header: '负责团队',
    width: 110,
    editable: true,
    type: 'select',
    options: [
      { value: '平台', label: '平台' },
      { value: '质量', label: '质量' },
      { value: '市场', label: '市场' },
    ],
  },
  {
    id: 'budget',
    header: '预算（元）',
    width: 130,
    editable: true,
    type: 'number',
    validate: value => (typeof value === 'number' && value >= 0 ? undefined : '预算不能为负数'),
  },
  { id: 'approved', header: '已审批', width: 100, editable: true, type: 'boolean' },
]

export default function Example() {
  const [rows, setRows] = useState(initialRows)
  return <DataGrid rows={rows} columns={columns} onRowsChange={next => setRows(next)} height={260} />
}
`;function ys(){const[t,i]=m.useState(()=>qt("and",[{id:"r1",field:"category",operator:"eq",value:"Data",enabled:!0}]));return e.jsx(Yt,{fields:[{id:"name",label:"名称",type:"text"},{id:"category",label:"分类",type:"select",options:[{value:"Core",label:"Core"},{value:"Data",label:"Data"},{value:"AI",label:"AI"}]},{id:"latency",label:"P95 延迟",type:"number"}],value:t,onChange:i})}export{$s as dataDemos,$s as default};
