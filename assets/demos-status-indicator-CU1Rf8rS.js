import{r as b,j as e,l as y,f as m,_ as v}from"./index-DCKmM0Iv.js";import{B as k}from"./display-DHIKAL7q.js";import{S as C}from"./feedback-Bdv5M-vF.js";function B({hostDescription:i,reasonId:t,"aria-describedby":d,...a}){const n=[i,t&&(d||t)].filter(Boolean).join(" ");return e.jsx(k,{...a,"aria-describedby":n||void 0})}function W({label:i,description:t,tone:d="neutral",size:a="sm",icon:n,loading:l=!1,motion:c="none",iconOnly:s=!1,announce:r=!1,className:f,tabIndex:j,"aria-describedby":w,...h}){const S=b.useId(),x=t?S:void 0,p=n!=null&&typeof n!="boolean",u=s||!!t,I=!l&&(c==="pulse"||c==="stagger"&&p),g=e.jsx(B,{...h,"data-wii-status-indicator":"","data-icon-only":s?"":void 0,role:r?"status":s?"img":void 0,"aria-label":s&&!r?i:void 0,hostDescription:w,reasonId:x,tabIndex:j??(u?0:void 0),variant:"plain",tone:d,size:a,dot:!p&&!l,indicator:l?e.jsx(C,{size:a}):n,pulse:I,pulsePattern:c==="stagger"?"stagger":"pulse",className:y("wii-status-indicator",f),children:s?r?e.jsx("span",{className:"wii-sr-only","data-wii-status-label":"",children:i}):null:e.jsx("span",{"data-wii-status-label":"",children:i})});return!u&&!r?g:e.jsxs(m.Root,{disabled:!u,children:[e.jsx(m.Trigger,{children:g}),e.jsxs(m.Content,{children:[s&&e.jsx("span",{"aria-hidden":t?!0:void 0,children:i}),s&&t&&e.jsx("br",{}),t]}),t&&e.jsx("span",{hidden:!0,id:x,children:t})]})}const o=v(W,"StatusIndicator");function P(){return e.jsxs("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:[e.jsx("circle",{cx:"12",cy:"19",r:"1","data-wii-motion-segment":""}),e.jsx("path",{d:"M8 15a6 6 0 0 1 8 0","data-wii-motion-segment":"",style:{"--wii-motion-segment-index":1}}),e.jsx("path",{d:"M4 11a12 12 0 0 1 16 0","data-wii-motion-segment":"",style:{"--wii-motion-segment-index":2}})]})}function E(){return e.jsxs("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:[e.jsx("circle",{cx:"12",cy:"12",r:"9"}),e.jsx("path",{d:"m9 9 6 6m0-6-6 6"})]})}function F(){return e.jsxs("div",{style:{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"},children:[e.jsx(o,{tone:"success",label:"可连接",icon:e.jsx(P,{}),motion:"stagger"}),e.jsx(o,{loading:!0,label:"连接中",size:"md"}),e.jsx(o,{tone:"warning",label:"待确认"}),e.jsx(o,{tone:"danger",icon:e.jsx(E,{}),label:"传输失败",description:"目标文件已存在",iconOnly:!0})]})}const L=`import { StatusIndicator } from '@weimin96/wiui'
import type { CSSProperties } from 'react'

function Signal() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="19" r="1" data-wii-motion-segment="" />
    <path d="M8 15a6 6 0 0 1 8 0" data-wii-motion-segment="" style={{ '--wii-motion-segment-index': 1 } as CSSProperties} />
    <path d="M4 11a12 12 0 0 1 16 0" data-wii-motion-segment="" style={{ '--wii-motion-segment-index': 2 } as CSSProperties} />
  </svg>
}

function FailedIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" />
  </svg>
}

export function StatusExamples() {
  return <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
    <StatusIndicator tone="success" label="可连接" icon={<Signal />} motion="stagger" />
    <StatusIndicator loading label="连接中" size="md" />
    <StatusIndicator tone="warning" label="待确认" />
    <StatusIndicator tone="danger" icon={<FailedIcon />} label="传输失败" description="目标文件已存在" iconOnly />
  </div>
}
`,_={StatusIndicator:{summary:"在行内显示静态或运行状态。悬停或聚焦图标可查看原因；默认不播报，重要的状态变化可用 announce。",render:()=>e.jsx(F,{}),code:()=>L,compact:!0}};export{_ as statusIndicatorDemos};
