import{r as e,t}from"./react-B9KliI8g.js";import{$ as n,A as r,At as i,B as a,Bt as o,C as s,Ct as c,D as l,Dt as u,E as d,Et as f,F as p,Ft as m,G as h,Gt as g,H as _,Ht as v,I as y,It as b,J as x,K as S,L as C,Lt as w,M as T,Mt as E,N as D,Nt as O,O as k,Ot as A,P as j,Pt as M,Q as N,R as P,Rt as F,S as I,St as L,T as R,Tt as z,U as B,Ut as V,V as H,Vt as U,W as ee,Wt as te,X as W,Y as ne,Z as re,_ as ie,_t as ae,a as oe,at as se,b as ce,bt as le,c as ue,ct as de,d as fe,dt as pe,et as me,f as he,ft as ge,g as _e,gt as ve,h as ye,ht as be,i as xe,it as Se,j as Ce,jt as we,k as Te,kt as Ee,l as De,lt as Oe,m as ke,mt as Ae,n as je,nt as Me,o as Ne,ot as Pe,p as Fe,pt as Ie,q as Le,r as Re,rt as ze,s as Be,st as Ve,t as He,tt as Ue,u as We,ut as Ge,v as Ke,vt as qe,w as Je,wt as Ye,x as Xe,xt as Ze,y as Qe,yt as $e,z as et,zt as tt}from"./icons-uTTZ7s74.js";var G=e(),K=t(),nt=`app:navigate`;function rt(e,{replace:t=!1}={}){e!==window.location.pathname&&(t?window.history.replaceState(null,``,e):window.history.pushState(null,``,e),window.dispatchEvent(new Event(nt)),window.scrollTo(0,0))}function it(){let[e,t]=(0,G.useState)(()=>window.location.pathname);return(0,G.useEffect)(()=>{let e=()=>t(window.location.pathname);return window.addEventListener(`popstate`,e),window.addEventListener(nt,e),()=>{window.removeEventListener(`popstate`,e),window.removeEventListener(nt,e)}},[]),e}function at({to:e,onClick:t,...n}){return(0,K.jsx)(`a`,{href:e,onClick:n=>{t?.(n),n.defaultPrevented||n.button!==0||n.metaKey||n.ctrlKey||n.shiftKey||n.altKey||(n.preventDefault(),rt(e))},...n})}var ot=`roizor-session`,st=new Set,ct=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());function lt(e){return e.split(`@`)[0].split(/[._+-]+/).filter(Boolean).map(e=>e[0].toUpperCase()+e.slice(1).toLowerCase()).join(` `)}var ut={raw:null,session:null};function dt(){let e=localStorage.getItem(ot);if(e===ut.raw)return ut.session;let t=null;try{let n=e?JSON.parse(e):null;n&&typeof n.email==`string`&&ct(n.email)&&(t={email:n.email,name:lt(n.email)||n.email})}catch{t=null}return ut={raw:e,session:t},t}var ft=()=>st.forEach(e=>e());function pt(e){localStorage.setItem(ot,JSON.stringify({email:e.trim().toLowerCase()})),ft()}function mt(){localStorage.removeItem(ot),ft()}function ht(){return(0,G.useSyncExternalStore)(e=>{st.add(e);let t=t=>t.key===ot&&e();return window.addEventListener(`storage`,t),()=>{st.delete(e),window.removeEventListener(`storage`,t)}},dt)}function q({variant:e=`primary`,size:t=`md`,loading:n=!1,icon:r,iconRight:i,children:a,className:o,disabled:s,onClick:c,onPointerEnter:l,type:u=`button`,ref:d,...f}){let p=typeof a==`string`?a:void 0,m=a!=null&&a!==!1&&a!==``,h=!m&&!!(r||i),g=gt.includes(e)?e:`primary`,_=_t.includes(t)?t:`md`,v=(0,G.useRef)(null),y=(0,G.useRef)(0),[b,x]=(0,G.useState)(!1);(0,G.useEffect)(()=>x(!0),[]);let S=p??`label`,C=n&&r?`spinner`:St(r),w=St(i),T=`${S}|${C}|${w}`,E=(0,G.useRef)(T);return(0,G.useLayoutEffect)(()=>{let e=v.current;if(!e)return;let t=e.getBoundingClientRect().width,n=y.current,r=E.current!==T;y.current=t,E.current=T,!r||!n||Math.abs(n-t)<.5||window.matchMedia(`(prefers-reduced-motion: reduce)`).matches||e.animate([{width:`${n}px`},{width:`${t}px`}],{duration:480,easing:`cubic-bezier(0.25, 1, 0.5, 1)`})}),(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-button`,precedence:`default`,children:Ct}),(0,K.jsxs)(`button`,{type:u,className:[`ui-button`,o].filter(Boolean).join(` `),"data-variant":g,"data-size":_,"data-loading":n||void 0,"data-icon-only":h||void 0,"data-ready":b||void 0,ref:e=>{v.current=e,typeof d==`function`?d(e):d&&(d.current=e)},disabled:s,"aria-busy":n||void 0,"aria-disabled":n||void 0,onClick:e=>{n?e.preventDefault():c?.(e)},onPointerEnter:e=>{let t=e.currentTarget.querySelector(`.ui-button__label`);t&&p&&!f.title&&(t.title=t.scrollWidth>t.clientWidth+1?p:``),l?.(e)},...f,children:[r&&(0,K.jsx)(`span`,{className:`ui-button__icon`,"aria-hidden":`true`,onErrorCapture:vt,children:n?(0,K.jsx)(yt,{}):r},`icon-${C}`),m&&(0,K.jsx)(`span`,{className:`ui-button__label`,"data-text":p,dir:`auto`,children:a},`label-${S}`),i&&(0,K.jsx)(`span`,{className:`ui-button__icon`,"aria-hidden":`true`,onErrorCapture:vt,children:i},`icon-right-${w}`)]})]})}var gt=[`primary`,`secondary`,`ghost`,`destructive`],_t=[`sm`,`md`,`lg`],vt=e=>{e.target instanceof HTMLImageElement&&(e.target.style.visibility=`hidden`)},yt=()=>(0,K.jsxs)(`svg`,{className:`ui-button__spinner`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:2,strokeLinecap:`round`,children:[(0,K.jsx)(`circle`,{cx:`12`,cy:`12`,r:`8.5`,opacity:.2}),(0,K.jsx)(`path`,{d:`M12 3.5a8.5 8.5 0 0 1 8.5 8.5`})]}),bt=new WeakMap,xt=1;function St(e){if(!(0,G.isValidElement)(e)||typeof e.type==`string`)return 0;let t=e.type;return bt.has(t)||bt.set(t,xt++),bt.get(t)}var Ct=`
/* Colors and motion as variables – override them on .ui-button (see Theming in the docs) */
.ui-button {
  --ui-btn-ink: var(--aui-ink, #171717);
  --ui-btn-on-ink: #fafafa;
  --ui-btn-dark-top: #323137;
  --ui-btn-dark-bottom: #201e25;
  --ui-btn-dark-hover-top: #3c3b42;
  --ui-btn-dark-hover-bottom: #29272f;
  --ui-btn-edge-top: #4b4951;
  --ui-btn-edge-mid: #31303a;
  --ui-btn-edge-bottom: #18171b;
  --ui-btn-ring: #0d0d0d;
  --ui-btn-dark-shadow: rgba(0, 0, 0, 0.1);
  --ui-btn-surface: var(--aui-surface, #ffffff);
  --ui-btn-surface-hover: #fafafa;
  --ui-btn-surface-shadow: rgba(0, 0, 0, 0.06);
  --ui-btn-line: var(--aui-border, #e5e5e5);
  --ui-btn-muted: var(--aui-muted, #737373);
  --ui-btn-hover: #404040;
  --ui-btn-fill: #f0f0f0;
  --ui-btn-shine: rgba(255, 255, 255, 0.82);
  --ui-btn-shine-on-ink: rgba(255, 255, 255, 0.95);
  --ui-btn-danger: var(--aui-danger, #c4320a);
  --ui-btn-danger-bg: #ffe9e6;
  --ui-btn-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-btn-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-btn-load: 650ms;

  --h: 40px;
  --px: 16px;
  --gap: 8px;
  --fs: 14px;
  --icon: 18px;
  --radius: var(--aui-radius, 12px);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
  height: var(--h);
  padding: 0 var(--px);
  margin: 0;
  border: 1px solid transparent;
  border-radius: var(--radius);
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--fs);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.01em;
  max-width: 100%;
  min-width: 0;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms var(--ui-btn-ease),
    opacity 160ms ease;
}

.ui-button[data-size="sm"] {
  --h: 32px;
  --px: 12px;
  --gap: 6px;
  --fs: 13px;
  --icon: 16px;
  --radius: calc(var(--aui-radius, 12px) - 2px);
}
.ui-button[data-size="lg"] {
  --h: 48px;
  --px: 20px;
  --gap: 10px;
  --fs: 15px;
  --icon: 20px;
  --radius: calc(var(--aui-radius, 12px) + 2px);
}
.ui-button[data-icon-only] {
  width: var(--h);
  padding: 0;
}

/* primary: like the send button */
/* primary: a dark gradient with a light edge running down the border and a 1px ring */
.ui-button[data-variant="primary"] {
  background:
    linear-gradient(var(--ui-btn-dark-top), var(--ui-btn-dark-bottom)) padding-box,
    linear-gradient(var(--ui-btn-edge-top), var(--ui-btn-edge-mid), var(--ui-btn-edge-bottom)) border-box;
  color: var(--ui-btn-on-ink);
  box-shadow:
    0 0 0 1px var(--ui-btn-ring),
    0 2px 4px var(--ui-btn-dark-shadow);
}
.ui-button[data-variant="primary"]:hover:not(:disabled) {
  background:
    linear-gradient(var(--ui-btn-dark-hover-top), var(--ui-btn-dark-hover-bottom)) padding-box,
    linear-gradient(var(--ui-btn-edge-top), var(--ui-btn-edge-mid), var(--ui-btn-edge-bottom)) border-box;
}

/* secondary: white with the card outline */
.ui-button[data-variant="secondary"] {
  background: var(--ui-btn-surface);
  border-color: var(--ui-btn-line);
  color: var(--ui-btn-ink);
  box-shadow: 0 1px 2px var(--ui-btn-surface-shadow);
}
.ui-button[data-variant="secondary"]:hover:not(:disabled) {
  background: var(--ui-btn-surface-hover);
}

/* ghost: a muted label, the gray layer appears on hover */
.ui-button[data-variant="ghost"] {
  background: transparent;
  color: var(--ui-btn-muted);
}
.ui-button[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--ui-btn-fill);
  color: var(--ui-btn-hover);
}

/* destructive: red label on a light red fill */
.ui-button[data-variant="destructive"] {
  background: var(--ui-btn-danger-bg);
  color: var(--ui-btn-danger);
}
.ui-button[data-variant="destructive"]:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ui-btn-danger-bg) 88%, var(--ui-btn-danger));
}
.ui-button[data-variant="destructive"] .ui-button__label::after {
  --ui-btn-shine: rgba(255, 255, 255, 0.82);
}

.ui-button:active:not(:disabled):not([data-loading]) {
  transform: scale(0.97);
}
.ui-button:focus-visible {
  outline: 2px solid var(--ui-btn-focus);
  outline-offset: 2px;
}
.ui-button:disabled {
  opacity: 0.4;
  cursor: default;
}
.ui-button[data-loading] {
  cursor: default;
}

.ui-button__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--icon);
  height: var(--icon);
}
.ui-button__icon {
  overflow: hidden;
}
.ui-button__icon > svg,
.ui-button__icon > img {
  display: block;
  width: 100%;
  height: 100%;
}
.ui-button__icon > img {
  object-fit: contain;
}

/* Morph: the button clips while its width glides; changed parts blur in */
.ui-button {
  overflow: clip;
}
.ui-button[data-ready] .ui-button__label {
  animation: ui-button-label-in 480ms cubic-bezier(0.25, 1, 0.5, 1) both;
}
.ui-button[data-ready] .ui-button__icon {
  animation: ui-button-icon-in 520ms cubic-bezier(0.25, 1, 0.5, 1) both;
}

/* Loading: a band sweeps across a copy of the label, like "Request approval" in the Chat Composer */
/* A label too long for its parent ends in "…" – the full text shows on hover */
.ui-button__label {
  position: relative;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  /* Room for descenders now that the label clips */
  line-height: normal;
}
.ui-button__label::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--ui-btn-shine) 50%, transparent 62%) 100% 0 / 300% 100%
    no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  opacity: 0;
  pointer-events: none;
}
.ui-button[data-variant="primary"] .ui-button__label::after {
  --ui-btn-shine: var(--ui-btn-shine-on-ink);
}
.ui-button[data-loading] .ui-button__label {
  color: color-mix(in srgb, currentColor 55%, transparent);
}
.ui-button[data-loading] .ui-button__label::after {
  opacity: 1;
  animation: ui-button-sweep calc(var(--ui-btn-load) * 1.6) linear infinite;
}
.ui-button__spinner {
  animation: ui-button-spin 900ms linear infinite;
}

@keyframes ui-button-label-in {
  from {
    opacity: 0;
    filter: blur(3px);
    transform: translateY(25%);
  }
}
@keyframes ui-button-icon-in {
  from {
    opacity: 0;
    filter: blur(2px);
    transform: scale(0.7);
  }
}

@keyframes ui-button-spin {
  to {
    transform: rotate(1turn);
  }
}

@keyframes ui-button-sweep {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-button[data-ready] .ui-button__label,
  .ui-button[data-ready] .ui-button__icon {
    animation: none;
  }
  .ui-button {
    transition-duration: 1ms;
  }
  .ui-button[data-loading] .ui-button__label::after {
    animation: none;
    opacity: 0;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-button {
  /* primary inverts: a light gradient with dark text */
  --ui-btn-on-ink: #121213;
  --ui-btn-dark-top: #f4f4f5;
  --ui-btn-dark-bottom: #e4e4e7;
  --ui-btn-dark-hover-top: #ffffff;
  --ui-btn-dark-hover-bottom: #ececef;
  --ui-btn-edge-top: #ffffff;
  --ui-btn-edge-mid: #ececef;
  --ui-btn-edge-bottom: #d4d4d8;
  --ui-btn-ring: rgba(0, 0, 0, 0.6);
  --ui-btn-dark-shadow: rgba(0, 0, 0, 0.4);
  --ui-btn-shine-on-ink: rgba(255, 255, 255, 0.9);

  --ui-btn-ink: var(--aui-ink, #ededed);
  --ui-btn-surface: var(--aui-surface, #232326);
  --ui-btn-surface-hover: #2a2a2d;
  --ui-btn-surface-shadow: rgba(0, 0, 0, 0.4);
  --ui-btn-line: var(--aui-border, rgba(255, 255, 255, 0.1));
  --ui-btn-muted: var(--aui-muted, #8f8f8f);
  --ui-btn-hover: #ededed;
  --ui-btn-fill: rgba(255, 255, 255, 0.06);
  --ui-btn-shine: rgba(237, 237, 237, 0.95);
  --ui-btn-danger: var(--aui-danger, #ff8a7a);
  --ui-btn-danger-bg: color-mix(in srgb, var(--aui-red, #ff6b5f) 16%, transparent);
  --ui-btn-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function wt({label:e,hint:t,error:n,prefix:r,suffix:i,size:a=`md`,optional:o=!1,clearable:s=!1,copyable:c=!1,counter:l=!1,onClear:u,onKeyDown:d,className:f,inputClassName:p,id:m,type:h=`text`,value:g,defaultValue:_,onChange:v,disabled:y,readOnly:b,maxLength:x,ref:S,"aria-describedby":C,...w}){let T=(0,G.useId)(),E=m??`${T}-input`,D=`${T}-message`,O=`${T}-count`,k=(0,G.useRef)(null),[A,j]=(0,G.useState)(String(_??``)),M=g==null?A:String(g),N=h===`password`,[P,F]=(0,G.useState)(!1),[I,L]=(0,G.useState)(!1),R=(0,G.useRef)(0);(0,G.useEffect)(()=>()=>window.clearTimeout(R.current),[]);let z=!!n||w[`aria-invalid`]===!0||w[`aria-invalid`]===`true`,B=Et(n)?n:Et(t)?t:null,V=l&&typeof x==`number`,H=e==null&&!w[`aria-label`]&&!w[`aria-labelledby`]&&typeof w.placeholder==`string`?w.placeholder:void 0;(0,G.useEffect)(()=>{let e=k.current?.form;if(!e||g!==void 0)return;let t=()=>window.setTimeout(()=>j(k.current?.value??``));return e.addEventListener(`reset`,t),()=>e.removeEventListener(`reset`,t)},[g]);let U=s&&!y&&!b&&M.length>0,ee=Tt.includes(a)?a:`md`,te=()=>{let e=k.current;e&&(Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,`value`)?.set?.call(e,``),e.dispatchEvent(new Event(`input`,{bubbles:!0})),e.focus(),u?.())},W=async()=>{try{await navigator.clipboard.writeText(M)}catch{k.current?.select();return}L(!0),window.clearTimeout(R.current),R.current=window.setTimeout(()=>L(!1),1600)};return(0,K.jsxs)(`div`,{className:[`ui-tf`,f].filter(Boolean).join(` `),"data-size":ee,"data-invalid":z||void 0,"data-disabled":y||void 0,"data-readonly":b||void 0,children:[(0,K.jsx)(`style`,{href:`ui-text-field`,precedence:`default`,children:Mt}),e!=null&&(0,K.jsxs)(`div`,{className:`ui-tf__head`,children:[(0,K.jsx)(`label`,{className:`ui-tf__label`,htmlFor:E,children:e}),o&&(0,K.jsx)(`span`,{className:`ui-tf__optional`,children:`Optional`})]}),(0,K.jsxs)(`div`,{className:`ui-tf__box`,onPointerDown:e=>{e.target===k.current||e.target.closest(`button`)||(e.preventDefault(),k.current?.focus())},children:[r!=null&&(0,K.jsx)(`span`,{className:`ui-tf__affix`,"data-side":`start`,children:typeof r==`string`?(0,K.jsx)(`span`,{className:`ui-tf__affix-text`,children:r}):r}),(0,K.jsx)(`input`,{...w,ref:e=>{k.current=e,typeof S==`function`?S(e):S&&(S.current=e)},id:E,className:[`ui-tf__input`,p].filter(Boolean).join(` `),type:N&&P?`text`:h,value:g,defaultValue:_,disabled:y,readOnly:b,maxLength:x,"aria-label":w[`aria-label`]??H,"aria-invalid":z||void 0,"aria-describedby":[C,B?D:null,V?O:null].filter(Boolean).join(` `)||void 0,dir:w.dir??`auto`,"data-revealed":N?P?`true`:`false`:void 0,onKeyDown:e=>{e.key===`Escape`&&U&&(e.preventDefault(),te()),d?.(e)},onChange:e=>{g===void 0&&j(e.target.value),v?.(e)}}),i!=null&&(0,K.jsx)(`span`,{className:`ui-tf__affix`,"data-side":`end`,children:i}),U&&(0,K.jsx)(`button`,{type:`button`,className:`ui-tf__action`,"aria-label":`Clear`,tabIndex:-1,onClick:te,children:(0,K.jsx)(Dt,{})}),N&&!y&&(0,K.jsx)(`button`,{type:`button`,className:`ui-tf__action`,"aria-label":P?`Hide password`:`Show password`,"aria-pressed":P,onClick:()=>F(e=>!e),children:(0,K.jsx)(`span`,{className:`ui-tf__swap`,children:P?(0,K.jsx)(kt,{}):(0,K.jsx)(Ot,{})},P?`hide`:`show`)}),c&&(0,K.jsx)(`button`,{type:`button`,className:`ui-tf__action`,"data-copied":I||void 0,"aria-label":I?`Copied`:`Copy`,onClick:W,disabled:y||!M,children:(0,K.jsx)(`span`,{className:`ui-tf__swap`,children:I?(0,K.jsx)(jt,{}):(0,K.jsx)(At,{})},I?`done`:`copy`)}),c&&(0,K.jsx)(`span`,{className:`ui-tf__sr`,role:`status`,children:I?`Copied`:``})]}),(B||V)&&(0,K.jsxs)(`div`,{className:`ui-tf__foot`,children:[(0,K.jsx)(`p`,{className:`ui-tf__message`,id:D,dir:`auto`,"aria-live":Et(n)?`polite`:void 0,children:B},Et(n)?`error`:`hint`),V&&(0,K.jsxs)(`span`,{className:`ui-tf__count`,id:O,"data-full":M.length===x||void 0,"data-over":M.length>x||void 0,children:[M.length,`/`,x]})]})]})}var Tt=[`sm`,`md`,`lg`],Et=e=>e!=null&&typeof e!=`boolean`&&e!==``;function Dt(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`currentColor`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm3.53 12.22a.75.75 0 1 1-1.06 1.06L12 13.06l-2.47 2.47a.75.75 0 0 1-1.06-1.06L10.94 12 8.47 9.53a.75.75 0 0 1 1.06-1.06L12 10.94l2.47-2.47a.75.75 0 1 1 1.06 1.06L13.06 12l2.47 2.47Z`})})}function Ot(){return(0,K.jsxs)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:[(0,K.jsx)(`path`,{d:`M21.544 11.045C21.848 11.471 22 11.685 22 12c0 .316-.152.529-.456.955C20.178 14.871 16.689 19 12 19c-4.69 0-8.178-4.13-9.544-6.045C2.152 12.529 2 12.315 2 12c0-.316.152-.529.456-.955C3.822 9.129 7.311 5 12 5c4.69 0 8.178 4.13 9.544 6.045Z`}),(0,K.jsx)(`path`,{d:`M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z`})]})}function kt(){return(0,K.jsxs)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:[(0,K.jsx)(`path`,{d:`M19.439 15.439c.996-.91 1.719-1.82 2.105-2.36.304-.426.456-.64.456-.955 0-.316-.152-.529-.456-.955C20.178 9.253 16.689 5.124 12 5.124c-.908 0-1.77.155-2.582.418M6.74 6.869c-2.09 1.267-3.6 3.083-4.284 4.04-.304.426-.456.64-.456.955 0 .316.152.529.456.955C3.822 14.735 7.311 18.864 12 18.864c2.008 0 3.786-.757 5.26-1.746`}),(0,K.jsx)(`path`,{d:`M9.858 10a2.98 2.98 0 0 0-.858 2.124 3 3 0 0 0 5.124 2.12M3 3l18 18`})]})}function At(){return(0,K.jsxs)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:[(0,K.jsx)(`path`,{d:`M9 15c0-2.828 0-4.243.879-5.121C10.757 9 12.172 9 15 9h1c2.828 0 4.243 0 5.121.879C22 10.757 22 12.172 22 15v1c0 2.828 0 4.243-.879 5.121C20.243 22 18.828 22 16 22h-1c-2.828 0-4.243 0-5.121-.879C9 20.243 9 18.828 9 16v-1Z`}),(0,K.jsx)(`path`,{d:`M17 9c-.003-2.957-.047-4.489-.908-5.538a4 4 0 0 0-.554-.554C14.43 2 12.788 2 9.5 2c-3.287 0-4.931 0-6.038.908a4 4 0 0 0-.554.554C2 4.57 2 6.212 2 9.5c0 3.287 0 4.931.908 6.038a4 4 0 0 0 .554.554c1.05.86 2.58.906 5.538.908`})]})}function jt(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{className:`ui-tf__check`,d:`M5 12.5 9.5 17 19 7`,pathLength:1})})}var Mt=`
/* Colors and motion as variables – override them on .ui-tf (see Theming in the docs) */
.ui-tf {
  --ui-tf-ink: var(--aui-ink, #171717);
  --ui-tf-text: #404040;
  --ui-tf-muted: var(--aui-muted, #8f8f8f);
  --ui-tf-faint: var(--aui-placeholder, #b5b5b5);
  --ui-tf-surface: var(--aui-surface, #ffffff);
  --ui-tf-line: var(--aui-border, #e6e6e8);
  --ui-tf-edge: var(--aui-border-strong, #d4d4d8);
  --ui-tf-edge-focus: var(--aui-border-strong, #b4b4bb);
  --ui-tf-wash: #f4f4f5;
  --ui-tf-readonly: #fafafa;
  --ui-tf-danger: var(--aui-danger, #c4320a);
  --ui-tf-danger-edge: #ff8a7a;
  --ui-tf-danger-edge-focus: #f04438;
  --ui-tf-danger-wash: color-mix(in srgb, var(--aui-red, #f04438) 4%, transparent);
  --ui-tf-success: var(--aui-success, #1e8a4f);
  --ui-tf-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-tf-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --h: 36px;
  --px: 12px;
  --fs: 13.5px;
  --radius: var(--aui-radius, 10px);

  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-tf-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-tf[data-size="sm"] { --h: 32px; --px: 10px; --fs: 13px; --radius: calc(var(--aui-radius, 10px) - 1px); }
.ui-tf[data-size="lg"] { --h: 40px; --px: 14px; --fs: 14px; --radius: calc(var(--aui-radius, 10px) + 2px); }
/* Touch screens: a comfortable tap height, and 16px text so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-tf { --fs: 16px; }
  .ui-tf[data-size="sm"] { --h: 36px; }
  .ui-tf[data-size="md"] { --h: 40px; }
  .ui-tf[data-size="lg"] { --h: 44px; }
}

.ui-tf__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; padding: 0 2px; }
.ui-tf__label { min-width: 0; font-size: 13px; font-weight: 500; color: var(--ui-tf-ink); overflow-wrap: anywhere; cursor: default; }
.ui-tf__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tf-muted); }

/* The box: white with a 1px gray edge; hover and focus only darken that edge */
.ui-tf__box {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  height: var(--h);
  min-width: 0;
  padding-block: 0;
  padding-inline: var(--px) calc(var(--px) - 6px);
  border-radius: var(--radius);
  background: var(--ui-tf-surface);
  box-shadow: 0 0 0 1px var(--ui-tf-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  cursor: text;
  transition: box-shadow 160ms ease, background-color 160ms ease;
}
.ui-tf__box:not(:has(.ui-tf__action)) { padding-inline-end: var(--px); }
.ui-tf__box:hover { box-shadow: 0 0 0 1px var(--ui-tf-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tf__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tf-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tf[data-invalid] .ui-tf__box { background: var(--ui-tf-danger-wash); box-shadow: 0 0 0 1px var(--ui-tf-danger-edge), 0 1px 2px rgba(0, 0, 0, 0.04); animation: ui-tf-nudge 320ms var(--ui-tf-ease); }
.ui-tf[data-invalid] .ui-tf__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tf-danger-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tf[data-readonly] .ui-tf__box { background: var(--ui-tf-readonly); box-shadow: 0 0 0 1px var(--ui-tf-line); cursor: default; }
.ui-tf[data-disabled] .ui-tf__box { background: var(--ui-tf-readonly); box-shadow: 0 0 0 1px var(--ui-tf-line); cursor: not-allowed; }
.ui-tf[data-disabled] { opacity: 0.55; }

.ui-tf__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-tf-ink);
  text-overflow: ellipsis;
  -webkit-appearance: none;
  appearance: none;
}
/* Next to a prefix or suffix the value keeps at least 6em – they shrink first */
.ui-tf__box:has(> .ui-tf__affix) .ui-tf__input { flex: 1 0 6em; min-width: 6em; }
.ui-tf__input::placeholder { color: var(--ui-tf-faint); opacity: 1; }
.ui-tf__input:disabled { cursor: not-allowed; }
.ui-tf__input[type="search"]::-webkit-search-cancel-button { display: none; }
.ui-tf__input[type="number"] { -moz-appearance: textfield; font-variant-numeric: tabular-nums; }
.ui-tf__input[type="number"]::-webkit-inner-spin-button,
.ui-tf__input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
/* Revealing a password: the characters come out of a short blur */
.ui-tf__input[data-revealed] { animation: ui-tf-reveal 260ms var(--ui-tf-ease); }
.ui-tf__input[data-revealed="false"] { animation-name: ui-tf-reveal-hide; }

/* Prefix and suffix: quiet text or an icon inside the box */
.ui-tf__affix {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  min-width: 0;
  max-width: 70%;
  font-size: var(--fs);
  color: var(--ui-tf-muted);
  white-space: nowrap;
  user-select: none;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tf__affix[data-side="start"] { margin-inline-end: -6px; }
.ui-tf__affix[data-side="end"] { max-width: 40%; margin-inline-start: -6px; }
/* A long prefix loses its start: "…/workspaces/" stays next to the value */
.ui-tf__affix-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-tf__affix[data-side="start"]:dir(ltr) .ui-tf__affix-text { direction: rtl; text-align: left; }
.ui-tf__affix[data-side="start"]:dir(ltr) .ui-tf__affix-text::after { content: "\\200E"; }
.ui-tf__affix[data-side]:has(> svg) { margin: 0; color: var(--ui-tf-muted); }
.ui-tf__affix > svg { display: block; width: 16px; height: 16px; flex: none; }

/* Clear, reveal and copy: small buttons at the end */
.ui-tf__action {
  display: grid;
  place-items: center;
  flex: none;
  width: calc(var(--h) - 10px);
  height: calc(var(--h) - 10px);
  position: relative;
  max-width: 28px;
  max-height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ui-tf-muted);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tf__action + .ui-tf__action { margin-left: -4px; }
/* Touch screens: bigger buttons and a hit area that reaches past them */
@media (pointer: coarse) {
  .ui-tf__action { width: 32px; height: 32px; max-width: none; max-height: none; }
  .ui-tf__action::before { content: ""; position: absolute; inset: -4px; }
}
.ui-tf__action:hover:not(:disabled) { background: var(--ui-tf-wash); color: var(--ui-tf-ink); }
.ui-tf__action:focus-visible { outline: 2px solid var(--ui-tf-focus); outline-offset: -2px; }
.ui-tf__action:disabled { opacity: 0.4; cursor: default; }
.ui-tf__action[data-copied] { color: var(--ui-tf-success); }
.ui-tf__action svg { display: block; }
.ui-tf__swap { display: grid; animation: ui-tf-swap 280ms var(--ui-tf-ease); }
.ui-tf__check { stroke-dasharray: 1; animation: ui-tf-draw 320ms 60ms var(--ui-tf-ease) both; }

/* Under the field: the hint, or the error in its place, and the count */
.ui-tf__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 0 2px; }
.ui-tf__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--ui-tf-muted);
  overflow-wrap: anywhere;
  animation: ui-tf-message 260ms var(--ui-tf-ease);
}
.ui-tf[data-invalid] .ui-tf__message { color: var(--ui-tf-danger); }
.ui-tf__count { flex: none; margin-left: auto; font-size: 12px; line-height: 17px; font-variant-numeric: tabular-nums; color: var(--ui-tf-faint); transition: color 140ms ease; }
.ui-tf__count[data-over] { color: var(--ui-tf-danger); }
.ui-tf__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.ui-tf__count[data-full] { color: var(--ui-tf-text); }

@keyframes ui-tf-nudge {
  30% { transform: translateX(-3px); }
  65% { transform: translateX(2px); }
}
@keyframes ui-tf-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}
@keyframes ui-tf-reveal {
  from { filter: blur(4px); opacity: 0.4; }
}
@keyframes ui-tf-reveal-hide {
  from { filter: blur(3px); opacity: 0.5; }
}
@keyframes ui-tf-swap {
  from { opacity: 0; transform: scale(0.6); filter: blur(2px); }
}
@keyframes ui-tf-draw {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tf *, .ui-tf[data-invalid] .ui-tf__box { animation-duration: 1ms !important; }
  .ui-tf__box { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tf {
  --ui-tf-ink: var(--aui-ink, #ededed);
  --ui-tf-text: #c8c8cc;
  --ui-tf-muted: var(--aui-muted, #8b8b92);
  --ui-tf-faint: var(--aui-placeholder, #5c5c63);
  --ui-tf-surface: var(--aui-surface, #19191b);
  --ui-tf-line: var(--aui-border, #2a2a2e);
  --ui-tf-edge: var(--aui-border-strong, #3a3a40);
  --ui-tf-edge-focus: var(--aui-border-strong, #4e4e55);
  --ui-tf-wash: #26262a;
  --ui-tf-readonly: #151517;
  --ui-tf-danger: var(--aui-danger, #ff8a7a);
  --ui-tf-danger-edge: color-mix(in srgb, var(--aui-red, #ff6b5f) 45%, transparent);
  --ui-tf-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-tf-danger-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 6%, transparent);
  --ui-tf-success: var(--aui-success, #7dcf9f);
  --ui-tf-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Nt({height:e=28}){return(0,K.jsx)(`span`,{role:`img`,"aria-label":`ROIzor`,className:`logo`,style:{height:e,width:Math.round(e*182/39)}})}var J=e=>e.map(([e,t])=>[e,{...t,fill:`none`,stroke:`currentColor`,strokeWidth:2,strokeLinecap:`round`,strokeLinejoin:`round`}]),Pt=J(g),Ft=J(qe);J(c);var It=J(Re),Lt=J(tt),Rt=J(ee),zt=J(p);J(se),J(r);var Bt=J(w),Vt=J(R),Ht=J(T),Ut=J(ae),Wt=J(Ce),Gt=J(_),Kt=J(H);J(W);var qt=J(h),Jt=J(Be),Yt=J(Oe),Xt=J(ie);J(l);var Zt=J(m),Qt=J(B),$t=J(fe),en=J(v);J(z);var tn=J(Ne),nn=J(Pe);J(Ze),J(Je),J(oe),J(ce);var rn=J(s),an=J(Me),on=J(o),sn=J(Ae),cn=J(ze),ln=J(te),un=J(de),dn=J(_e),fn=J(Fe),pn=J(ke),mn=J($e),hn=J(D),gn=J(be),_n=J(u),vn=J(O),yn=J(Ee),bn=J(f),xn=J(Ye),Sn=J(He),Cn=J(he),wn=J(V),Tn=J(U),En=J(F),Dn=J(b),On=J(M),kn=J(E),An=J(we),jn=J(i),Mn=J(A),Nn=J(L),Pn=J(Se),Fn=J(le),In=J(ve),Ln=J(re),Rn=J(Ie),zn=J(ge),Bn=J(pe),Vn=J(Ge),Hn=J(Ve),Un=J(Ue),Wn=J(me),Gn=J(n),Kn=J(N),qn=J(ne),Jn=J(x),Yn=J(Le),Xn=J(a),Zn=J(et),Qn=J(P),$n=J(C),er=J(S),tr=J(y),nr=J(j),rr=J(Te),ir=J(k),ar=J(d),or=J(I),sr=J(Xe),cr=J(Qe),lr=J(Ke),ur=J(ye),dr=J(We),fr=J(De),pr=J(ue),mr=J(xe),hr=J(je);function gr({name:e,src:t,size:n=32,shape:r,status:i,kind:a=`person`,seed:o,color:s,working:c,className:l,style:u,...d}){let[f,p]=(0,G.useState)(null),[m,h]=(0,G.useState)(null),g=a===`agent`,_=_r.includes(n)?n:32,v=r===`circle`||r===`square`?r:g?`square`:`circle`,y=(o??e??``).trim(),b=!!t&&f!==t,x=b&&m===t,S=e?.trim(),C=d[`aria-label`]??(S?i&&vr[i]?`${S}, ${vr[i]}`:S:void 0);return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-avatar`,precedence:`default`,children:Ar}),(0,K.jsxs)(`span`,{className:[`ui-avt`,l].filter(Boolean).join(` `),"data-size":_,"data-shape":v,"data-kind":g?`agent`:`person`,"data-hue":g||!y?void 0:yr(y),"data-ready":x?``:void 0,"data-working":g&&c?``:void 0,role:C?`img`:void 0,"aria-label":C,"aria-hidden":!C||void 0,style:g&&s?{"--ui-avt-mark":s,...u}:u,...d,children:[(0,K.jsxs)(`span`,{className:`ui-avt__face`,children:[g?(0,K.jsx)(kr,{cells:Or(y||`agent`)}):(0,K.jsx)(Er,{name:e??``}),b&&(0,K.jsx)(`img`,{className:`ui-avt__img`,src:t,alt:``,loading:`lazy`,decoding:`async`,draggable:!1,onLoad:()=>h(t),onError:()=>p(t),ref:e=>{e?.complete&&e.naturalWidth>0&&h(t)}})]}),i&&vr[i]&&(0,K.jsx)(`span`,{className:`ui-avt__status`,"data-status":i,"aria-hidden":`true`})]})]})}var _r=[20,24,32,40],vr={online:`online`,away:`away`,busy:`busy`},yr=e=>{let t=7;for(let n of e)t=t*31+n.codePointAt(0)>>>0;return String(t%8)},br,xr=e=>{if(br===void 0){let e=Intl.Segmenter;br=e?new e(void 0,{granularity:`grapheme`}):null}return br?Array.from(br.segment(e),e=>e.segment):Array.from(e)},Sr=/[\p{L}\p{N}]/u,Cr=/\p{Extended_Pictographic}|\p{Regional_Indicator}/u,wr=/^(jr|sr|ii|iii|iv|vi|phd|md|esq)\.?$/i;function Tr(e){let t=e.trim().split(/\s+/).filter(Boolean);if(!t.length)return``;let n=xr(t[0])[0];if(n&&Cr.test(n)&&!Sr.test(n))return n;let r=t.filter((e,t,n)=>!(t>0&&t===n.length-1&&wr.test(e))).map(e=>xr(e).find(e=>Sr.test(e))).filter(e=>!!e);return r.length?(r.length>1?r[0]+r[r.length-1]:r[0]).toLocaleUpperCase():n??``}function Er({name:e}){let t=Tr(e);return(0,K.jsx)(`span`,{className:`ui-avt__initials`,dir:`auto`,"aria-hidden":`true`,children:t||(0,K.jsxs)(`svg`,{className:`ui-avt__anon`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:1.8,strokeLinecap:`round`,strokeLinejoin:`round`,children:[(0,K.jsx)(`path`,{d:`M20 21C19.713 17.269 16.729 14.315 12.995 14.066L12 14C11.645 14.01 11.313 14.023 11.001 14.038C7.3 14.219 4.284 17.306 4 21`}),(0,K.jsx)(`circle`,{cx:`12`,cy:`7`,r:`4`})]})})}var Dr=[0,120,240,120,240,360,240,360,480],Or=e=>{let t=0;for(let n of e)t=t*31+n.charCodeAt(0)>>>0;for(let e=0;e<64;e++){let n=t>>e%26&63,r=[0,1,2].flatMap(e=>{let t=n>>e*2&1;return[t,n>>e*2+1&1,t]});if(r.filter(Boolean).length>=5)return r;t=t*0x41c64e6d+12345>>>0}return[1,0,1,0,1,0,1,0,1]};function kr({cells:e}){return(0,K.jsx)(`span`,{className:`ui-avt__mark`,"aria-hidden":`true`,children:e.map((e,t)=>(0,K.jsx)(`i`,{"data-on":e?``:void 0,style:{animationDelay:`${Dr[t]}ms`}},t))})}var Ar=`
/* Colors as variables – override them on .ui-avt or .ui-avt__group (see Theming in the docs) */
.ui-avt,
.ui-avt__group {
  --ui-avt-ink: var(--aui-ink, #171717);
  --ui-avt-text: #616161;
  --ui-avt-fill: var(--aui-subtle, #f0f0f0);
  --ui-avt-tile: var(--aui-surface, #ffffff);
  --ui-avt-edge: rgba(0, 0, 0, 0.1);
  --ui-avt-tile-low: #f7f7f8;
  /* The ring that cuts each avatar out of the one before – set it to the background the group sits on */
  --ui-avt-ring: var(--aui-surface, #ffffff);
  --ui-avt-mark: rgba(0, 96, 226, 0.78);
  --ui-avt-online: var(--aui-green, #5fc88a);
  --ui-avt-away: var(--aui-amber, #e8b000);
  --ui-avt-busy: var(--aui-red, #f04438);
  /* The soft colors behind initials: lightness and saturation of the tint and of the letters */
  --ui-avt-bg-l: 92%;
  --ui-avt-bg-s: 70%;
  --ui-avt-fg-l: 36%;
  --ui-avt-fg-s: 48%;

  --s: 32px;
  --fs: 12px;
  --dot: 9px;
  --sq: 4px;
  --gap: 2px;
}
.ui-avt[data-size="20"], .ui-avt__group[data-size="20"] { --s: 20px; --fs: 8.5px; --dot: 6px; --sq: 3px; --gap: 1px; }
.ui-avt[data-size="24"], .ui-avt__group[data-size="24"] { --s: 24px; --fs: 10px; --dot: 7px; --sq: 3px; --gap: 1.5px; }
.ui-avt[data-size="40"], .ui-avt__group[data-size="40"] { --s: 40px; --fs: 14px; --dot: 10px; --sq: 5px; --gap: 2.5px; }

.ui-avt {
  position: relative;
  display: inline-grid;
  flex: none;
  box-sizing: border-box;
  width: var(--s);
  height: var(--s);
  vertical-align: middle;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}
.ui-avt__face {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--ui-avt-fill);
  color: var(--ui-avt-text);
}
/* Rounded squares keep the same curve at every size: 30% of the side */
.ui-avt[data-shape="square"] .ui-avt__face { border-radius: calc(var(--s) * 0.3); }

/* Initials sit on a soft color of their own, picked from the name */
.ui-avt[data-hue] .ui-avt__face {
  background: hsl(var(--h) var(--ui-avt-bg-s) var(--ui-avt-bg-l));
  color: hsl(var(--h) var(--ui-avt-fg-s) var(--ui-avt-fg-l));
}
.ui-avt[data-hue="0"] { --h: 214; }
.ui-avt[data-hue="1"] { --h: 152; }
.ui-avt[data-hue="2"] { --h: 40; }
.ui-avt[data-hue="3"] { --h: 22; }
.ui-avt[data-hue="4"] { --h: 330; }
.ui-avt[data-hue="5"] { --h: 268; }
.ui-avt[data-hue="6"] { --h: 174; }
.ui-avt[data-hue="7"] { --h: 196; }

.ui-avt__initials {
  grid-area: 1 / 1;
  font-size: var(--fs);
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0;
  white-space: nowrap;
}
.ui-avt__anon {
  display: block;
  width: calc(var(--s) * 0.55);
  height: calc(var(--s) * 0.55);
}

/* The picture covers the initials once it has loaded – they show while it loads and when it fails */
.ui-avt__img {
  grid-area: 1 / 1;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 180ms ease;
}
.ui-avt[data-ready] .ui-avt__img { opacity: 1; }
.ui-avt[data-ready] .ui-avt__initials { visibility: hidden; }

/* A hairline on top of pictures and agent tiles, so white edges don't melt into a white page */
.ui-avt[data-ready] .ui-avt__face::after,
.ui-avt[data-kind="agent"] .ui-avt__face::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--ui-avt-edge);
  pointer-events: none;
}

/* Agent: its own pixel mark on a white tile with a soft lift */
.ui-avt[data-kind="agent"] .ui-avt__face { background: linear-gradient(var(--ui-avt-tile), var(--ui-avt-tile-low)); }
.ui-avt__mark {
  grid-area: 1 / 1;
  display: grid;
  grid-template-columns: repeat(3, var(--sq));
  grid-auto-rows: var(--sq);
  gap: var(--gap);
}
.ui-avt__mark i {
  border-radius: calc(var(--sq) / 4);
  background: var(--ui-avt-mark);
  opacity: 0;
  transition: opacity 240ms ease;
}
.ui-avt__mark i[data-on] { opacity: 1; }
/* Working: every square twinkles, in a diagonal wave */
.ui-avt[data-working] .ui-avt__mark i { animation: ui-avt-pixel 1.2s ease-in-out infinite both; }
.ui-avt[data-working] .ui-avt__mark i:not([data-on]) { opacity: 0.16; }
@keyframes ui-avt-pixel {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}

/* Status: a dot on the corner, cut out of the avatar by a ring in the background color */
.ui-avt__status {
  position: absolute;
  inset-inline-end: 0;
  bottom: 0;
  width: var(--dot);
  height: var(--dot);
  border-radius: 50%;
  background: var(--ui-avt-online);
  box-shadow: 0 0 0 1.5px var(--ui-avt-ring);
}
.ui-avt[data-shape="square"] .ui-avt__status { inset-inline-end: -2px; bottom: -2px; }
.ui-avt__status[data-status="away"] { background: var(--ui-avt-away); }
.ui-avt__status[data-status="busy"] { background: var(--ui-avt-busy); }

/* Group: each one overlaps the one before by a quarter, a ring in the background color between them */
.ui-avt__group {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  isolation: isolate;
}
.ui-avt__group > .ui-avt .ui-avt__face { box-shadow: 0 0 0 2px var(--ui-avt-ring); }
.ui-avt__group > :is(.ui-avt, .ui-avt__more) + :is(.ui-avt, .ui-avt__more) { margin-inline-start: calc(var(--s) / -4); }
.ui-avt__more {
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  min-width: var(--s);
  height: var(--s);
  padding: 0 4px;
  border-radius: 999px;
  /* The gray tint laid over the ring color, so the face behind it doesn't show through */
  background: linear-gradient(var(--ui-avt-fill), var(--ui-avt-fill)), var(--ui-avt-ring);
  box-shadow: 0 0 0 2px var(--ui-avt-ring);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--fs);
  font-weight: 600;
  line-height: 1;
  color: var(--ui-avt-text);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
.ui-avt__more[data-shape="square"] { border-radius: calc(var(--s) * 0.3); }

@media (prefers-reduced-motion: reduce) {
  .ui-avt__img { transition: none; }
  .ui-avt__mark i { transition: none; }
  .ui-avt[data-working] .ui-avt__mark i { animation: none; }
  .ui-avt[data-working] .ui-avt__mark i:not([data-on]) { opacity: 0; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) :is(.ui-avt, .ui-avt__group) {
  --ui-avt-ink: var(--aui-ink, #ededed);
  --ui-avt-text: #a1a1a6;
  --ui-avt-fill: var(--aui-subtle, #26262a);
  --ui-avt-tile: var(--aui-surface, #222226);
  --ui-avt-tile-low: #1b1b1e;
  --ui-avt-edge: rgba(255, 255, 255, 0.1);
  --ui-avt-ring: var(--aui-surface, #19191b);
  --ui-avt-mark: rgba(77, 141, 255, 0.85);
  --ui-avt-online: var(--aui-green, #7dcf9f);
  --ui-avt-away: var(--aui-amber, #e6c24d);
  --ui-avt-busy: var(--aui-red, #ff6b5f);
  --ui-avt-bg-l: 24%;
  --ui-avt-bg-s: 28%;
  --ui-avt-fg-l: 80%;
  --ui-avt-fg-s: 60%;
}
`;function Y({tone:e=`neutral`,size:t=`sm`,dot:n,live:r,icon:i,count:a,max:o=99,className:s,children:c,...l}){let u=jr.includes(e)?e:`neutral`,d=t===`md`?`md`:`sm`,f=typeof a==`number`&&Number.isFinite(a),p=f?null:r||n?`dot`:i!=null&&i!==!1?`icon`:null;return!f&&!p&&(c==null||c===!1||c===``)?null:(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-badge`,precedence:`default`,children:Ir}),(0,K.jsxs)(`span`,{className:[`ui-bdg`,s].filter(Boolean).join(` `),"data-tone":u,"data-size":d,"data-count":f?``:void 0,"data-lead":p??void 0,...l,children:[p===`dot`&&(0,K.jsx)(`span`,{className:`ui-bdg__dot`,"data-live":r?``:void 0,"aria-hidden":`true`}),p===`icon`&&(0,K.jsx)(`span`,{className:`ui-bdg__icon`,"aria-hidden":`true`,children:(0,K.jsx)(Pr,{icon:i})}),f?Mr(a,o):(0,K.jsx)(`span`,{className:`ui-bdg__label`,children:c})]})]})}var jr=[`neutral`,`info`,`success`,`warning`,`danger`,`purple`],Mr=(e,t)=>{let n=Math.max(0,Math.floor(e)),r=Math.max(0,Math.floor(Number.isFinite(t)?t:99)),i=e=>new Intl.NumberFormat().format(e);return n>r?`${i(r)}+`:i(n)},Nr=e=>Array.isArray(e)&&e.length>0&&e.every(e=>Array.isArray(e)&&typeof e[0]==`string`);function Pr({icon:e}){return Nr(e)?(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,focusable:`false`,children:e.map(([e,{key:t,...n}],r)=>(0,G.createElement)(e,{...n,key:String(t??r),...`strokeWidth`in n?{strokeWidth:Fr}:null}))}):(0,K.jsx)(K.Fragment,{children:e})}var Fr=2,Ir=`
/* Colors as variables – override them on .ui-bdg (see Theming in the docs) */
.ui-bdg {
  --ui-bdg-neutral-bg: var(--aui-subtle, #f0f0f0);
  --ui-bdg-neutral-fg: #616161;
  --ui-bdg-neutral-dot: #a3a3a3;
  --ui-bdg-info-bg: var(--aui-info-soft, #eaf1ff);
  --ui-bdg-info-fg: var(--aui-info, #2456d6);
  --ui-bdg-success-bg: var(--aui-success-soft, #e6f6ed);
  --ui-bdg-success-fg: var(--aui-success, #1e8a4f);
  --ui-bdg-warning-bg: var(--aui-warning-soft, #fff1e0);
  --ui-bdg-warning-fg: var(--aui-warning, #b25e00);
  --ui-bdg-danger-bg: var(--aui-danger-soft, #fdecea);
  --ui-bdg-danger-fg: var(--aui-danger, #c4320a);
  --ui-bdg-purple-bg: #f4ebfd;
  --ui-bdg-purple-fg: #8a35d6;

  --bg: var(--ui-bdg-neutral-bg);
  --fg: var(--ui-bdg-neutral-fg);
  --dot: currentColor;
  --h: 20px;
  --pad: 8px;
  --lead: 6px;
  --mark: 12px;

  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  max-width: 100%;
  height: var(--h);
  padding: 0 var(--pad);
  border-radius: 999px;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: 0;
  white-space: nowrap;
  vertical-align: middle;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
.ui-bdg[data-size="md"] {
  --h: 22px;
  --pad: 9px;
  --lead: 7px;
  --mark: 13px;
  gap: 5px;
  font-size: 12px;
}
/* A dot or icon in front sits a little closer to the edge, so it looks as far in as the text on the other side */
.ui-bdg[data-lead] {
  padding-inline-start: var(--lead);
}

.ui-bdg[data-tone="neutral"] { --dot: var(--ui-bdg-neutral-dot); }
.ui-bdg[data-tone="info"] { --bg: var(--ui-bdg-info-bg); --fg: var(--ui-bdg-info-fg); }
.ui-bdg[data-tone="success"] { --bg: var(--ui-bdg-success-bg); --fg: var(--ui-bdg-success-fg); }
.ui-bdg[data-tone="warning"] { --bg: var(--ui-bdg-warning-bg); --fg: var(--ui-bdg-warning-fg); }
.ui-bdg[data-tone="danger"] { --bg: var(--ui-bdg-danger-bg); --fg: var(--ui-bdg-danger-fg); }
.ui-bdg[data-tone="purple"] { --bg: var(--ui-bdg-purple-bg); --fg: var(--ui-bdg-purple-fg); }

/* Long text ends in … instead of pushing the row wider */
.ui-bdg__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-bdg__dot {
  position: relative;
  flex: none;
  width: 6px;
  height: 6px;
  margin: 0 1px;
  border-radius: 50%;
  background: var(--dot);
}
/* Live: a soft halo grows out of the dot and fades, over and over */
.ui-bdg__dot[data-live]::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--dot);
  animation: ui-bdg-live 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
@keyframes ui-bdg-live {
  0% { transform: scale(1); opacity: 0.5; }
  70%, 100% { transform: scale(2.6); opacity: 0; }
}

.ui-bdg__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--mark);
  height: var(--mark);
}
.ui-bdg__icon > svg,
.ui-bdg__icon > img {
  display: block;
  width: 100%;
  height: 100%;
}

/* Count: round, at least as wide as it is high, the number centred */
.ui-bdg[data-count] {
  justify-content: center;
  min-width: var(--h);
  padding: 0 6px;
}

@media (prefers-reduced-motion: reduce) {
  .ui-bdg__dot[data-live]::after {
    animation: none;
    opacity: 0;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-bdg {
  --ui-bdg-neutral-bg: var(--aui-subtle, #26262a);
  --ui-bdg-neutral-fg: #a1a1a6;
  --ui-bdg-neutral-dot: #6b6b72;
  --ui-bdg-info-bg: var(--aui-info-soft, #16243f);
  --ui-bdg-info-fg: var(--aui-info, #8ab4ff);
  --ui-bdg-success-bg: var(--aui-success-soft, #123020);
  --ui-bdg-success-fg: var(--aui-success, #5fc88a);
  --ui-bdg-warning-bg: var(--aui-warning-soft, #3a2610);
  --ui-bdg-warning-fg: var(--aui-warning, #ffb35c);
  --ui-bdg-danger-bg: var(--aui-danger-soft, #3b1c14);
  --ui-bdg-danger-fg: var(--aui-danger, #ff8a7a);
  --ui-bdg-purple-bg: #2a1c3d;
  --ui-bdg-purple-fg: #c9a2f5;
}
`;function Lr({icon:e,label:t,variant:n=`ghost`,size:r=`md`,pressed:i,title:a,className:o,type:s=`button`,...c}){let l=Rr.includes(n)?n:`ghost`,u=r===`sm`?`sm`:`md`;return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-icon-button`,precedence:`default`,children:Hr}),(0,K.jsx)(`button`,{type:s,className:[`ui-icb`,o].filter(Boolean).join(` `),"data-variant":l,"data-size":u,"aria-label":t,title:a??t,"aria-pressed":i,...c,children:(0,K.jsx)(`span`,{className:`ui-icb__icon`,"aria-hidden":`true`,children:(0,K.jsx)(Br,{icon:e})})})]})}var Rr=[`ghost`,`secondary`,`primary`],zr=e=>Array.isArray(e)&&e.length>0&&e.every(e=>Array.isArray(e)&&typeof e[0]==`string`);function Br({icon:e}){return zr(e)?(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,focusable:`false`,children:e.map(([e,{key:t,...n}],r)=>(0,G.createElement)(e,{...n,key:String(t??r),...`strokeWidth`in n?{strokeWidth:Vr}:null}))}):(0,K.jsx)(K.Fragment,{children:e})}var Vr=1.75,Hr=`
/* Colors as variables – override them on .ui-icb (see Theming in the docs) */
.ui-icb {
  --ui-icb-icon: var(--aui-muted, #737373);
  --ui-icb-ink: var(--aui-ink, #171717);
  --ui-icb-hover: #404040;
  --ui-icb-fill: #f0f0f0;
  --ui-icb-pressed: #e8e8e8;
  --ui-icb-surface: var(--aui-surface, #ffffff);
  --ui-icb-surface-hover: #fafafa;
  --ui-icb-surface-shadow: rgba(0, 0, 0, 0.06);
  --ui-icb-line: var(--aui-border, #e5e5e5);
  --ui-icb-on-ink: #fafafa;
  --ui-icb-dark-top: #323137;
  --ui-icb-dark-bottom: #201e25;
  --ui-icb-dark-hover-top: #3c3b42;
  --ui-icb-dark-hover-bottom: #29272f;
  --ui-icb-edge-top: #4b4951;
  --ui-icb-edge-mid: #31303a;
  --ui-icb-edge-bottom: #18171b;
  --ui-icb-ring: #0d0d0d;
  --ui-icb-dark-shadow: rgba(0, 0, 0, 0.1);
  --ui-icb-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-icb-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --size: 40px;
  --icon: 18px;
  --radius: var(--aui-radius, 12px);

  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  box-sizing: border-box;
  width: var(--size);
  height: var(--size);
  padding: 0;
  margin: 0;
  border: 1px solid transparent;
  border-radius: var(--radius);
  background: transparent;
  color: var(--ui-icb-icon);
  font: inherit;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms var(--ui-icb-ease),
    opacity 160ms ease;
}
.ui-icb[data-size="sm"] {
  --size: 32px;
  --icon: 16px;
  --radius: calc(var(--aui-radius, 12px) - 2px);
}

.ui-icb__icon {
  display: grid;
  place-items: center;
  width: var(--icon);
  height: var(--icon);
  pointer-events: none;
}
.ui-icb__icon > svg,
.ui-icb__icon > img {
  display: block;
  width: 100%;
  height: 100%;
}

/* ghost: just the icon, the gray layer appears on hover */
.ui-icb[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--ui-icb-fill);
  color: var(--ui-icb-hover);
}
.ui-icb[data-variant="ghost"][aria-pressed="true"] {
  background: var(--ui-icb-pressed);
  color: var(--ui-icb-ink);
}

/* secondary: white with the card outline */
.ui-icb[data-variant="secondary"] {
  background: var(--ui-icb-surface);
  border-color: var(--ui-icb-line);
  box-shadow: 0 1px 2px var(--ui-icb-surface-shadow);
}
.ui-icb[data-variant="secondary"]:hover:not(:disabled) {
  background: var(--ui-icb-surface-hover);
  color: var(--ui-icb-hover);
}
/* Pressed sinks into the gray layer, the shadow goes */
.ui-icb[data-variant="secondary"][aria-pressed="true"] {
  background: var(--ui-icb-fill);
  box-shadow: none;
  color: var(--ui-icb-ink);
}

/* primary: a dark gradient with a light edge running down the border and a 1px ring, like the Button */
.ui-icb[data-variant="primary"] {
  background:
    linear-gradient(var(--ui-icb-dark-top), var(--ui-icb-dark-bottom)) padding-box,
    linear-gradient(var(--ui-icb-edge-top), var(--ui-icb-edge-mid), var(--ui-icb-edge-bottom)) border-box;
  color: var(--ui-icb-on-ink);
  box-shadow:
    0 0 0 1px var(--ui-icb-ring),
    0 2px 4px var(--ui-icb-dark-shadow);
}
.ui-icb[data-variant="primary"]:hover:not(:disabled) {
  background:
    linear-gradient(var(--ui-icb-dark-hover-top), var(--ui-icb-dark-hover-bottom)) padding-box,
    linear-gradient(var(--ui-icb-edge-top), var(--ui-icb-edge-mid), var(--ui-icb-edge-bottom)) border-box;
}

.ui-icb:active:not(:disabled) {
  transform: scale(0.95);
}
.ui-icb:focus-visible {
  outline: 2px solid var(--ui-icb-focus);
  outline-offset: 2px;
}
.ui-icb:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Touch screens: the small size gets an invisible ring around it that takes the tap (40 × 40) */
@media (pointer: coarse) {
  .ui-icb[data-size="sm"]::after {
    content: "";
    position: absolute;
    inset: -5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-icb {
    transition-duration: 1ms;
  }
  .ui-icb:active:not(:disabled) {
    transform: none;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-icb {
  --ui-icb-icon: var(--aui-muted, #8f8f8f);
  --ui-icb-ink: var(--aui-ink, #ededed);
  --ui-icb-hover: #ededed;
  --ui-icb-fill: rgba(255, 255, 255, 0.06);
  --ui-icb-pressed: rgba(255, 255, 255, 0.1);
  --ui-icb-surface: var(--aui-surface, #232326);
  --ui-icb-surface-hover: #2a2a2d;
  --ui-icb-surface-shadow: rgba(0, 0, 0, 0.4);
  --ui-icb-line: var(--aui-border, rgba(255, 255, 255, 0.1));
  /* primary inverts: a light gradient with dark glyph */
  --ui-icb-on-ink: #121213;
  --ui-icb-dark-top: #f4f4f5;
  --ui-icb-dark-bottom: #e4e4e7;
  --ui-icb-dark-hover-top: #ffffff;
  --ui-icb-dark-hover-bottom: #ececef;
  --ui-icb-edge-top: #ffffff;
  --ui-icb-edge-mid: #ececef;
  --ui-icb-edge-bottom: #d4d4d8;
  --ui-icb-ring: rgba(0, 0, 0, 0.6);
  --ui-icb-dark-shadow: rgba(0, 0, 0, 0.4);
  --ui-icb-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`,Ur=12;function Wr({notices:e,onDismiss:t,className:n}){let[r,i]=(0,G.useState)(e),[a,o]=(0,G.useState)(new Set),s=(0,G.useRef)(new Set),[c,l]=(0,G.useState)(e);e!==c&&(l(e),i(e.filter(e=>!s.current.has(e.id))));let[u,d]=(0,G.useState)({}),f=(0,G.useRef)(new Map),p=r.filter(e=>!a.has(e.id)),m=Math.min(p.length-1,2);(0,G.useLayoutEffect)(()=>{let e=()=>{let e={};f.current.forEach((t,n)=>e[n]=t.scrollHeight+t.offsetHeight-t.clientHeight),d(e)};e();let t=new ResizeObserver(e);return f.current.forEach(e=>t.observe(e)),()=>t.disconnect()},[r]);let h=e=>{o(t=>new Set(t).add(e.id)),t?.(e),window.setTimeout(()=>{s.current.add(e.id),i(t=>t.filter(t=>t.id!==e.id)),o(t=>{let n=new Set(t);return n.delete(e.id),n})},320)},g=p[0]?u[p[0].id]??0:0;return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-notification-stack`,precedence:`default`,children:Jr}),(0,K.jsx)(`section`,{className:[`ui-ns`,n].filter(Boolean).join(` `),"aria-label":`Notifications`,style:{height:p.length?g+m*Ur:0},children:r.map(e=>{let t=p.findIndex(t=>t.id===e.id),n=t===-1,r=Math.max(0,t);if(!n&&r>3)return null;let i=!n&&r>0,a=n||r===0?0:g-Math.min(u[e.id]??g,g)+Math.min(r,2)*Ur,o=n?1:1-Math.min(r,2)*.05;return(0,K.jsxs)(`article`,{ref:t=>{t?f.current.set(e.id,t):f.current.delete(e.id)},className:`ui-ns__card`,"data-depth":n?void 0:r,"data-leaving":n||void 0,"aria-labelledby":`${e.id}-title`,"aria-hidden":i||void 0,inert:i||n,style:{zIndex:n?10:10-r,transform:n?void 0:`translateY(${a}px) scale(${o})`,opacity:r>2?0:void 0,maxHeight:i&&g?g:void 0},children:[(0,K.jsx)(Gr,{kind:e.pattern??`orbit`}),(0,K.jsxs)(`div`,{className:`ui-ns__body`,children:[(0,K.jsxs)(`div`,{className:`ui-ns__top`,children:[e.badge?(0,K.jsx)(`span`,{className:`ui-ns__badge`,dir:`auto`,title:e.badge,children:e.badge}):(0,K.jsx)(`span`,{}),(0,K.jsx)(`button`,{type:`button`,className:`ui-ns__close`,"aria-label":`Dismiss ${e.title}`,onClick:t=>{t.stopPropagation(),h(e)},children:(0,K.jsx)(Kr,{})})]}),(0,K.jsx)(`h3`,{id:`${e.id}-title`,className:`ui-ns__title`,dir:`auto`,children:e.title}),(0,K.jsx)(`p`,{className:`ui-ns__text`,dir:`auto`,children:e.text}),e.action&&(e.action.href?(0,K.jsxs)(`a`,{className:`ui-ns__btn`,dir:`auto`,href:e.action.href,onClick:e.action.onClick,...e.action.external?{target:`_blank`,rel:`noreferrer`}:{},children:[e.action.label,e.action.external&&(0,K.jsx)(qr,{})]}):(0,K.jsx)(`button`,{type:`button`,className:`ui-ns__btn`,dir:`auto`,onClick:e.action.onClick,children:e.action.label}))]})]},e.id)})})]})}function Gr({kind:e}){return(0,K.jsxs)(`svg`,{className:`ui-ns__pattern`,viewBox:`0 0 220 160`,fill:`none`,"aria-hidden":`true`,children:[e===`orbit`&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`circle`,{cx:`190`,cy:`10`,r:`46`}),(0,K.jsx)(`circle`,{cx:`190`,cy:`10`,r:`86`}),(0,K.jsx)(`circle`,{cx:`190`,cy:`10`,r:`128`}),(0,K.jsx)(`path`,{d:`M60 160 220 0M0 58h220M150 0v160`}),(0,K.jsx)(`circle`,{cx:`150`,cy:`58`,r:`3.5`,className:`ui-ns__dot`})]}),e===`grid`&&(0,K.jsxs)(K.Fragment,{children:[[30,60,90,120,150,180,210].map(e=>(0,K.jsx)(`path`,{d:`M${e} 0v160`},`x${e}`)),[20,50,80,110,140].map(e=>(0,K.jsx)(`path`,{d:`M0 ${e}h220`},`y${e}`)),(0,K.jsx)(`rect`,{x:`150`,y:`50`,width:`30`,height:`30`,className:`ui-ns__fill`}),(0,K.jsx)(`circle`,{cx:`180`,cy:`50`,r:`3.5`,className:`ui-ns__dot`})]}),e===`rays`&&(0,K.jsxs)(K.Fragment,{children:[[0,1,2,3,4,5,6,7].map(e=>(0,K.jsx)(`path`,{d:`M210 6 L${210-Math.cos(e*Math.PI/16)*230} ${6+Math.sin(e*Math.PI/16)*230}`},e)),(0,K.jsx)(`path`,{d:`M120 6a90 90 0 0 0 90 90`}),(0,K.jsx)(`circle`,{cx:`146`,cy:`70`,r:`3.5`,className:`ui-ns__dot`})]})]})}var Kr=()=>(0,K.jsx)(`svg`,{viewBox:`0 0 16 16`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.4`,strokeLinecap:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`m4 4 8 8M12 4l-8 8`})}),qr=()=>(0,K.jsx)(`svg`,{viewBox:`0 0 16 16`,width:`14`,height:`14`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.4`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M5 11 11 5M6 5h5v5`})}),Jr=`
.ui-ns {
  --ui-ns-card: var(--aui-surface, #ffffff);
  --ui-ns-line: var(--aui-border, #e5e5e5);
  --ui-ns-ink: var(--aui-ink, #171717);
  --ui-ns-muted: var(--aui-muted, #737373);
  --ui-ns-art: #e3e3e3;
  --ui-ns-accent: var(--aui-blue, #4fb0fe);
  --ui-ns-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-ns-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  position: relative;
  box-sizing: border-box;
  width: 100%;
  max-width: 380px;
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  color: var(--ui-ns-ink);
  -webkit-font-smoothing: antialiased;
  transition: height 460ms var(--ui-ns-ease);
}
.ui-ns *, .ui-ns *::before, .ui-ns *::after { box-sizing: border-box; }

.ui-ns__card {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  overflow: hidden;
  background: var(--ui-ns-card);
  border: 1px solid var(--ui-ns-line);
  border-radius: calc(var(--aui-radius-lg, 16px) + 4px);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.03),
    0 8px 24px rgba(0, 0, 0, 0.035);
  transform-origin: 50% 100%;
  transition:
    transform 460ms var(--ui-ns-ease),
    opacity 300ms ease,
    box-shadow 300ms ease;
}
/* Cards behind show only their edge */
.ui-ns__card > * { transition: opacity 260ms ease; }
.ui-ns__card:not([data-depth="0"]) > * { opacity: 0; }
.ui-ns__card[data-leaving] {
  opacity: 0;
  transform: translateX(40px) scale(0.98) !important;
  transition: transform 320ms var(--ui-ns-ease), opacity 240ms ease;
}

.ui-ns__pattern {
  position: absolute;
  top: 0;
  right: 0;
  width: 220px;
  height: 160px;
  stroke: var(--ui-ns-art);
  stroke-width: 1;
  pointer-events: none;
  /* Only the top-right corner, fading out towards the text */
  -webkit-mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
  mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
}
.ui-ns__dot { fill: #d4d4d4; stroke: none; }
.ui-ns__fill { fill: #f5f5f5; }

.ui-ns__body {
  position: relative;
  padding: 18px 20px 20px;
}
.ui-ns__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
  margin-bottom: 14px;
}
.ui-ns__badge {
  padding: 2px 9px;
  border-radius: 999px;
  background: #fff;
  box-shadow: inset 0 0 0 1px var(--ui-ns-line);
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--aui-muted, #525252);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ns__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  margin: -2px -6px 0 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--aui-radius-sm, 7px) + 1px);
  background: transparent;
  color: var(--ui-ns-muted);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-ns__close:hover { background: var(--aui-subtle, rgba(0, 0, 0, 0.05)); color: var(--ui-ns-ink); }
.ui-ns__title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  letter-spacing: -0.01em;
  text-align: start;
  overflow-wrap: anywhere;
}
.ui-ns__text {
  margin: 6px 0 0;
  max-width: 34ch;
  font-size: 14px;
  line-height: 21px;
  color: var(--ui-ns-muted);
  text-align: start;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
.ui-ns__btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  /* Grows with a long label instead of leaving the card */
  min-height: 32px;
  max-width: 100%;
  margin-top: 16px;
  padding: 6px 12px;
  border: 0;
  border-radius: calc(var(--aui-radius, 10px) - 1px);
  background: var(--aui-surface, #fff);
  box-shadow: 0 0 0 1px var(--ui-ns-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--ui-ns-ink);
  text-align: start;
  overflow-wrap: anywhere;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 160ms ease, transform 160ms ease;
}
.ui-ns__btn:hover { background: #f7f7f7; }
.ui-ns__btn:active { transform: scale(0.98); }
.ui-ns__btn svg { flex: none; color: var(--ui-ns-muted); }
.ui-ns button:focus-visible,
.ui-ns a:focus-visible { outline: 2px solid var(--ui-ns-focus); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .ui-ns, .ui-ns__card, .ui-ns__card > * { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-ns {
  --ui-ns-card: var(--aui-surface, #232326);
  --ui-ns-line: var(--aui-border, rgba(255, 255, 255, 0.1));
  --ui-ns-ink: var(--aui-ink, #ededed);
  --ui-ns-muted: var(--aui-muted, #8f8f8f);
  --ui-ns-art: rgba(255, 255, 255, 0.08);
  --ui-ns-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-ns__card {
  box-shadow:
    var(--aui-shadow-card, 0 1px 2px rgba(0, 0, 0, 0.4),
    0 8px 24px rgba(0, 0, 0, 0.35));
}
:where(.dark, [data-theme="dark"]) .ui-ns__dot { fill: rgba(255, 255, 255, 0.22); }
:where(.dark, [data-theme="dark"]) .ui-ns__fill { fill: rgba(255, 255, 255, 0.04); }
:where(.dark, [data-theme="dark"]) .ui-ns__badge { background: #2a2a2d; color: var(--aui-muted, #c4c4c4); }
:where(.dark, [data-theme="dark"]) .ui-ns__close:hover { background: var(--aui-subtle, rgba(255, 255, 255, 0.06)); }
:where(.dark, [data-theme="dark"]) .ui-ns__btn {
  background: var(--aui-surface, #2a2a2d);
  box-shadow: 0 0 0 1px var(--ui-ns-line), 0 1px 2px rgba(0, 0, 0, 0.4);
}
:where(.dark, [data-theme="dark"]) .ui-ns__btn:hover { background: #313135; }
`;function Yr({open:e,onClose:t,children:n,side:r=`bottom`,align:i=`start`,offset:a=6,anchor:o,title:s,description:c,width:l,focusOnOpen:u=!0,unstyled:d,className:f,style:p,role:m=`dialog`,ref:h,...g}){let _=(0,G.useId)(),v=`${_}-title`,y=`${_}-desc`,b=(0,G.useRef)(null),x=(0,G.useRef)(t);x.current=t;let S=(0,G.useRef)(!e);e||(S.current=!0);let C=()=>o?.current??b.current?.parentElement??null,w=e=>!!e&&(!!b.current?.contains(e)||!!C()?.contains(e));if((0,G.useLayoutEffect)(()=>{let t=b.current;if(!e||!t)return;ei(t);let n=()=>{let e=C();e&&ni(t,e.getBoundingClientRect(),r,i,a)};n(),window.addEventListener(`resize`,n),window.addEventListener(`scroll`,n,!0);let o=typeof ResizeObserver>`u`?null:new ResizeObserver(n);return o?.observe(t),()=>{window.removeEventListener(`resize`,n),window.removeEventListener(`scroll`,n,!0),o?.disconnect(),ti(t)}},[e,r,i,a]),(0,G.useEffect)(()=>{let t=b.current;if(!e||!t)return;u&&S.current&&!t.contains(document.activeElement)&&(Zr(t)??t).focus({preventScroll:!0});let n=Qr(C(),t),r=t.contains(document.activeElement),i=()=>r=!0,a=e=>r=!!e.relatedTarget&&t.contains(e.relatedTarget);return t.addEventListener(`focusin`,i),t.addEventListener(`focusout`,a),()=>{t.removeEventListener(`focusin`,i),t.removeEventListener(`focusout`,a),r&&$r(n)}},[e]),(0,G.useEffect)(()=>{if(!e)return;let t=e=>{w(e.target)||x.current()},n=e=>{if(e.key!==`Escape`||e.defaultPrevented)return;let t=e.target?.closest?.(`[popover]`);if(t&&t!==b.current&&b.current?.contains(t))return;e.preventDefault(),e.stopPropagation();let n=w(document.activeElement),r=Qr(C(),b.current);x.current(),n&&r?.focus({preventScroll:!0})},r=e=>{let t=e.relatedTarget;w(e.target)&&t&&!w(t)&&x.current()};return document.addEventListener(`pointerdown`,t,!0),window.addEventListener(`keydown`,n,!0),document.addEventListener(`focusout`,r),()=>{document.removeEventListener(`pointerdown`,t,!0),window.removeEventListener(`keydown`,n,!0),document.removeEventListener(`focusout`,r)}},[e]),!e)return null;let T=Xr(s)||Xr(c);return(0,K.jsxs)(`div`,{...g,ref:e=>{b.current=e,typeof h==`function`?h(e):h&&(h.current=e)},className:[`ui-pop`,f].filter(Boolean).join(` `),"data-unstyled":d||void 0,role:m,"aria-labelledby":Xr(s)?v:g[`aria-labelledby`],"aria-describedby":Xr(c)?y:g[`aria-describedby`],tabIndex:-1,popover:`manual`,"data-side":r,"data-align":i,style:l==null?p:{...p,width:l,maxWidth:`calc(100vw - 16px)`},children:[(0,K.jsx)(`style`,{href:`ui-popover`,precedence:`default`,children:ri}),T&&(0,K.jsxs)(`div`,{className:`ui-pop__head`,children:[Xr(s)&&(0,K.jsx)(`p`,{className:`ui-pop__title`,id:v,children:s}),Xr(c)&&(0,K.jsx)(`p`,{className:`ui-pop__desc`,id:y,children:c})]}),n]})}var Xr=e=>e!=null&&typeof e!=`boolean`&&e!==``,Zr=e=>[...e.querySelectorAll(`input, textarea, select, button, [href], [tabindex]`)].find(e=>e.tabIndex>=0&&!e.disabled&&e.getClientRects().length>0);function Qr(e,t){if(!e)return null;if(e.matches(`button, [href], input, [tabindex]`))return e;for(let n of e.querySelectorAll(`button, [href], input, [tabindex]`))if(!t?.contains(n))return n;return null}var $r=e=>window.setTimeout(()=>{let t=document.activeElement;e?.isConnected&&(!t||t===document.body)&&e.focus({preventScroll:!0})});function ei(e){`showPopover`in e&&!e.matches(`:popover-open`)&&e.showPopover()}function ti(e){`hidePopover`in e&&e.isConnected&&e.matches(`:popover-open`)&&e.hidePopover()}function ni(e,t,n,r,i){let a=document.documentElement.clientWidth||window.innerWidth,o=window.innerHeight;e.style.maxHeight=``;let s=e.offsetWidth,c=e.offsetHeight,l={bottom:o-t.bottom-i-8,top:t.top-i-8,right:a-t.right-i-8,left:t.left-i-8},u={top:`bottom`,bottom:`top`,left:`right`,right:`left`},d=n,f=r;l[d]<(d===`top`||d===`bottom`?c:s)&&l[u[d]]>l[d]&&(d=u[d]),(d===`left`||d===`right`)&&l[d]<s&&(d=l.bottom>=l.top?`bottom`:`top`);let p,m;if(d===`top`||d===`bottom`){let n=Math.min(c,Math.max(120,l[d]));p=d===`bottom`?t.bottom+i:t.top-i-n,m=f===`start`?t.left:f===`end`?t.right-s:t.left+t.width/2-s/2,f===`start`&&m+s>a-8&&t.right-s>=8?(f=`end`,m=t.right-s):f===`end`&&m<8&&t.left+s<=a-8&&(f=`start`,m=t.left),m=Math.min(Math.max(8,m),a-8-s),c>n&&(e.style.maxHeight=`${n}px`)}else m=d===`right`?t.right+i:t.left-i-s,p=f===`start`?t.top:f===`end`?t.bottom-c:t.top+t.height/2-c/2,f===`start`&&p+c>o-8&&t.bottom-c>=8?(f=`end`,p=t.bottom-c):f===`end`&&p<8&&t.top+c<=o-8&&(f=`start`,p=t.top),p=Math.min(Math.max(8,p),Math.max(8,o-8-c)),c>o-16&&(e.style.maxHeight=`${o-16}px`);e.style.top=`${Math.round(p)}px`,e.style.left=`${Math.round(m)}px`,e.dataset.side=d,e.dataset.align=f}var ri=`
/* Colors and motion as variables – override them on .ui-pop (see Theming in the docs) */
.ui-pop {
  --ui-pop-surface: var(--aui-overlay, var(--aui-surface, #ffffff));
  --ui-pop-strong: var(--aui-ink, #171717);
  --ui-pop-ink: var(--aui-ink, #171717);
  --ui-pop-muted: var(--aui-muted, #8f8f8f);
  --ui-pop-shadow: var(--aui-shadow-popover, 0 0 0 1px rgba(0, 0, 0, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.18), 0 4px 12px -4px rgba(0, 0, 0, 0.06));
  --ui-pop-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* A white card in the top layer: a 1px edge and a deeper drop */
  position: fixed;
  inset: auto;
  z-index: 1000;
  display: block;
  box-sizing: border-box;
  max-height: calc(100vh - 16px);
  margin: 0;
  border: 0;
  transform-origin: top left;
  animation: ui-pop-in 220ms var(--ui-pop-ease) both;
  max-width: calc(100vw - 16px);
}
/* Unstyled: the browser's popover look switched off at no weight, so any class of yours wins */
:where(.ui-pop) { padding: 0; background: none; color: inherit; overflow: visible; }
/* The card itself – left out with unstyled, so your own classes draw it */
.ui-pop:not([data-unstyled]) {
  /* Fits its content up to 360px – a long URL or name wraps instead of stretching it; the width prop lifts the cap */
  max-width: min(360px, calc(100vw - 16px));
  padding: 16px;
  border-radius: calc(var(--aui-radius-lg, 10px) + 6px);
  background: var(--ui-pop-surface);
  box-shadow: var(--ui-pop-shadow);
  color: var(--ui-pop-ink);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  font-weight: 400;
  text-align: start;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-font-smoothing: antialiased;
}
.ui-pop::backdrop { display: none; }
.ui-pop:focus { outline: none; }
.ui-pop *, .ui-pop *::before, .ui-pop *::after { box-sizing: border-box; }

/* It grows out of the side and edge it is attached to */
.ui-pop[data-align="end"] { transform-origin: top right; }
.ui-pop[data-align="center"] { transform-origin: top center; }
.ui-pop[data-side="top"] { transform-origin: bottom left; animation-name: ui-pop-in-up; }
.ui-pop[data-side="top"][data-align="end"] { transform-origin: bottom right; }
.ui-pop[data-side="top"][data-align="center"] { transform-origin: bottom center; }
.ui-pop[data-side="right"] { transform-origin: top left; animation-name: ui-pop-in-right; }
.ui-pop[data-side="right"][data-align="end"] { transform-origin: bottom left; }
.ui-pop[data-side="right"][data-align="center"] { transform-origin: center left; }
.ui-pop[data-side="left"] { transform-origin: top right; animation-name: ui-pop-in-left; }
.ui-pop[data-side="left"][data-align="end"] { transform-origin: bottom right; }
.ui-pop[data-side="left"][data-align="center"] { transform-origin: center right; }

.ui-pop__head { display: grid; gap: 2px; min-width: 0; }
.ui-pop__head:not(:last-child) { margin-bottom: 14px; }
.ui-pop__title { margin: 0; font-weight: 500; color: var(--ui-pop-strong); overflow-wrap: anywhere; }
.ui-pop__desc { margin: 0; font-size: 12.5px; line-height: 17px; color: var(--ui-pop-muted); overflow-wrap: anywhere; }

@keyframes ui-pop-in { from { opacity: 0; transform: scale(0.96) translateY(-4px); } }
@keyframes ui-pop-in-up { from { opacity: 0; transform: scale(0.96) translateY(4px); } }
@keyframes ui-pop-in-right { from { opacity: 0; transform: scale(0.96) translateX(-4px); } }
@keyframes ui-pop-in-left { from { opacity: 0; transform: scale(0.96) translateX(4px); } }

/* Touch screens: 15px text, so it reads like the rest of a phone UI */
@media (pointer: coarse) {
  .ui-pop { padding: 16px; font-size: 15px; line-height: 22px; }
  .ui-pop__desc { font-size: 13px; line-height: 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-pop { animation-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-pop {
  --ui-pop-surface: var(--aui-overlay, var(--aui-surface, #19191b));
  --ui-pop-strong: var(--aui-ink, #ededed);
  --ui-pop-ink: var(--aui-ink, #ededed);
  --ui-pop-muted: var(--aui-muted, #8b8b92);
  --ui-pop-shadow: var(--aui-shadow-popover, 0 0 0 1px rgba(255, 255, 255, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.6));
  color-scheme: dark;
}
`,ii=new Intl.NumberFormat(`en`),ai=e=>typeof e==`number`&&Number.isFinite(e)?e:0;function oi({name:e,email:t,avatar:n,items:r=hi,setup:i,className:a}){let o=(0,G.useRef)(null),s=(Array.isArray(r)?r:[]).filter(e=>!!e&&typeof e==`object`),[c,l]=(0,G.useState)(!1),u=typeof e==`string`?e.trim():``,[d,f]=(0,G.useState)(!1),p=(0,G.useRef)(null);return(0,G.useEffect)(()=>{let e=p.current;if(!e)return;let t=new IntersectionObserver(([e])=>e.isIntersecting&&(f(!0),t.disconnect()),{threshold:.3});return t.observe(e),()=>t.disconnect()},[]),(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-profile-menu`,precedence:`default`,children:gi}),(0,K.jsxs)(`section`,{ref:p,className:[`ui-pm`,a].filter(Boolean).join(` `),"data-filled":d||void 0,children:[(0,K.jsxs)(`div`,{className:`ui-pm__card`,children:[(0,K.jsxs)(`header`,{className:`ui-pm__user`,children:[(0,K.jsx)(`span`,{className:`ui-pm__avatar`,onErrorCapture:()=>l(!0),children:n&&!c?n:(0,K.jsx)(pi,{})}),(0,K.jsxs)(`span`,{className:`ui-pm__who`,children:[u&&(0,K.jsx)(`span`,{className:`ui-pm__name`,dir:`auto`,title:u,children:u}),(0,K.jsx)(`span`,{className:`ui-pm__email`,dir:`auto`,title:t,children:t})]})]}),(0,K.jsx)(`div`,{ref:o,className:`ui-pm__items`,role:`menu`,"aria-label":`Account`,onKeyDown:e=>{let t=[...o.current?.querySelectorAll(`button`)??[]],n=t.indexOf(document.activeElement),r=e.key===`ArrowDown`?(n+1)%t.length:e.key===`ArrowUp`?(n-1+t.length)%t.length:e.key===`Home`?0:e.key===`End`?t.length-1:null;r!==null&&(e.preventDefault(),t[r]?.focus())},children:s.map((e,t)=>(0,K.jsxs)(`button`,{type:`button`,role:`menuitem`,className:`ui-pm__item`,onClick:e.onSelect,children:[(0,K.jsx)(`span`,{className:`ui-pm__icon`,children:e.icon}),(0,K.jsx)(`span`,{className:`ui-pm__label`,dir:`auto`,title:e.label,children:e.label}),e.badge&&(0,K.jsx)(`span`,{className:`ui-pm__badge`,dir:`auto`,title:e.badge,children:e.badge})]},`${e.id}-${t}`))})]}),i&&(0,K.jsx)(si,{...i})]})]})}function si({done:e,total:t,next:n,onContinue:r}){let i=Math.max(0,ai(t)),a=Math.min(i,Math.max(0,ai(e))),o=i>0?a/i:0,s=Math.round(o*100),c=n&&a<i;return(0,K.jsxs)(`div`,{className:`ui-pm__setup`,children:[(0,K.jsxs)(`div`,{className:`ui-pm__setup-head`,children:[(0,K.jsx)(`span`,{className:`ui-pm__setup-title`,children:`Profile setup`}),(0,K.jsxs)(`span`,{className:`ui-pm__setup-count`,children:[ii.format(a),`/`,ii.format(i)]})]}),(0,K.jsx)(`span`,{className:`ui-pm__track`,role:`progressbar`,"aria-label":`Profile setup`,"aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":s,children:(0,K.jsx)(`span`,{className:`ui-pm__fill`,style:{transform:`scaleX(${o})`}})}),c&&(0,K.jsxs)(`button`,{type:`button`,className:`ui-pm__next`,onClick:r,children:[(0,K.jsxs)(`span`,{className:`ui-pm__next-label`,dir:`auto`,title:n,children:[(0,K.jsx)(`span`,{className:`ui-pm__next-hint`,children:`Next:`}),` `,n]}),(0,K.jsx)(mi,{})]})]})}var ci=({children:e})=>(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:e}),li=()=>(0,K.jsxs)(ci,{children:[(0,K.jsx)(`path`,{d:`M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z`}),(0,K.jsx)(`circle`,{cx:`12`,cy:`12`,r:`3`})]}),ui=()=>(0,K.jsxs)(ci,{children:[(0,K.jsx)(`path`,{d:`M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z`}),(0,K.jsx)(`path`,{d:`M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8`})]}),di=()=>(0,K.jsxs)(ci,{children:[(0,K.jsx)(`rect`,{x:`3`,y:`3`,width:`7`,height:`7`,rx:`1.5`}),(0,K.jsx)(`rect`,{x:`3`,y:`14`,width:`7`,height:`7`,rx:`1.5`}),(0,K.jsx)(`rect`,{x:`14`,y:`14`,width:`7`,height:`7`,rx:`1.5`}),(0,K.jsx)(`path`,{d:`M17.5 3v7M14 6.5h7`})]}),fi=()=>(0,K.jsx)(ci,{children:(0,K.jsx)(`path`,{d:`M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9`})}),pi=()=>(0,K.jsxs)(`svg`,{viewBox:`0 0 40 40`,"aria-hidden":`true`,children:[(0,K.jsx)(`circle`,{cx:`20`,cy:`20`,r:`20`,fill:`currentColor`,opacity:`0.1`}),(0,K.jsx)(`circle`,{cx:`20`,cy:`16`,r:`4.75`,fill:`currentColor`}),(0,K.jsx)(`path`,{d:`M11.5 28.25c.9-4 4.3-6.75 8.5-6.75s7.6 2.75 8.5 6.75c.15.7-.4 1.25-1.1 1.25H12.6c-.7 0-1.25-.55-1.1-1.25Z`,fill:`currentColor`})]}),mi=()=>(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M5 12h14M13 6l6 6-6 6`})}),hi=[{id:`settings`,label:`Settings`,icon:(0,K.jsx)(li,{})},{id:`docs`,label:`Docs`,icon:(0,K.jsx)(ui,{})},{id:`apps`,label:`Apps`,icon:(0,K.jsx)(di,{}),badge:`New`},{id:`logout`,label:`Logout`,icon:(0,K.jsx)(fi,{})}],gi=`
.ui-pm {
  --ui-pm-card: var(--aui-overlay, #ffffff);
  --ui-pm-line: var(--aui-border, #ececec);
  --ui-pm-ink: var(--aui-ink, #171717);
  --ui-pm-text: var(--aui-ink, #404040);
  --ui-pm-muted: var(--aui-muted, #8f8f8f);
  --ui-pm-icon: var(--aui-muted, #737373);
  --ui-pm-hover: var(--aui-subtle, #f5f5f5);
  --ui-pm-off: #f0f0f0;
  --ui-pm-fill: var(--aui-blue, #4fb0fe);
  --ui-pm-badge: #e12a1d;
  --ui-pm-badge-wash: #fff0f3;
  --ui-pm-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-pm-tray: #f0f0f0;
  box-sizing: border-box;
  width: 100%;
  max-width: 320px;
  /* Like the Chat Composer: the white menu card sits on a gray tray, the setup progress lives in the tray below */
  background: var(--ui-pm-tray);
  /* The gray tray frames the white card on every side */
  padding: 6px;
  border-radius: calc(var(--aui-radius-lg, 16px) + 6px);
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  color: var(--ui-pm-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-pm *, .ui-pm *::before, .ui-pm *::after { box-sizing: border-box; }
.ui-pm__card {
  padding: 16px 8px 8px;
  background: var(--ui-pm-card);
  border: 1px solid var(--aui-border, #e5e5e5);
  border-radius: var(--aui-radius-lg, 16px);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.ui-pm__user {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 10px 12px;
}
.ui-pm__avatar {
  flex: none;
  width: 42px;
  height: 42px;
  overflow: hidden;
  border-radius: 50%;
  color: var(--ui-pm-fill);
}
.ui-pm__avatar > * { display: block; width: 100%; height: 100%; object-fit: cover; }
.ui-pm__who {
  display: grid;
  min-width: 0;
}
.ui-pm__name {
  overflow-wrap: anywhere;
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
}
.ui-pm__email {
  overflow: hidden;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-pm-muted);
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* The column may shrink, so long labels shorten instead of widening the card; a long list scrolls */
.ui-pm__items {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  max-height: 380px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.ui-pm__item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border-radius: calc(var(--aui-radius-sm, 7px) + 5px);
}
.ui-pm__item {
  margin: 0;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--ui-pm-text);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-pm__item:hover,
.ui-pm__item:focus-visible {
  background: var(--ui-pm-hover);
  color: var(--ui-pm-ink);
  outline: none;
}
.ui-pm__item:active { background: #efefef; }

.ui-pm__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--ui-pm-icon);
  transition: color 160ms ease;
}
.ui-pm__icon svg { width: 20px; height: 20px; }
.ui-pm__item:hover .ui-pm__icon,
.ui-pm__item:focus-visible .ui-pm__icon { color: var(--ui-pm-ink); }

.ui-pm__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-pm__badge {
  flex: none;
  max-width: 50%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--ui-pm-badge-wash);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ui-pm-badge);
}

/* Profile setup in the gray extension – kept to two short lines and a bar */
.ui-pm__setup {
  padding: 10px 18px 12px;
}
.ui-pm__setup-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 13px;
  line-height: 18px;
}
.ui-pm__setup-title { color: var(--ui-pm-text); font-weight: 500; }
.ui-pm__setup-count {
  font-variant-numeric: tabular-nums;
  color: var(--ui-pm-muted);
}
.ui-pm__track {
  display: block;
  height: 4px;
  margin-top: 7px;
  overflow: hidden;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.07);
}
.ui-pm__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ui-pm-fill);
  transform-origin: left center;
  scale: 0 1;
  transition: scale 900ms var(--ui-pm-ease) 150ms;
}
.ui-pm[data-filled] .ui-pm__fill { scale: 1 1; }
.ui-pm__next {
  display: flex;
  align-items: center;
  gap: 8px;
  width: calc(100% + 16px);
  margin: 6px -8px 0;
  padding: 3px 8px;
  border: 0;
  border-radius: calc(var(--aui-radius-sm, 7px) + 1px);
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--ui-pm-ink);
  cursor: pointer;
  transition: background-color 160ms ease;
}
.ui-pm__next:hover,
.ui-pm__next:focus-visible {
  background: var(--aui-subtle, rgba(0, 0, 0, 0.04));
  outline: none;
}
.ui-pm__next-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-pm__next-hint { color: var(--ui-pm-muted); }
.ui-pm__next svg {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--ui-pm-icon);
  transition: transform 200ms var(--ui-pm-ease), color 160ms ease;
}
.ui-pm__next:hover svg { transform: translateX(2px); color: var(--ui-pm-ink); }

@media (prefers-reduced-motion: reduce) {
  .ui-pm__item, .ui-pm__icon, .ui-pm__fill, .ui-pm__next, .ui-pm__next svg { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-pm {
  --ui-pm-card: var(--aui-overlay, #232326);
  --ui-pm-line: var(--aui-border, rgba(255, 255, 255, 0.08));
  --ui-pm-ink: var(--aui-ink, #ededed);
  --ui-pm-text: var(--aui-ink, #c4c4c4);
  --ui-pm-muted: var(--aui-muted, #8f8f8f);
  --ui-pm-icon: var(--aui-muted, #8f8f8f);
  --ui-pm-hover: var(--aui-subtle, #2a2a2d);
  --ui-pm-off: #161618;
  --ui-pm-badge: var(--aui-danger, #ff8a7a);
  --ui-pm-badge-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 16%, transparent);
  --ui-pm-tray: #161618;
}
:where(.dark, [data-theme="dark"]) .ui-pm__card {
  border-color: var(--aui-border, rgba(255, 255, 255, 0.08));
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}
:where(.dark, [data-theme="dark"]) .ui-pm__avatar { color: var(--aui-info, #4fb0fe); }
:where(.dark, [data-theme="dark"]) .ui-pm__item:active { background: #313135; }
:where(.dark, [data-theme="dark"]) .ui-pm__track { background: rgba(255, 255, 255, 0.1); }
:where(.dark, [data-theme="dark"]) .ui-pm__next:hover,
:where(.dark, [data-theme="dark"]) .ui-pm__next:focus-visible { background: var(--aui-subtle, rgba(255, 255, 255, 0.06)); }
`;function _i({orientation:e=`horizontal`,decorative:t=!0,label:n,className:r,...i}){let a=e===`vertical`,o=!a&&n!=null&&n!==!1&&n!==``,s=t?o?{}:{role:`none`}:{role:`separator`,"aria-orientation":a?`vertical`:void 0,"aria-label":o&&(typeof n==`string`||typeof n==`number`)?String(n):void 0};return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-separator`,precedence:`default`,children:vi}),(0,K.jsx)(`div`,{className:[`ui-sep`,r].filter(Boolean).join(` `),"data-orientation":a?`vertical`:`horizontal`,"data-label":o?``:void 0,...s,...i,children:o&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`span`,{className:`ui-sep__line`,"aria-hidden":`true`}),(0,K.jsx)(`span`,{className:`ui-sep__label`,children:n}),(0,K.jsx)(`span`,{className:`ui-sep__line`,"aria-hidden":`true`})]})})]})}var vi=`
/* Colors as variables – override them on .ui-sep (see Theming in the docs) */
.ui-sep {
  --ui-sep-line: var(--aui-border, #ececec);
  --ui-sep-text: var(--aui-muted, #8f8f8f);
  --ui-sep-weight: 1px;
  flex: none;
  box-sizing: border-box;
}

/* A line across: a border, so it stays one crisp device pixel on any screen */
.ui-sep[data-orientation="horizontal"]:not([data-label]) {
  width: 100%;
  height: 0;
  border-top: var(--ui-sep-weight) solid var(--ui-sep-line);
}

/* Upright between tools: 18px high, centred in its row – set height to change it */
.ui-sep[data-orientation="vertical"] {
  display: inline-block;
  align-self: center;
  width: 0;
  vertical-align: middle;
  height: 18px;
  border-inline-start: var(--ui-sep-weight) solid var(--ui-sep-line);
}

/* With a label: line · word · line, the word in the middle */
.ui-sep[data-label] {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 12.5px;
  line-height: 18px;
  color: var(--ui-sep-text);
  -webkit-font-smoothing: antialiased;
}
.ui-sep__line {
  flex: 1 1 0;
  min-width: 12px;
  height: 0;
  border-top: var(--ui-sep-weight) solid var(--ui-sep-line);
}
/* A long label wraps inside the middle rather than pushing the lines out */
.ui-sep__label {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 80%;
  text-align: center;
  overflow-wrap: anywhere;
}

/* Windows high contrast: the line keeps a system color */
@media (forced-colors: active) {
  .ui-sep { --ui-sep-line: CanvasText; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-sep {
  --ui-sep-line: var(--aui-border, #2a2a2e);
  --ui-sep-text: var(--aui-muted, #8b8b92);
}
`,yi=300,bi=120,xi={current:null,warmUntil:0};function Si({content:e,shortcut:t,children:n,side:r=`top`,align:i=`center`,offset:a=6,delay:o=500,disabled:s,open:c,onOpenChange:l,className:u}){let d=(0,G.useId)(),f=`${d}-tip`,p=`${d}-keys`,m=(0,G.useRef)(null),h=(0,G.useRef)(null),g=(0,G.useRef)(0),_=(0,G.useRef)(!1),[v,y]=(0,G.useState)(!1),[b,x]=(0,G.useState)(!1),[S,C]=(0,G.useState)(!1),w=e==null||typeof e==`boolean`||e===``,T=!s&&!w&&(c??v),E=(0,G.useRef)(()=>{});E.current=e=>{window.clearTimeout(g.current),c===void 0&&y(e),e!==T&&l?.(e)};let D=(0,G.useRef)({close:()=>E.current(!1)}),O=e=>{window.clearTimeout(g.current);let t=m.current;if(s||w||_.current||!t||t.getAttribute(`aria-expanded`)===`true`)return;let n=xi.current&&xi.current!==D.current||Date.now()<xi.warmUntil;e||n?(x(!!n),E.current(!0)):g.current=window.setTimeout(()=>{x(!1),E.current(!0)},Math.max(0,o))},k=(e=!1)=>{window.clearTimeout(g.current),e?g.current=window.setTimeout(()=>E.current(!1),bi):E.current(!1)};if((0,G.useEffect)(()=>{if(!T)return;let t=D.current;xi.current&&xi.current!==t&&xi.current.close(),xi.current=t;let n=m.current,r=(n?.getAttribute(`aria-label`)||n?.textContent||``).trim();return C(typeof e==`string`&&e.trim()===r),()=>{xi.current===t&&(xi.current=null,xi.warmUntil=Date.now()+yi)}},[T]),(0,G.useEffect)(()=>()=>window.clearTimeout(g.current),[]),(0,G.useLayoutEffect)(()=>{let e=h.current;if(!T||!e)return;Ci(e);let t=()=>{let t=m.current;t&&Ti(e,t,r,i,a)};t(),window.addEventListener(`resize`,t),window.addEventListener(`scroll`,t,!0);let n=typeof ResizeObserver>`u`?null:new ResizeObserver(t);return n?.observe(e),()=>{window.removeEventListener(`resize`,t),window.removeEventListener(`scroll`,t,!0),n?.disconnect(),wi(e)}},[T,r,i,a]),(0,G.useEffect)(()=>{if(!T)return;let e=e=>{e.key!==`Escape`||e.defaultPrevented||(e.preventDefault(),e.stopPropagation(),_.current=!0,E.current(!1))};return window.addEventListener(`keydown`,e,!0),()=>window.removeEventListener(`keydown`,e,!0)},[T]),!(0,G.isValidElement)(n))return(0,K.jsx)(K.Fragment,{children:n});let A=n.props,j=(e,t)=>A[e]?.(t),M=(e,t)=>n=>{j(e,n),n.defaultPrevented||t(n)},N=[A[`aria-describedby`],T&&(S?t?p:null:f)].filter(Boolean).join(` `)||void 0,P=(0,G.cloneElement)(n,{ref:e=>{m.current=e;let t=A.ref;typeof t==`function`?t(e):t&&(t.current=e)},"aria-describedby":N,onPointerEnter:M(`onPointerEnter`,e=>{e.pointerType!==`touch`&&O(!1)}),onPointerLeave:M(`onPointerLeave`,e=>{_.current=!1,e.pointerType!==`touch`&&k(!0)}),onPointerDown:M(`onPointerDown`,()=>{_.current=!0,k()}),onClick:M(`onClick`,()=>{_.current=!0,k()}),onFocus:M(`onFocus`,e=>{let t=!0;try{t=e.currentTarget.matches(`:focus-visible`)}catch{}t&&O(!0)}),onBlur:M(`onBlur`,()=>{_.current=!1,k()})});return(0,K.jsxs)(K.Fragment,{children:[P,T&&(0,K.jsxs)(`span`,{ref:h,id:f,role:`tooltip`,className:[`ui-tip`,u].filter(Boolean).join(` `),popover:`manual`,"data-side":r,"data-instant":b||void 0,onPointerEnter:()=>window.clearTimeout(g.current),onPointerLeave:()=>k(!0),children:[(0,K.jsx)(`style`,{href:`ui-tooltip`,precedence:`default`,children:Ei}),(0,K.jsx)(`span`,{className:`ui-tip__text`,dir:`auto`,children:e}),t&&(0,K.jsx)(`kbd`,{className:`ui-tip__keys`,id:p,children:t})]})]})}function Ci(e){`showPopover`in e&&!e.matches(`:popover-open`)&&e.showPopover()}function wi(e){`hidePopover`in e&&e.isConnected&&e.matches(`:popover-open`)&&e.hidePopover()}function Ti(e,t,n,r,i){let a=t.getBoundingClientRect(),o=document.documentElement.clientWidth||window.innerWidth,s=window.innerHeight,c=e.offsetWidth,l=e.offsetHeight,u={bottom:s-a.bottom-i-8,top:a.top-i-8,right:o-a.right-i-8,left:a.left-i-8},d={top:`bottom`,bottom:`top`,left:`right`,right:`left`},f=n;u[f]<(f===`top`||f===`bottom`?l:c)&&u[d[f]]>u[f]&&(f=d[f]),(f===`left`||f===`right`)&&u[f]<c&&(f=u.top>=l||u.top>=u.bottom?`top`:`bottom`);let p=getComputedStyle(t).direction===`rtl`,m=(f===`top`||f===`bottom`)&&p&&r!==`center`?r===`start`?`end`:`start`:r,h,g;f===`top`||f===`bottom`?(h=f===`bottom`?a.bottom+i:a.top-i-l,g=m===`start`?a.left:m===`end`?a.right-c:a.left+a.width/2-c/2,g=Math.min(Math.max(8,g),o-8-c)):(g=f===`right`?a.right+i:a.left-i-c,h=m===`start`?a.top:m===`end`?a.bottom-l:a.top+a.height/2-l/2,h=Math.min(Math.max(8,h),Math.max(8,s-8-l))),e.style.top=`${Math.round(h)}px`,e.style.left=`${Math.round(g)}px`,e.dataset.side=f}var Ei=`
/* Colors and motion as variables – override them on .ui-tip (see Theming in the docs) */
.ui-tip {
  --ui-tip-bg: #171717;
  --ui-tip-ink: #ffffff;
  --ui-tip-muted: rgba(255, 255, 255, 0.72);
  --ui-tip-key: rgba(255, 255, 255, 0.14);
  --ui-tip-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.32), 0 2px 6px -2px rgba(0, 0, 0, 0.12);
  --ui-tip-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* A small dark label in the top layer – it fits its text and wraps at 240px */
  position: fixed;
  inset: auto;
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: max-content;
  max-width: min(240px, calc(100vw - 16px));
  margin: 0;
  padding: 5px 9px;
  border: 0;
  border-radius: var(--aui-radius-sm, 8px);
  background: var(--ui-tip-bg);
  box-shadow: var(--ui-tip-shadow);
  color: var(--ui-tip-ink);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 12.5px;
  line-height: 18px;
  font-weight: 500;
  letter-spacing: -0.005em;
  text-align: start;
  white-space: normal;
  overflow: visible;
  -webkit-font-smoothing: antialiased;
  animation: ui-tip-in 160ms var(--ui-tip-ease) both;
}
.ui-tip::backdrop { display: none; }
.ui-tip__text { min-width: 0; overflow-wrap: anywhere; }
/* The shortcut: a small key chip, never broken across lines */
.ui-tip__keys {
  flex: none;
  align-self: center;
  margin: 0 -3px 0 0;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--ui-tip-key);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  font-feature-settings: "tnum";
  letter-spacing: 0.02em;
  color: var(--ui-tip-muted);
  white-space: nowrap;
}

/* It drifts in 3px from the trigger's side; a neighbour in the skip-delay window shows at once */
.ui-tip[data-side="bottom"] { animation-name: ui-tip-in-down; }
.ui-tip[data-side="left"] { animation-name: ui-tip-in-left; }
.ui-tip[data-side="right"] { animation-name: ui-tip-in-right; }
.ui-tip[data-instant] { animation: none; }
@keyframes ui-tip-in { from { opacity: 0; transform: translateY(3px); } }
@keyframes ui-tip-in-down { from { opacity: 0; transform: translateY(-3px); } }
@keyframes ui-tip-in-left { from { opacity: 0; transform: translateX(3px); } }
@keyframes ui-tip-in-right { from { opacity: 0; transform: translateX(-3px); } }

/* Touch screens (a tablet with a mouse or pen): a little larger type */
@media (pointer: coarse) {
  .ui-tip { padding: 6px 10px; font-size: 13.5px; line-height: 20px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tip { animation: none; }
}

/* Dark mode: a light label – follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tip {
  --ui-tip-bg: #fafafa;
  --ui-tip-ink: #171717;
  --ui-tip-muted: rgba(0, 0, 0, 0.6);
  --ui-tip-key: rgba(0, 0, 0, 0.07);
  --ui-tip-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.06);
  color-scheme: dark;
}
`,Di=e=>({key:`goal`,label:`Goal`,type:`textarea`,state:`needed`,placeholder:e}),Oi=e=>({key:`guardrails`,label:`Guardrails`,type:`tags`,state:`proposed`,hint:`Limits every run stays inside. Press Enter after each one.`,value:()=>e}),ki=[{id:`analytics`,title:`Analytics Automation`,oneLiner:`Analyse, monitor and explain – changes nothing`,sideEffect:`A report or a notification`,switchOn:`The author`,icon:Zt,stages:[`Intake`,`Understand`,`Check`,`Report`],changesSystem:!1,fields:[Di(`e.g. Every morning, report scrap risk and stoppage risk per plant to the planners`),{key:`kpis`,label:`KPIs`,type:`tags`,state:`needed`,placeholder:`Add a KPI`},{key:`breakdowns`,label:`Analyse by`,type:`tags`,state:`proposed`,suggestions:[`plant`,`line`,`event`,`part family`,`scenario`,`week`],suggestLabel:`Also split by`,value:e=>e?.breakdowns??[`plant`,`week`]},{key:`compare`,label:`Compare with`,type:`select`,state:`default`,options:[`No comparison`,`Period before`,`Same period last year`],value:()=>`Period before`},{key:`recipients`,label:`Recipients`,type:`tags`,state:`needed`,placeholder:`name@company.com or a team`},{key:`channel`,label:`Channel`,type:`select`,state:`default`,options:[`Email`,`Microsoft Teams`,`Dashboard only`],value:()=>`Email`},{key:`frequency`,label:`Frequency`,type:`select`,state:`default`,options:[`Every Monday, 07:00`,`Every weekday, 07:00`,`First of the month, 07:00`,`On demand`],value:()=>`Every Monday, 07:00`},{key:`condition`,label:`Alert condition`,type:`text`,state:`proposed`,hint:`Optional: also send an alert as soon as this happens, between the scheduled runs.`,value:()=>`Change of more than 10% against the comparison`}]},{id:`decision`,title:`Decision Intelligence`,oneLiner:`Recommends; your team decides`,sideEffect:`A change to a target system, after approval`,switchOn:`Someone other than the author`,icon:an,stages:[`Sense`,`Decide`,`Approve`,`Act`],changesSystem:!0,fields:[Di(`e.g. Every week, recommend installed-base customers for a retrofit offer`),{key:`decision`,label:`The decision`,type:`text`,state:`needed`,placeholder:`per customer × installed product: offer retrofit · wait`,hint:`The unit it decides for, and the choices.`},{key:`cadence`,label:`Cadence`,type:`select`,state:`default`,options:[`Every Monday, 07:00`,`Every weekday, 07:00`,`First of the month, 07:00`],value:()=>`Every Monday, 07:00`},Oi([`Only approved suppliers`,`Never quote below cost`,`Max 8 agent steps`]),{key:`approver`,label:`Approver`,type:`text`,state:`needed`,placeholder:`Name or role`,hint:`Someone other than the author.`},{key:`noResponse`,label:`If no response`,type:`select`,state:`default`,options:[`Remind after 24 h, then skip this run`,`Escalate to the business area lead`,`Hold until answered`],value:()=>`Remind after 24 h, then skip this run`},{key:`target`,label:`Target system`,type:`select`,state:`proposed`,options:[`Outbox · dry run first`,`ERP · dry run first`,`MES · dry run first`],value:()=>`Outbox · dry run first`}]},{id:`process-automation`,title:`Process Automation`,oneLiner:`Executes a defined action within limits`,sideEffect:`A change, unattended`,switchOn:`Admin`,icon:on,stages:[`Sense`,`Check`,`Approve`,`Act`],changesSystem:!0,fields:[Di(`e.g. Raise a purchase order when usable stock drops below safety stock`),{key:`action`,label:`The action`,type:`text`,state:`needed`,placeholder:`Which parameter or record it changes`},{key:`changeLimit`,label:`Change limit per run`,type:`text`,state:`needed`,placeholder:`e.g. at most 50 records per run`},Oi([`Only approved suppliers`,`Stop on stale stock data`]),{key:`rollback`,label:`Rollback plan`,type:`textarea`,state:`needed`,placeholder:`How a run's changes are undone, and who does it`}]},{id:`process-optimization`,title:`Process Optimization`,oneLiner:`Tunes a process towards a KPI target`,sideEffect:`A change, unattended, within limits`,switchOn:`Admin`,icon:sn,stages:[`Sense`,`Choose`,`Approve`,`Tune & act`],changesSystem:!0,fields:[Di(`e.g. When a supplier discontinues a part, switch every affected line to a substitute without scrap or stoppage`),{key:`objective`,label:`Objective`,type:`text`,state:`proposed`,hint:`The KPI target the switch point is tuned towards.`,value:()=>`Zero stoppage, then the least scrap at each plant`},{key:`scope`,label:`Scope of records`,type:`text`,state:`proposed`,value:()=>`Every affected line × scheduled batch, all plants, 90-day schedule`},{key:`approver`,label:`Approver`,type:`text`,state:`needed`,placeholder:`Name or role`,hint:`Approves the substitute once; after that the switch point is tuned with no one watching, within the limits.`},{key:`changeLimit`,label:`Change limit per run`,type:`text`,state:`proposed`,hint:`Sum of |to − from| over a day's moves, per event, line and scenario.`,value:()=>`Switch point moves at most 3 batches per day`},Oi([`Never before the first batch on or after expected arrival`,`A move uses only data dated before its day`,`Never a part that fails a hard spec`]),{key:`rollback`,label:`Rollback plan`,type:`textarea`,state:`proposed`,value:()=>`Every move is recorded (date, from batch, to batch); any move can be rolled back to the one before it.`}]}],Ai=e=>ki.find(t=>t.id===e)??ki[0],X=(e,t,n,r,i)=>({id:e,name:t,type:n,description:r,fields:i}),ji=`Manufacturing`,Mi=[{id:`engineering-change`,name:`Engineering change`,icon:Ut,approverRole:`Engineering change coordinator`,breakdowns:[`event`,`part family`,`plant`],subjectAreas:[{id:`bom-where-used`,name:`BOM & where-used`,icon:Rt,goldTables:[`bom`,`products`,`lines`,`plants`,`discontinuations`],kpis:[`Affected lines`,`Affected batches`,`BOM depth`],blocks:[X(`load_data`,`load_data`,`read`,`Raw CSVs into typed, checked clean tables`,[{key:`on_issue`,label:`on_issue`,type:`select`,options:[`drop_row`,`fail`],hint:`drop_row keeps loading without the bad rows; fail stops at the first bad row.`},{key:`max_issues_listed`,label:`max_issues_listed`,type:`number`,min:0,max:1e3,step:1,hint:`How many problem rows to return and record.`}]),X(`explode_bom`,`explode_bom`,`aggregate`,`Use per unit over every BOM path`,[{key:`max_depth`,label:`max_depth`,type:`number`,min:1,max:12,step:1,hint:`Most BOM levels below a product; the statement's BOMs are 3 to 4 deep.`}]),X(`build_plant_graph`,`build_plant_graph`,`aggregate`,`Product → assembly → part, product → line → plant`,[{key:`include_unused_parts`,label:`include_unused_parts`,type:`select`,options:[`true`,`false`],hint:`Also add catalogue parts no product uses (possible substitutes).`}]),X(`trace_where_used`,`trace_where_used`,`compare`,`Every product, line and batch that uses the part`,[{key:`max_lines_per_plant`,label:`max_lines_per_plant`,type:`number`,min:1,max:10,step:1,hint:`Most affected lines an event may have in one plant; more is reported as a problem.`}])]},{id:`parts-specs`,name:`Parts catalogue & specs`,icon:Wt,goldTables:[`parts_catalogue`,`discontinuations`],kpis:[`Substitute accuracy %`,`Hard-spec violations`,`Free-form specs read`],blocks:[X(`screen_untrusted_text`,`screen_untrusted_text`,`check`,`Guards supplier spec text before any AI reads it`,[{key:`enabled`,label:`enabled`,type:`select`,options:[`true`,`false`],hint:`false copies every text unchanged: the 'without guard' run for the prompt-injection measurement.`},{key:`max_quote_chars`,label:`max_quote_chars`,type:`number`,min:10,max:400,step:10,hint:`Longest quote of screened text kept in a reason.`}]),X(`read_spec_text`,`read_spec_text`,`ai`,`Spec text into dimensions, rating, material, certs`,[{key:`method`,label:`method`,type:`select`,options:[`rules`,`rules+model`],hint:`S1–S4 layouts are read by rules; free-form text goes to the model from .env (usecase.yaml: rules+model). With no model in .env, it is left unread.`},{key:`max_model_parts`,label:`max_model_parts`,type:`number`,min:0,max:500,step:1,hint:`Most free-form parts sent to the model per run.`}]),X(`match_hard_specs`,`match_hard_specs`,`check`,`Family, dimensions ± tol, rating, material`,[{key:`rounding_dp`,label:`rounding_dp`,type:`number`,min:0,max:10,step:1,hint:`Decimal places for both ratings after converting to the original's unit.`}]),X(`choose_substitute`,`choose_substitute`,`ai`,`One substitute per event with evidence, or a person decides`,[{key:`use_agent`,label:`use_agent`,type:`select`,options:[`false`,`true`],hint:`Run the agent with the model from .env (usecase.yaml: true). The code re-checks and re-ranks what it says; with no model in .env, the code decides.`},{key:`agent_scope`,label:`agent_scope`,type:`select`,options:[`unclear`,`all`],hint:`unclear: only events where an unsure part is cheaper than the top choice; all: every event.`},{key:`max_steps`,label:`max_steps`,type:`number`,min:1,max:30,step:1,hint:`Agent steps per event; then it stops and a person checks.`},{key:`budget_usd_per_event`,label:`budget_usd_per_event`,type:`number`,unit:`$`,min:0,max:5,step:.01,hint:`Model spend allowed per event.`},{key:`max_agent_events`,label:`max_agent_events`,type:`number`,min:0,max:50,step:1,hint:`Most events sent to the agent per run.`}]),X(`substitute_approval`,`Engineer approves substitute`,`approval`,`Once per event; then tuned within limits`)]}]},{id:`production-planning`,name:`Production planning`,icon:Ft,approverRole:`Production planner`,breakdowns:[`plant`,`line`,`scenario`],subjectAreas:[{id:`switchover`,name:`Switchover & schedule`,icon:Bt,goldTables:[`schedule`,`stock`,`scenarios`,`scenario_delays`],kpis:[`Scrap value`,`Stoppage hours`,`Zero-stoppage pairs %`,`Moves within limits %`],blocks:[X(`plan_switchover`,`plan_switchover`,`aggregate`,`Switch batch per line on scenario 0`,[{key:`margin_batches`,label:`margin_batches`,type:`number`,min:0,max:20,step:1,hint:`Switch this many batches before the last covered batch (never before arrival): a buffer against higher use.`},{key:`horizon_days`,label:`horizon_days`,type:`number`,unit:`days`,min:1,max:365,step:1,hint:`Simulated days from as_of_date.`}]),X(`replan_switchover`,`replan_switchover`,`compare`,`Moves the switch point as use, defects and delays come in`,[{key:`forecast_days`,label:`forecast_days`,type:`number`,unit:`days`,min:0,max:30,step:1,hint:`Forecast use from the line's last N known days; 0 = normal use.`},{key:`forecast_stat`,label:`forecast_stat`,type:`select`,options:[`max`,`mean`],hint:`max plans for the worst recent day: more scrap, less stoppage.`},{key:`deadband_batches`,label:`deadband_batches`,type:`number`,min:0,max:10,step:1,hint:`Don't move when the best batch is within this many batches of the current point.`},{key:`max_move_per_day`,label:`max_move_per_day`,type:`number`,min:1,max:3,step:1,hint:`Statement limit: 3 batches a day.`},{key:`keep_off_floor`,label:`keep_off_floor`,type:`select`,options:[`false`,`true`],hint:`On a tie at the arrival batch, take the latest equally good batch instead.`}]),X(`check_switch_limits`,`check_switch_limits`,`check`,`≤ 3 batches a day, never before arrival`,[{key:`max_move_per_day`,label:`max_move_per_day`,type:`number`,min:1,max:3,step:1,hint:`Most batches of movement per date, per event, line and scenario.`},{key:`horizon_days`,label:`horizon_days`,type:`number`,unit:`days`,min:1,max:365,step:1,hint:`Moves must be dated within this many days of as_of_date.`}])]},{id:`stock-supply`,name:`Stock & supply`,icon:Lt,goldTables:[`stock`,`parts_catalogue`,`discontinuations`],kpis:[`Usable stock days`,`Quality hold units`,`Substitute lead time days`],blocks:[X(`usable_stock`,`Usable stock`,`aggregate`,`on_hand − quality_hold, plus on_order by last delivery`),X(`recommend_leftover_stock_reuse`,`recommend_leftover_stock_reuse`,`compare`,`Moves a switched plant's old-part surplus to another plant's short batch`,[]),X(`arrival_guard`,`Expected-arrival guard`,`check`,`No switch before the substitute can arrive`,[{key:`limit`,label:`Arrival buffer`,type:`number`,unit:`days`,min:0,max:14,step:1}])]}]},{id:`procurement`,name:`Procurement`,icon:$t,approverRole:`Buyer`,breakdowns:[`supplier`,`part family`],subjectAreas:[{id:`orders-notices`,name:`Orders & change notices`,icon:zt,goldTables:[`parts_catalogue`,`discontinuations`,`lines`],kpis:[`Substitute unit cost`,`Purchase orders drafted`,`Change notices drafted`],blocks:[X(`prepare_drafts`,`prepare_drafts`,`check`,`Drafts only events with a substitute and status ok`,[]),X(`draft_change_notice`,`draft_change_notice`,`deliver`,`One per affected line, to the outbox`,[{key:`max_move_per_day`,label:`max_move_per_day`,type:`number`,min:1,max:3,step:1,hint:`Written into the notice; keep it the same as replan_switchover's.`}]),X(`draft_purchase_order`,`draft_purchase_order`,`deliver`,`One per event: plant demand plus safety stock`,[]),X(`draft_rfq`,`Draft RFQs (extension)`,`deliver`,`Requests for quotes to approved suppliers`)]}]},{id:`quality`,name:`Quality`,icon:Vt,approverRole:`Quality engineer`,breakdowns:[`plant`,`part family`],subjectAreas:[{id:`certifications`,name:`Certifications & holds`,icon:Vt,goldTables:[`products`,`parts_catalogue`,`stock`],kpis:[`Re-certifications needed`,`Quality hold units`,`Defect rate %`],blocks:[X(`recert_check`,`Re-certification check`,`check`,`Certs every product on the BOM needs`,[{key:`limit`,label:`Re-certification days`,type:`number`,unit:`days`,min:0,max:90,step:1}]),X(`hold_aggregate`,`Quality-hold aggregate`,`aggregate`,`Held units by part and plant`)]}]},{id:`sales-service`,name:`Sales & service`,icon:Jt,approverRole:`Account manager`,breakdowns:[`customer`,`product`],subjectAreas:[{id:`quotes-retrofit`,name:`Quotes & retrofit`,icon:It,goldTables:[`custom_quotes`,`installed_base`],kpis:[`Open custom quotes`,`Retrofit candidates`,`Quote margin %`],blocks:[X(`reprice_quotes`,`Reprice custom quotes`,`compare`,`Open quotes at the substitute's cost`),X(`find_retrofit`,`Find retrofit customers`,`ai`,`Installed base that could take the new part`)]}]},{id:`maintenance`,name:`Maintenance`,icon:It,approverRole:`Maintenance lead`,subjectAreas:[]},{id:`finance`,name:`Finance`,icon:nn,approverRole:`Plant controller`,breakdowns:[`plant`,`event`],subjectAreas:[{id:`cost-of-change`,name:`Cost of change`,icon:tn,goldTables:[`parts_catalogue`,`stock`],kpis:[`Scrap value`,`Cost delta per unit`],blocks:[X(`change_cost`,`Cost of change`,`aggregate`,`Scrap avoided and the substitute's cost delta`)]}]}],Ni=e=>Mi.find(t=>t.id===e)??null,Pi=Mi.flatMap(e=>e.subjectAreas),Fi={read:`automated`,aggregate:`automated`,compare:`automated`,check:`check`,ai:`ai`,approval:`approval`,deliver:`automated`},Ii=[{id:`sources`,title:`Sources`,types:[`browse`,`upload`,`connect`]},{id:`core`,title:`Core blocks`,types:[`compare`,`aggregate`,`join`,`threshold`,`approval`,`explain`]},{id:`output`,title:`Output`,types:[`deliver`,`flag`,`dashboard`]}],Li=(...e)=>e.slice(1).map((t,n)=>[e[n],t]),Ri={id:`eco-switchover`,title:`Discontinued part: substitute & switchover`,description:`Finds every line a discontinued part hits, chooses a substitute an engineer approves, then tunes the switch batch day by day so nothing is scrapped and no line stops.`,kind:`process-optimization`,area:`engineering-change`,subjectAreas:[`parts-specs`],steps:[{id:`trigger`,type:`trigger`,column:0,y:40,config:{when:`On each discontinuation notice`}},{id:`load`,type:`load_data`,column:1,y:40,config:{on_issue:`drop_row`,max_issues_listed:50},description:`Stage 1 · BOM, stock per plant and the schedule into clean and KPI tables.`},{id:`explode`,type:`explode_bom`,column:1,y:260,config:{max_depth:6}},{id:`graph`,type:`build_plant_graph`,column:1,y:480,config:{include_unused_parts:`true`}},{id:`trace`,type:`trace_where_used`,column:1,y:700,config:{max_lines_per_plant:1},description:`Stage 2 · Every product, line and scheduled batch that uses the part.`},{id:`screen`,type:`screen_untrusted_text`,column:2,y:40,config:{enabled:`true`,max_quote_chars:80},description:`Stage 3 · Rules-only guard on supplier text, before any model reads it.`},{id:`read`,type:`read_spec_text`,column:2,y:260,config:{method:`rules+model`,max_model_parts:0}},{id:`match`,type:`match_hard_specs`,column:2,y:480,config:{rounding_dp:6},description:`Stage 3 · Says which spec each rejected candidate fails.`},{id:`agent`,type:`choose_substitute`,column:2,y:700,config:{use_agent:`true`,agent_scope:`unclear`,max_steps:8,budget_usd_per_event:.1,max_agent_events:10},description:`Stage 4 · Confirms one substitute per event with evidence; unclear ones go to a person.`},{id:`approve`,type:`substitute_approval`,column:3,y:40,config:{approver:`Engineering change coordinator`}},{id:`rejected`,type:`exception`,column:3,y:280,title:`If the engineer rejects`,description:`Back to Choose with the reason; the next qualifying part is offered.`},{id:`plan`,type:`plan_switchover`,column:4,y:40,config:{margin_batches:0,horizon_days:90},description:`Stage 5 · The batch each affected line switches at, before day 1.`},{id:`replan`,type:`replan_switchover`,column:4,y:260,config:{forecast_days:7,forecast_stat:`max`,deadband_batches:0,max_move_per_day:3,keep_off_floor:`false`},description:`Stage 5 · Moves the switch point every morning as actual use, defects and delays come in.`},{id:`limits`,type:`check_switch_limits`,column:4,y:480,config:{max_move_per_day:3,horizon_days:90},description:`Stage 6 · Re-checks every move chain; clamps and logs any break.`},{id:`rollback`,type:`exception`,column:4,y:720,title:`If a move breaks a limit`,description:`The move is clamped back within the limits, re-chained and recorded.`},{id:`prepare`,type:`prepare_drafts`,column:5,y:40,config:{},description:`Stage 6 · Events a person must decide get no drafts.`},{id:`notice`,type:`draft_change_notice`,column:5,y:260,config:{max_move_per_day:3},description:`Stage 6 · A change notice for each affected line.`},{id:`po`,type:`draft_purchase_order`,column:5,y:480,config:{}},{id:`reuse`,type:`recommend_leftover_stock_reuse`,column:5,y:700,config:{},description:`After the switch · Recommends moving usable old-part surplus to another plant's batch that would stop; needs transfer routes.`},{id:`write`,type:`outbox`,column:5,y:920,config:{target:`Outbox`,dryRun:`Dry run first`},title:`Write to the outbox`,description:`Dry run: drafts are planned, nothing is written.`}],edges:[...Li(`trigger`,`load`,`explode`,`graph`,`trace`,`screen`,`read`,`match`,`agent`,`approve`,`plan`,`replan`,`limits`,`prepare`,`notice`,`po`,`reuse`,`write`),[`approve`,`rejected`,`fail`],[`limits`,`rollback`,`fail`]]},zi=[Ri,{id:`switch-watch`,title:`Daily switchover watch`,description:`Every morning, reports scrap and stoppage risk per plant for every open engineering change, and explains what moved.`,kind:`analytics`,area:`production-planning`,subjectAreas:[`switchover`],steps:[{id:`trigger`,type:`trigger`,column:0,y:40,config:{when:`Every weekday, 07:00`}},{id:`read`,type:`browse`,column:1,y:40,config:{table:`schedule`},title:`Reads the schedule`},{id:`stock`,type:`usable_stock`,column:2,y:40},{id:`explain`,type:`explain`,column:2,y:260,config:{audience:`Production planners`,length:150}},{id:`check`,type:`check-narrative`,column:3,y:40,config:{tolerance:.5}},{id:`fallback`,type:`exception`,column:3,y:280},{id:`dashboard`,type:`dashboard`,column:4,y:40,config:{name:`Switchover risk`}}],edges:[...Li(`trigger`,`read`,`stock`,`explain`,`check`,`dashboard`),[`check`,`fallback`,`fail`]]},{id:`recert-plan`,title:`Re-certification watch`,description:`Flags substitutes that need re-certification and how many days it adds to their lead time.`,kind:`analytics`,area:`quality`,subjectAreas:[`certifications`],steps:[{id:`trigger`,type:`trigger`,column:0,y:40,config:{when:`Every Monday, 07:00`}},{id:`read`,type:`browse`,column:1,y:40,config:{table:`products`},title:`Reads products and certs`},{id:`recert`,type:`recert_check`,column:2,y:40,config:{limit:30}},{id:`explain`,type:`explain`,column:2,y:260,config:{audience:`Quality engineers`,length:120}},{id:`flag`,type:`flag`,column:4,y:40,config:{channel:`Microsoft Teams`}}],edges:Li(`trigger`,`read`,`recert`,`explain`,`flag`)},{id:`retrofit-offer`,title:`Retrofit offer to installed base`,description:`Finds installed-base customers who could take the substitute and reprices open custom quotes, for an account manager to approve.`,kind:`decision`,area:`sales-service`,subjectAreas:[`quotes-retrofit`],steps:[{id:`trigger`,type:`trigger`,column:0,y:40,config:{when:`Every Monday, 07:00`}},{id:`read`,type:`browse`,column:1,y:40,config:{table:`installed_base`},title:`Reads the installed base`},{id:`reprice`,type:`reprice_quotes`,column:2,y:40,config:{baseline:`Plan`}},{id:`find`,type:`find_retrofit`,column:2,y:260,config:{audience:`Account managers`}},{id:`verify`,type:`check-narrative`,column:2,y:480,config:{tolerance:.5},title:`Checks every figure`},{id:`approve`,type:`approval`,column:3,y:40,config:{approver:`Account manager`}},{id:`rejected`,type:`exception`,column:3,y:280,title:`If rejected`,description:`Goes back to Decide with the approver's reason.`},{id:`write`,type:`outbox`,column:4,y:40,config:{target:`Outbox`,dryRun:`Dry run first`}}],edges:[...Li(`trigger`,`read`,`reprice`,`find`,`verify`,`approve`,`write`),[`approve`,`rejected`,`fail`]]}],Bi=[`Production planners`,`Engineering change coordinator`,`Quality engineers`,`Account managers`,`Plant leadership`],Z={trigger:{type:`trigger`,kind:`trigger`,title:`Trigger`,description:`Starts the flow`,icon:Dn,fields:[{key:`when`,label:`When it runs`,type:`select`,options:[`On each discontinuation notice`,`Every day, 06:00`,`Every weekday, 07:00`,`Every Monday, 07:00`,`First of the month, 07:00`,`On demand`],required:!0,placeholder:`Choose a schedule`},{key:`tz`,label:`Time zone`,type:`select`,options:[`Europe/London`,`Asia/Kolkata`,`America/New_York`],placeholder:`Choose a time zone`}]},schedule:{type:`schedule`,kind:`automated`,title:`Runs`,description:`Monday mornings, unattended`,icon:Dn,fields:[{key:`mode`,label:`Mode`,type:`select`,options:[`Unattended`,`Ask before each run`]}]},browse:{type:`browse`,kind:`automated`,title:`Browse existing data`,description:`Tables already in ROIzor`,icon:Fn,fields:[{key:`table`,label:`Table`,type:`select`,options:[...new Set(Pi.flatMap(e=>e.goldTables))],required:!0,placeholder:`Choose a table`}]},"read-kpis":{type:`read-kpis`,kind:`automated`,title:`Reads 2 KPIs`,description:`Read-only, already computed`,icon:Fn,fields:[{key:`kpis`,label:`KPIs`,type:`tags`,placeholder:`Add a KPI id`,hint:`From the KPI registry.`},{key:`window`,label:`Window`,type:`select`,options:[`Last 7 days`,`Last 30 days`,`Last 90 days`]}]},upload:{type:`upload`,kind:`automated`,title:`Upload a file`,description:`CSV or Excel file`,icon:fr,fields:[{key:`file`,label:`File name`,type:`text`,required:!0,placeholder:`plan-2026.xlsx`}]},connect:{type:`connect`,kind:`automated`,title:`Connect a source`,description:`Drive, SharePoint, DB`,icon:Qn,fields:[{key:`source`,label:`Source`,type:`select`,options:[`Google Drive`,`SharePoint`,`Postgres`,`Snowflake`],required:!0,placeholder:`Choose a source`}]},breakdown:{type:`breakdown`,kind:`automated`,title:`Computes the breakdown`,description:`By plant and line`,icon:lr,fields:[{key:`by`,label:`Break down by`,type:`tags`,placeholder:`Add a dimension`,hint:`Press Enter after each one.`}]},compare:{type:`compare`,kind:`automated`,title:`Compares`,description:`Actuals against a baseline`,icon:Rn,fields:[{key:`baseline`,label:`Compare with`,type:`select`,options:[`Plan`,`Last year`,`Last 4 weeks`],required:!0,placeholder:`Choose a baseline`}]},aggregate:{type:`aggregate`,kind:`automated`,title:`Aggregate`,description:`Totals by plant, line or week`,icon:or,fields:[{key:`grain`,label:`Total by`,type:`select`,options:[`Plant`,`Line`,`Week`,`Plant × part`],required:!0,placeholder:`Choose a grain`}]},join:{type:`join`,kind:`automated`,title:`Join sources`,description:`Link tables on a key`,icon:zn,fields:[{key:`key`,label:`Join key`,type:`text`,required:!0,placeholder:`part_id`}]},explain:{type:`explain`,kind:`ai`,title:`Explains`,description:`What moved and why. Never decides.`,icon:sr,fields:[{key:`audience`,label:`Written for`,type:`select`,options:Bi},{key:`length`,label:`Length`,type:`number`,unit:`words`,min:50,max:600,step:50,hint:`The AI explains; it never decides or changes data.`}]},"check-narrative":{type:`check-narrative`,kind:`check`,title:`Checks the narrative`,description:`Every figure must be in the numbers`,icon:ar,fields:[{key:`tolerance`,label:`Rounding tolerance`,type:`number`,unit:`%`,min:0,max:5,step:.5}]},threshold:{type:`threshold`,kind:`check`,title:`Threshold rule`,description:`Flag rows over a limit`,icon:Wn,fields:[{key:`limit`,label:`Flag when change is over`,type:`number`,unit:`%`,min:0,max:100,step:1}]},freshness:{type:`freshness`,kind:`check`,title:`Freshness guard`,description:`Stop on stale data`,icon:ar,fields:[{key:`hours`,label:`Stop if data is older than`,type:`number`,unit:`hours`,min:1,max:168,step:1}]},approval:{type:`approval`,kind:`approval`,title:`Approval`,description:`A person signs off`,icon:pr,fields:[{key:`approver`,label:`Approver`,type:`text`,required:!0,placeholder:`Name or team`}]},exception:{type:`exception`,kind:`exception`,title:`If a figure isn't in the numbers`,description:`The narrative is held back and the report goes out with the numbers only.`,icon:Cn,fields:[]},provenance:{type:`provenance`,kind:`automated`,title:`Records provenance`,description:`What was read, computed and said`,icon:In,fields:[]},render:{type:`render`,kind:`automated`,title:`Renders the report`,description:`Report plus a dashboard`,icon:In,fields:[{key:`format`,label:`Format`,type:`select`,options:[`PDF and dashboard`,`Dashboard only`,`PDF only`]},{key:`name`,label:`Report title`,type:`text`,placeholder:`Weekly gross margin`}]},deliver:{type:`deliver`,kind:`automated`,title:`Delivers the report`,description:`Email to the people you choose`,icon:ir,fields:[{key:`recipients`,label:`Recipients`,type:`tags`,required:!0,placeholder:`name@company.com`,hint:`Press Enter after each address.`}]},flag:{type:`flag`,kind:`automated`,title:`Send a flag`,description:`Email or Teams`,icon:ir,fields:[{key:`channel`,label:`Channel`,type:`select`,options:[`Email`,`Microsoft Teams`],required:!0,placeholder:`Choose a channel`},{key:`to`,label:`Send to`,type:`tags`,required:!0,placeholder:`Name, team or address`}]},dashboard:{type:`dashboard`,kind:`automated`,title:`Dashboard`,description:`Live view of results`,icon:Pn,fields:[{key:`name`,label:`Dashboard name`,type:`text`,required:!0,placeholder:`Weekly margin`}]}};Z.outbox={type:`outbox`,kind:`automated`,title:`Write to target system`,description:`Dry run first; nothing is written without approval`,icon:un,fields:[{key:`target`,label:`Target system`,type:`select`,options:[`Outbox`,`ERP`,`MES`],required:!0,placeholder:`Choose a system`},{key:`dryRun`,label:`Mode`,type:`select`,options:[`Dry run first`,`Write for real`]}]};var Vi={read:Fn,aggregate:or,compare:Rn,check:ar,ai:sr,approval:pr,deliver:ir};function Hi(e,t){switch(e.type){case`read`:return[{key:`table`,label:`Table`,type:`select`,options:t.goldTables,required:!0,placeholder:`Choose a table`}];case`aggregate`:return[{key:`grain`,label:`Total by`,type:`select`,options:[`Plant`,`Line`,`Week`,`Plant × part`],required:!0,placeholder:`Choose a grain`}];case`compare`:return[{key:`baseline`,label:`Compare with`,type:`select`,options:[`Plan`,`Last year`,`Period before`,`Control group`],required:!0,placeholder:`Choose a baseline`}];case`check`:return[{key:`limit`,label:`Flag when over`,type:`number`,min:0,max:100,step:1,hint:`The limit this check holds every row to.`}];case`ai`:return[{key:`audience`,label:`Written for`,type:`select`,options:Bi,hint:`It recommends and explains; it never writes.`}];case`approval`:return[{key:`approver`,label:`Approver`,type:`text`,required:!0,placeholder:`Name or role`}];case`deliver`:return[{key:`recipients`,label:`Recipients`,type:`tags`,required:!0,placeholder:`name@company.com`}]}}for(let e of Pi)for(let t of e.blocks)Z[t.id]={type:t.id,kind:Fi[t.type],title:t.name,description:t.description,icon:Vi[t.type],fields:t.fields??Hi(t,e)};var Ui=[{id:`sources`,title:`Sources`,types:[`browse`,`upload`,`connect`]},{id:`understand`,title:`Understand`,types:[`compare`,`aggregate`,`join`]},{id:`ai`,title:`AI`,types:[`explain`]},{id:`check`,title:`Check and approve`,types:[`threshold`,`freshness`,`approval`]},{id:`report`,title:`Report`,types:[`flag`,`dashboard`]}],Wi={compare:`Actuals vs plan`,explain:`Says why, never decides`},Gi=[`Intake`,`Understand`,`Check`,`Report`],Ki=Ri.steps.map(e=>({...e})),qi=Ri.edges.map(([e,t,n],r)=>({id:`e${r+1}`,from:e,to:t,port:n??`out`})),Ji=`agent`,Yi={trigger:{scheduled_for:[`datetime`,`2026-12-07T07:00:00Z`]},schedule:{mode:[`string`,`unattended`]},"read-kpis":{kpis:[`array<kpi>`,[{id:`abb__k03_gross_margin_pct_weekly`,value:.384},{id:`abb__k04_margin_vs_plan_weekly`,value:-.009}]]},browse:{table:[`string`,`sales_daily`],rows:[`number`,18240]},upload:{file:[`string`,`plan-2026.xlsx`],rows:[`number`,1204]},connect:{source:[`string`,`Snowflake`],tables:[`number`,12]},breakdown:{by:[`array<string>`,[`category`,`channel`]],cells:[`number`,48]},compare:{baseline:[`string`,`Plan`],deltas:[`array<delta>`,[{kpi:`gross_margin_pct`,change:-.009}]]},aggregate:{grain:[`string`,`Store`],rows:[`number`,312]},join:{key:[`string`,`store_id`],matched:[`number`,18190]},explain:{narrative:[`string`,`Gross margin fell 0.9 pts against plan, mostly from deeper discounts on Outerwear online.`],figures:[`number`,6]},"check-narrative":{passed:[`boolean`,!0],unmatched:[`array<string>`,[]]},threshold:{flagged:[`number`,3]},freshness:{age_hours:[`number`,6],fresh:[`boolean`,!0]},approval:{approved_by:[`string`,`Finance lead`],approved:[`boolean`,!0]},exception:{held_back:[`boolean`,!0]},provenance:{record_id:[`string`,`prov_7f3a2c`]},render:{report_url:[`string`,`https://studio.roizor.com/r/weekly-margin`],format:[`string`,`PDF and dashboard`]},deliver:{sent_to:[`array<string>`,[`finance@company.com`]],sent:[`boolean`,!0]},flag:{channel:[`string`,`Email`],sent:[`boolean`,!0]},dashboard:{url:[`string`,`https://studio.roizor.com/d/switchover-risk`]},outbox:{written:[`array<string>`,[`outbox/ECO-03/change_notice_L07.md`,`outbox/ECO-03/po_P-1187.md`]],dry_run:[`boolean`,!0]},load_data:{tables:[`array<string>`,[`clean.bom`,`clean.stock`,`clean.schedule`,`clean.scenarios`]],rows:[`number`,182400]},explode_bom:{part_use:[`array<use>`,[{product_id:`PR-012`,part_id:`P-0421`,use_per_unit:6,depth:3}]]},build_plant_graph:{nodes:[`number`,1284],edges:[`number`,2310]},trace_where_used:{event_id:[`string`,`EV-03`],products:[`array<string>`,[`PR-012`,`PR-027`]],lines:[`array<string>`,[`L02`,`L07`]],batches:[`number`,41]},screen_untrusted_text:{checked:[`number`,1500],flagged:[`number`,3],flagged_part_ids:[`array<string>`,[`PRT00412`]],segments_removed:[`number`,4]},read_spec_text:{parsed:[`number`,1500],free_form:[`number`,162],repaired:[`number`,4],low_confidence:[`number`,7]},match_hard_specs:{qualifying:[`array<string>`,[`P-1187`,`P-0952`]],rejected:[`array<reject>`,[{part_id:`P-1203`,failed_spec:`rating`},{part_id:`P-0866`,failed_spec:`material`}]]},choose_substitute:{events:[`array<choice>`,[{event_id:`EV01`,substitute:`PRT00104`,needs_recert:!1,decided_by:`code`,status:`ok`}]],needs_person:[`number`,1]},substitute_approval:{approved_by:[`string`,`Engineering change coordinator`],approved:[`boolean`,!0]},plan_switchover:{plans:[`array<plan>`,[{event_id:`EV01`,line_id:`L09`,switch_batch_no:53,expected_scrap_units:858}]],planned_switches:[`array<switch>`,[{event_id:`EV01`,line_id:`L09`,planned_switch_batch:53}]]},replan_switchover:{finals:[`array<final>`,[{event_id:`EV01`,line_id:`L09`,scenario_id:3,planned_batch_no:53,switch_batch_no:51,moves:2}]]},check_switch_limits:{checked:[`number`,650],broken:[`number`,0],fixed:[`number`,0],to_person:[`number`,0]},prepare_drafts:{notice_events:[`array<event>`,[{event_id:`EV01`,substitute:`PRT00104`}]],waiting_for_person:[`array<string>`,[`EV07`]]},draft_change_notice:{notices:[`array<string>`,[`change_notice_EV01_L09.md`]]},draft_purchase_order:{orders:[`array<string>`,[`purchase_order_EV01.md`]]},recommend_leftover_stock_reuse:{recommendations:[`array<recommendation>`,[{event_id:`EV03`,old_part_id:`PRT00784`,source_plant_id:`PL1`,destination_plant_id:`PL2`,destination_line_id:`L07`,destination_batch_no:58,recommended_units:120,reused_stock_value:`1430.40`}]],count:[`number`,1]}},Xi={title:`Discontinued part: substitute & switchover`,goal:`When a supplier discontinues a part, choose a substitute an engineer approves, and switch every affected line at the batch that uses up the old stock – no scrap, no stoppage.`,owner:``},Zi=[{id:`abb__scrap_value`,title:`Scrap value · by plant · per event`},{id:`abb__stoppage_hours`,title:`Stoppage hours · by line · per scenario`}],Qi={name:`Priya Sharma`,email:`priya.sharma@roizor.com`},$i=[{id:`eco`,badge:`ECO`,title:`EV-03: supplier discontinues P-0421`,text:`2 lines at 2 plants use it. A substitute shortlist is waiting for the engineer's approval.`,pattern:`grid`},{id:`move`,badge:`Move`,title:`Switch point moved on L07`,text:`Batch 34 → 36 after higher use on 17 Dec; within the 3-batch daily limit, and it can be rolled back.`,pattern:`orbit`},{id:`run`,badge:`Eval`,title:`Last eval passed every line`,text:`9 of 10 substitutes right, scrap 18% of the fixed rule's, zero stoppage in 96% of scenario × line pairs.`,pattern:`rays`}],ea=`roizor-theme`,ta=new Set,na=typeof window<`u`?window.matchMedia(`(prefers-color-scheme: dark)`):null,ra=(()=>{try{let e=localStorage.getItem(ea);return e===`light`||e===`dark`?e:null}catch{return null}})(),ia=()=>na?.matches?`dark`:`light`,aa=()=>ra??ia(),oa=()=>{document.documentElement.classList.toggle(`dark`,aa()===`dark`),ta.forEach(e=>e())};function sa(){oa(),na?.addEventListener(`change`,oa)}function ca(){let e=(0,G.useSyncExternalStore)(e=>(ta.add(e),()=>ta.delete(e)),aa),t=(0,G.useCallback)(e=>{ra=e===ia()?null:e;try{ra?localStorage.setItem(ea,ra):localStorage.removeItem(ea)}catch{}oa()},[]);return{theme:e,setTheme:t,toggle:()=>t(e===`dark`?`light`:`dark`)}}function Q({icon:e,size:t=16,className:n}){return(0,K.jsx)(`svg`,{width:t,height:t,viewBox:`0 0 24 24`,fill:`none`,"aria-hidden":!0,focusable:`false`,className:n,children:e.map(([e,{key:t,...n}],r)=>(0,G.createElement)(e,{...n,strokeWidth:1.75,key:String(t??r)}))})}var la=[{id:`playground`,icon:qn,label:`Playground`,group:``},{id:`configure`,icon:Fn,label:`Configure`,group:`Set up`},{id:`kpis`,icon:sn,label:`KPIs`,group:`Set up`},{id:`optimization`,icon:En,label:`Optimization studio`,group:`Build`,inStudio:!0},{id:`automation`,icon:mr,label:`Automation studio`,group:`Build`},{id:`deployments`,icon:nr,label:`Deployments`,group:`Run & prove`},{id:`monitor`,icon:Pt,label:`Monitor`,group:`Run & prove`}];function ua({icon:e,label:t,active:n,onClick:r,disabled:i,hint:a}){return(0,K.jsx)(Si,{content:a?`${t} – ${a}`:t,side:`right`,delay:300,children:(0,K.jsx)(Lr,{variant:`ghost`,title:``,icon:e,label:t,pressed:n,onClick:r,disabled:i,"aria-current":n?`page`:void 0})})}function da(){let[e,t]=(0,G.useState)(!1),[n,r]=(0,G.useState)([]),i=$i.filter(e=>!n.includes(e.id));return(0,K.jsxs)(`span`,{className:`anchor`,children:[(0,K.jsx)(Si,{content:`Alerts`,side:`right`,delay:300,children:(0,K.jsx)(Lr,{variant:`ghost`,title:``,icon:Tn,label:`Alerts${i.length?`, ${i.length} new`:``}`,"aria-haspopup":`dialog`,"aria-expanded":e,pressed:e,onClick:()=>t(e=>!e)})}),i.length>0&&(0,K.jsx)(`span`,{className:`rail__count`,children:(0,K.jsx)(Y,{count:i.length,tone:`danger`})}),(0,K.jsx)(Yr,{open:e,onClose:()=>t(!1),side:`right`,align:`end`,width:340,"aria-label":`Alerts`,children:(0,K.jsx)(`div`,{className:`notices`,children:i.length?(0,K.jsx)(Wr,{notices:i,onDismiss:e=>r(t=>[...t,e.id])}):(0,K.jsx)(`p`,{className:`muted small notices__empty`,children:`You're all caught up.`})})})]})}function fa({side:e=`right`}){let{theme:t,toggle:n}=ca(),r=t===`dark`?`Switch to light theme`:`Switch to dark theme`;return(0,K.jsx)(Si,{content:r,side:e,delay:300,children:(0,K.jsx)(Lr,{variant:`ghost`,title:``,icon:t===`dark`?cr:Yn,label:r,onClick:n})})}function pa(){let[e,t]=(0,G.useState)(!1),n=ht(),r={name:n?.name??`Guest`,email:n?.email??``};return(0,K.jsxs)(`span`,{className:`anchor`,children:[(0,K.jsx)(Si,{content:r.name,side:`right`,delay:300,children:(0,K.jsx)(q,{variant:`ghost`,size:`md`,className:`rail__account`,"aria-label":`Account: ${r.name}`,"aria-haspopup":`menu`,"aria-expanded":e,onClick:()=>t(e=>!e),children:(0,K.jsx)(gr,{name:r.name,size:32})})}),(0,K.jsx)(Yr,{open:e,onClose:()=>t(!1),side:`right`,align:`end`,unstyled:!0,children:(0,K.jsx)(oi,{name:r.name,email:r.email,items:[{id:`settings`,label:`Settings`,icon:(0,K.jsx)(li,{}),onSelect:()=>t(!1)},{id:`logout`,label:`Log out`,icon:(0,K.jsx)(fi,{}),onSelect:()=>{t(!1),mt(),rt(`/login`)}}]})})]})}function ma({open:e,onToggle:t}){let n=e?`Collapse the menu`:`Expand the menu`;return(0,K.jsx)(Si,{content:n,side:`right`,delay:300,children:(0,K.jsx)(Lr,{variant:`ghost`,title:``,icon:e?Gt:Kt,label:n,"aria-expanded":e,onClick:t,className:`rail__toggle`})})}function ha({active:e,onChange:t,locked:n,expanded:r,onToggle:i}){let a=e=>!e.inStudio||n&&e.id!==`optimization`,o=e=>e.inStudio?n&&e.id!==`optimization`?`opens once the use case is set up`:void 0:`not in this prototype`;return r?(0,K.jsxs)(`nav`,{className:`rail rail--expanded`,"aria-label":`ROIzor`,children:[i&&(0,K.jsx)(`span`,{className:`rail__top`,children:(0,K.jsx)(ma,{open:!0,onToggle:i})}),la.map((n,r)=>(0,K.jsxs)(`span`,{className:`rail__item`,children:[n.group&&n.group!==la[r-1]?.group&&(0,K.jsx)(`span`,{className:`rail__group`,children:n.group}),(0,K.jsx)(Si,{content:o(n)?`${n.label} – ${o(n)}`:n.label,side:`right`,delay:500,children:(0,K.jsx)(q,{variant:`ghost`,size:`sm`,className:`rail__link`,icon:(0,K.jsx)(Q,{icon:n.icon}),"aria-current":e===n.id?`page`:void 0,disabled:a(n),onClick:()=>t(n.id),children:n.label})})]},n.id)),(0,K.jsx)(`span`,{className:`rail__spacer`}),(0,K.jsxs)(`span`,{className:`rail__foot`,children:[(0,K.jsx)(da,{}),(0,K.jsx)(fa,{}),(0,K.jsx)(`span`,{className:`rail__spacer`}),(0,K.jsx)(pa,{})]})]}):(0,K.jsxs)(`nav`,{className:`rail`,"aria-label":`ROIzor`,children:[i&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(ma,{open:!1,onToggle:i}),(0,K.jsx)(_i,{className:`rail__sep`})]}),la.map((n,r)=>(0,K.jsxs)(`span`,{className:`rail__item`,children:[r>0&&n.group!==la[r-1].group&&(0,K.jsx)(_i,{className:`rail__sep`,"aria-label":n.group}),(0,K.jsx)(ua,{icon:n.icon,label:n.label,active:e===n.id,onClick:()=>t(n.id),disabled:a(n),hint:o(n)??(n.group||void 0)})]},n.id)),(0,K.jsx)(`span`,{className:`rail__spacer`}),(0,K.jsx)(da,{}),(0,K.jsx)(fa,{}),(0,K.jsx)(_i,{className:`rail__sep`}),(0,K.jsx)(pa,{})]})}function ga({items:e,separator:t=`chevron`,maxItems:n=4,className:r,"aria-label":i=`Breadcrumb`,ref:a,...o}){let s=(0,G.useRef)(null),c=e.length,l=c>Math.max(2,n)?c-Math.max(2,n):0,[u,d]=(0,G.useState)(0),[,f]=(0,G.useState)(0),p=e.map(e=>e.label).join(`\0`)+`|${n}`,[m,h]=(0,G.useState)(p);m!==p&&(h(p),d(0));let g=Math.min(Math.max(0,c-2),l+u),_=e.slice(1,1+g);if((0,G.useLayoutEffect)(()=>{let e=s.current;!e||g>=c-2||ya(e)>e.clientWidth+1&&d(e=>e+1)}),(0,G.useEffect)(()=>{let e=s.current;if(!e||typeof ResizeObserver>`u`)return;let t=e.clientWidth,n=new ResizeObserver(()=>{Math.abs(e.clientWidth-t)<1||(t=e.clientWidth,d(0),f(t))});return n.observe(e),()=>n.disconnect()},[c===0]),c===0)return null;let v=e=>(0,K.jsx)(`li`,{className:`ui-bcr__sep`,role:`presentation`,"aria-hidden":`true`,children:t===`slash`?`/`:t===`chevron`?(0,K.jsx)(Ta,{}):t},e),y=[];return e.forEach((e,t)=>{if(t>0&&t<=g){t===1&&(y.push(v(`s-more`)),y.push((0,K.jsx)(`li`,{className:`ui-bcr__item`,children:(0,K.jsx)(xa,{items:_})},`more`)));return}t>0&&y.push(v(`s-${t}`));let n=t===c-1;y.push((0,K.jsx)(`li`,{className:`ui-bcr__item`,"data-current":n||void 0,children:(0,K.jsx)(_a,{item:e,current:n})},`${t}-${e.label}`))}),(0,K.jsxs)(`nav`,{...o,ref:a,"aria-label":i,className:[`ui-bcr`,r].filter(Boolean).join(` `),"data-tight":g>=c-2&&c>2?``:void 0,children:[(0,K.jsx)(`style`,{href:`ui-breadcrumb`,precedence:`default`,children:Oa}),(0,K.jsx)(`ol`,{ref:s,className:`ui-bcr__list`,children:y})]})}function _a({item:e,current:t}){let n=(0,K.jsxs)(K.Fragment,{children:[e.icon!=null&&(0,K.jsx)(`span`,{className:`ui-bcr__icon`,"aria-hidden":`true`,children:(0,K.jsx)(wa,{icon:e.icon})}),(0,K.jsx)(`span`,{className:`ui-bcr__label`,"data-label":``,dir:`auto`,children:e.label})]});return t?(0,K.jsx)(`span`,{className:`ui-bcr__current`,"aria-current":`page`,onPointerEnter:va(e.label),children:n}):e.href?(0,K.jsx)(`a`,{className:`ui-bcr__link`,href:e.href,onClick:e.onClick,onPointerEnter:va(e.label),children:n}):e.onClick?(0,K.jsx)(`button`,{type:`button`,className:`ui-bcr__link`,onClick:e.onClick,onPointerEnter:va(e.label),children:n}):(0,K.jsx)(`span`,{className:`ui-bcr__link`,"data-static":``,onPointerEnter:va(e.label),children:n})}var va=e=>t=>{let n=t.currentTarget.querySelector(`[data-label]`);n&&(n.scrollWidth>n.clientWidth+1?t.currentTarget.title=e:t.currentTarget.removeAttribute(`title`))};function ya(e){let t=0;for(let n of Array.from(e.children)){let e=n.querySelector(`[data-label]`),r=n.getBoundingClientRect().width;t+=e?r-e.getBoundingClientRect().width+Math.min(e.scrollWidth,ba):r}return t}var ba=200;function xa({items:e}){let t=(0,G.useId)(),[n,r]=(0,G.useState)(!1),i=(0,G.useRef)(null),a=(0,G.useRef)(null),o=()=>Array.from(a.current?.querySelectorAll(`[role='menuitem']`)??[]),s=e=>{r(!1),e&&i.current?.focus({preventScroll:!0})};(0,G.useLayoutEffect)(()=>{let e=a.current,t=i.current;if(!n||!e||!t)return;`showPopover`in e&&!e.matches(`:popover-open`)&&e.showPopover();let r=()=>Sa(e,t.getBoundingClientRect());return r(),o()[0]?.focus({preventScroll:!0}),window.addEventListener(`resize`,r),window.addEventListener(`scroll`,r,!0),()=>{window.removeEventListener(`resize`,r),window.removeEventListener(`scroll`,r,!0),`hidePopover`in e&&e.isConnected&&e.matches(`:popover-open`)&&e.hidePopover()}},[n]),(0,G.useEffect)(()=>{if(!n)return;let e=e=>{let t=e.target;!a.current?.contains(t)&&!i.current?.contains(t)&&r(!1)};return document.addEventListener(`pointerdown`,e,!0),()=>document.removeEventListener(`pointerdown`,e,!0)},[n]);let c=e=>{let t=o(),n=t.indexOf(document.activeElement),i=e=>t[(e+t.length)%t.length]?.focus();if(e.key===`ArrowDown`)i(n+1);else if(e.key===`ArrowUp`)i(n-1);else if(e.key===`Home`)i(0);else if(e.key===`End`)i(t.length-1);else if(e.key===`Escape`)s(!0);else if(e.key===`Tab`)return r(!1);else return;e.preventDefault(),e.stopPropagation()},l=e=>t=>{e.onClick?.(t),s(!e.href)};return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`button`,{ref:i,type:`button`,className:`ui-bcr__more`,"aria-label":e.length===1?`Show 1 more crumb`:`Show ${e.length} more crumbs`,"aria-haspopup":`menu`,"aria-expanded":n,"aria-controls":n?`${t}-menu`:void 0,title:e.map(e=>e.label).join(` / `),onClick:()=>r(e=>!e),onKeyDown:e=>{e.key===`ArrowDown`&&!n&&(e.preventDefault(),r(!0))},children:(0,K.jsx)(Ea,{})}),n&&(0,K.jsx)(`div`,{ref:a,id:`${t}-menu`,className:`ui-bcr__menu`,role:`menu`,"aria-label":`More crumbs`,popover:`manual`,onKeyDown:c,children:e.map((e,t)=>{let n=(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`span`,{className:`ui-bcr__menu-icon`,"aria-hidden":`true`,children:e.icon==null?(0,K.jsx)(Da,{}):(0,K.jsx)(wa,{icon:e.icon})}),(0,K.jsx)(`span`,{className:`ui-bcr__menu-label`,dir:`auto`,children:e.label})]}),r={"--depth":Math.min(t,3)};return e.href?(0,K.jsx)(`a`,{role:`menuitem`,tabIndex:-1,className:`ui-bcr__menu-item`,style:r,href:e.href,title:e.label,onClick:l(e),children:n},t):(0,K.jsx)(`button`,{type:`button`,role:`menuitem`,tabIndex:-1,className:`ui-bcr__menu-item`,style:r,title:e.label,"aria-disabled":!e.onClick||void 0,onClick:e.onClick?l(e):void 0,children:n},t)})})]})}function Sa(e,t){let n=document.documentElement.clientWidth||window.innerWidth,r=window.innerHeight;e.style.maxHeight=``;let i=e.offsetWidth,a=e.offsetHeight,o=r-t.bottom-6-8,s=t.top-6-8,c=o>=a||o>=s,l=Math.max(120,Math.min(a,c?o:s)),u=getComputedStyle(e).direction===`rtl`?t.right-i:t.left-4;u=Math.min(Math.max(8,u),n-8-i),e.style.top=`${Math.round(c?t.bottom+6:t.top-6-l)}px`,e.style.left=`${Math.round(u)}px`,a>l&&(e.style.maxHeight=`${l}px`),e.dataset.side=c?`bottom`:`top`}var Ca=e=>Array.isArray(e)&&e.length>0&&e.every(e=>Array.isArray(e)&&typeof e[0]==`string`);function wa({icon:e}){return Ca(e)?(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,focusable:`false`,children:e.map(([e,{key:t,...n}],r)=>(0,G.createElement)(e,{...n,key:String(t??r)}))}):(0,K.jsx)(K.Fragment,{children:e})}function Ta(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`,strokeLinejoin:`round`,focusable:`false`,children:(0,K.jsx)(`path`,{d:`M9 6s6 4.42 6 6-6 6-6 6`})})}function Ea(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`,strokeLinejoin:`round`,focusable:`false`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M6 12.5V12m12 .5V12m-6 .5V12m-5 .5a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm12 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm-6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Z`})})}function Da(){return(0,K.jsxs)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`,strokeLinejoin:`round`,focusable:`false`,children:[(0,K.jsx)(`path`,{d:`M19 15h-7c-3.77 0-5.66 0-6.83-1.17C4 12.66 4 10.77 4 7V4`}),(0,K.jsx)(`path`,{d:`M15 20s5-3.68 5-5-5-5-5-5`})]})}var Oa=`
/* Colors as variables – override them on .ui-bcr (see Theming in the docs) */
.ui-bcr {
  --ui-bcr-ink: var(--aui-ink, #171717);
  --ui-bcr-muted: var(--aui-muted, #737373);
  --ui-bcr-faint: var(--aui-placeholder, #c4c4c4);
  --ui-bcr-wash: #f0f0f0;
  --ui-bcr-surface: var(--aui-overlay, var(--aui-surface, #ffffff));
  --ui-bcr-text: var(--aui-ink, #262626);
  --ui-bcr-icon: var(--aui-muted, #8f8f8f);
  --ui-bcr-glow: #f4f4f5;
  --ui-bcr-shadow: var(--aui-shadow-popover, 0 0 0 1px rgba(0, 0, 0, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.18), 0 4px 12px -4px rgba(0, 0, 0, 0.06));
  --ui-bcr-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-bcr-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-bcr-radius: calc(var(--aui-radius-sm, 5px) + 1px);

  display: block;
  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  font-weight: 400;
  color: var(--ui-bcr-muted);
  -webkit-font-smoothing: antialiased;
}
.ui-bcr *, .ui-bcr *::before, .ui-bcr *::after { box-sizing: border-box; }

/* One line; the crumbs shorten before anything wraps */
.ui-bcr__list {
  display: flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  white-space: nowrap;
}
/* The other crumbs keep their names (each capped at 200px, and folded into … when the row is short); only the
   current page shortens to fit */
.ui-bcr__item { display: flex; flex: none; align-items: center; min-width: 0; }
.ui-bcr__item[data-current] { flex: 0 1 auto; }

.ui-bcr__sep {
  display: grid;
  flex: none;
  place-items: center;
  min-width: 20px;
  padding: 0 2px;
  color: var(--ui-bcr-faint);
  user-select: none;
}
.ui-bcr__sep > svg { display: block; width: 14px; height: 14px; }
.ui-bcr__sep > svg:dir(rtl) { transform: scaleX(-1); }

/* The links: quiet text that turns to ink on hover */
.ui-bcr__link,
.ui-bcr__current {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--ui-bcr-radius);
  background: none;
  font: inherit;
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
.ui-bcr__link { cursor: pointer; transition: color 120ms ease; }
.ui-bcr__link[data-static] { cursor: default; }
.ui-bcr__link:not([data-static]):hover { color: var(--ui-bcr-ink); }
.ui-bcr__link:focus-visible,
.ui-bcr__more:focus-visible { outline: 2px solid var(--ui-bcr-focus); outline-offset: 2px; }
.ui-bcr__current { font-weight: 500; color: var(--ui-bcr-ink); cursor: default; animation: ui-bcr-in 260ms var(--ui-bcr-ease) both; }

/* Long names shorten with … – the full one on hover */
.ui-bcr__label { min-width: 0; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-bcr__current .ui-bcr__label { max-width: none; }
.ui-bcr__icon { display: grid; flex: none; place-items: center; width: 14px; height: 14px; }
.ui-bcr__icon > svg, .ui-bcr__icon > img { display: block; width: 14px; height: 14px; }

/* The … for the folded crumbs */
.ui-bcr__more {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 22px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--ui-bcr-radius);
  background: none;
  color: var(--ui-bcr-muted);
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, color 120ms ease;
}
.ui-bcr__more:hover, .ui-bcr__more[aria-expanded="true"] { background: var(--ui-bcr-wash); color: var(--ui-bcr-ink); }
.ui-bcr__more > svg { display: block; width: 16px; height: 16px; }

/* The menu with the folded crumbs: the Dropdown Menu's card in the top layer */
.ui-bcr__menu {
  position: fixed;
  inset: auto;
  z-index: 1000;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 1px;
  box-sizing: border-box;
  min-width: 180px;
  max-width: min(320px, calc(100vw - 16px));
  max-height: calc(100vh - 16px);
  margin: 0;
  padding: 5px;
  border: 0;
  border-radius: calc(var(--aui-radius-lg, 10px) + 4px);
  background: var(--ui-bcr-surface);
  box-shadow: var(--ui-bcr-shadow);
  color: var(--ui-bcr-text);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-font-smoothing: antialiased;
  transform-origin: top left;
  animation: ui-bcr-menu 220ms var(--ui-bcr-ease) both;
}
.ui-bcr__menu::backdrop { display: none; }
.ui-bcr__menu[data-side="top"] { transform-origin: bottom left; animation-name: ui-bcr-menu-up; }
.ui-bcr__menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  box-sizing: border-box;
  min-width: 0;
  min-height: 34px;
  margin: 0;
  padding: 0 10px 0 calc(10px + var(--depth, 0) * 12px);
  border: 0;
  border-radius: calc(var(--aui-radius-sm, 5px) + 4px);
  background: none;
  font: inherit;
  color: inherit;
  text-align: start;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, color 120ms ease;
}
.ui-bcr__menu-item:hover:not([aria-disabled]), .ui-bcr__menu-item:focus { background: var(--ui-bcr-glow); color: var(--ui-bcr-ink); outline: none; }
.ui-bcr__menu-item:focus-visible { outline: 2px solid var(--ui-bcr-focus); outline-offset: -2px; }
.ui-bcr__menu-item[aria-disabled] { cursor: default; }
.ui-bcr__menu-icon { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-bcr-icon); }
.ui-bcr__menu-icon > svg, .ui-bcr__menu-icon > img { display: block; width: 16px; height: 16px; }
.ui-bcr__menu-icon > svg:dir(rtl) { transform: scaleX(-1); }
.ui-bcr__menu-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

@keyframes ui-bcr-in { from { opacity: 0; transform: translateX(-4px); } }
@keyframes ui-bcr-menu { from { opacity: 0; transform: scale(0.96) translateY(-4px); } }
@keyframes ui-bcr-menu-up { from { opacity: 0; transform: scale(0.96) translateY(4px); } }

/* Touch screens: crumbs and rows a finger can hit, without moving the text */
@media (pointer: coarse) {
  .ui-bcr__link:not([data-static]) { position: relative; }
  .ui-bcr__link:not([data-static])::after { content: ""; position: absolute; inset: -10px -4px; }
  .ui-bcr__more::after { content: ""; position: absolute; inset: -8px -6px; }
  .ui-bcr__menu-item { min-height: 42px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-bcr__current, .ui-bcr__menu { animation: none; }
  .ui-bcr__link, .ui-bcr__more, .ui-bcr__menu-item { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-bcr {
  --ui-bcr-ink: var(--aui-ink, #ededed);
  --ui-bcr-muted: var(--aui-muted, #8f8f8f);
  --ui-bcr-faint: var(--aui-placeholder, #52525b);
  --ui-bcr-wash: rgba(255, 255, 255, 0.06);
  --ui-bcr-surface: var(--aui-overlay, var(--aui-surface, #19191b));
  --ui-bcr-text: var(--aui-ink, #e4e4e7);
  --ui-bcr-icon: var(--aui-muted, #8b8b92);
  --ui-bcr-glow: #26262a;
  --ui-bcr-shadow: var(--aui-shadow-popover, 0 0 0 1px rgba(255, 255, 255, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.6));
  --ui-bcr-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
  color-scheme: dark;
}
`;function ka({options:e,value:t,defaultValue:n=null,onChange:r,placeholder:i=`Choose…`,label:a,hint:o,error:s,optional:c=!1,size:l=`md`,disabled:u=!1,name:d,required:f,id:p,className:m,"aria-label":h,ref:g}){let _=(0,G.useId)(),v=p??`${_}-trigger`,y=`${_}-list`,b=`${_}-label`,x=`${_}-message`,S=e=>`${_}-option-${e}`,[C,w]=(0,G.useState)(n),T=t===void 0?C:t,E=e.find(e=>e.value===T)??null,[D,O]=(0,G.useState)(!1),[k,A]=(0,G.useState)(-1),[j,M]=(0,G.useState)(null),[N,P]=(0,G.useState)(null),F=(0,G.useRef)(null),I=(0,G.useRef)(null),L=(0,G.useRef)({text:``,at:0}),R=!!s,z=ja(s)?s:ja(o)?o:null,B=Aa.includes(l)?l:`md`,V=t=>t>=0&&t<e.length&&!e[t].disabled,H=()=>e.findIndex(e=>!e.disabled),U=()=>{for(let t=e.length-1;t>=0;t--)if(!e[t].disabled)return t;return-1},ee=(t,n)=>{for(let r=t+n;r>=0&&r<e.length;r+=n)if(!e[r].disabled)return r;return t},te=t=>{if(u||!e.length)return;let n=e.findIndex(e=>e.value===T);A(t??(V(n)?n:H())),O(!0)},W=(e=!0)=>{O(!1),P(null),M(null),e&&F.current?.focus({preventScroll:!0})},ne=n=>{if(!V(n))return;let i=e[n];t===void 0&&w(i.value),i.value!==T&&r?.(i.value,i),W()},re=()=>{let e=F.current;if(!e)return;let t=e.getBoundingClientRect(),n=window.innerHeight-t.bottom-4-8,r=t.top-4-8,i=Math.min(I.current?.scrollHeight??280,288),a=n<Math.min(i,160)&&r>n,o=Math.max(t.width,180),s=Math.min(Math.max(8,t.left),window.innerWidth-o-8);M({top:a?t.top-4:t.bottom+4,left:s,width:o,maxHeight:Math.max(120,Math.min(288,a?r:n)),up:a})};(0,G.useLayoutEffect)(()=>{if(!D)return;let e=I.current;e&&`showPopover`in e&&!e.matches(`:popover-open`)&&e.showPopover(),re();let t=()=>re();return window.addEventListener(`resize`,t),window.addEventListener(`scroll`,t,!0),()=>{window.removeEventListener(`resize`,t),window.removeEventListener(`scroll`,t,!0),e&&`hidePopover`in e&&e.matches(`:popover-open`)&&e.hidePopover()}},[D]),(0,G.useEffect)(()=>{if(!D)return;let e=e=>{let t=e.target;F.current?.contains(t)||I.current?.contains(t)||W(!1)};return document.addEventListener(`pointerdown`,e,!0),()=>document.removeEventListener(`pointerdown`,e,!0)},[D]),(0,G.useLayoutEffect)(()=>{if(!D||k<0)return;let e=I.current?.querySelector(`[data-index="${k}"]`);e&&(P({top:e.offsetTop,height:e.offsetHeight}),e.scrollIntoView({block:`nearest`}))},[k,D,j]);let ie=t=>{let n=Date.now();L.current.text=n-L.current.at>700?t:L.current.text+t,L.current.at=n;let r=L.current.text.toLowerCase(),i=D?k:e.findIndex(e=>e.value===T),a=[...e.keys()].map(t=>(t+i+ +(r.length===1)+e.length)%e.length).find(t=>V(t)&&e[t].label.toLowerCase().startsWith(r));a!==void 0&&(D?A(a):ne(a))};return(0,K.jsxs)(`div`,{className:[`ui-sel`,m].filter(Boolean).join(` `),"data-size":B,"data-open":D||void 0,"data-invalid":R||void 0,"data-disabled":u||void 0,children:[(0,K.jsx)(`style`,{href:`ui-select`,precedence:`default`,children:Pa}),a!=null&&(0,K.jsxs)(`div`,{className:`ui-sel__head`,children:[(0,K.jsx)(`label`,{className:`ui-sel__label`,id:b,htmlFor:v,children:a}),c&&(0,K.jsx)(`span`,{className:`ui-sel__optional`,children:`Optional`})]}),(0,K.jsxs)(`button`,{ref:e=>{F.current=e,typeof g==`function`?g(e):g&&(g.current=e)},id:v,type:`button`,className:`ui-sel__trigger`,role:`combobox`,"aria-haspopup":`listbox`,"aria-expanded":D,"aria-controls":y,"aria-activedescendant":D&&k>=0?S(k):void 0,"aria-label":h,"aria-labelledby":h||a==null?void 0:`${b} ${v}`,"aria-describedby":z?x:void 0,"aria-invalid":R||void 0,"aria-required":f||void 0,disabled:u,onClick:()=>D?W():te(),onKeyDown:e=>{if(!u){if(!D)e.key===`ArrowDown`||e.key===`ArrowUp`||e.key===`Enter`||e.key===` `?(e.preventDefault(),te()):e.key.length!==1||e.metaKey||e.ctrlKey||e.altKey||ie(e.key);else switch(e.key){case`ArrowDown`:e.preventDefault(),A(e=>ee(e,1));break;case`ArrowUp`:e.preventDefault(),A(e=>ee(e,-1));break;case`Home`:case`PageUp`:e.preventDefault(),A(H());break;case`End`:case`PageDown`:e.preventDefault(),A(U());break;case`Enter`:case` `:e.preventDefault(),e.key===` `&&Date.now()-L.current.at<700?ie(` `):ne(k);break;case`Escape`:e.preventDefault(),W();break;case`Tab`:W(!1);break;default:e.key.length!==1||e.metaKey||e.ctrlKey||e.altKey||ie(e.key)}}},children:[E?.icon&&(0,K.jsx)(`span`,{className:`ui-sel__icon`,"aria-hidden":`true`,children:E.icon}),(0,K.jsx)(`span`,{className:`ui-sel__value`,"data-empty":E?void 0:``,title:E?.label,children:E?E.label:i}),(0,K.jsx)(`span`,{className:`ui-sel__chevron`,"aria-hidden":`true`,children:(0,K.jsx)(Ma,{})})]}),d&&(0,K.jsx)(`input`,{type:`hidden`,name:d,value:T??``}),D&&(0,K.jsxs)(`div`,{ref:I,id:y,className:`ui-sel__list`,role:`listbox`,"aria-labelledby":a==null?void 0:b,"aria-label":a==null?h??i:void 0,popover:`manual`,"data-up":j?.up||void 0,style:j?{top:j.up?void 0:j.top,bottom:j.up?window.innerHeight-j.top:void 0,left:j.left,width:j.width,maxHeight:j.maxHeight}:void 0,onPointerLeave:()=>A(-1),children:[N&&(0,K.jsx)(`span`,{className:`ui-sel__glow`,"aria-hidden":`true`,style:{transform:`translateY(${N.top}px)`,height:N.height}}),e.map((e,t)=>(0,K.jsxs)(`div`,{id:S(t),className:`ui-sel__option`,role:`option`,"data-index":t,"aria-selected":e.value===T,"aria-disabled":e.disabled||void 0,"data-active":t===k||void 0,onPointerMove:()=>e.disabled||t===k||A(t),onPointerDown:e=>e.preventDefault(),onClick:()=>ne(t),children:[e.icon&&(0,K.jsx)(`span`,{className:`ui-sel__icon`,"aria-hidden":`true`,children:e.icon}),(0,K.jsxs)(`span`,{className:`ui-sel__text`,children:[(0,K.jsx)(`span`,{className:`ui-sel__option-label`,children:e.label}),e.description&&(0,K.jsx)(`span`,{className:`ui-sel__option-hint`,children:e.description})]}),(0,K.jsx)(`span`,{className:`ui-sel__check`,"aria-hidden":`true`,children:e.value===T&&(0,K.jsx)(Na,{})})]},e.value))]}),z&&(0,K.jsx)(`p`,{className:`ui-sel__message`,id:x,"aria-live":ja(s)?`polite`:void 0,children:z},ja(s)?`error`:`hint`)]})}var Aa=[`sm`,`md`,`lg`],ja=e=>e!=null&&typeof e!=`boolean`&&e!==``;function Ma(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`14`,height:`14`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`m7 10 5 5 5-5`})})}function Na(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`14`,height:`14`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{className:`ui-sel__tick`,d:`M5 12.5 9.5 17 19 7`,pathLength:1})})}var Pa=`
/* Colors and motion as variables – override them on .ui-sel (see Theming in the docs) */
.ui-sel {
  --ui-sel-title: var(--aui-ink, #171717);
  --ui-sel-ink: var(--aui-ink, #171717);
  --ui-sel-subtle: var(--aui-muted, #8f8f8f);
  --ui-sel-faint: var(--aui-placeholder, #b5b5b5);
  --ui-sel-icon: var(--aui-muted, #8f8f8f);
  --ui-sel-surface: var(--aui-surface, #ffffff);
  --ui-sel-menu: var(--aui-surface, #ffffff);
  --ui-sel-line: var(--aui-border, #e6e6e8);
  --ui-sel-edge: var(--aui-border-strong, #d4d4d8);
  --ui-sel-edge-open: var(--aui-border-strong, #b4b4bb);
  --ui-sel-glow: #f4f4f5;
  --ui-sel-readonly: #fafafa;
  --ui-sel-shadow-menu: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.18), 0 4px 12px -4px rgba(0, 0, 0, 0.06);
  --ui-sel-danger: var(--aui-danger, #c4320a);
  --ui-sel-danger-edge: #ff8a7a;
  --ui-sel-danger-wash: color-mix(in srgb, var(--aui-red, #f04438) 4%, transparent);
  --ui-sel-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-sel-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --h: 36px;
  --px: 12px;
  --fs: 13.5px;
  --radius: var(--aui-radius, 10px);

  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-sel-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-sel[data-size="sm"] { --h: 32px; --px: 10px; --fs: 13px; --radius: calc(var(--aui-radius, 10px) - 1px); }
.ui-sel[data-size="lg"] { --h: 40px; --px: 14px; --fs: 14px; --radius: calc(var(--aui-radius, 10px) + 2px); }
/* Touch screens: a comfortable tap height and 16px text */
@media (pointer: coarse) {
  .ui-sel { --fs: 16px; }
  .ui-sel[data-size="sm"] { --h: 36px; }
  .ui-sel[data-size="md"] { --h: 40px; }
  .ui-sel[data-size="lg"] { --h: 44px; }
}

.ui-sel__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; padding: 0 2px; }
.ui-sel__label { min-width: 0; font-size: 13px; font-weight: 500; color: var(--ui-sel-title); overflow-wrap: anywhere; cursor: default; }
.ui-sel__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-sel-subtle); }

/* The field: the Text Field's look – white with a 1px gray edge that darkens on hover and while open */
.ui-sel__trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  height: var(--h);
  min-width: 0;
  margin: 0;
  padding: 0 calc(var(--px) - 2px) 0 var(--px);
  border: 0;
  border-radius: var(--radius);
  background: var(--ui-sel-surface);
  box-shadow: 0 0 0 1px var(--ui-sel-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-sel-ink);
  text-align: start;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-sel__trigger:hover { box-shadow: 0 0 0 1px var(--ui-sel-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-sel[data-open] .ui-sel__trigger { box-shadow: 0 0 0 1px var(--ui-sel-edge-open), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-sel__trigger:focus-visible { outline: 2px solid var(--ui-sel-focus); outline-offset: 2px; }
.ui-sel[data-invalid] .ui-sel__trigger { background: var(--ui-sel-danger-wash); box-shadow: 0 0 0 1px var(--ui-sel-danger-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-sel__trigger:disabled { background: var(--ui-sel-readonly); box-shadow: 0 0 0 1px var(--ui-sel-line); cursor: not-allowed; }
.ui-sel[data-disabled] { opacity: 0.55; }

.ui-sel__value { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-sel__value[data-empty] { color: var(--ui-sel-faint); }
.ui-sel__icon { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-sel-icon); }
.ui-sel__icon > svg, .ui-sel__icon > img { display: block; width: 16px; height: 16px; }
.ui-sel__chevron { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-sel-icon); transition: transform 240ms var(--ui-sel-ease); }
.ui-sel[data-open] .ui-sel__chevron { transform: rotate(180deg); }

/* The list: a white card in the top layer, at the field's edge */
.ui-sel__list {
  position: fixed;
  inset: auto;
  z-index: 1000;
  box-sizing: border-box;
  margin: 0;
  padding: 5px;
  border: 0;
  border-radius: 14px;
  background: var(--ui-sel-menu);
  box-shadow: var(--ui-sel-shadow-menu);
  color: var(--ui-sel-ink);
  font: inherit;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  transform-origin: top center;
  animation: ui-sel-in 200ms var(--ui-sel-ease) both;
}
.ui-sel__list[data-up] { transform-origin: bottom center; }
.ui-sel__list::backdrop { display: none; }

/* One soft highlight that glides between the rows */
.ui-sel__glow {
  position: absolute;
  top: 0;
  left: 5px;
  right: 5px;
  border-radius: 9px;
  background: var(--ui-sel-glow);
  pointer-events: none;
  transition: transform 180ms var(--ui-sel-ease), height 180ms var(--ui-sel-ease);
}

.ui-sel__option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 7px 10px;
  box-sizing: border-box;
  border-radius: 9px;
  font-size: 13.5px;
  line-height: 20px;
  cursor: pointer;
  user-select: none;
}
.ui-sel__option[aria-disabled] { color: var(--ui-sel-faint); cursor: default; }
.ui-sel__option[aria-disabled] .ui-sel__icon { opacity: 0.5; }
.ui-sel__text { display: grid; flex: 1; min-width: 0; }
.ui-sel__option-label { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-sel__option[aria-selected="true"] .ui-sel__option-label { font-weight: 500; }
.ui-sel__option-hint { overflow: hidden; font-size: 12px; line-height: 16px; white-space: nowrap; text-overflow: ellipsis; color: var(--ui-sel-subtle); }
.ui-sel__check { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-sel-ink); }
.ui-sel__tick { stroke-dasharray: 1; animation: ui-sel-draw 280ms 40ms var(--ui-sel-ease) both; }
@media (pointer: coarse) {
  .ui-sel__option { min-height: 40px; font-size: 15px; }
}

.ui-sel__message { margin: 0; padding: 0 2px; font-size: 12.5px; line-height: 17px; color: var(--ui-sel-subtle); overflow-wrap: anywhere; animation: ui-sel-message 260ms var(--ui-sel-ease); }
.ui-sel[data-invalid] .ui-sel__message { color: var(--ui-sel-danger); }

@keyframes ui-sel-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
}
.ui-sel__list[data-up] { animation-name: ui-sel-in-up; }
@keyframes ui-sel-in-up {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
}
@keyframes ui-sel-draw {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}
@keyframes ui-sel-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-sel *, .ui-sel__list { animation-duration: 1ms !important; }
  .ui-sel__glow, .ui-sel__chevron, .ui-sel__trigger { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-sel {
  --ui-sel-title: var(--aui-ink, #ededed);
  --ui-sel-ink: var(--aui-ink, #ededed);
  --ui-sel-subtle: var(--aui-muted, #8b8b92);
  --ui-sel-faint: var(--aui-placeholder, #5c5c63);
  --ui-sel-icon: var(--aui-muted, #8b8b92);
  --ui-sel-surface: var(--aui-surface, #19191b);
  --ui-sel-menu: var(--aui-surface, #19191b);
  --ui-sel-line: var(--aui-border, #2a2a2e);
  --ui-sel-edge: var(--aui-border-strong, #3a3a40);
  --ui-sel-edge-open: var(--aui-border-strong, #4e4e55);
  --ui-sel-glow: #26262a;
  --ui-sel-readonly: #151517;
  --ui-sel-shadow-menu: 0 0 0 1px rgba(255, 255, 255, 0.06), 0 18px 40px -12px rgba(0, 0, 0, 0.6);
  --ui-sel-danger: var(--aui-danger, #ff8a7a);
  --ui-sel-danger-edge: color-mix(in srgb, var(--aui-red, #ff6b5f) 45%, transparent);
  --ui-sel-danger-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 6%, transparent);
  --ui-sel-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Fa({label:e,hint:t,error:n,optional:r=!1,counter:i=!1,minRows:a=3,maxRows:o=10,expandable:s=!1,expandedRows:c=16,expanded:l,onExpandedChange:u,onSubmitShortcut:d,className:f,inputClassName:p,id:m,value:h,defaultValue:g,onChange:_,onKeyDown:v,disabled:y,readOnly:b,maxLength:x,ref:S,"aria-describedby":C,...w}){let T=(0,G.useId)(),E=m??`${T}-input`,D=`${T}-message`,O=`${T}-count`,k=(0,G.useRef)(null),[A,j]=(0,G.useState)(String(g??``)),M=h==null?A:String(h),[N,P]=(0,G.useState)(!1),F=s&&(l??N),[I,L]=(0,G.useState)(!1),R=(0,G.useRef)(0);(0,G.useEffect)(()=>()=>window.clearTimeout(R.current),[]);let z=!!n||w[`aria-invalid`]===!0||w[`aria-invalid`]===`true`,B=Ia(n)?n:Ia(t)?t:null,V=i&&typeof x==`number`,H=e==null&&!w[`aria-label`]&&!w[`aria-labelledby`]&&typeof w.placeholder==`string`?w.placeholder:void 0,U=()=>{let e=k.current;if(!e)return;let t=getComputedStyle(e),n=parseFloat(t.lineHeight)||20,r=parseFloat(t.paddingTop)+parseFloat(t.paddingBottom),i=(F?Math.max(c,a):a)*n+r,s=(F?Math.max(c,o):Math.max(o,a))*n+r,l=e.style.height;e.style.height=`auto`;let u=e.scrollHeight,d=Math.min(Math.max(u,i),s);e.style.height=l,e.offsetHeight,e.style.height=`${d}px`,e.style.overflowY=u>s+1?`auto`:`hidden`};(0,G.useLayoutEffect)(U,[M,F,a,o,c]),(0,G.useEffect)(()=>{let e=k.current;if(!e||typeof ResizeObserver>`u`)return;let t=e.clientWidth,n=new ResizeObserver(()=>{e.clientWidth!==t&&(t=e.clientWidth,U())}),r=window.matchMedia(`(pointer: coarse)`);return r.addEventListener(`change`,U),n.observe(e),()=>{n.disconnect(),r.removeEventListener(`change`,U)}}),(0,G.useEffect)(()=>{let e=k.current?.form;if(!e||h!==void 0)return;let t=()=>window.setTimeout(()=>j(k.current?.value??``));return e.addEventListener(`reset`,t),()=>e.removeEventListener(`reset`,t)},[h]);let ee=()=>{let e=!F;L(!0),window.clearTimeout(R.current),R.current=window.setTimeout(()=>L(!1),320),l===void 0&&P(e),u?.(e)};return(0,K.jsxs)(`div`,{className:[`ui-ta`,f].filter(Boolean).join(` `),"data-invalid":z||void 0,"data-disabled":y||void 0,"data-readonly":b||void 0,"data-expandable":s||void 0,children:[(0,K.jsx)(`style`,{href:`ui-text-area`,precedence:`default`,children:za}),e!=null&&(0,K.jsxs)(`div`,{className:`ui-ta__head`,children:[(0,K.jsx)(`label`,{className:`ui-ta__label`,htmlFor:E,children:e}),r&&(0,K.jsx)(`span`,{className:`ui-ta__optional`,children:`Optional`})]}),(0,K.jsxs)(`div`,{className:`ui-ta__box`,children:[(0,K.jsx)(`textarea`,{...w,ref:e=>{k.current=e,typeof S==`function`?S(e):S&&(S.current=e)},id:E,className:[`ui-ta__input`,p].filter(Boolean).join(` `),rows:a,value:h,defaultValue:g,disabled:y,readOnly:b,maxLength:x,dir:w.dir??`auto`,"aria-label":w[`aria-label`]??H,"aria-invalid":z||void 0,"aria-describedby":[C,B?D:null,V?O:null].filter(Boolean).join(` `)||void 0,"aria-keyshortcuts":d?`Meta+Enter Control+Enter`:w[`aria-keyshortcuts`],"data-gliding":I||void 0,onChange:e=>{h===void 0&&j(e.target.value),_?.(e)},onKeyDown:e=>{d&&e.key===`Enter`&&(e.metaKey||e.ctrlKey)&&!e.nativeEvent.isComposing&&(e.preventDefault(),d(e.currentTarget.value)),v?.(e)}}),s&&!y&&(0,K.jsx)(`button`,{type:`button`,className:`ui-ta__expand`,"aria-label":F?`Less room`:`More room`,"aria-pressed":F,"aria-controls":E,onClick:ee,children:(0,K.jsx)(`span`,{className:`ui-ta__swap`,children:F?(0,K.jsx)(Ra,{}):(0,K.jsx)(La,{})},F?`less`:`more`)})]}),(B||V)&&(0,K.jsxs)(`div`,{className:`ui-ta__foot`,children:[(0,K.jsx)(`p`,{className:`ui-ta__message`,id:D,dir:`auto`,"aria-live":Ia(n)?`polite`:void 0,children:B},Ia(n)?`error`:`hint`),V&&(0,K.jsxs)(`span`,{className:`ui-ta__count`,id:O,"data-full":M.length===x||void 0,"data-over":M.length>x||void 0,children:[M.length.toLocaleString(),`/`,x.toLocaleString()]})]})]})}var Ia=e=>e!=null&&typeof e!=`boolean`&&e!==``;function La(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M16.5 3h4.5v4.5M21 3l-6 6M7.5 21H3v-4.5M3 21l6-6`})})}function Ra(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M14.5 5v4.5H19M14.5 9.5 20 4M9.5 19v-4.5H5M9.5 14.5 4 20`})})}var za=`
/* Colors and motion as variables – override them on .ui-ta (see Theming in the docs) */
.ui-ta {
  --ui-ta-title: var(--aui-ink, #171717);
  --ui-ta-ink: var(--aui-ink, #171717);
  --ui-ta-muted: var(--aui-muted, #8f8f8f);
  --ui-ta-subtle: var(--aui-muted, #8f8f8f);
  --ui-ta-faint: var(--aui-placeholder, #b5b5b5);
  --ui-ta-icon: var(--aui-muted, #8f8f8f);
  --ui-ta-text: #404040;
  --ui-ta-surface: var(--aui-surface, #ffffff);
  --ui-ta-line: var(--aui-border, #e6e6e8);
  --ui-ta-edge: var(--aui-border-strong, #d4d4d8);
  --ui-ta-edge-focus: var(--aui-border-strong, #b4b4bb);
  --ui-ta-wash: #f4f4f5;
  --ui-ta-readonly: #fafafa;
  --ui-ta-danger: var(--aui-danger, #c4320a);
  --ui-ta-danger-edge: #ff8a7a;
  --ui-ta-danger-edge-focus: #f04438;
  --ui-ta-danger-wash: color-mix(in srgb, var(--aui-red, #f04438) 4%, transparent);
  --ui-ta-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-ta-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fs: 13.5px;
  --lh: 21px;

  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-ta-ink);
  -webkit-font-smoothing: antialiased;
}
/* Touch screens: 16px text, so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-ta { --fs: 16px; --lh: 24px; }
}

.ui-ta__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; padding: 0 2px; }
.ui-ta__label { min-width: 0; font-size: 13px; font-weight: 500; color: var(--ui-ta-title); overflow-wrap: anywhere; cursor: default; }
.ui-ta__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-ta-subtle); }

/* The box: white with a 1px gray edge; hover and focus only darken that edge */
.ui-ta__box {
  position: relative;
  display: flex;
  min-width: 0;
  border-radius: var(--aui-radius, 10px);
  background: var(--ui-ta-surface);
  box-shadow: 0 0 0 1px var(--ui-ta-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  cursor: text;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-ta__box:hover { box-shadow: 0 0 0 1px var(--ui-ta-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-ta__box:focus-within { box-shadow: 0 0 0 1px var(--ui-ta-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-ta[data-invalid] .ui-ta__box { background: var(--ui-ta-danger-wash); box-shadow: 0 0 0 1px var(--ui-ta-danger-edge), 0 1px 2px rgba(0, 0, 0, 0.04); animation: ui-ta-nudge 320ms var(--ui-ta-ease); }
.ui-ta[data-invalid] .ui-ta__box:focus-within { box-shadow: 0 0 0 1px var(--ui-ta-danger-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-ta[data-readonly] .ui-ta__box { background: var(--ui-ta-readonly); box-shadow: 0 0 0 1px var(--ui-ta-line); cursor: default; }
.ui-ta[data-disabled] .ui-ta__box { background: var(--ui-ta-readonly); box-shadow: 0 0 0 1px var(--ui-ta-line); cursor: not-allowed; }
.ui-ta[data-disabled] { opacity: 0.55; }

.ui-ta__input {
  display: block;
  flex: 1;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 8px 12px;
  border: 0;
  border-radius: inherit;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  line-height: var(--lh);
  color: var(--ui-ta-ink);
  overflow-wrap: anywhere;
  resize: none;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-appearance: none;
  appearance: none;
}
/* The corner button keeps clear of the text */
.ui-ta[data-expandable] .ui-ta__input { padding-inline-end: 36px; }
.ui-ta__input::placeholder { color: var(--ui-ta-faint); opacity: 1; }
.ui-ta__input:disabled { cursor: not-allowed; }
.ui-ta__input[data-gliding] { transition: height 300ms var(--ui-ta-ease); }

/* More room: a small ghost button in the top corner */
.ui-ta__expand {
  position: absolute;
  top: 4px;
  inset-inline-end: 4px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ui-ta-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-ta__expand:hover { background: var(--ui-ta-wash); color: var(--ui-ta-ink); }
.ui-ta__expand:focus-visible { outline: 2px solid var(--ui-ta-focus); outline-offset: -2px; }
.ui-ta__expand svg { display: block; }
.ui-ta__swap { display: grid; animation: ui-ta-swap 280ms var(--ui-ta-ease); }
@media (pointer: coarse) {
  .ui-ta__expand { width: 32px; height: 32px; }
  .ui-ta__expand::before { content: ""; position: absolute; inset: -4px; }
  .ui-ta[data-expandable] .ui-ta__input { padding-inline-end: 42px; }
}

/* Under the field: the hint, or the error in its place, and the count */
.ui-ta__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 0 2px; }
.ui-ta__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--ui-ta-subtle);
  overflow-wrap: anywhere;
  animation: ui-ta-message 260ms var(--ui-ta-ease);
}
.ui-ta[data-invalid] .ui-ta__message { color: var(--ui-ta-danger); }
.ui-ta__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-ta-faint); transition: color 140ms ease; }
.ui-ta__count[data-full] { color: var(--ui-ta-text); }
.ui-ta__count[data-over] { color: var(--ui-ta-danger); }

@keyframes ui-ta-nudge {
  30% { transform: translateX(-3px); }
  65% { transform: translateX(2px); }
}
@keyframes ui-ta-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}
@keyframes ui-ta-swap {
  from { opacity: 0; transform: scale(0.6); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-ta *, .ui-ta[data-invalid] .ui-ta__box { animation-duration: 1ms !important; }
  .ui-ta__box, .ui-ta__input[data-gliding] { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-ta {
  --ui-ta-title: var(--aui-ink, #ededed);
  --ui-ta-ink: var(--aui-ink, #ededed);
  --ui-ta-text: #c8c8cc;
  --ui-ta-muted: var(--aui-muted, #8b8b92);
  --ui-ta-subtle: var(--aui-muted, #8b8b92);
  --ui-ta-faint: var(--aui-placeholder, #5c5c63);
  --ui-ta-icon: var(--aui-muted, #8b8b92);
  --ui-ta-surface: var(--aui-surface, #19191b);
  --ui-ta-line: var(--aui-border, #2a2a2e);
  --ui-ta-edge: var(--aui-border-strong, #3a3a40);
  --ui-ta-edge-focus: var(--aui-border-strong, #4e4e55);
  --ui-ta-wash: #26262a;
  --ui-ta-readonly: #151517;
  --ui-ta-danger: var(--aui-danger, #ff8a7a);
  --ui-ta-danger-edge: color-mix(in srgb, var(--aui-red, #ff6b5f) 45%, transparent);
  --ui-ta-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-ta-danger-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 6%, transparent);
  --ui-ta-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Ba({orientation:e=`vertical`,type:t=`hover`,fade:n=!1,maxHeight:r,viewportRef:i,onScroll:a,className:o,style:s,children:c,"aria-label":l,"aria-labelledby":u,ref:d,...f}){let p=(0,G.useRef)(null),m=(0,G.useRef)(null),h=(0,G.useRef)(null),g=(0,G.useRef)({y:null,x:null}),_=(0,G.useRef)(0),v=(0,G.useRef)(null),[y,b]=(0,G.useState)(!1),x=e!==`horizontal`,S=e!==`vertical`,C=(0,G.useCallback)(()=>{let e=m.current,t=p.current;if(!e||!t)return;let n=getComputedStyle(t),r=n.direction===`rtl`,i=parseFloat(n.getPropertyValue(`--ui-sa-fade`))||28,a={y:x&&e.scrollHeight-e.clientHeight>1,x:S&&e.scrollWidth-e.clientWidth>1};for(let n of[`y`,`x`]){t.toggleAttribute(`data-scroll-${n}`,a[n]);let o=g.current[n],s=o?.parentElement;if(!a[n]||!o||!s)continue;let c=n===`y`?e.clientHeight:e.clientWidth,l=n===`y`?e.scrollHeight:e.scrollWidth,u=Math.abs(n===`y`?e.scrollTop:e.scrollLeft),d=n===`y`?s.clientHeight:s.clientWidth,f=Math.max(Math.min(24,d),Math.round(d*c/l)),p=l-c>0?(d-f)*Math.min(u,l-c)/(l-c):0;n===`y`?(o.style.height=`${f}px`,o.style.transform=`translate3d(0, ${p}px, 0)`):(o.style.width=`${f}px`,o.style.transform=`translate3d(${r?-p:p}px, 0, 0)`);let m=l-c-u;t.style.setProperty(`--ui-sa-${n}-start`,`${Math.min(u,i)}px`),t.style.setProperty(`--ui-sa-${n}-end`,`${Math.min(Math.max(m,0),i)}px`)}a.y||(t.style.setProperty(`--ui-sa-y-start`,`0px`),t.style.setProperty(`--ui-sa-y-end`,`0px`)),a.x||(t.style.setProperty(`--ui-sa-x-start`,`0px`),t.style.setProperty(`--ui-sa-x-end`,`0px`)),b(a.x||a.y)},[S,x]);(0,G.useLayoutEffect)(()=>{if(C(),typeof ResizeObserver>`u`)return;let e=new ResizeObserver(()=>C());return m.current&&e.observe(m.current),h.current&&e.observe(h.current),()=>e.disconnect()},[C]),(0,G.useEffect)(()=>()=>window.clearTimeout(_.current),[]);let w=e=>{C();let t=p.current;t&&(t.setAttribute(`data-scrolling`,``),window.clearTimeout(_.current),_.current=window.setTimeout(()=>t.removeAttribute(`data-scrolling`),800)),a?.(e)},T=e=>t=>{let n=m.current,r=g.current[e],i=r?.parentElement;if(t.button!==0||!n||!r||!i)return;t.preventDefault(),t.stopPropagation();let a=i.getBoundingClientRect(),o=e===`y`?a.height/(i.offsetHeight||1):a.width/(i.offsetWidth||1),s=e===`y`?i.clientHeight:i.clientWidth,c=e===`y`?r.offsetHeight:r.offsetWidth,l=e===`y`?n.scrollHeight-n.clientHeight:n.scrollWidth-n.clientWidth;v.current={axis:e,from:e===`y`?t.clientY:t.clientX,start:e===`y`?n.scrollTop:n.scrollLeft,per:l/Math.max(1,s-c)/(o||1)},r.setPointerCapture(t.pointerId),p.current?.setAttribute(`data-dragging`,``)},E=e=>{let t=v.current,n=m.current;if(!t||!n)return;let r=((t.axis===`y`?e.clientY:e.clientX)-t.from)*t.per;t.axis===`y`?n.scrollTop=t.start+r:n.scrollLeft=t.start+r},D=()=>{v.current=null,p.current?.removeAttribute(`data-dragging`)},O=e=>t=>{let n=m.current,r=g.current[e];if(t.button!==0||!n||!r||t.target===r)return;t.preventDefault();let i=r.getBoundingClientRect(),a=e===`y`?t.clientY<i.top:getComputedStyle(n).direction===`rtl`?t.clientX>i.right:t.clientX<i.left,o=(e===`y`?n.clientHeight:n.clientWidth)*.9*(a?-1:1),s=e===`x`&&getComputedStyle(n).direction===`rtl`?-1:1,c=!window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches;n.scrollBy({[e===`y`?`top`:`left`]:o*s,behavior:c?`smooth`:`auto`})},k=(0,G.useCallback)(e=>{m.current=e,Va(i,e)},[i]),A=(0,G.useCallback)(e=>{p.current=e,Va(d,e)},[d]),j=e=>(0,K.jsx)(`div`,{className:`ui-sa__bar`,"data-axis":e,"aria-hidden":`true`,onPointerDown:O(e),children:(0,K.jsx)(`div`,{className:`ui-sa__thumb`,ref:t=>{g.current[e]=t},onPointerDown:T(e),onPointerMove:E,onPointerUp:D,onPointerCancel:D,onLostPointerCapture:D})});return(0,K.jsxs)(`div`,{ref:A,className:[`ui-sa`,o].filter(Boolean).join(` `),"data-orientation":e,"data-type":t,"data-fade":n?``:void 0,style:r==null?s:{maxHeight:r,...s},...f,children:[(0,K.jsx)(`style`,{href:`ui-scroll-area`,precedence:`default`,children:Ha}),(0,K.jsx)(`div`,{ref:k,className:`ui-sa__viewport`,tabIndex:y?0:void 0,role:l||u?`region`:void 0,"aria-label":l,"aria-labelledby":u,onScroll:w,children:(0,K.jsx)(`div`,{ref:h,className:`ui-sa__content`,children:c})}),x&&j(`y`),S&&j(`x`)]})}function Va(e,t){typeof e==`function`?e(t):e&&(e.current=t)}var Ha=`
/* The fades' lengths animate as you near an end */
@property --ui-sa-y-start { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-sa-y-end { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-sa-x-start { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-sa-x-end { syntax: "<length>"; inherits: true; initial-value: 0px; }

/* Colors and sizes as variables – override them on .ui-sa (see Theming in the docs) */
.ui-sa {
  --ui-sa-thumb: rgba(0, 0, 0, 0.22);
  --ui-sa-thumb-hover: rgba(0, 0, 0, 0.36);
  --ui-sa-thumb-active: rgba(0, 0, 0, 0.48);
  --ui-sa-size: 6px;
  --ui-sa-size-hover: 8px;
  --ui-sa-inset: 2px;
  --ui-sa-fade: 28px;
  --ui-sa-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-sa-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* A column, so a height or max-height on the box is what the viewport fills */
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.ui-sa *, .ui-sa *::before, .ui-sa *::after { box-sizing: border-box; }

/* The element that scrolls: the browser's own scrolling, its bar hidden – ours is drawn on top */
.ui-sa__viewport {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  border-radius: inherit;
  overflow: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.ui-sa__viewport::-webkit-scrollbar { display: none; }
.ui-sa[data-orientation="vertical"] > .ui-sa__viewport { overflow-y: auto; }
.ui-sa[data-orientation="horizontal"] > .ui-sa__viewport { overflow-x: auto; }
.ui-sa[data-orientation="both"] > .ui-sa__viewport { overflow: auto; }
.ui-sa__viewport:focus { outline: none; }
/* Inside the box, so no card edge or overflow cuts it */
.ui-sa__viewport:focus-visible { outline: 2px solid var(--ui-sa-focus); outline-offset: -2px; }

/* Sideways the content keeps its natural width, so a wide row really overflows; text still wraps at the box */
.ui-sa:not([data-orientation="vertical"]) .ui-sa__content { min-width: fit-content; }

/* Soft fades where there is more – a mask, so it works on any background */
.ui-sa[data-fade][data-scroll-y] > .ui-sa__viewport {
  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 var(--ui-sa-y-start), #000 calc(100% - var(--ui-sa-y-end)), transparent);
  mask-image: linear-gradient(to bottom, transparent, #000 var(--ui-sa-y-start), #000 calc(100% - var(--ui-sa-y-end)), transparent);
}
.ui-sa[data-fade][data-scroll-x]:not([data-scroll-y]) > .ui-sa__viewport {
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--ui-sa-x-start), #000 calc(100% - var(--ui-sa-x-end)), transparent);
  mask-image: linear-gradient(to right, transparent, #000 var(--ui-sa-x-start), #000 calc(100% - var(--ui-sa-x-end)), transparent);
}
.ui-sa[data-fade][dir="rtl"][data-scroll-x]:not([data-scroll-y]) > .ui-sa__viewport,
[dir="rtl"] .ui-sa[data-fade][data-scroll-x]:not([data-scroll-y]) > .ui-sa__viewport {
  -webkit-mask-image: linear-gradient(to left, transparent, #000 var(--ui-sa-x-start), #000 calc(100% - var(--ui-sa-x-end)), transparent);
  mask-image: linear-gradient(to left, transparent, #000 var(--ui-sa-x-start), #000 calc(100% - var(--ui-sa-x-end)), transparent);
}
.ui-sa[data-fade] {
  transition: --ui-sa-y-start 160ms ease, --ui-sa-y-end 160ms ease, --ui-sa-x-start 160ms ease, --ui-sa-x-end 160ms ease;
}

/* The bar: a 10px strip over the content's edge, the thumb in it – hidden until there is something to scroll */
.ui-sa__bar {
  position: absolute;
  z-index: 1;
  display: none;
  opacity: 0;
  touch-action: none;
  user-select: none;
  transition: opacity 280ms var(--ui-sa-ease);
}
.ui-sa__bar[data-axis="y"] { top: var(--ui-sa-inset); bottom: var(--ui-sa-inset); inset-inline-end: 0; width: 10px; }
.ui-sa__bar[data-axis="x"] { left: var(--ui-sa-inset); right: var(--ui-sa-inset); bottom: 0; height: 10px; }
/* Both bars: each stops short of the corner the other one runs into */
.ui-sa[data-scroll-y][data-scroll-x] > .ui-sa__bar[data-axis="y"] { bottom: 10px; }
.ui-sa[data-scroll-y][data-scroll-x] > .ui-sa__bar[data-axis="x"] { inset-inline-end: 10px; }
.ui-sa[data-scroll-y] > .ui-sa__bar[data-axis="y"], .ui-sa[data-scroll-x] > .ui-sa__bar[data-axis="x"] { display: block; }

.ui-sa__thumb {
  position: absolute;
  border-radius: 999px;
  background: var(--ui-sa-thumb);
  cursor: default;
  transition: background-color 150ms ease, width 150ms var(--ui-sa-ease), height 150ms var(--ui-sa-ease);
  will-change: transform;
}
/* A wider, invisible grab area around the thin thumb */
.ui-sa__thumb::before { content: ""; position: absolute; inset: -4px; }
.ui-sa__bar[data-axis="y"] > .ui-sa__thumb { top: 0; inset-inline-end: var(--ui-sa-inset); width: var(--ui-sa-size); }
.ui-sa__bar[data-axis="x"] > .ui-sa__thumb { inset-inline-start: 0; bottom: var(--ui-sa-inset); height: var(--ui-sa-size); }
.ui-sa__bar[data-axis="y"]:hover > .ui-sa__thumb, .ui-sa[data-dragging] > .ui-sa__bar[data-axis="y"] > .ui-sa__thumb { width: var(--ui-sa-size-hover); }
.ui-sa__bar[data-axis="x"]:hover > .ui-sa__thumb, .ui-sa[data-dragging] > .ui-sa__bar[data-axis="x"] > .ui-sa__thumb { height: var(--ui-sa-size-hover); }
.ui-sa__bar:hover > .ui-sa__thumb { background: var(--ui-sa-thumb-hover); }
.ui-sa[data-dragging] .ui-sa__thumb { background: var(--ui-sa-thumb-active); }
.ui-sa[data-dragging] { user-select: none; }

/* When it shows: hover – while the pointer is over the box or it scrolls · scroll – only while it scrolls · always */
.ui-sa[data-type="always"] > .ui-sa__bar,
.ui-sa[data-scrolling] > .ui-sa__bar,
.ui-sa[data-dragging] > .ui-sa__bar { opacity: 1; transition-duration: 120ms; }
@media (hover: hover) {
  .ui-sa[data-type="hover"]:hover > .ui-sa__bar { opacity: 1; transition-duration: 120ms; }
}
/* Faded out it lets the pointer through to the content under it */
.ui-sa > .ui-sa__bar { pointer-events: none; }
.ui-sa:is([data-type="always"], [data-scrolling], [data-dragging]) > .ui-sa__bar { pointer-events: auto; }
@media (hover: hover) {
  .ui-sa[data-type="hover"]:hover > .ui-sa__bar { pointer-events: auto; }
}

/* Touch screens: the finger scrolls the content – the bar only shows where you are, a little thicker */
@media (pointer: coarse) {
  .ui-sa { --ui-sa-size: 4px; --ui-sa-size-hover: 4px; }
  .ui-sa > .ui-sa__bar { pointer-events: none; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-sa__bar, .ui-sa__thumb, .ui-sa[data-fade] { transition-duration: 1ms !important; }
}

/* Windows high contrast: the thumb keeps a system color */
@media (forced-colors: active) {
  .ui-sa__thumb { background: CanvasText; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-sa {
  --ui-sa-thumb: rgba(255, 255, 255, 0.22);
  --ui-sa-thumb-hover: rgba(255, 255, 255, 0.36);
  --ui-sa-thumb-active: rgba(255, 255, 255, 0.5);
  --ui-sa-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`,Ua=Gi;function Wa(e){let t=Math.round(e.x/376);return t<1?null:Math.min(t,Ua.length)-1}var Ga=e=>Math.round(e/20)*20,Ka=0,qa=e=>`${e}-${Date.now().toString(36)}-${(Ka++).toString(36)}`;function $(e){return Z[e.type]??Z.provenance}function Ja(e,t,n,r={}){let i=Z[e];return{id:qa(e),type:e,title:i.title,description:i.description,x:Ga(t),y:Ga(n),config:r}}var Ya=e=>e==null||e===``||Array.isArray(e)&&e.length===0;function Xa(e,t){let n=$(e),r=n.fields.filter(t=>`required`in t&&t.required&&Ya(e.config[t.key])).map(e=>`Set: ${e.label}`);return n.kind!==`trigger`&&!t.edges.some(t=>t.to===e.id)&&r.push(`Connect it to the flow`),r}function Za(e){let t=new Map(e.nodes.map(e=>[e.id,e])),n=new Set,r=[],i=a=>{if(n.has(a))return;let o=t.get(a);o&&(n.add(a),r.push(o),e.edges.filter(e=>e.from===a).sort((e,t)=>e.port===t.port?0:e.port===`out`?-1:1).forEach(e=>i(e.to)))};return e.nodes.filter(e=>$(e).kind===`trigger`).forEach(e=>i(e.id)),e.nodes.filter(e=>!n.has(e.id)).sort((e,t)=>e.x-t.x||e.y-t.y).forEach(e=>i(e.id)),r}function Qa(e){return $(e).fields.map(t=>e.config[t.key]).filter(e=>!Ya(e)).map(e=>Array.isArray(e)?e.join(`, `):String(e)).join(` · `)}var $a=e=>$(e).fields.filter(t=>`required`in t&&t.required&&Ya(e.config[t.key]));function eo(e){let t=e.type.replace(/-/g,`_`),n=Yi[e.type]??{},r={[t]:{type:`string`,executed_at:`datetime`,node_id:`string`,...Object.fromEntries(Object.entries(n).map(([e,[t]])=>[e,t]))}},i={[t]:{type:e.type,executed_at:`2026-12-07T07:00:12.084Z`,node_id:e.id,...Object.fromEntries(Object.entries(n).map(([e,[,t]])=>[e,t]))}};return{schema:JSON.stringify(r,null,2),example:JSON.stringify(i,null,2)}}var to=e=>![`trigger`,`exception`].includes($(e).kind);function no(e){let t=e.filter(to).length,n=[e.some(e=>$(e).kind===`trigger`)?`the trigger`:null,t?`${t} ${t===1?`step`:`steps`}`:null,e.some(e=>$(e).kind===`exception`)?`the failure path`:null].filter(e=>!!e);if(!n.length)return`All steps ready`;let r=n.length===1?n[0]:`${n.slice(0,-1).join(`, `)} and ${n[n.length-1]}`;return`${r[0].toUpperCase()}${r.slice(1)} ${n.length>1||t>1?`need`:`needs`} input`}var ro={nodes:Ki.map(e=>({id:e.id,type:e.type,title:e.title??Z[e.type].title,description:e.description??Z[e.type].description,x:e.column*376,y:e.y,config:e.config??{}})),edges:qi},io=[{type:`recommend_leftover_stock_reuse`,after:`draft_purchase_order`}],ao=220;function oo(e,t){if(!e)return{graph:e,done:t};let n=e,r=[...t];for(let{type:e,after:t}of io){if(r.includes(e))continue;r.push(e);let i=n.nodes.find(e=>e.type===t);if(!i||n.nodes.some(t=>t.type===e)||!Z[e])continue;let a=n.edges.filter(e=>e.from===i.id&&e.port===`out`),o=i.y+ao,s={...Ja(e,i.x,o),description:ro.nodes.find(t=>t.type===e)?.description??Z[e].description};n={nodes:[...n.nodes.map(e=>e.x===i.x&&e.y>=o?{...e,y:e.y+ao}:e),s],edges:[...n.edges.filter(e=>!a.includes(e)),{id:qa(`e`),from:i.id,to:s.id,port:`out`},...a.map(e=>({...e,from:s.id}))]}}return{graph:n,done:r}}var so={trigger:`Trigger`,automated:`Automated`,ai:`AI step`,check:`Check`,approval:`Approval`,exception:`Exception`},co={trigger:`warning`,automated:`info`,ai:`purple`,check:`success`,approval:`neutral`,exception:`danger`},lo=`application/x-roizor-block`;function uo({code:e,language:t,filename:n,showLineNumbers:r=!1,highlightLines:i,wrap:a=!1,maxHeight:o,copyable:s=!0,onCopy:c,className:l,style:u}){let d=typeof e==`string`?e:e==null?``:String(e),f=d.replace(/\r\n?/g,`
`).replace(/\n$/,``),p=mo(t),m=(0,G.useMemo)(()=>So(xo(f,p)),[f,p]),h=(0,G.useMemo)(()=>new Set(Array.isArray(i)?i:[]),[i]),g=n||ho(t),_=(0,G.useRef)(null),[v,y]=(0,G.useState)(!1),[b,x]=(0,G.useState)(!1);(0,G.useLayoutEffect)(()=>{let e=_.current;if(!e)return;let t=()=>y(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1);t();let n=new ResizeObserver(t);return n.observe(e),e.firstElementChild&&n.observe(e.firstElementChild),()=>n.disconnect()},[f,a,o,r]),(0,G.useEffect)(()=>{if(!b)return;let e=window.setTimeout(()=>x(!1),1400);return()=>window.clearTimeout(e)},[b]);let S=()=>Co(d).then(e=>{e&&(x(!0),c?.(d))}),C=!!g||s,w=String(m.length).length;return(0,K.jsxs)(`figure`,{className:[`ui-code`,l].filter(Boolean).join(` `),"data-wrap":a||void 0,"data-numbers":r||void 0,style:{...u,"--ui-code-digits":w},children:[(0,K.jsx)(`style`,{href:`ui-code-block`,precedence:`default`,children:wo}),C&&(0,K.jsxs)(`figcaption`,{className:`ui-code__head`,children:[(0,K.jsx)(`span`,{className:`ui-code__label`,dir:`auto`,title:g||void 0,children:g}),s&&(0,K.jsxs)(`button`,{type:`button`,className:`ui-code__copy`,"data-copied":b||void 0,"aria-label":b?`Copied`:`Copy code`,title:b?`Copied`:`Copy code`,onClick:S,children:[(0,K.jsxs)(`svg`,{className:`ui-code__copy-icon`,viewBox:`0 0 16 16`,"aria-hidden":`true`,children:[(0,K.jsx)(`rect`,{x:`5.5`,y:`5.5`,width:`8.5`,height:`8.5`,rx:`2`}),(0,K.jsx)(`path`,{d:`M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25`})]}),(0,K.jsx)(`svg`,{className:`ui-code__copy-done`,viewBox:`0 0 16 16`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M3.5 8.4 6.6 11.3 12.5 4.9`})})]})]}),s&&(0,K.jsx)(`span`,{className:`ui-code__sr`,role:`status`,children:b?`Copied`:``}),(0,K.jsx)(`div`,{ref:_,className:`ui-code__scroll`,style:o==null?void 0:{maxHeight:o},tabIndex:v?0:void 0,role:v?`region`:void 0,"aria-label":v?`${g||`Code`}, code`:void 0,children:(0,K.jsx)(`pre`,{className:`ui-code__pre`,dir:`ltr`,children:(0,K.jsx)(`code`,{className:`ui-code__code`,children:m.map((e,t)=>(0,K.jsxs)(`span`,{className:`ui-code__line`,"data-marked":h.has(t+1)||void 0,children:[r&&(0,K.jsx)(`span`,{className:`ui-code__ln`,"aria-hidden":`true`,children:t+1}),(0,K.jsx)(`span`,{className:`ui-code__text`,children:e.map(([e,t],n)=>e?(0,K.jsx)(`span`,{className:`ui-code__t-${e}`,children:t},n):t)})]},t))})})})]})}var fo={ts:`js`,tsx:`js`,typescript:`js`,js:`js`,jsx:`js`,javascript:`js`,mjs:`js`,cjs:`js`,json:`json`,jsonc:`json`,bash:`bash`,sh:`bash`,shell:`bash`,zsh:`bash`,console:`bash`,python:`python`,py:`python`},po={ts:`TypeScript`,typescript:`TypeScript`,tsx:`TSX`,js:`JavaScript`,javascript:`JavaScript`,jsx:`JSX`,mjs:`JavaScript`,cjs:`JavaScript`,json:`JSON`,jsonc:`JSON`,bash:`Bash`,sh:`Shell`,shell:`Shell`,zsh:`Zsh`,console:`Terminal`,python:`Python`,py:`Python`},mo=e=>e?fo[e.toLowerCase()]??null:null,ho=e=>e?po[e.toLowerCase()]??e:``,go=`(?![\\s\\S])`,_o=`\\/\\*[\\s\\S]*?(?:\\*\\/|${go})`,vo={js:[[`com`,`\\/\\/[^\\n]*|${_o}`],[`str`,`"(?:[^"\\\\\\n]|\\\\.)*"?|'(?:[^'\\\\\\n]|\\\\.)*'?|\`(?:[^\`\\\\]|\\\\[\\s\\S])*\`?`],[`num`,`\\b0[xXbBoO][\\da-fA-F_]+n?\\b|\\b\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?n?\\b`],[`lit`,`\\b(?:true|false|null|undefined|NaN|Infinity)\\b`],[`kw`,`\\b(?:abstract|as|async|await|break|case|catch|class|const|continue|debugger|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|if|implements|import|in|instanceof|interface|keyof|let|new|of|private|protected|public|readonly|return|satisfies|static|super|switch|this|throw|try|type|typeof|var|void|while|with|yield)\\b`],[`fn`,`(?<![\\w$])[A-Za-z_$][\\w$]*(?=\\s*\\()`]],json:[[`com`,`\\/\\/[^\\n]*|${_o}`],[`key`,`"(?:[^"\\\\\\n]|\\\\.)*"(?=\\s*:)`],[`str`,`"(?:[^"\\\\\\n]|\\\\.)*"?`],[`num`,`-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b`],[`lit`,`\\b(?:true|false|null)\\b`]],bash:[[`com`,`(?<![^\\s;|&(])#[^\\n]*`],[`str`,`"(?:[^"\\\\]|\\\\[\\s\\S])*"?|'[^']*'?`],[`var`,`\\$\\{[^}\\n]*\\}?|\\$[A-Za-z_]\\w*|\\$[0-9@#?*$!-]`],[`kw`,`\\b(?:if|then|else|elif|fi|for|in|do|done|while|until|case|esac|function|return|export|local|readonly|unset|exit)\\b`],[`fn`,`(?<=^[ \\t]*|[|;&(][ \\t]*)[A-Za-z_.\\/~][\\w.\\/~+-]*(?![\\w=])`]],python:[[`com`,`#[^\\n]*`],[`str`,`(?:\\b[rRbBuUfF]{1,2})?(?:"""[\\s\\S]*?(?:"""|${go})|'''[\\s\\S]*?(?:'''|${go})|"(?:[^"\\\\\\n]|\\\\.)*"?|'(?:[^'\\\\\\n]|\\\\.)*'?)`],[`fn`,`@[A-Za-z_][\\w.]*`],[`num`,`\\b0[xXoObB][\\da-fA-F_]+\\b|\\b\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?j?\\b`],[`lit`,`\\b(?:True|False|None|self|cls)\\b`],[`kw`,`\\b(?:and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield)\\b`],[`fn`,`\\b[A-Za-z_]\\w*(?=\\s*\\()`]]},yo=new Map;function bo(e){let t=yo.get(e);if(!t){let n=vo[e];t={re:new RegExp(n.map(([,e])=>`(${e})`).join(`|`),`gm`),kinds:n.map(([e])=>e)},yo.set(e,t)}return t}function xo(e,t){if(!t||!e)return[[null,e]];let{re:n,kinds:r}=bo(t);n.lastIndex=0;let i=[],a=0,o;for(;o=n.exec(e);){if(!o[0]){n.lastIndex++;continue}o.index>a&&i.push([null,e.slice(a,o.index)]);let t=o.findIndex((e,t)=>t>0&&e!==void 0);i.push([r[t-1]??null,o[0]]),a=o.index+o[0].length}return a<e.length&&i.push([null,e.slice(a)]),i}function So(e){let t=[[]];for(let[n,r]of e)r.split(`
`).forEach((e,r)=>{r&&t.push([]),e&&t[t.length-1].push([n,e])});return t}async function Co(e){try{return await navigator.clipboard.writeText(e),!0}catch{let t=document.createElement(`textarea`);t.value=e,t.setAttribute(`readonly`,``),t.style.cssText=`position:fixed;opacity:0;pointer-events:none`,document.body.appendChild(t),t.select();let n=!1;try{n=document.execCommand(`copy`)}catch{n=!1}return t.remove(),n}}var wo=`
/* Colors as variables – override them on .ui-code (see Theming in the docs) */
.ui-code {
  --ui-code-tray: var(--aui-subtle, #f4f4f4);
  --ui-code-bg: var(--aui-surface, #ffffff);
  --ui-code-line: var(--aui-border, #e7e7e7);
  --ui-code-ink: var(--aui-ink, #171717);
  --ui-code-muted: var(--aui-muted, #737373);
  --ui-code-faint: #b4b4b4;
  --ui-code-icon: var(--aui-muted, #8a8a8a);
  --ui-code-wash: rgba(0, 0, 0, 0.05);
  --ui-code-mark: rgba(0, 96, 226, 0.06);
  --ui-code-mark-edge: rgba(0, 96, 226, 0.5);
  --ui-code-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-code-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-code-mono: var(--aui-font-mono, ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace);
  --ui-code-r: calc(var(--aui-radius, 10px) + 2px);
  --ui-code-pad: 3px;
  /* Tokens */
  --ui-code-com: #9a9a9a;
  --ui-code-str: #0b8576;
  --ui-code-kw: #8a35d6;
  --ui-code-num: #b25e00;
  --ui-code-lit: #b25e00;
  --ui-code-fn: #1f63c9;
  --ui-code-key: #171717;
  --ui-code-var: #1f63c9;

  box-sizing: border-box;
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  padding: var(--ui-code-pad);
  border-radius: var(--ui-code-r);
  background: var(--ui-code-tray);
  color: var(--ui-code-ink);
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  -webkit-font-smoothing: antialiased;
}
.ui-code *, .ui-code *::before, .ui-code *::after { box-sizing: border-box; }

/* Header on the tray: the name on the left, copy on the right – the button as far from the right edge as from the top */
.ui-code__head {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 3px 0 13px;
}
.ui-code__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 12.5px;
  line-height: 16px;
  font-weight: 500;
  color: var(--ui-code-muted);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-code__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Copy: a ghost button on the tray; the copy glyph blurs into a check */
.ui-code__copy {
  all: unset;
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: calc(var(--ui-code-r) - 5px);
  color: var(--ui-code-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-code__copy svg {
  position: absolute;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: opacity 200ms ease, transform 320ms var(--ui-code-ease), filter 200ms ease;
}
.ui-code__copy-icon rect { fill: none; stroke: currentColor; }
.ui-code__copy .ui-code__copy-done { opacity: 0; transform: scale(0.6); filter: blur(2px); stroke-width: 1.7; }
.ui-code__copy[data-copied] { color: var(--ui-code-ink); }
.ui-code__copy[data-copied] .ui-code__copy-icon { opacity: 0; transform: scale(0.6); filter: blur(2px); }
.ui-code__copy[data-copied] .ui-code__copy-done { opacity: 1; transform: none; filter: none; }
.ui-code__copy:focus-visible { outline: 2px solid var(--ui-code-focus); outline-offset: 2px; }
@media (hover: hover) {
  .ui-code__copy:hover { background: var(--ui-code-wash); color: var(--ui-code-ink); }
}

/* The white card with the code: scrolls sideways (or wraps) and, past maxHeight, down – never wider than its container */
.ui-code__scroll {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior-x: contain;
  border-radius: calc(var(--ui-code-r) - var(--ui-code-pad));
  background: var(--ui-code-bg);
  box-shadow: 0 0 0 1px var(--ui-code-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.18) transparent;
}
.ui-code__scroll:focus-visible { outline: 2px solid var(--ui-code-focus); outline-offset: -2px; }
.ui-code__pre {
  margin: 0;
  padding: 12px 0;
  font-family: var(--ui-code-mono);
  font-size: 12.5px;
  line-height: 20px;
  color: var(--ui-code-ink);
  tab-size: 2;
  text-align: left;
}
.ui-code__code { display: block; width: max-content; min-width: 100%; font: inherit; }
.ui-code[data-wrap] .ui-code__code { width: auto; }

.ui-code__line { display: flex; min-height: 20px; padding: 0 16px; }
.ui-code__text { flex: 1 0 auto; white-space: pre; }
.ui-code[data-wrap] .ui-code__text { flex: 1 1 auto; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-code__line[data-marked] { background: var(--ui-code-mark); box-shadow: inset 2px 0 0 var(--ui-code-mark-edge); }

/* Line numbers stay in place while long lines scroll sideways */
.ui-code[data-numbers] .ui-code__line { padding-left: 0; }
.ui-code__ln {
  position: sticky;
  left: 0;
  z-index: 1;
  flex: none;
  min-width: calc(var(--ui-code-digits, 2) * 1ch + 32px);
  padding: 0 14px 0 18px;
  background: var(--ui-code-bg);
  color: var(--ui-code-faint);
  text-align: right;
  font-variant-numeric: tabular-nums;
  -webkit-user-select: none;
  user-select: none;
}
.ui-code__line[data-marked] .ui-code__ln {
  background: linear-gradient(var(--ui-code-mark), var(--ui-code-mark)), var(--ui-code-bg);
  box-shadow: inset 2px 0 0 var(--ui-code-mark-edge);
  color: var(--ui-code-muted);
}

.ui-code__t-com { color: var(--ui-code-com); }
.ui-code__t-str { color: var(--ui-code-str); }
.ui-code__t-kw { color: var(--ui-code-kw); }
.ui-code__t-num { color: var(--ui-code-num); }
.ui-code__t-lit { color: var(--ui-code-lit); }
.ui-code__t-fn { color: var(--ui-code-fn); }
.ui-code__t-key { color: var(--ui-code-key); }
.ui-code__t-var { color: var(--ui-code-var); }

/* Touch screens: a bigger hit area around the copy button, the look stays */
@media (pointer: coarse) {
  .ui-code__copy::after { content: ""; position: absolute; inset: -5px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-code__copy, .ui-code__copy svg { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-code {
  --ui-code-tray: var(--aui-subtle, #1d1d20);
  --ui-code-bg: var(--aui-surface, #161618);
  --ui-code-line: var(--aui-border, rgba(255, 255, 255, 0.1));
  --ui-code-ink: var(--aui-ink, #ededed);
  --ui-code-muted: var(--aui-muted, #8b8b92);
  --ui-code-faint: #55555b;
  --ui-code-icon: var(--aui-muted, #8b8b92);
  --ui-code-wash: rgba(255, 255, 255, 0.07);
  --ui-code-mark: rgba(77, 141, 255, 0.1);
  --ui-code-mark-edge: rgba(77, 141, 255, 0.6);
  --ui-code-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
  --ui-code-com: #6e6e75;
  --ui-code-str: var(--aui-teal, #4fc3b4);
  --ui-code-kw: #cfaef5;
  --ui-code-num: var(--aui-orange, #f2a15c);
  --ui-code-lit: var(--aui-orange, #f2a15c);
  --ui-code-fn: #7cb4ff;
  --ui-code-key: #ededed;
  --ui-code-var: #7cb4ff;
}
:where(.dark, [data-theme="dark"]) .ui-code__scroll { box-shadow: 0 0 0 1px var(--ui-code-line); scrollbar-color: rgba(255, 255, 255, 0.2) transparent; }
`;function To({value:e,defaultValue:t=null,onValueChange:n,min:r,max:i,step:a=1,largeStep:o,unit:s,prefix:c,locale:l,formatOptions:u,label:d,hint:f,error:p,optional:m=!1,size:h=`md`,className:g,inputClassName:_,id:v,name:y,form:b,disabled:x,readOnly:S,placeholder:C,onKeyDown:w,onBlur:T,ref:E,"aria-describedby":D,...O}){let k=(0,G.useId)(),A=v??`${k}-input`,j=`${k}-message`,M=(0,G.useRef)(null),[N,P]=(0,G.useState)(t),F=e!==void 0,I=F?e:N,L=I!=null&&Number.isFinite(I)?I:null,[R,z]=(0,G.useState)(null),B=a>0&&Number.isFinite(a)?a:1,V=o&&o>0?o:B*10,H=r??-1/0,U=i??1/0,ee=(0,G.useMemo)(()=>{try{return new Intl.NumberFormat(l,u)}catch{return new Intl.NumberFormat(void 0,u)}},[l,u]),te=u?.style===`percent`,W=(0,G.useMemo)(()=>ko(ee),[ee]),ne=R??(L===null?``:ee.format(L)),re=!!p||O[`aria-invalid`]===!0||O[`aria-invalid`]===`true`,ie=Oo(p)?p:Oo(f)?f:null,ae=Eo.includes(h)?h:`md`,oe=d==null&&!O[`aria-label`]&&!O[`aria-labelledby`]&&typeof C==`string`?C:void 0,se=e=>Math.min(U,Math.max(H,e)),ce=e=>{F||P(e),e!==L&&n?.(e)},le=e=>{let t=e.replace(/[\s  ]/g,``);if(t===``)return null;W.group&&(t=t.split(W.group).join(``)),W.decimal!==`.`&&(t=t.split(W.decimal).join(`.`));let n=/^[-−]|[-−]$|^\(.*\)$/.test(t);if(t=t.replace(/[^\d.]/g,``),t===``||t===`.`||(t.match(/\./g)?.length??0)>1)return NaN;let r=Number(t)*(n?-1:1);return te?r/100:r},ue=()=>{if(R===null)return;let e=le(R);if(z(null),e===null)return ce(null);Number.isFinite(e)&&ce(se(Ao(e,B)))},de=(e,t=B)=>{if(x||S)return;let n=R===null?L:le(R),r=n!==null&&Number.isFinite(n)?n:null,i=Number.isFinite(H)?H:0,a;if(r===null)a=se(Number.isFinite(H)?H:0);else if(t!==B)a=se(Ao(i+Math.round((r+e*t-i)/B)*B,B));else{let n=(r-i)/t,o=e>0?Math.floor(n+1e-9)+1:Math.ceil(n-1e-9)-1;a=se(Ao(i+o*t,t))}z(null),a===r?R!==null&&ce(a):(ce(a),jo(M.current,e))},fe=L!==null&&L<=H,pe=L!==null&&L>=U,me=(0,G.useRef)(null),he=()=>{me.current&&window.clearTimeout(me.current.timer),me.current=null},ge=(0,G.useRef)(de);ge.current=de;let _e=e=>{he(),ge.current(e);let t=n=>{me.current={dir:e,timer:window.setTimeout(()=>{ge.current(e),t(n>=400?120:Math.max(40,n*.9))},n)}};t(400)};(0,G.useEffect)(()=>he,[]),(0,G.useEffect)(()=>{me.current&&(me.current.dir>0&&pe||me.current.dir<0&&fe)&&he()},[pe,fe]);let ve=typeof s==`string`?s:``,ye=L===null?void 0:`${typeof c==`string`?c:``}${ee.format(L)}${ve?` ${ve}`:``}`,be=e=>{let t=x||S||(e>0?pe:fe);return(0,K.jsx)(`button`,{type:`button`,className:`ui-nmi__step`,tabIndex:-1,"aria-label":e>0?`Increase`:`Decrease`,"aria-controls":A,"aria-disabled":t||void 0,disabled:x,onPointerDown:n=>{n.button===0&&(n.preventDefault(),t||_e(e))},onPointerUp:he,onPointerLeave:he,onPointerCancel:he,onContextMenu:e=>e.preventDefault(),onClick:n=>{n.detail===0&&!t&&de(e)},children:e>0?(0,K.jsx)(No,{}):(0,K.jsx)(Mo,{})})};return(0,K.jsxs)(`div`,{className:[`ui-nmi`,g].filter(Boolean).join(` `),"data-size":ae,"data-invalid":re||void 0,"data-disabled":x||void 0,"data-readonly":S||void 0,children:[(0,K.jsx)(`style`,{href:`ui-number-input`,precedence:`default`,children:Po}),d!=null&&(0,K.jsxs)(`div`,{className:`ui-nmi__head`,children:[(0,K.jsx)(`label`,{className:`ui-nmi__label`,htmlFor:A,children:d}),m&&(0,K.jsx)(`span`,{className:`ui-nmi__optional`,children:`Optional`})]}),(0,K.jsxs)(`div`,{className:`ui-nmi__box`,onPointerDown:e=>{e.target===M.current||e.target.closest(`button`)||(e.preventDefault(),M.current?.focus())},children:[c!=null&&(0,K.jsx)(`span`,{className:`ui-nmi__affix`,"data-side":`start`,children:c}),(0,K.jsx)(`input`,{...O,ref:e=>{M.current=e,typeof E==`function`?E(e):E&&(E.current=e)},id:A,className:[`ui-nmi__input`,_].filter(Boolean).join(` `),type:`text`,inputMode:H<0?`text`:!Number.isInteger(B)||W.decimals||te?`decimal`:`numeric`,role:`spinbutton`,autoComplete:`off`,autoCorrect:`off`,spellCheck:!1,value:ne,placeholder:C,disabled:x,readOnly:S,form:b,"aria-label":O[`aria-label`]??oe,"aria-valuenow":L??void 0,"aria-valuemin":Number.isFinite(H)?H:void 0,"aria-valuemax":Number.isFinite(U)?U:void 0,"aria-valuetext":ye,"aria-invalid":re||void 0,"aria-describedby":[D,ie?j:null].filter(Boolean).join(` `)||void 0,style:{width:`calc(${Math.max(2,(ne||C||``).length)}ch + 2px)`,...O.style},onChange:e=>z(e.target.value.replace(Do,``)),onBlur:e=>{ue(),T?.(e)},onKeyDown:e=>{if(w?.(e),e.defaultPrevented||e.nativeEvent.isComposing)return;let t={ArrowUp:()=>de(1),ArrowDown:()=>de(-1),PageUp:()=>de(1,V),PageDown:()=>de(-1,V),Enter:()=>ue(),Escape:()=>z(null)};Number.isFinite(H)&&(t.Home=()=>(z(null),ce(H),jo(M.current,-1))),Number.isFinite(U)&&(t.End=()=>(z(null),ce(U),jo(M.current,1)));let n=t[e.key];n&&!S&&(e.key!==`Escape`||R!==null)&&(e.key!==`Enter`&&e.preventDefault(),n())}}),s!=null&&(0,K.jsx)(`span`,{className:`ui-nmi__affix`,"data-side":`end`,children:s}),(0,K.jsxs)(`span`,{className:`ui-nmi__steps`,children:[be(-1),be(1)]})]}),y&&(0,K.jsx)(`input`,{type:`hidden`,name:y,form:b,value:L??``,disabled:x}),ie&&(0,K.jsx)(`p`,{className:`ui-nmi__message`,id:j,dir:`auto`,"aria-live":Oo(p)?`polite`:void 0,children:ie},Oo(p)?`error`:`hint`)]})}var Eo=[`sm`,`md`,`lg`],Do=/[^\d.,'’\s  \-−%]/g,Oo=e=>e!=null&&typeof e!=`boolean`&&e!==``;function ko(e){let t=e.formatToParts(-12345.6789);return{group:t.find(e=>e.type===`group`)?.value??``,decimal:t.find(e=>e.type===`decimal`)?.value??`.`,decimals:(e.resolvedOptions().minimumFractionDigits??0)>0}}function Ao(e,t){let n=Math.max(10,(String(t).split(`.`)[1]??``).length);return Number(e.toFixed(Math.min(n,15)))}function jo(e,t){e&&typeof e.animate==`function`&&(window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches||e.animate([{transform:`translateY(${t*5}px)`,opacity:.35,filter:`blur(1.5px)`},{transform:`none`,opacity:1,filter:`none`}],{duration:220,easing:`cubic-bezier(0.22, 1, 0.36, 1)`}))}function Mo(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M20 12H4`})})}function No(){return(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M12 4v16M20 12H4`})})}var Po=`
/* Colors and motion as variables – override them on .ui-nmi (see Theming in the docs) */
.ui-nmi {
  --ui-nmi-title: var(--aui-ink, #171717);
  --ui-nmi-ink: var(--aui-ink, #171717);
  --ui-nmi-subtle: var(--aui-muted, #8f8f8f);
  --ui-nmi-faint: var(--aui-placeholder, #b5b5b5);
  --ui-nmi-icon: var(--aui-muted, #8f8f8f);
  --ui-nmi-surface: var(--aui-surface, #ffffff);
  --ui-nmi-wash: #f4f4f5;
  --ui-nmi-press: #ebebed;
  --ui-nmi-readonly: #fafafa;
  --ui-nmi-line: var(--aui-border, #e6e6e8);
  --ui-nmi-shadow: 0 0 0 1px var(--ui-nmi-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  --ui-nmi-shadow-hover: 0 0 0 1px var(--aui-border-strong, #d4d4d8), 0 1px 2px rgba(0, 0, 0, 0.04);
  --ui-nmi-shadow-focus: 0 0 0 1px var(--aui-border-strong, #b4b4bb), 0 1px 2px rgba(0, 0, 0, 0.04);
  --ui-nmi-danger: var(--aui-danger, #c4320a);
  --ui-nmi-danger-edge: #ff8a7a;
  --ui-nmi-danger-edge-focus: #f04438;
  --ui-nmi-danger-wash: color-mix(in srgb, var(--aui-red, #f04438) 4%, transparent);
  --ui-nmi-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-nmi-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --h: 36px;
  --px: 12px;
  --fs: 13.5px;
  --radius: var(--aui-radius, 10px);

  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-nmi-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-nmi[data-size="sm"] { --h: 32px; --px: 10px; --fs: 13px; --radius: calc(var(--aui-radius, 10px) - 1px); }
.ui-nmi[data-size="lg"] { --h: 40px; --px: 14px; --fs: 14px; --radius: calc(var(--aui-radius, 10px) + 2px); }
/* Touch screens: a comfortable tap height, and 16px text so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-nmi { --fs: 16px; }
  .ui-nmi[data-size="sm"] { --h: 36px; }
  .ui-nmi[data-size="md"] { --h: 40px; }
  .ui-nmi[data-size="lg"] { --h: 44px; }
}

.ui-nmi__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; padding: 0 2px; }
.ui-nmi__label { min-width: 0; font-size: 13px; font-weight: 500; color: var(--ui-nmi-title); overflow-wrap: anywhere; cursor: default; }
.ui-nmi__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-nmi-subtle); }

/* The box: white with a 1px gray edge; hover and focus only darken that edge – no ring */
.ui-nmi__box {
  display: flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  height: var(--h);
  min-width: 0;
  padding-inline: var(--px) 5px;
  border-radius: var(--radius);
  background: var(--ui-nmi-surface);
  box-shadow: var(--ui-nmi-shadow);
  cursor: text;
  transition: box-shadow 160ms ease, background-color 160ms ease;
}
.ui-nmi__box:hover { box-shadow: var(--ui-nmi-shadow-hover); }
.ui-nmi__box:has(.ui-nmi__input:focus) { box-shadow: var(--ui-nmi-shadow-focus); }
.ui-nmi[data-invalid] .ui-nmi__box { background: var(--ui-nmi-danger-wash); box-shadow: 0 0 0 1px var(--ui-nmi-danger-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-nmi[data-invalid] .ui-nmi__box:has(.ui-nmi__input:focus) { box-shadow: 0 0 0 1px var(--ui-nmi-danger-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-nmi[data-readonly] .ui-nmi__box { background: var(--ui-nmi-readonly); box-shadow: 0 0 0 1px var(--ui-nmi-line); cursor: default; }
.ui-nmi[data-disabled] .ui-nmi__box { background: var(--ui-nmi-readonly); box-shadow: 0 0 0 1px var(--ui-nmi-line); cursor: not-allowed; }
.ui-nmi[data-disabled] { opacity: 0.55; }

/* The value: as wide as its text (set inline), so the unit follows it; it shrinks before the buttons do */
.ui-nmi__input {
  flex: 0 1 auto;
  min-width: 2ch;
  max-width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  font-variant-numeric: tabular-nums;
  color: var(--ui-nmi-ink);
  text-overflow: ellipsis;
  -webkit-appearance: none;
  appearance: none;
}
.ui-nmi__input::placeholder { color: var(--ui-nmi-faint); opacity: 1; }
.ui-nmi__input:disabled { cursor: not-allowed; }

/* Prefix and unit: quiet text right against the value */
.ui-nmi__affix {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  min-width: 0;
  max-width: 40%;
  font-size: var(--fs);
  color: var(--ui-nmi-subtle);
  white-space: nowrap;
  user-select: none;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-nmi__affix[data-side="start"] { margin-inline-end: -2px; }
.ui-nmi__affix > svg { display: block; width: 16px; height: 16px; flex: none; color: var(--ui-nmi-icon); }

/* − and +: two small buttons at the end */
.ui-nmi__steps { display: flex; flex: none; gap: 2px; margin-inline-start: auto; padding-inline-start: 4px; }
.ui-nmi__step {
  display: grid;
  place-items: center;
  position: relative;
  width: calc(var(--h) - 10px);
  height: calc(var(--h) - 10px);
  max-width: 28px;
  max-height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--radius) - 4px);
  background: transparent;
  color: var(--ui-nmi-icon);
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-nmi__step:hover:not([aria-disabled]):not(:disabled) { background: var(--ui-nmi-wash); color: var(--ui-nmi-ink); }
.ui-nmi__step:active:not([aria-disabled]):not(:disabled) { background: var(--ui-nmi-press); }
.ui-nmi__step:focus-visible { outline: 2px solid var(--ui-nmi-focus); outline-offset: -2px; }
.ui-nmi__step[aria-disabled], .ui-nmi__step:disabled { opacity: 0.35; cursor: default; }
.ui-nmi__step svg { display: block; transition: transform 120ms var(--ui-nmi-ease); }
.ui-nmi__step:active:not([aria-disabled]):not(:disabled) svg { transform: scale(0.86); }
.ui-nmi[data-readonly] .ui-nmi__steps { display: none; }
/* Touch screens: bigger buttons and a hit area that reaches past them */
@media (pointer: coarse) {
  .ui-nmi__step { width: 32px; height: 32px; max-width: none; max-height: none; }
  .ui-nmi__step::before { content: ""; position: absolute; inset: -4px 0; }
}

/* Under the field: the hint, or the error in its place */
.ui-nmi__message {
  margin: 0;
  padding: 0 2px;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--ui-nmi-subtle);
  overflow-wrap: anywhere;
  animation: ui-nmi-message 260ms var(--ui-nmi-ease);
}
.ui-nmi[data-invalid] .ui-nmi__message { color: var(--ui-nmi-danger); }

@keyframes ui-nmi-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-nmi * { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  .ui-nmi__box { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-nmi {
  --ui-nmi-title: var(--aui-ink, #ededed);
  --ui-nmi-ink: var(--aui-ink, #ededed);
  --ui-nmi-subtle: var(--aui-muted, #8b8b92);
  --ui-nmi-faint: var(--aui-placeholder, #5c5c63);
  --ui-nmi-icon: var(--aui-muted, #8b8b92);
  --ui-nmi-surface: var(--aui-surface, #19191b);
  --ui-nmi-wash: #26262a;
  --ui-nmi-press: #2e2e33;
  --ui-nmi-readonly: #151517;
  --ui-nmi-line: var(--aui-border, #2a2a2e);
  --ui-nmi-shadow: 0 0 0 1px var(--ui-nmi-line);
  --ui-nmi-shadow-hover: 0 0 0 1px var(--aui-border-strong, #3a3a40);
  --ui-nmi-shadow-focus: 0 0 0 1px var(--aui-border-strong, #4e4e55);
  --ui-nmi-danger: var(--aui-danger, #ff8a7a);
  --ui-nmi-danger-edge: color-mix(in srgb, var(--aui-red, #ff6b5f) 45%, transparent);
  --ui-nmi-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-nmi-danger-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 6%, transparent);
  --ui-nmi-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Fo({options:e,value:t,defaultValue:n,onChange:r,size:i=`md`,variant:a=`tray`,fullWidth:o=!1,kind:s=`radio`,disabled:c=!1,"aria-label":l,"aria-labelledby":u,className:d}){let f=(0,G.useMemo)(()=>{let t=new Set;return(Array.isArray(e)?e:[]).filter(e=>!e||e.value==null||t.has(String(e.value))?!1:(t.add(String(e.value)),!0))},[e]),p=i===`sm`||i===`lg`?i:`md`,m=a===`underline`?a:`tray`,[h,g]=(0,G.useState)(()=>n??f.find(e=>!e.disabled)?.value),_=t===void 0?h:t,v=(0,G.useRef)(null),y=(0,G.useRef)(null),b=(0,G.useRef)(null),x=(0,G.useRef)(null),S=(0,G.useRef)(_);S.current=_;let C=(0,G.useRef)(!1),w=(0,G.useRef)(0),T=(0,G.useRef)(void 0),E=(0,G.useRef)(null),D=()=>Array.from(b.current?.querySelectorAll(`:scope > .ui-seg__opt`)??[]),O=f.findIndex(e=>e.value===_),k=O>=0?O:f.findIndex(e=>!e.disabled),A=e=>{let n=f.find(t=>t.value===e);!n||n.disabled||c||e===S.current||(S.current=e,t===void 0&&g(e),r?.(e))},j=()=>{let e=D();if(!e.length||!b.current)return;let t=getComputedStyle(e[0]),n=parseFloat(t.paddingLeft)+parseFloat(t.paddingRight),r=e.map(e=>e.firstElementChild.offsetWidth+n);o?(b.current.style.setProperty(`--ui-seg-min`,`${Math.max(...r)}px`),e.forEach(e=>e.style.width=``)):e.forEach((e,t)=>e.style.width=`${r[t]}px`)},M=e=>{let t=b.current,n=x.current;if(!t||!n)return;let r=t.querySelector(`:scope > .ui-seg__opt[data-active]`);if(!r||!r.offsetWidth){n.style.opacity=`0`;return}let i=r.offsetLeft,a=r.offsetWidth;if(m===`underline`){let e=r.firstElementChild;i+=e.offsetLeft,a=e.offsetWidth}let o=!n.dataset.ready||!e&&!C.current,s=parseFloat(n.style.left)||0;!o&&i!==s&&(n.dataset.dir=i>s?`right`:`left`),o&&(n.style.transition=`none`),n.style.opacity=`1`,n.style.left=`${i}px`,n.style.right=`${t.clientWidth-i-a}px`,o&&(n.dataset.ready=`1`,n.offsetWidth,n.style.transition=``)},N=()=>{let e=y.current;if(!e)return;let t=e.scrollWidth-e.clientWidth;v.current?.toggleAttribute(`data-overflow`,t>1),e.style.setProperty(`--ui-seg-fade-l`,e.scrollLeft>1?`24px`:`0px`),e.style.setProperty(`--ui-seg-fade-r`,e.scrollLeft<t-1?`24px`:`0px`)},P=e=>{let t=y.current,n=b.current,r=n?.querySelector(`:scope > .ui-seg__opt[data-active]`);if(!t||!n||!r||t.scrollWidth<=t.clientWidth+1)return;let i=n.offsetLeft+r.offsetLeft-(t.clientWidth-r.offsetWidth)/2;t.scrollTo({left:Math.max(0,i),behavior:e?`smooth`:`auto`})};(0,G.useLayoutEffect)(()=>{let e=b.current,t=y.current;if(!e||!t)return;let n=()=>{j(),M(!1),N()};n();let r=requestAnimationFrame(()=>v.current?.setAttribute(`data-ready`,``)),i=0,a=new ResizeObserver(()=>{cancelAnimationFrame(i),i=requestAnimationFrame(n)});return a.observe(t),a.observe(e),e.querySelectorAll(`.ui-seg__opt, .ui-seg__content`).forEach(e=>a.observe(e)),()=>{a.disconnect(),cancelAnimationFrame(i),cancelAnimationFrame(r)}},[f.length,o,m,p]),(0,G.useLayoutEffect)(()=>{if(T.current===_)return;let e=T.current===void 0;T.current=_,e||(C.current=!0,clearTimeout(w.current),w.current=window.setTimeout(()=>C.current=!1,440)),M(!e),P(!e);let t=b.current;!e&&t&&t.contains(document.activeElement)&&D()[O]?.focus({preventScroll:!0})},[_]),(0,G.useEffect)(()=>()=>clearTimeout(w.current),[]);let F=e=>{let t=f.filter(e=>!e.disabled);if(!t.length||c)return;let n=s===`radio`?[`ArrowLeft`,`ArrowUp`]:[`ArrowLeft`],r=s===`radio`?[`ArrowRight`,`ArrowDown`]:[`ArrowRight`],i=t.findIndex(e=>e.value===S.current),a;n.includes(e.key)?a=t[(i-1+t.length)%t.length]:r.includes(e.key)?a=t[(i+1)%t.length]:e.key===`Home`?a=t[0]:e.key===`End`&&(a=t[t.length-1]),a&&(e.preventDefault(),A(a.value),D()[f.indexOf(a)]?.focus())},I=e=>{let t=-1,n=1/0;return D().forEach((r,i)=>{let a=r.getBoundingClientRect(),o=e<a.left?a.left-e:e>a.right?e-a.right:0;o<n&&(n=o,t=i)}),f[t]},L=()=>{E.current=null,v.current?.removeAttribute(`data-pressed`)},R=e=>{if(c||e.button!==0)return;let t=I(e.clientX);if(!t||t.disabled)return;let n=e.pointerType===`touch`,r=!n||t.value===S.current;if(E.current={id:e.pointerId,touch:n,drag:r,x:e.clientX,moved:!1},r&&v.current?.setAttribute(`data-pressed`,``),!n){A(t.value);try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}},z=e=>{let t=E.current;if(!t||t.id!==e.pointerId||!t.moved&&Math.abs(e.clientX-t.x)<(t.touch?8:3)||(t.moved=!0,!t.drag))return;let n=I(e.clientX);n&&!n.disabled&&A(n.value)},B=e=>{let t=E.current;if(t&&t.id===e.pointerId){if(t.touch&&!t.moved){let t=I(e.clientX);t&&A(t.value)}L()}},V=s===`tabs`;return(0,K.jsxs)(`div`,{ref:v,className:[`ui-seg`,d].filter(Boolean).join(` `),"data-size":p,"data-variant":m,"data-full":o||void 0,"data-disabled":c||void 0,children:[(0,K.jsx)(`style`,{href:`ui-segmented-control`,precedence:`default`,children:Lo}),(0,K.jsx)(`div`,{ref:y,className:`ui-seg__scroller`,onScroll:N,children:(0,K.jsxs)(`div`,{ref:b,className:`ui-seg__track`,role:V?`tablist`:`radiogroup`,"aria-label":l,"aria-labelledby":u,"aria-disabled":c||void 0,"aria-orientation":V?`horizontal`:void 0,onKeyDown:F,onPointerDown:R,onPointerMove:z,onPointerUp:B,onPointerCancel:L,onLostPointerCapture:L,children:[(0,K.jsx)(`span`,{ref:x,className:`ui-seg__pill`,"aria-hidden":`true`}),f.map((e,t)=>{let n=t===O,r=e.label??(e.icon?null:String(e.value)),i=Io(e.count);return(0,K.jsx)(`button`,{type:`button`,className:`ui-seg__opt`,role:V?`tab`:`radio`,"aria-checked":V?void 0:n,"aria-selected":V?n:void 0,"aria-controls":V?e.controls:void 0,"aria-label":e.ariaLabel,"data-active":n||void 0,disabled:e.disabled||c,tabIndex:t===k?0:-1,onClick:()=>A(e.value),children:(0,K.jsxs)(`span`,{className:`ui-seg__content`,children:[e.icon&&(0,K.jsx)(`span`,{className:`ui-seg__icon`,onErrorCapture:e=>e.target.style.visibility=`hidden`,children:e.icon}),r!=null&&(0,K.jsxs)(`span`,{className:`ui-seg__label`,dir:`auto`,children:[(0,K.jsx)(`span`,{className:`ui-seg__text`,children:r}),(0,K.jsx)(`span`,{className:`ui-seg__text ui-seg__text-bold`,"aria-hidden":`true`,children:r})]}),i!=null&&i!==``&&(0,K.jsx)(`span`,{className:`ui-seg__count`,children:i},String(i)),e.badge!=null&&(0,K.jsx)(`span`,{className:`ui-seg__badge`,children:e.badge})]})},String(e.value))})]})})]})}var Io=e=>typeof e==`number`?Number.isFinite(e)?e.toLocaleString(`en-US`):null:e,Lo=`
/* Animatable custom properties: the equal segment width and the soft edges glide too */
@property --ui-seg-min { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-seg-fade-l { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --ui-seg-fade-r { syntax: "<length>"; inherits: false; initial-value: 0px; }

.ui-seg {
  --ui-seg-tray: var(--aui-subtle, #f0f0f0);
  --ui-seg-pill: var(--aui-surface, #ffffff);
  --ui-seg-line: var(--aui-border, #ececec);
  --ui-seg-ink: var(--aui-ink, #171717);
  --ui-seg-text: var(--aui-ink, #404040);
  --ui-seg-soft: var(--aui-muted, #737373);
  --ui-seg-muted: var(--aui-muted, #8f8f8f);
  --ui-seg-count: rgba(0, 0, 0, 0.06);
  --ui-seg-accent: var(--aui-blue, #4fb0fe);
  --ui-seg-accent-soft: color-mix(in srgb, var(--aui-blue, #0190fe) 10%, transparent);
  --ui-seg-pill-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.08), 0 2px 8px -2px rgba(0, 0, 0, 0.06);
  --ui-seg-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-seg-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  /* Size: md */
  --ui-seg-h: 30px;
  --ui-seg-px: 12px;
  --ui-seg-fs: 13.5px;
  --ui-seg-r: calc(var(--aui-radius, 10px) + 1px);
  --ui-seg-pad: 3px;
  --ui-seg-icon: 15px;
  --ui-seg-gap: 20px;
  box-sizing: border-box;
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  vertical-align: middle;
  border-radius: var(--ui-seg-r);
  background: var(--ui-seg-tray);
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--ui-seg-fs);
  line-height: 1;
  color: var(--ui-seg-soft);
  -webkit-font-smoothing: antialiased;
}
.ui-seg[data-size="sm"] { --ui-seg-h: 26px; --ui-seg-px: 10px; --ui-seg-fs: 12.5px; --ui-seg-r: calc(var(--aui-radius, 10px) - 1px); --ui-seg-pad: 2px; --ui-seg-icon: 14px; --ui-seg-gap: 16px; }
.ui-seg[data-size="lg"] { --ui-seg-h: 36px; --ui-seg-px: 16px; --ui-seg-fs: 14px; --ui-seg-r: calc(var(--aui-radius, 10px) + 3px); --ui-seg-pad: 4px; --ui-seg-icon: 16px; --ui-seg-gap: 24px; }
.ui-seg[data-full] { display: flex; width: 100%; }
.ui-seg[data-disabled] { opacity: 0.5; pointer-events: none; }
.ui-seg *, .ui-seg *::before, .ui-seg *::after { box-sizing: border-box; }
:where(.ui-seg) button { margin: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.ui-seg) svg { display: block; flex: none; }

/* Scrolls sideways only when it doesn't fit; the padding keeps focus rings from being cut off */
.ui-seg__scroller {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: var(--ui-seg-pad);
  border-radius: inherit;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--ui-seg-fade-l), #000 calc(100% - var(--ui-seg-fade-r)), transparent);
  mask-image: linear-gradient(to right, transparent, #000 var(--ui-seg-fade-l), #000 calc(100% - var(--ui-seg-fade-r)), transparent);
  transition: --ui-seg-fade-l 200ms ease, --ui-seg-fade-r 200ms ease;
}
.ui-seg__scroller::-webkit-scrollbar { display: none; }

.ui-seg__track {
  position: relative;
  display: flex;
  width: max-content;
  min-width: 100%;
  /* Horizontal drags move the pill; vertical ones still scroll the page */
  touch-action: pan-y;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
/* When it scrolls, swipes scroll it instead of dragging the pill */
.ui-seg[data-overflow] .ui-seg__track { touch-action: pan-x pan-y; }
/* Equal segments, each as wide as the widest one needs */
.ui-seg[data-full] .ui-seg__track { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(var(--ui-seg-min), 1fr); }
.ui-seg[data-ready] .ui-seg__track { transition: --ui-seg-min 320ms var(--ui-seg-ease); }

/* An option */
.ui-seg__opt {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: var(--ui-seg-h);
  padding: 0 var(--ui-seg-px);
  overflow: clip;
  border-radius: calc(var(--ui-seg-r) - var(--ui-seg-pad));
  white-space: nowrap;
  transition: color 200ms ease;
}
.ui-seg[data-ready]:not([data-full]) .ui-seg__opt { transition: color 200ms ease, width 320ms var(--ui-seg-ease); }
.ui-seg__opt[data-active] { color: var(--ui-seg-ink); }
.ui-seg__opt:disabled { opacity: 0.4; cursor: not-allowed; }
.ui-seg__opt:focus-visible { outline: 2px solid var(--ui-seg-focus); outline-offset: -2px; }
@media (hover: hover) {
  .ui-seg__opt:not([data-active]):not(:disabled):hover { color: var(--ui-seg-text); }
}

.ui-seg__content { display: inline-flex; flex: none; align-items: center; gap: 6px; }
.ui-seg__icon { display: grid; place-items: center; width: var(--ui-seg-icon); height: var(--ui-seg-icon); }
.ui-seg__icon svg, .ui-seg__icon img { width: 100%; height: 100%; }
/* Images fill the tile without leaving it, whatever their shape */
.ui-seg__icon { overflow: hidden; }
.ui-seg__icon img { display: block; object-fit: contain; }

/* Regular and semibold copies of the label crossfade */
.ui-seg__label { display: grid; justify-items: center; }
.ui-seg__text { grid-area: 1 / 1; font-weight: 500; transition: opacity 200ms ease; }
.ui-seg__text-bold { font-weight: 600; opacity: 0; }
.ui-seg__opt[data-active] .ui-seg__text { opacity: 0; }
.ui-seg__opt[data-active] .ui-seg__text-bold { opacity: 1; }

.ui-seg__count {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--ui-seg-count);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--ui-seg-text);
  animation: ui-seg-in 260ms var(--ui-seg-ease) both;
}
.ui-seg[data-size="sm"] .ui-seg__count { min-width: 16px; height: 16px; padding: 0 4px; font-size: 10.5px; }
.ui-seg__badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: calc(var(--aui-radius-sm, 7px) - 1px);
  background: var(--ui-seg-accent-soft);
  font-size: 11px;
  font-weight: 500;
  color: var(--ui-seg-accent);
}

/* The indicator: left and right edges glide separately – the one facing the target leads, so it stretches and settles */
.ui-seg__pill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 100%;
  z-index: 0;
  border-radius: calc(var(--ui-seg-r) - var(--ui-seg-pad));
  background: var(--ui-seg-pill);
  box-shadow: var(--ui-seg-pill-shadow);
  opacity: 0;
  pointer-events: none;
  transition: left 380ms var(--ui-seg-ease), right 380ms var(--ui-seg-ease), scale 200ms var(--ui-seg-ease), opacity 160ms ease;
}
.ui-seg__pill[data-dir="right"] { transition-duration: 400ms, 270ms, 200ms, 160ms; }
.ui-seg__pill[data-dir="left"] { transition-duration: 270ms, 400ms, 200ms, 160ms; }
/* Press feedback: the pill gives a little while held or dragged */
.ui-seg[data-pressed]:not([data-variant="underline"]) .ui-seg__pill { scale: 0.97; }

/* Underline variant: text tabs on a hairline */
.ui-seg[data-variant="underline"] { --ui-seg-px: 2px; border-radius: 0; background: none; box-shadow: inset 0 -1px 0 var(--ui-seg-line); }
.ui-seg[data-variant="underline"] .ui-seg__scroller { padding: 0; }
.ui-seg[data-variant="underline"]:not([data-full]) .ui-seg__track { gap: var(--ui-seg-gap); }
.ui-seg[data-variant="underline"][data-full] { --ui-seg-px: 10px; }
.ui-seg[data-variant="underline"] .ui-seg__opt { height: calc(var(--ui-seg-h) + 6px); border-radius: 6px; }
.ui-seg[data-variant="underline"] .ui-seg__opt:focus-visible { outline-offset: -2px; }
.ui-seg[data-variant="underline"] .ui-seg__pill { top: auto; height: 2px; border-radius: 2px 2px 0 0; background: var(--ui-seg-ink); box-shadow: none; }

@keyframes ui-seg-in { from { opacity: 0; transform: translateY(3px); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }

/* Touch screens: every option at least 40px tall */
@media (hover: none) and (pointer: coarse) {
  .ui-seg[data-size] { --ui-seg-h: 40px; }
  .ui-seg[data-size="lg"] { --ui-seg-h: 44px; }
  .ui-seg[data-variant="underline"] .ui-seg__opt { height: var(--ui-seg-h); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-seg *, .ui-seg *::before, .ui-seg *::after { animation: none !important; transition: none !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-seg {
  --ui-seg-tray: var(--aui-subtle, #111113);
  --ui-seg-pill: var(--aui-surface, #26262a);
  --ui-seg-line: var(--aui-border, #2a2a2e);
  --ui-seg-ink: var(--aui-ink, #ededed);
  --ui-seg-text: var(--aui-ink, #c8c8cc);
  --ui-seg-soft: var(--aui-muted, #8b8b92);
  --ui-seg-muted: var(--aui-muted, #8b8b92);
  --ui-seg-count: rgba(255, 255, 255, 0.08);
  --ui-seg-accent: var(--aui-blue, #4fb0fe);
  --ui-seg-accent-soft: color-mix(in srgb, var(--aui-blue, #4fb0fe) 14%, transparent);
  --ui-seg-pill-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-seg-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Ro({label:e,description:t,placement:n=`start`,size:r=`md`,className:i,id:a,disabled:o,ref:s,"aria-describedby":c,...l}){let u=(0,G.useId)(),d=a??`${u}-input`,f=`${u}-desc`;return(0,K.jsxs)(`div`,{className:[`ui-sw`,i].filter(Boolean).join(` `),"data-placement":n===`end`?`end`:`start`,"data-size":r===`sm`?`sm`:`md`,"data-disabled":o||void 0,children:[(0,K.jsx)(`style`,{href:`ui-switch`,precedence:`default`,children:zo}),(0,K.jsxs)(`label`,{className:`ui-sw__row`,htmlFor:d,children:[(0,K.jsxs)(`span`,{className:`ui-sw__control`,children:[(0,K.jsx)(`input`,{...l,ref:s,id:d,type:`checkbox`,role:`switch`,className:`ui-sw__input`,disabled:o,"aria-describedby":[c,t?f:null].filter(Boolean).join(` `)||void 0}),(0,K.jsx)(`span`,{className:`ui-sw__track`,"aria-hidden":`true`,children:(0,K.jsx)(`span`,{className:`ui-sw__thumb`})})]}),(e!=null||t!=null)&&(0,K.jsxs)(`span`,{className:`ui-sw__text`,children:[e!=null&&(0,K.jsx)(`span`,{className:`ui-sw__label`,children:e}),t!=null&&(0,K.jsx)(`span`,{className:`ui-sw__desc`,id:f,children:t})]})]})]})}var zo=`
/* Colors and motion as variables – override them on .ui-sw (see Theming in the docs) */
.ui-sw {
  --ui-sw-ink: var(--aui-ink, #171717);
  --ui-sw-subtle: var(--aui-muted, #8f8f8f);
  --ui-sw-off: #e2e2e2;
  --ui-sw-off-hover: #d4d4d8;
  --ui-sw-on: var(--aui-primary, #171717);
  --ui-sw-on-hover: #2e2e2e;
  --ui-sw-thumb: #ffffff;
  --ui-sw-thumb-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  --ui-sw-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-sw-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* The track: --w × --h, the thumb --h minus 4px */
  --w: 32px;
  --h: 20px;

  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-sw-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-sw[data-size="sm"] { --w: 26px; --h: 16px; }

.ui-sw__row { display: flex; align-items: flex-start; gap: 10px; min-width: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
/* At the end: the text first, the switch on the far right */
.ui-sw[data-placement="end"] .ui-sw__row { flex-direction: row-reverse; justify-content: space-between; gap: 16px; }
.ui-sw[data-disabled] .ui-sw__row { cursor: not-allowed; opacity: 0.5; }

/* The switch sits on the first line of the label, centered on it */
.ui-sw__control { position: relative; display: grid; flex: none; place-items: center; height: max(var(--h), 20px); }
.ui-sw__input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); margin: 0; opacity: 0; cursor: inherit; }
.ui-sw__track {
  position: relative;
  display: block;
  width: var(--w);
  height: var(--h);
  border-radius: 999px;
  background: var(--ui-sw-off);
  pointer-events: none;
  transition: background-color 200ms ease;
}
.ui-sw__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(var(--h) - 4px);
  height: calc(var(--h) - 4px);
  border-radius: 999px;
  background: var(--ui-sw-thumb);
  box-shadow: var(--ui-sw-thumb-shadow);
  transition: transform 260ms var(--ui-sw-ease), width 160ms var(--ui-sw-ease);
}
.ui-sw__row:hover .ui-sw__input:not(:disabled):not(:checked) + .ui-sw__track { background: var(--ui-sw-off-hover); }
.ui-sw__input:checked + .ui-sw__track { background: var(--ui-sw-on); }
.ui-sw__row:hover .ui-sw__input:not(:disabled):checked + .ui-sw__track { background: var(--ui-sw-on-hover); }
.ui-sw__input:checked + .ui-sw__track .ui-sw__thumb { transform: translateX(calc(var(--w) - var(--h))); }
/* Pressed: the thumb stretches toward where it's going */
.ui-sw__input:active:not(:disabled) + .ui-sw__track .ui-sw__thumb { width: calc(var(--h) + 1px); }
.ui-sw__input:active:not(:disabled):checked + .ui-sw__track .ui-sw__thumb { transform: translateX(calc(var(--w) - var(--h) - 5px)); }
.ui-sw__input:focus-visible + .ui-sw__track { outline: 2px solid var(--ui-sw-focus); outline-offset: 2px; }

.ui-sw__text { display: grid; flex: 1; min-width: 0; }
.ui-sw__label { color: var(--ui-sw-ink); overflow-wrap: anywhere; }
.ui-sw__desc { font-size: 12.5px; line-height: 17px; color: var(--ui-sw-subtle); overflow-wrap: anywhere; }

/* Touch screens: a bigger switch and 15px text */
@media (pointer: coarse) {
  .ui-sw { --w: 40px; --h: 24px; font-size: 15px; line-height: 22px; }
  .ui-sw[data-size="sm"] { --w: 34px; --h: 20px; }
  .ui-sw__control { height: max(var(--h), 22px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-sw__track, .ui-sw__thumb { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-sw {
  --ui-sw-ink: var(--aui-ink, #ededed);
  --ui-sw-subtle: var(--aui-muted, #8b8b92);
  --ui-sw-off: #3a3a3f;
  --ui-sw-off-hover: #46464c;
  --ui-sw-on: var(--aui-primary, #ededed);
  --ui-sw-on-hover: #d4d4d8;
  --ui-sw-thumb: #ffffff;
  --ui-sw-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-sw__input:checked + .ui-sw__track .ui-sw__thumb { background: #161618; box-shadow: none; }
`;function Bo({value:e,defaultValue:t=[],onChange:n,label:r,hint:i,error:a,optional:o=!1,placeholder:s=`Add…`,validate:c,normalize:l=e=>e.trim(),splitOnSpace:u=!1,max:d,avatar:f=!1,disabled:p=!1,name:m,id:h,className:g,"aria-label":_,ref:v}){let y=(0,G.useId)(),b=h??`${y}-input`,x=`${y}-label`,S=`${y}-message`,C=`${y}-live`,[w,T]=(0,G.useState)(t),E=e??w,[D,O]=(0,G.useState)(``),[k,A]=(0,G.useState)(``),[j,M]=(0,G.useState)(!1),[N,P]=(0,G.useState)(null),[F,I]=(0,G.useState)(``),L=(0,G.useRef)(null),R=(0,G.useRef)(null),z=d!=null&&E.length>=d,B=a!=null&&typeof a!=`boolean`&&a!==``?a:k||null,V=!!a||!!k,H=B??(i!=null&&typeof i!=`boolean`&&i!==``?i:null),U=u?/[\s,;]+/:/[,;\n]+/,ee=t=>{e===void 0&&T(t),n?.(t)},te=(e,t=``)=>{let n=e.split(U).map(l).filter(Boolean);if(!n.length){O(t);return}let r=[],i=[],a=``;for(let e of n){let t=!c||c(e);t===!0?E.includes(e)||r.includes(e)?P({tag:e,n:Date.now()}):d!=null&&E.length+r.length>=d?(i.push(e),a||=`Up to ${d} at a time.`):r.push(e):(i.push(e),a||=t)}r.length&&(ee([...E,...r]),I(r.length===1?`${r[0]} added`:`${r.length} added`)),O([i.join(u?` `:`, `),t].filter(Boolean).join(u?` `:`, `)),A(a)},W=(e,t=!0)=>{ee(E.filter(t=>t!==e)),I(`${e} removed`),t&&L.current?.focus()},ne=()=>[...R.current?.querySelectorAll(`.ui-tag__chip`)??[]],re=e=>{if(e.nativeEvent.isComposing)return;let t=e.key===`,`||e.key===`;`||u&&e.key===` `;(e.key===`Enter`||e.key===`Tab`||t)&&D.trim()?(e.preventDefault(),te(D)):t?e.preventDefault():e.key===`Backspace`&&!D&&E.length?(e.preventDefault(),j?(W(E[E.length-1]),M(!1)):M(!0)):e.key===`ArrowLeft`&&e.currentTarget.selectionStart===0&&E.length?(e.preventDefault(),ne().at(-1)?.focus()):(e.key===`Escape`&&D&&(e.preventDefault(),O(``),A(``)),M(!1))},ie=(e,t)=>{let n=ne();if(e.key===`ArrowLeft`)e.preventDefault(),n[Math.max(0,t-1)]?.focus();else if(e.key===`ArrowRight`)e.preventDefault(),t+1<n.length?n[t+1].focus():L.current?.focus();else if(e.key===`Backspace`||e.key===`Delete`){e.preventDefault();let r=n[t+1]??null;W(E[t],!1),window.setTimeout(()=>r&&r.isConnected?r.focus():L.current?.focus())}};return(0,K.jsxs)(`div`,{className:[`ui-tag`,g].filter(Boolean).join(` `),"data-invalid":V||void 0,"data-disabled":p||void 0,children:[(0,K.jsx)(`style`,{href:`ui-tag-input`,precedence:`default`,children:Vo}),r!=null&&(0,K.jsxs)(`div`,{className:`ui-tag__head`,children:[(0,K.jsx)(`label`,{className:`ui-tag__label`,id:x,htmlFor:b,children:r}),o&&(0,K.jsx)(`span`,{className:`ui-tag__optional`,children:`Optional`})]}),(0,K.jsxs)(`div`,{ref:R,className:`ui-tag__box`,onPointerDown:e=>{e.target===e.currentTarget&&(e.preventDefault(),L.current?.focus())},children:[E.map((e,t)=>(0,K.jsxs)(`span`,{className:`ui-tag__chip`,tabIndex:-1,title:e,"data-armed":j&&t===E.length-1||void 0,"data-flash":N?.tag===e?N.n:void 0,onKeyDown:e=>ie(e,t),onAnimationEnd:e=>e.animationName===`ui-tag-flash`&&P(null),children:[f&&(0,K.jsx)(`span`,{className:`ui-tag__avatar`,"aria-hidden":`true`,children:(Array.from(e)[0]??``).toUpperCase()}),(0,K.jsx)(`span`,{className:`ui-tag__text`,children:e}),!p&&(0,K.jsx)(`button`,{type:`button`,className:`ui-tag__remove`,tabIndex:-1,"aria-label":`Remove ${e}`,onPointerDown:e=>e.preventDefault(),onClick:()=>W(e),children:(0,K.jsx)(`svg`,{viewBox:`0 0 12 12`,width:`10`,height:`10`,"aria-hidden":`true`,children:(0,K.jsx)(`path`,{d:`M3 3l6 6M9 3l-6 6`})})})]},e)),(0,K.jsx)(`input`,{ref:e=>{L.current=e,typeof v==`function`?v(e):v&&(v.current=e)},id:b,className:`ui-tag__input`,value:D,placeholder:z?``:E.length?`Add more…`:s,disabled:p||z,dir:`auto`,autoComplete:`off`,spellCheck:!1,"aria-label":_,"aria-invalid":V||void 0,"aria-describedby":[H?S:null,C].filter(Boolean).join(` `),onChange:e=>{let t=e.target.value;M(!1),k&&A(``);let n=t.split(U);n.length>1?te(n.slice(0,-1).join(`,`),n[n.length-1]):O(t)},onKeyDown:re,onPaste:e=>{let t=e.clipboardData.getData(`text`);U.test(t.trim())&&(e.preventDefault(),te(D+(D?u?` `:`,`:``)+t))},onBlur:()=>{M(!1),D.trim()&&te(D)}})]}),m&&E.map(e=>(0,K.jsx)(`input`,{type:`hidden`,name:m,value:e},e)),(H||d!=null)&&(0,K.jsxs)(`div`,{className:`ui-tag__foot`,children:[H&&(0,K.jsx)(`p`,{className:`ui-tag__message`,id:S,"aria-live":B?`polite`:void 0,children:H},B?`error`:`hint`),d!=null&&(0,K.jsxs)(`span`,{className:`ui-tag__count`,"data-full":z||void 0,children:[E.length,`/`,d]})]}),(0,K.jsx)(`span`,{className:`ui-tag__sr`,id:C,role:`status`,children:F})]})}var Vo=`
/* Colors and motion as variables – override them on .ui-tag (see Theming in the docs) */
.ui-tag {
  --ui-tag-title: var(--aui-ink, #171717);
  --ui-tag-ink: var(--aui-ink, #171717);
  --ui-tag-muted: var(--aui-muted, #404040);
  --ui-tag-subtle: var(--aui-muted, #8f8f8f);
  --ui-tag-faint: var(--aui-placeholder, #b5b5b5);
  --ui-tag-surface: var(--aui-surface, #ffffff);
  --ui-tag-line: var(--aui-border, #e6e6e8);
  --ui-tag-edge: var(--aui-border-strong, #d4d4d8);
  --ui-tag-edge-focus: var(--aui-border-strong, #b4b4bb);
  --ui-tag-chip: #f4f4f5;
  --ui-tag-chip-edge: #e6e6e8;
  --ui-tag-chip-armed: #e4e4e7;
  --ui-tag-avatar: #e9e9ec;
  --ui-tag-flash: rgba(0, 96, 226, 0.14);
  --ui-tag-danger: var(--aui-danger, #c4320a);
  --ui-tag-danger-edge: #ff8a7a;
  --ui-tag-danger-wash: color-mix(in srgb, var(--aui-red, #f04438) 4%, transparent);
  --ui-tag-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-tag-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fs: 13.5px;

  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-tag-ink);
  -webkit-font-smoothing: antialiased;
}
@media (pointer: coarse) {
  .ui-tag { --fs: 16px; }
}

.ui-tag__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; padding: 0 2px; }
.ui-tag__label { min-width: 0; font-size: 13px; font-weight: 500; color: var(--ui-tag-title); overflow-wrap: anywhere; cursor: default; }
.ui-tag__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tag-subtle); }

/* The box: the Text Field's look; chips wrap onto new lines and it grows with them */
.ui-tag__box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-height: 36px;
  min-width: 0;
  max-height: 168px;
  padding: 5px 6px;
  border-radius: var(--aui-radius, 10px);
  background: var(--ui-tag-surface);
  box-shadow: 0 0 0 1px var(--ui-tag-line), 0 1px 2px rgba(0, 0, 0, 0.04);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  cursor: text;
  transition: box-shadow 140ms ease;
}
.ui-tag__box:hover { box-shadow: 0 0 0 1px var(--ui-tag-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tag__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tag-edge-focus), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tag[data-invalid] .ui-tag__box { background: var(--ui-tag-danger-wash); box-shadow: 0 0 0 1px var(--ui-tag-danger-edge), 0 1px 2px rgba(0, 0, 0, 0.04); }
.ui-tag[data-disabled] { opacity: 0.55; }
.ui-tag[data-disabled] .ui-tag__box { cursor: not-allowed; }

/* A chip: a soft gray pill with the text and a small × */
.ui-tag__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  height: 24px;
  box-sizing: border-box;
  padding: 0 3px 0 8px;
  border-radius: 7px;
  background: var(--ui-tag-chip);
  box-shadow: inset 0 0 0 1px var(--ui-tag-chip-edge);
  font-size: 13px;
  color: var(--ui-tag-ink);
  outline: none;
  animation: ui-tag-in 220ms var(--ui-tag-ease) both;
  transition: background-color 140ms ease;
}
.ui-tag__chip:has(.ui-tag__avatar) { padding-left: 3px; }
.ui-tag__chip:focus-visible { outline: 2px solid var(--ui-tag-focus); outline-offset: 2px; }
.ui-tag__chip[data-armed] { background: var(--ui-tag-chip-armed); }
.ui-tag__chip[data-flash] { animation: ui-tag-flash 700ms ease; }
.ui-tag__avatar { display: grid; flex: none; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--ui-tag-avatar); font-size: 10px; font-weight: 500; color: var(--ui-tag-muted); }
.ui-tag__text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-tag__remove {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--ui-tag-subtle);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tag__remove::before { content: ""; position: absolute; inset: -4px; }
.ui-tag__remove:hover { background: var(--ui-tag-chip-armed); color: var(--ui-tag-ink); }
.ui-tag__remove svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }

.ui-tag__input {
  flex: 1 0 80px;
  min-width: 80px;
  height: 24px;
  margin: 0;
  padding: 0 6px;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-tag-ink);
}
.ui-tag__input::placeholder { color: var(--ui-tag-faint); opacity: 1; }
.ui-tag__input:disabled { cursor: not-allowed; }

.ui-tag__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 0 2px; }
.ui-tag__message { flex: 1; min-width: 0; margin: 0; font-size: 12.5px; line-height: 17px; color: var(--ui-tag-subtle); overflow-wrap: anywhere; animation: ui-tag-message 260ms var(--ui-tag-ease); }
.ui-tag[data-invalid] .ui-tag__message { color: var(--ui-tag-danger); }
.ui-tag__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-tag-faint); }
.ui-tag__count[data-full] { color: var(--ui-tag-muted); }
.ui-tag__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

/* Touch screens: taller chips and a bigger × */
@media (pointer: coarse) {
  .ui-tag__box { min-height: 40px; }
  .ui-tag__chip { height: 30px; font-size: 14px; }
  .ui-tag__remove { width: 24px; height: 24px; }
  .ui-tag__input { height: 30px; }
}

@keyframes ui-tag-in {
  from { opacity: 0; transform: scale(0.85); filter: blur(2px); }
}
@keyframes ui-tag-flash {
  20%, 60% { background: var(--ui-tag-flash); }
}
@keyframes ui-tag-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tag * { animation-duration: 1ms !important; transition-duration: 1ms !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tag {
  --ui-tag-title: var(--aui-ink, #ededed);
  --ui-tag-ink: var(--aui-ink, #ededed);
  --ui-tag-muted: var(--aui-muted, #c8c8cc);
  --ui-tag-subtle: var(--aui-muted, #8b8b92);
  --ui-tag-faint: var(--aui-placeholder, #5c5c63);
  --ui-tag-surface: var(--aui-surface, #19191b);
  --ui-tag-line: var(--aui-border, #2a2a2e);
  --ui-tag-edge: var(--aui-border-strong, #3a3a40);
  --ui-tag-edge-focus: var(--aui-border-strong, #4e4e55);
  --ui-tag-chip: #232326;
  --ui-tag-chip-edge: #2f2f34;
  --ui-tag-chip-armed: #303035;
  --ui-tag-avatar: #2c2c31;
  --ui-tag-flash: rgba(77, 141, 255, 0.28);
  --ui-tag-danger: var(--aui-danger, #ff8a7a);
  --ui-tag-danger-edge: color-mix(in srgb, var(--aui-red, #ff6b5f) 45%, transparent);
  --ui-tag-danger-wash: color-mix(in srgb, var(--aui-red, #ff6b5f) 6%, transparent);
  --ui-tag-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`,Ho=e=>e==null||(Array.isArray(e)?e.length===0:!e.trim());function Uo(e,t,n){return e.key in t?t[e.key]:e.value?.(n)??(e.type===`tags`?[]:``)}function Wo(e,t,n,r){return Ho(Uo(e,t,r))?e.state===`needed`?`needed`:`empty`:n.includes(e.key)?`set`:e.state==="default"&&!(e.key in t)?`default`:`proposed`}function Go(e,t,n,r){let i={needed:0,proposed:0,default:0,set:0,empty:0};for(let a of e.fields)i[Wo(a,t,n,r)]++;return i}function Ko(e,t,n){return Object.fromEntries(e.fields.map(e=>[e.key,Uo(e,t,n)]))}var qo=(e,t)=>t.test(e);function Jo(e){let t=e.toLowerCase(),n=qo(t,/\b(optimi[sz]e|tune|tuning|towards? (a |the )?target|lift|maximi[sz]e|minimi[sz]e|switch(-?over)?|substitute|scrap|stoppage)\b/)?`process-optimization`:qo(t,/\b(automatically|re-?order|execute|update the|apply the|set the price|unattended)\b/)?`process-automation`:qo(t,/\b(recommend|decide|decision|suggest|should we|transfer|discount or|choose between)\b/)?`decision`:`analytics`,r=qo(t,/\b(discontinu|substitute|bom|bill of materials|eco\b|engineering change|spec)/)&&`engineering-change`||qo(t,/\b(schedule|batch|switch|line|plant|scrap|stoppage|stock|production)/)&&`production-planning`||qo(t,/\b(supplier|purchase order|rfq|request for quote|buyer)/)&&`procurement`||qo(t,/\b(certif|quality|defect|hold)/)&&`quality`||qo(t,/\b(retrofit|installed base|custom quote|customer)/)&&`sales-service`||qo(t,/\b(maintenance|downtime|machine)/)&&`maintenance`||qo(t,/\b(cost|margin|finance|write-?off)/)&&`finance`||null,i={goal:e.trim()},a=[`the goal`],o=qo(t,/every (monday|week)|weekly/)?`Every Monday, 07:00`:qo(t,/every (weekday|day|morning)|daily/)?`Every weekday, 07:00`:qo(t,/month/)?`First of the month, 07:00`:null;o&&(i[n===`decision`?`cadence`:`frequency`]=o,a.push(`how often`));let s=e.match(/[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}/gi)??[],c=e.match(/\b(?:to|for) (?:the )?([A-Z][\w&]*(?: [A-Z][\w&]*)? team)\b/),l=[...s,...c?[c[1]]:[]];if(l.length&&n===`analytics`&&(i.recipients=l,a.push(`who gets it`)),n===`analytics`){let e=Mi.flatMap(e=>e.subjectAreas.flatMap(e=>e.kpis)).filter(e=>t.includes(e.toLowerCase().replace(/ %$/,``)));e.length&&(i.kpis=[...new Set(e)],a.push(`the KPIs`)),qo(t,/last year/)&&(i.compare=`Same period last year`)}return r&&a.push(`the business area`),{kind:n,area:r,values:i,found:a}}function Yo(e,t){let n=e.trim().replace(/^(every (monday|week|weekday|day|morning|month)|weekly|daily|monthly)[, ]*/i,``).replace(/[.!].*$/,``);if(!n)return`New ${t.title.toLowerCase()}`;let r=n.split(/\s+/).slice(0,7).join(` `);return r[0].toUpperCase()+r.slice(1)+(n.split(/\s+/).length>7?`…`:``)}var Xo=(e,t,n,r={},i,a)=>({id:qa(e),type:e,title:i??Z[e].title,description:a??Z[e].description,x:t*376,y:n,config:r}),Zo=(e,t,n=`out`)=>({id:qa(`e`),from:e.id,to:t.id,port:n});function Qo(e){let t=e.values,n=e=>typeof t[e]==`string`?t[e]:``,r=e=>Array.isArray(t[e])?t[e]:[],i=Xo(`trigger`,0,40,{when:n(`frequency`)||n(`cadence`)||null});if(!Ai(e.kind).changesSystem){let e=n(`channel`),t=e===`Microsoft Teams`?Xo(`flag`,4,40,{channel:`Microsoft Teams`,to:r(`recipients`)}):e===`Dashboard only`?Xo(`dashboard`,4,40):Xo(`deliver`,4,40,{recipients:r(`recipients`)});return{nodes:[i,t],edges:[Zo(i,t)]}}let a=Xo(`approval`,3,40,{approver:n(`approver`)||null}),o=Xo(`exception`,3,280,{},`If rejected`,`Goes back to the decide step with the approver's reason.`),s=n(`target`).split(` · `)[0]||null,c=Xo(`outbox`,4,40,{target:s===`Outbox`||s===`ERP`||s===`MES`?s:null,dryRun:`Dry run first`});return{nodes:[i,a,o,c],edges:[Zo(i,a),Zo(a,c),Zo(a,o,`fail`)]}}function $o(e){let t=new Map;for(let n of e.steps)t.set(n.id,Xo(n.type,n.column,n.y,n.config??{},n.title,n.description));return{nodes:[...t.values()],edges:e.edges.map(([e,n,r])=>Zo(t.get(e),t.get(n),r??`out`))}}function es(e){if(!e)return{kind:ki[0],area:null,subjects:[],groups:Ui,stages:[...Gi],needed:0};let t=Ai(e.kind),n=Ni(e.area),r=(n?.subjectAreas??[]).filter(t=>t.id===e.subjects[0]);return{kind:t,area:n,subjects:r,groups:[...r.map(e=>({id:e.id,title:e.name,icon:e.icon,tables:e.goldTables,types:e.blocks.map(e=>e.id)})),...Ii.map(e=>({...e,collapsible:e.id===`core`})),...t.changesSystem?[{id:`write`,title:`Write`,types:[`outbox`]}]:[]],stages:t.stages,needed:Go(t,e.values,e.touched,n).needed}}var ts=(0,G.createContext)(es(null)),ns=()=>(0,G.useContext)(ts),rs=e=>e.toLowerCase().replace(/[%·]/g,``).replace(/\s+/g,` `).trim();function is(e,t){let n=e.kpis.map(rs);return t.filter(e=>n.some(t=>t===rs(e)||t.includes(rs(e))||rs(e).includes(t)))}function as(e,t){let n=Array.isArray(t.kpis)?t.kpis:[];return(Ni(e)?.subjectAreas??[]).filter(e=>is(e,n).length>0).map(e=>e.id)}var os=e=>`abb__${rs(e).replace(/[^a-z0-9]+/g,`_`).replace(/^_|_$/g,``)}`;function ss(e){if(!e)return[];let t=cs(e),n=(Array.isArray(e.values.kpis)?e.values.kpis:[]).map(e=>({name:e,id:os(e),from:t.find(t=>is(t,[e]).length)?.name??null,asked:!0}));for(let e of t)for(let t of e.kpis)n.some(e=>rs(e.name)===rs(t))||n.push({name:t,id:os(t),from:e.name,asked:!1});return n}var cs=e=>(Ni(e.area)?.subjectAreas??[]).filter(t=>t.id===e.subjects[0]),ls={recipients:`delivery`,channel:`delivery`,frequency:`delivery`,cadence:`delivery`,condition:`delivery`,approver:`safety`,noResponse:`safety`,target:`safety`,guardrails:`safety`,changeLimit:`safety`,rollback:`safety`},us={covers:`What it covers`,delivery:`When and to whom`,safety:`Approval and safety`};function ds(e){return[`covers`,`delivery`,`safety`].map(t=>({group:t,title:us[t],fields:e.filter(e=>(ls[e.key]??`covers`)===t)})).filter(e=>e.fields.length)}async function fs(e,t){let n=await fetch(`/api${e}`,{headers:{"content-type":`application/json`},...t});if(!n.ok){let e=`${n.status} ${n.statusText}`;try{let t=await n.json();t.detail&&(e=t.detail)}catch{}throw Error(e)}return await n.json()}var ps={health:()=>fs(`/health`),usecase:()=>fs(`/usecase`),blocks:()=>fs(`/blocks`),startRun:e=>fs(`/runs`,{method:`POST`,body:JSON.stringify(e)}),answerApproval:(e,t,n)=>fs(`/runs/${e}/approvals/${t}`,{method:`POST`,body:JSON.stringify(n)}),run:e=>fs(`/runs/${e}`),runs:()=>fs(`/runs`),activeRun:()=>fs(`/runs/active`),dataModel:()=>fs(`/data-model`),line:(e,t,n)=>fs(`/runs/${e}/lines/${t}/${n}`),latestRun:()=>fs(`/runs/latest`),results:e=>fs(`/runs/${e}/results`),scorecard:()=>fs(`/scorecard`),startEval:(e={})=>fs(`/eval`,{method:`POST`,body:JSON.stringify(e)})},ms=`roizor.runMode`,hs={state:`checking`,blocks:{},runMode:(()=>{try{return localStorage.getItem(ms)===`normal`?`normal`:`dry`}catch{return`dry`}})()},gs=new Set,_s=e=>{hs={...hs,...e},gs.forEach(e=>e())},vs=()=>(0,G.useSyncExternalStore)(e=>(gs.add(e),()=>gs.delete(e)),()=>hs),ys=()=>hs,bs=e=>_s({lastJob:e}),xs=e=>{try{localStorage.setItem(ms,e)}catch{}_s({runMode:e})},Ss=e=>hs.state===`up`&&e in hs.blocks,Cs={on_issue:[`drop_row`,`fail`],method:[`rules`,`rules+model`],agent_scope:[`unclear`,`all`],forecast_stat:[`max`,`mean`],rounding_mode:[`ROUND_HALF_EVEN`,`ROUND_HALF_UP`]};function ws(e){let t=[];for(let n of e.settings){let e=`${n.description?`${n.description} `:``}Default: ${JSON.stringify(n.default)} (manifest.yaml).`.trim();if(n.kind===`number`)t.push({key:n.key,label:n.key,type:`number`,hint:e,min:0,step:Number.isInteger(n.default)?1:.1});else if(n.kind===`bool`)t.push({key:n.key,label:n.key,type:`select`,options:[`true`,`false`],hint:e});else if(n.kind===`tags`)t.push({key:n.key,label:n.key,type:`tags`,hint:e});else if(n.kind===`text`){let r=Cs[n.key]??null;t.push(r?{key:n.key,label:n.key,type:`select`,options:r,hint:e}:{key:n.key,label:n.key,type:`text`,hint:e,placeholder:String(n.default??``)})}}return t}function Ts(e){for(let t of e){let e=Z[t.name];e&&(e.fields=ws(t))}}function Es(e){if(e.kind!==`fixed`&&e.value!=null)return e.kind===`bool`?e.value?`true`:`false`:e.value}function Ds(e){let t=Object.fromEntries(e.map(e=>[e.name,e]));for(let e of ro.nodes){let n=t[e.type];if(!n)continue;let r=e.config={...e.config};for(let e of n.settings){let t=Es(e);t===void 0?delete r[e.key]:r[e.key]=t}}}async function Os(){try{let{job:e}=await ps.activeRun(),t=hs.activeJob;return JSON.stringify(t??null)!==JSON.stringify(e)&&_s({activeJob:e}),e}catch{return hs.activeJob??null}}async function ks(){if(!hs.lastJob)try{let{job:e}=await ps.latestRun();e&&e.status!==`running`&&e.status!==`waiting`&&!hs.lastJob&&_s({lastJob:e})}catch{}}var As;function js(){if(ks(),As!==void 0)return;let e=()=>{Os().finally(()=>{As=window.setTimeout(e,hs.activeJob?1500:4e3)})};e()}async function Ms(e=1500){let t=new Promise((t,n)=>setTimeout(()=>n(Error(`no answer`)),e));try{let[e,n]=await Promise.race([Promise.all([ps.usecase(),ps.blocks()]),t]);Ts(n),Ds(n),_s({state:`up`,usecase:e,blocks:Object.fromEntries(n.map(e=>[e.name,e])),error:void 0}),js()}catch(e){_s({state:`down`,error:e instanceof Error?e.message:String(e)}),Ps()}}var Ns;function Ps(){Ns===void 0&&(Ns=window.setTimeout(async()=>{Ns=void 0;try{let[e,t]=await Promise.all([ps.usecase(),ps.blocks()]);Ts(t),Ds(t),_s({state:`up`,usecase:e,blocks:Object.fromEntries(t.map(e=>[e.name,e])),error:void 0}),js()}catch{Ps()}},3e3))}function Fs(e){let t={};for(let n of e){let e=hs.blocks[n.type];if(e&&!n.off)for(let r of e.settings){if(r.kind===`fixed`||!(r.key in n.config))continue;let i=n.config[r.key];i!=null&&i!==``&&(r.kind===`bool`&&(i=i===`true`||i===!0),JSON.stringify(i)!==JSON.stringify(r.value)&&((t[e.step_id]??={})[r.key]=i))}}return t}async function Is(e={}){let t=await Os(),{job_id:n}=t?{job_id:t.job_id}:await ps.startRun({overrides:e});for(;;){let e=await ps.run(n);if(e.status!==`running`&&e.status!==`waiting`)return bs(e),Os(),e;await new Promise(e=>setTimeout(e,300))}}var Ls=e=>typeof e==`object`&&!!e&&e.__summary__===!0;function Rs(e){if(Ls(e))return{count:e.count,counts:e.counts};if(!Array.isArray(e))return{count:0,counts:{}};let t={};for(let n of e)for(let[e,r]of Object.entries(n??{}))(typeof r==`string`||typeof r==`boolean`||r===null)&&((t[e]??={})[String(r)]=(t[e]?.[String(r)]??0)+1);return{count:e.length,counts:t}}var zs=e=>[...e].reduce((e,t)=>e*31+t.charCodeAt(0)>>>0,7);function Bs(e){let t=$(e).kind,n=zs(e.id)%100/100;return t===`trigger`?11:Math.round(t===`ai`?1300+n*300:t===`check`?180+n*160:t===`approval`?520+n*200:90+n*330)}function Vs(e,t){if(e.off)return`Switched off`;if($(e).kind===`exception`)return`Only runs on failure`;if($(e).kind===`trigger`)return null;let n=Xa(e,t);return n.length?n[0].replace(/^Set: /,`Needs `).replace(/^Connect it to the flow$/,`Not connected`):null}var Hs=e=>e<1e3?`${e}ms`:`${(e/1e3).toFixed(2)}s`;function Us(e){let[t,n]=(0,G.useState)([]),r=(0,G.useRef)(void 0),[i,a]=(0,G.useState)(null);(0,G.useEffect)(()=>()=>window.clearTimeout(r.current),[]);let o=t[0]?.status===`running`,s=(e,t)=>n(n=>n.map(n=>n.n===e?t(n):n)),c=(e,t,n)=>{let i=e=>s(n,t=>({...t,status:`failed`,ms:0,backend:{jobId:``,dryRun:ys().runMode===`dry`,runId:null,dataDir:``,error:e},steps:t.steps.map(e=>e.status===`queued`?{...e,status:`skipped`,reason:`The run didn't start`}:e)})),a=e=>{let r=ys().blocks,i=0,a=t.map(t=>{let n={id:t.id,title:t.title,kind:$(t).kind};if($(t).kind===`trigger`)return{...n,status:`done`,at:0,ms:0};if($(t).kind===`exception`)return{...n,status:`skipped`,reason:`Only runs on failure`};let a=$(t).kind,o=a===`approval`?e.steps.find(e=>!e.block):t.type===`outbox`?[...e.steps].reverse().find(e=>e.block?.startsWith(`draft_`)):r[t.type]?e.steps.find(e=>e.block===t.type):void 0;if(!o&&!r[t.type]&&a!==`approval`&&t.type!==`outbox`)return{...n,status:`skipped`,reason:`Not in usecase.yaml yet`};if(!o)return{...n,status:`skipped`,reason:`Not in usecase.yaml`};n.stepId=o.step_id;let s=i,c=o.seconds==null?void 0:Math.round(o.seconds*1e3);c!=null&&(i+=c);let l=[...e.approvals??[]].reverse().find(e=>e.step_id===o.step_id),u=l?.by?` by ${l.by}`:``,d=a===`approval`&&o.status===`pending`?`Recorded pending: a dry run never asks, and the steps after it still run`:l&&o.status!==`waiting`?`${l.approved?`Approved`:`Denied`}${u}${l.note?`: ${l.note}`:``}`:t.type===`outbox`&&o.status===`ok`?e.dry_run?`Dry run: the drafts are planned, nothing is written to outbox/`:`Written to outbox/ (drafts: nothing is sent)`:t.off?`Off on the canvas; usecase.yaml still runs it`:void 0;switch(o.status){case`queued`:return{...n,status:`queued`};case`running`:return{...n,status:`running`,at:s};case`waiting`:return{...n,status:`waiting`,at:s,reason:`Waiting for your approval`};case`ok`:case`pending`:return{...n,status:`done`,at:s,ms:c??0,reason:d};case`denied`:return{...n,status:`failed`,at:s,ms:c??0,reason:d??`Denied: the run stopped here`};case`failed`:return{...n,status:`failed`,at:s,ms:c??0,reason:o.error??e.error??`Failed`};default:return{...n,status:`skipped`,at:s,ms:0,reason:e.status===`stopped`?`Not reached: the run stopped at a denied approval`:`Not reached: an earlier step failed`}}}),o=e.status!==`running`&&e.status!==`waiting`,c=a.some(e=>e.status===`skipped`&&e.kind!==`exception`);return s(n,t=>({...t,steps:a,backend:{jobId:e.job_id,dryRun:e.dry_run,pending:e.pending_approval??null,approvals:e.approvals??[],runId:e.run_id,dataDir:e.data_dir,error:e.error,model:e.record?.model?{label:e.record.model,calls:e.record.total_model_calls??0,costUsd:e.record.total_cost_usd??0}:void 0,outputs:e.outputs,records:e.record?.steps?Object.fromEntries(e.record.steps.map(e=>[e.step_id,e])):void 0},...o?{status:e.status===`ok`?c?`skipped`:`passed`:e.status===`stopped`?`stopped`:`failed`,ms:e.ms??i}:{}})),o},o=e=>{let t=()=>ps.run(e).then(e=>{a(e)?(bs(e),Os()):r.current=window.setTimeout(t,300)}).catch(e=>i(e instanceof Error?e.message:String(e)));t()};Os().then(t=>{if(t)return o(t.job_id);ps.startRun({overrides:Fs(e.nodes),dry_run:ys().runMode===`dry`}).then(({job_id:e})=>{Os(),o(e)}).catch(e=>i(e instanceof Error?e.message:String(e)))})},l=()=>{if(o)return;let i=e,l=Za(i),u=(t[0]?.n??0)+1,d=Date.now();if(a(i),n(e=>[{n:u,startedAt:d,status:`running`,steps:l.map(e=>({id:e.id,title:e.title,kind:$(e).kind,status:`queued`}))},...e]),ys().state===`up`)return c(i,l,u);let f=0,p=0,m=e=>{if(e>=l.length){s(u,e=>({...e,status:p?`skipped`:`passed`,ms:f}));return}let t=l[e],n=Vs(t,i);if(n){$(t).kind!==`exception`&&p++,s(u,t=>({...t,steps:t.steps.map((t,r)=>r===e?{...t,status:`skipped`,at:f,ms:0,reason:n}:t)})),r.current=window.setTimeout(()=>m(e+1),120);return}let a=Bs(t),o=f;s(u,t=>({...t,steps:t.steps.map((t,n)=>n===e?{...t,status:`running`,at:o}:t)})),r.current=window.setTimeout(()=>{f+=a,s(u,t=>({...t,steps:t.steps.map((t,n)=>n===e?{...t,status:`done`,ms:a}:t)})),m(e+1)},Math.min(1200,Math.max(140,a)))};m(0)},u=t[0],d=u&&(u.status===`running`||i===e)?u:null,f={};for(let e of d?.steps??[])e.status!==`queued`&&(f[e.id]={status:e.status,ms:e.ms});return{runs:t,running:o,start:l,current:d,stepState:f,tested:!!d&&d.status!==`running`}}function Ws({as:e=`div`,interactive:t,selected:n,className:r,children:i,...a}){let o=[`div`,`section`,`article`,`li`].includes(e)?e:`div`,s=G.Children.toArray(i),c=e=>(0,G.isValidElement)(e)&&e.type===qs,l=s.filter(e=>!c(e)),u=s.filter(c);return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-card`,precedence:`default`,children:Js}),(0,K.jsxs)(o,{className:[`ui-crd`,r].filter(Boolean).join(` `),"data-interactive":t?``:void 0,"data-selected":n?``:void 0,...a,children:[l.length>0&&(0,K.jsx)(`div`,{className:`ui-crd__card`,children:l}),u]})]})}function Gs({title:e,description:t,icon:n,action:r,titleAs:i=`h3`,className:a,children:o,...s}){let c=[`h2`,`h3`,`h4`,`p`].includes(i)?i:`h3`,l=e=>e!=null&&e!==!1&&e!==``;return(0,K.jsxs)(`div`,{className:[`ui-crd__head`,a].filter(Boolean).join(` `),...s,children:[l(n)&&(0,K.jsx)(`span`,{className:`ui-crd__icon`,children:n}),(0,K.jsxs)(`div`,{className:`ui-crd__titles`,children:[l(e)&&(0,K.jsx)(c,{className:`ui-crd__title`,children:e}),l(t)&&(0,K.jsx)(`p`,{className:`ui-crd__desc`,children:t}),o]}),l(r)&&(0,K.jsx)(`div`,{className:`ui-crd__action`,children:r})]})}function Ks({className:e,...t}){return(0,K.jsx)(`div`,{className:[`ui-crd__body`,e].filter(Boolean).join(` `),...t})}function qs({className:e,...t}){return(0,K.jsx)(`div`,{className:[`ui-crd__foot`,e].filter(Boolean).join(` `),...t})}var Js=`
/* Colors as variables – override them on .ui-crd (see Theming in the docs) */
.ui-crd {
  --ui-crd-tray: var(--aui-subtle, #f0f0f0);
  --ui-crd-tray-selected: #e6e6e6;
  --ui-crd-surface: var(--aui-surface, #ffffff);
  --ui-crd-strong: var(--aui-ink, #171717);
  --ui-crd-ink: var(--aui-ink, #404040);
  --ui-crd-muted: var(--aui-muted, #6b6b6b);
  --ui-crd-faint: #8f8f8f;
  --ui-crd-line: var(--aui-border, #ececec);
  --ui-crd-line-strong: var(--aui-border-strong, #d9d9d9);
  --ui-crd-shadow: var(--aui-shadow-card, 0 0 0 1px var(--ui-crd-line), 0 1px 2px rgba(0, 0, 0, 0.04));
  --ui-crd-shadow-hover: 0 0 0 1px var(--ui-crd-line-strong), 0 2px 6px -1px rgba(0, 0, 0, 0.08);
  --ui-crd-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-crd-radius: calc(var(--aui-radius-lg, 16px) + 4px);
  --ui-crd-pad: 16px;

  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  margin: 0;
  padding: 4px;
  border-radius: var(--ui-crd-radius);
  background: var(--ui-crd-tray);
  color: var(--ui-crd-ink);
  font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  text-align: start;
  list-style: none;
  -webkit-font-smoothing: antialiased;
  transition: background-color 160ms ease;
}
.ui-crd *, .ui-crd *::before, .ui-crd *::after { box-sizing: border-box; }

/* The white card on the tray */
.ui-crd__card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: var(--ui-crd-pad);
  border-radius: var(--aui-radius-lg, 16px);
  background: var(--ui-crd-surface);
  box-shadow: var(--ui-crd-shadow);
  transition: box-shadow 160ms ease;
}

/* ----- Header: icon · title and quiet line · action ----- */
.ui-crd__head { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.ui-crd__icon { display: flex; flex: none; align-items: center; justify-content: center; min-width: 20px; min-height: 20px; color: var(--ui-crd-muted); }
.ui-crd__icon > svg { display: block; width: 16px; height: 16px; }
.ui-crd__titles { display: grid; flex: 1; gap: 2px; min-width: 0; }
.ui-crd__title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 500; letter-spacing: -0.01em; color: var(--ui-crd-strong); overflow-wrap: anywhere; }
.ui-crd__desc { margin: 0; font-size: 13px; line-height: 20px; color: var(--ui-crd-muted); overflow-wrap: anywhere; }
/* The action sits on the title's line, centred on it – a 32px button reaches 6px above and below */
.ui-crd__action { display: flex; flex: none; align-items: center; gap: 4px; height: 20px; }

/* ----- Content ----- */
.ui-crd__body { min-width: 0; overflow-wrap: anywhere; }

/* ----- Footer on the tray: text lines up with the card's text, a 32px button sits 6px from the tray's edges ----- */
.ui-crd__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 40px;
  padding-block: 4px 0;
  padding-inline: var(--ui-crd-pad) 2px;
  font-size: 12.5px;
  line-height: 18px;
  color: var(--ui-crd-faint);
}
/* A footer alone, without a card above it */
.ui-crd__foot:first-child { padding-block: 0; }

/* ----- Interactive: the whole card is a click target ----- */
.ui-crd[data-interactive] { cursor: pointer; }
.ui-crd[data-interactive]:hover .ui-crd__card { box-shadow: var(--ui-crd-shadow-hover); }
/* The title's link or button reads like the title and stretches over the whole card */
.ui-crd[data-interactive] .ui-crd__title :is(a, button) {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: inherit;
  text-decoration: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.ui-crd[data-interactive] .ui-crd__title :is(a, button)::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: var(--ui-crd-radius);
}
/* Other controls in the card stay clickable above the stretched title */
.ui-crd[data-interactive] :is(a, button, input, select, textarea, label, summary, [tabindex]):not(.ui-crd__title *) {
  position: relative;
  z-index: 1;
}
/* The ring goes around the whole tray, not the title text */
.ui-crd[data-interactive] .ui-crd__title :is(a, button):focus-visible { outline: none; }
.ui-crd[data-interactive] .ui-crd__title :is(a, button):focus-visible::after {
  outline: 2px solid var(--ui-crd-focus);
  outline-offset: 2px;
}

/* ----- Selected: a darker tray and a firmer edge, no colored ring ----- */
.ui-crd[data-selected] { background: var(--ui-crd-tray-selected); }
.ui-crd[data-selected] .ui-crd__card { box-shadow: 0 0 0 1px var(--ui-crd-line-strong), 0 1px 2px rgba(0, 0, 0, 0.04); }

/* Touch screens: no hover lift that sticks after a tap */
@media (hover: none) {
  .ui-crd[data-interactive]:hover:not([data-selected]) .ui-crd__card { box-shadow: var(--ui-crd-shadow); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-crd, .ui-crd__card { transition: none; }
}
/* Windows high contrast: shadows are dropped – a border keeps the card's edge */
@media (forced-colors: active) {
  .ui-crd__card { border: 1px solid CanvasText; }
  .ui-crd[data-selected] { outline: 2px solid Highlight; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-crd {
  --ui-crd-tray: var(--aui-subtle, #111113);
  --ui-crd-tray-selected: #26262a;
  --ui-crd-surface: var(--aui-surface, #19191b);
  --ui-crd-strong: var(--aui-ink, #ededed);
  --ui-crd-ink: var(--aui-ink, #c8c8cc);
  --ui-crd-muted: var(--aui-muted, #a1a1a6);
  --ui-crd-faint: #8b8b92;
  --ui-crd-line: var(--aui-border, #2a2a2e);
  --ui-crd-line-strong: var(--aui-border-strong, #3a3a40);
  --ui-crd-shadow: var(--aui-shadow-card, 0 0 0 1px var(--ui-crd-line));
  --ui-crd-shadow-hover: 0 0 0 1px var(--ui-crd-line-strong), 0 2px 6px rgba(0, 0, 0, 0.4);
  --ui-crd-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Ys({type:e,small:t}){let n=Z[e];return(0,K.jsx)(Y,{tone:co[n?.kind??`automated`],size:`md`,icon:n?.icon??Fn,className:t?`kind-tile kind-tile--sm`:`kind-tile`,"aria-hidden":!0})}function Xs({number:e,title:t,steps:n}){return(0,K.jsxs)(`header`,{className:`stage__head`,children:[(0,K.jsx)(Y,{count:e,size:`md`}),(0,K.jsx)(`h3`,{className:`stage__title`,children:t}),(0,K.jsx)(Y,{children:n===1?`1 step`:`${n} steps`})]})}function Zs({needs:e=[],unset:t,off:n,kind:r,run:i,runMs:a}){return i===`running`?(0,K.jsx)(Y,{tone:`info`,dot:!0,children:`Running…`}):i===`waiting`?(0,K.jsx)(Y,{tone:`warning`,dot:!0,children:`Waiting for approval`}):i===`done`?(0,K.jsx)(Y,{tone:`success`,dot:!0,children:a==null?`Done`:`Done · ${Hs(a)}`}):i===`skipped`?(0,K.jsx)(Y,{dot:!0,className:`status-skipped`,children:`Skipped`}):i===`failed`?(0,K.jsx)(Y,{tone:`danger`,dot:!0,children:`Failed`}):n?(0,K.jsx)(Y,{children:`Off`}):t?(0,K.jsx)(Y,{tone:`danger`,children:`Not configured`}):e.length?(0,K.jsx)(Y,{tone:`warning`,children:`Not connected`}):r===`exception`?(0,K.jsx)(Y,{tone:`danger`,children:`On failure`}):(0,K.jsx)(Y,{children:`Ready`})}function Qs({type:e,title:t,description:n,summary:r,needs:i=[],unset:a,off:o,selected:s,run:c,runMs:l,onSelect:u}){let d=Z[e]?.kind??`automated`,f=`${so[d]}: ${t}${i.length?` – needs input`:``}`,p=c===`done`&&l!=null?Hs(l):null,m=Ss(e);return(0,K.jsx)(`div`,{className:`step`,"data-off":o||void 0,"data-run":c,"data-ready":m||void 0,children:(0,K.jsxs)(Ws,{interactive:!0,selected:s,as:`article`,children:[(0,K.jsx)(Gs,{icon:(0,K.jsx)(Ys,{type:e}),title:(0,K.jsx)(`button`,{type:`button`,"aria-pressed":s,"aria-label":f,title:t,onClick:u,children:t}),description:m?`${so[d]} · in usecase.yaml`:so[d],action:(0,K.jsx)(Zs,{needs:i,unset:a,off:o,kind:d,run:c}),titleAs:`h4`}),n&&(0,K.jsx)(Ks,{className:`step__task`,children:(0,K.jsx)(`span`,{title:n,children:n})}),(i.length>0||r||p)&&(0,K.jsxs)(qs,{className:`step__foot`,children:[i.length>0?(0,K.jsx)(q,{variant:`secondary`,size:`sm`,icon:(0,K.jsx)(Q,{icon:Cn}),onClick:u,"data-no-drag":!0,children:i[0]}):r?(0,K.jsx)(`code`,{className:`step__summary`,title:r,children:r}):null,p&&(0,K.jsx)(`span`,{className:`step__time mono small`,title:`How long it took in the latest run`,children:p})]})]})})}var $s=e=>new Intl.NumberFormat(`en`).format(e),ec=8;function tc(e){if(e==null)return`null`;if(Ls(e))return`${$s(e.count)} rows · showing ${$s(e.sample.length)}`;if(Array.isArray(e))return`${$s(e.length)} item${e.length===1?``:`s`}`;if(typeof e==`object`)return`${$s(Object.keys(e).length)} fields`;let t=String(e);return t.length>80?`${t.slice(0,80)}…`:t}function nc({output:e,step:t}){let[n,r]=(0,G.useState)(!1),[i,a]=(0,G.useState)(!1),o=t?.record??null,s=o?.decisions??[],c=(o?.writes??[]).filter(e=>e.kind.startsWith(`planned`)).length,l=(o?.writes??[]).length-c,u=o?.model_calls?.length??0;return!e&&!t?(0,K.jsx)(`p`,{className:`small muted`,children:`No output for this step in the last run.`}):(0,K.jsxs)(`div`,{className:`stepout`,children:[t?.error&&(0,K.jsx)(`p`,{className:`small runs__err`,children:t.error}),t?.approval&&(0,K.jsxs)(`p`,{className:`small`,children:[`${t.approval.question} · `,(0,K.jsx)(`span`,{className:`muted`,children:t.approval.approved==null?`pending (dry run, not asked)`:t.approval.approved?`approved (${t.approval.how})`:`denied (${t.approval.how})`})]}),o&&(0,K.jsxs)(`div`,{className:`stepout__stats`,children:[(0,K.jsx)(Y,{children:`${$s(o.reads?.length??0)} reads`}),l>0&&(0,K.jsx)(Y,{tone:`info`,children:`${$s(l)} writes`}),c>0&&(0,K.jsx)(Y,{tone:`warning`,children:`${$s(c)} planned (dry run)`}),(0,K.jsx)(Y,{children:`${$s(s.length)} decisions`}),(0,K.jsx)(Y,{tone:u?`purple`:`neutral`,children:u?`${$s(u)} model calls · USD ${(o.cost_usd??0).toFixed(4)}`:`no model calls`}),t?.seconds!=null&&(0,K.jsx)(`span`,{className:`muted small mono`,children:`${t.seconds.toFixed(2)} s`})]}),o?.notes?.length?(0,K.jsx)(`ul`,{className:`stepout__notes`,children:o.notes.map((e,t)=>(0,K.jsx)(`li`,{className:`small mono`,children:e},t))}):null,e&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`dl`,{className:`stepout__fields`,children:Object.entries(e).map(([e,t])=>(0,K.jsxs)(`div`,{className:`stepout__field`,children:[(0,K.jsx)(`dt`,{className:`mono small`,children:e}),(0,K.jsxs)(`dd`,{className:`small`,children:[tc(t),Ls(t)&&Object.keys(t.counts).length>0&&(0,K.jsx)(`span`,{className:`eco-chips stepout__counts`,children:Object.entries(t.counts).flatMap(([e,t])=>Object.entries(t).map(([t,n])=>(0,K.jsxs)(`span`,{className:`eco-chip small`,children:[(0,K.jsx)(`span`,{className:`muted`,children:`${e}=`}),(0,K.jsx)(`span`,{className:`mono`,children:t}),(0,K.jsx)(`span`,{className:`muted`,children:$s(n)})]},`${e}=${t}`)))})]})]},e))}),(0,K.jsx)(q,{variant:`ghost`,size:`sm`,onClick:()=>r(e=>!e),"aria-expanded":n,children:n?`Hide output JSON`:`Show output JSON`}),n&&(0,K.jsx)(uo,{code:JSON.stringify(e,null,2),language:`json`,wrap:!0,maxHeight:360})]}),s.length>0&&(0,K.jsxs)(`details`,{className:`stepout__decisions`,children:[(0,K.jsx)(`summary`,{className:`small`,children:`Decisions (${$s(s.length)})`}),(0,K.jsx)(`ul`,{children:(i?s:s.slice(0,ec)).map((e,t)=>(0,K.jsxs)(`li`,{className:`small`,children:[(0,K.jsx)(`span`,{className:`mono`,children:e.subject}),` `,(0,K.jsx)(Y,{children:e.decision}),` `,(0,K.jsx)(`span`,{className:`muted`,children:e.reason})]},t))}),s.length>ec&&(0,K.jsx)(q,{variant:`ghost`,size:`sm`,onClick:()=>a(e=>!e),children:i?`Show fewer`:`Show all ${$s(s.length)}`})]})]})}function rc(e,t,n){if(t)return $(e).kind===`approval`?t.steps.find(e=>!e.block)?.step_id:e.type===`outbox`?[...t.steps].reverse().find(e=>e.block?.startsWith(`draft_`))?.step_id:n[e.type]?.step_id}function ic({icon:e,tile:t,title:n,subtitle:r,actions:i}){return(0,K.jsxs)(`header`,{className:`phead`,children:[t??(0,K.jsx)(`span`,{className:`phead__tile`,"aria-hidden":!0,children:(0,K.jsx)(Q,{icon:e,size:18})}),(0,K.jsxs)(`div`,{className:`phead__text`,children:[(0,K.jsx)(`h2`,{className:`panel__title`,title:n,children:n}),r&&(0,K.jsx)(`p`,{className:`muted small phead__sub`,children:r})]}),i&&(0,K.jsx)(`div`,{className:`toolbar__group toolbar__group--tight`,children:i})]})}function ac({title:e,aside:t,className:n,children:r}){return(0,K.jsxs)(`section`,{className:n?`psec ${n}`:`psec`,"aria-label":e,children:[e&&(0,K.jsxs)(`header`,{className:`psec__head`,children:[(0,K.jsx)(`h3`,{className:`eyebrow`,children:e}),t]}),(0,K.jsx)(`div`,{className:`psec__body`,children:r})]})}function oc({field:e,value:t,missing:n,onChange:r}){let i=n?`Needed before this step can run.`:void 0;switch(e.type){case`select`:return(0,K.jsx)(ka,{size:`sm`,label:e.label,options:e.options.map(e=>({value:e,label:e})),value:typeof t==`string`?t:null,onChange:e=>r(e),placeholder:e.placeholder,hint:e.hint,error:i});case`tags`:return(0,K.jsx)(Bo,{label:e.label,value:Array.isArray(t)?t:[],onChange:e=>r(e),placeholder:e.placeholder,hint:e.hint,error:i});case`number`:return(0,K.jsx)(To,{size:`sm`,label:e.label,unit:e.unit,min:e.min,max:e.max,step:e.step,value:typeof t==`number`?t:null,onValueChange:e=>r(e),hint:e.hint});case`text`:return(0,K.jsx)(wt,{size:`sm`,label:e.label,value:typeof t==`string`?t:``,onChange:e=>r(e.target.value),placeholder:e.placeholder,hint:e.hint,error:i})}}function sc({edge:e,other:t,direction:n,onGo:r,onRemove:i}){let a=t?.title??`Unknown step`;return(0,K.jsxs)(`li`,{className:`conn-row`,children:[(0,K.jsx)(`span`,{className:`conn-row__dir muted small`,children:n===`from`?`From`:`To`}),(0,K.jsx)(q,{variant:`ghost`,size:`sm`,className:`conn-row__label`,icon:t?(0,K.jsx)(Q,{icon:$(t).icon}):void 0,onClick:r,"aria-label":`Go to ${a}`,children:a}),e.port===`fail`&&(0,K.jsx)(Y,{tone:`danger`,children:`On failure`}),(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:hr,label:`Remove the connection ${n} ${a}`,onClick:i})]})}function cc({flow:e,node:t,onClose:n}){let{graph:r}=e,[i,a]=(0,G.useState)(`run`),o=vs(),s=o.lastJob,c=rc(t,s,o.blocks),l=c?s?.outputs?.[c]:void 0,u=c?s?.record?.steps?.find(e=>e.step_id===c):void 0,d=!!(l||u),f=i===`run`&&!d?`schema`:i,p=$(t),m=Xa(t,r),h=$a(t),g=Wa(t),_=ns().stages,v=new Map(r.nodes.map(e=>[e.id,e])),y=r.edges.filter(e=>e.to===t.id),b=r.edges.filter(e=>e.from===t.id),x=r.nodes.filter(e=>e.id!==t.id&&!b.some(t=>t.to===e.id)),S=eo(t),C=Za(r),w=C.findIndex(e=>e.id===t.id),T=w>0?C[w-1]:null,E=w>=0&&w<C.length-1?C[w+1]:null,D=C.filter(to),O=$(t).kind,k=O===`trigger`?`Trigger`:O===`exception`?`Failure path`:`Step ${D.findIndex(e=>e.id===t.id)+1} of ${D.length}`;return(0,K.jsxs)(`div`,{className:`panel panel--props`,"aria-label":`Properties of ${t.title}`,role:`region`,children:[(0,K.jsx)(ic,{icon:p.icon,tile:(0,K.jsx)(Ys,{type:t.type}),title:t.title,subtitle:`${so[p.kind]}${g==null?``:` · Stage ${g+1}, ${_[g]}`}`,actions:(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:Nn,label:`Duplicate step`,onClick:()=>e.duplicate(t.id)}),(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:ur,label:`Delete step (Delete)`,onClick:()=>e.remove(t.id)}),(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:hr,label:`Close (Esc)`,onClick:n})]})}),(0,K.jsxs)(Ba,{className:`panel__body`,fade:!0,children:[m.length>0&&(0,K.jsx)(`div`,{className:`props-notice-wrap`,children:(0,K.jsxs)(`p`,{className:`props-notice`,role:`status`,children:[(0,K.jsx)(Q,{icon:Cn,size:14,className:`props-notice__icon`}),h.length?`Runs skip this step until it's set up.`:`Nothing leads here yet: connect a step to it, or it never runs.`]})}),p.fields.length>0&&(0,K.jsx)(ac,{title:`Settings`,aside:h.length>0&&(0,K.jsx)(Y,{tone:`warning`,children:`${h.length} needed`}),children:p.fields.map(n=>(0,K.jsx)(oc,{field:n,value:t.config[n.key],missing:h.some(e=>e.key===n.key),onChange:r=>e.setConfig(t.id,n.key,r)},n.key))}),(0,K.jsxs)(ac,{title:`About this step`,children:[(0,K.jsx)(wt,{size:`sm`,label:`Display name`,value:t.title,onChange:n=>e.update(t.id,{title:n.target.value})}),(0,K.jsx)(Fa,{label:`What it does`,value:t.description,onChange:n=>e.update(t.id,{description:n.target.value}),minRows:2,maxRows:5}),(0,K.jsx)(Ro,{label:`Step active`,description:t.off?`Skipped when the flow runs.`:`Runs with the flow. Switch off to skip it.`,checked:!t.off,onChange:n=>e.setOff(t.id,!n.target.checked)})]}),(0,K.jsxs)(ac,{title:`Connections`,aside:(0,K.jsx)(`span`,{className:`eyebrow__count small muted`,children:y.length+b.length}),children:[(y.length>0||b.length>0)&&(0,K.jsxs)(`ul`,{className:`conn-list`,children:[y.map(t=>(0,K.jsx)(sc,{edge:t,direction:`from`,other:v.get(t.from),onGo:()=>e.select(t.from),onRemove:()=>e.disconnect(t.id)},t.id)),b.map(t=>(0,K.jsx)(sc,{edge:t,direction:`to`,other:v.get(t.to),onGo:()=>e.select(t.to),onRemove:()=>e.disconnect(t.id)},t.id))]}),(0,K.jsx)(ka,{size:`sm`,"aria-label":`Connect to another step`,placeholder:`Connect to…`,options:x.map(e=>({value:e.id,label:e.title,description:so[$(e).kind],icon:(0,K.jsx)(Q,{icon:$(e).icon})})),value:null,onChange:n=>e.connect(t.id,n,p.kind===`check`&&$(v.get(n)).kind===`exception`?`fail`:`out`),disabled:!x.length,hint:`Or drag from the dot on the step's right edge onto another step.`})]}),(0,K.jsx)(`section`,{className:`psec`,"aria-label":`Output`,children:(0,K.jsxs)(`details`,{className:`psec__fold`,open:d||void 0,children:[(0,K.jsxs)(`summary`,{className:`psec__summary`,children:[(0,K.jsx)(Q,{icon:An,size:14,className:`psec__chev`}),(0,K.jsx)(`h3`,{className:`eyebrow`,children:`Output`}),(0,K.jsx)(`span`,{className:`small muted psec__summary-note`,children:d?`From the last run${s?.run_id?` · ${s.run_id}`:``}`:`What it hands to the next step`})]}),(0,K.jsxs)(`div`,{className:`psec__body`,children:[(0,K.jsx)(Fo,{"aria-label":`Output`,kind:`tabs`,variant:`underline`,size:`sm`,value:f,onChange:a,options:[...d?[{value:`run`,label:`Last run`}]:[],{value:`schema`,label:`Schema`},{value:`example`,label:`Example data`}]}),f===`run`?(0,K.jsx)(nc,{output:l,step:u},c):(0,K.jsx)(uo,{code:f===`schema`?S.schema:S.example,language:`json`,wrap:!0,maxHeight:320})]})]},d?`ran`:`not-run`)})]}),(0,K.jsxs)(`footer`,{className:`panel__nav`,children:[(0,K.jsx)(q,{variant:`secondary`,size:`sm`,icon:(0,K.jsx)(Q,{icon:kn}),disabled:!T,onClick:()=>T&&e.select(T.id),"aria-label":T?`Back to ${T.title}`:`Back`,title:T?.title,children:`Back`}),(0,K.jsx)(`span`,{className:`muted small panel__nav-pos`,children:k}),(0,K.jsx)(q,{variant:`primary`,size:`sm`,iconRight:(0,K.jsx)(Q,{icon:An}),disabled:!E,onClick:()=>E&&e.select(E.id),"aria-label":E?`Next: ${E.title}`:`Next`,title:E?.title,children:`Next`})]})]})}var lc={needed:{tone:`warning`,label:`needed`},proposed:{tone:`purple`,label:`proposed`},default:{tone:`neutral`,label:`default`},set:{tone:`success`,label:`set`},empty:null};function uc(e,t,n,r){let i=e.key===`kpis`?(r?.length?r:n?.subjectAreas??[]).flatMap(e=>e.kpis):e.suggestions??[];return[...new Set(i)].filter(e=>!t.includes(e))}function dc({field:e,value:t,onChange:n,area:r,subjects:i,compact:a,id:o,error:s}){let c=e.label,l=o?{id:o}:{"aria-label":c},u=e.hint;if(e.type===`select`)return(0,K.jsx)(ka,{...l,size:`sm`,options:(e.options??[]).map(e=>({value:e,label:e})),value:typeof t==`string`&&t?t:null,onChange:e=>n(e),placeholder:`Choose…`,hint:u,error:s});if(e.type===`tags`){let a=Array.isArray(t)?t:[],o=uc(e,a,r,i);return(0,K.jsxs)(`div`,{className:`onb-field__tags`,children:[(0,K.jsx)(Bo,{...l,value:a,onChange:n,placeholder:e.placeholder??`Type and press Enter`,hint:u,error:s}),o.length>0&&(0,K.jsxs)(`div`,{className:`onb-field__suggest`,role:`group`,"aria-label":e.key===`kpis`?`KPIs from the registry`:`More for ${c}`,children:[(0,K.jsx)(`span`,{className:`onb-field__suggest-label`,children:e.key===`kpis`?`From the registry`:e.suggestLabel??`Add`}),o.slice(0,6).map(e=>(0,K.jsxs)(`button`,{type:`button`,className:`onb-field__chip`,"aria-label":`Add ${e}`,onClick:()=>n([...a,e]),children:[(0,K.jsx)(Q,{icon:$n,size:12}),e]},e))]})]})}return e.type===`textarea`||a&&e.type===`text`?(0,K.jsx)(Fa,{...l,placeholder:e.placeholder,value:typeof t==`string`?t:``,onChange:e=>n(e.target.value),minRows:e.type===`textarea`?2:1,maxRows:5,hint:u,error:s}):(0,K.jsx)(wt,{...l,size:`sm`,placeholder:e.placeholder,value:typeof t==`string`?t:``,onChange:e=>n(e.target.value),hint:u,error:s})}function fc({label:e,status:t,onAccept:n,htmlFor:r}){let i=lc[t];return(0,K.jsxs)(`div`,{className:`onb-field__head`,children:[r?(0,K.jsx)(`label`,{className:`onb-row__title onb-field__label`,htmlFor:r,children:e}):(0,K.jsx)(`span`,{className:`onb-row__title onb-field__label`,children:e}),i&&(0,K.jsx)(Y,{tone:i.tone,children:i.label}),t===`proposed`&&n&&(0,K.jsx)(q,{variant:`ghost`,size:`sm`,className:`onb-field__accept`,onClick:n,children:`Accept`})]})}function pc({field:e,status:t,value:n,area:r,subjects:i,compact:a,error:o,onChange:s,onAccept:c}){let l=`${(0,G.useId)()}-${e.key}`;return(0,K.jsxs)(`div`,{className:`onb-field`,"data-field":e.key,children:[(0,K.jsx)(fc,{label:e.label,status:t,onAccept:c,htmlFor:l}),(0,K.jsx)(dc,{field:e,area:r,subjects:i,compact:a,value:n,onChange:s,id:l,error:o})]})}var mc=(0,G.createContext)(null),hc=.01,gc=`data-rsz-panel`;function _c({direction:e=`horizontal`,onLayout:t,keyboardStep:n=5,className:r,style:i,children:a,ref:o,...s}){let c=(0,G.useRef)(null),l=(0,G.useRef)(new Map).current,[u,d]=(0,G.useState)({}),f=(0,G.useRef)(u);f.current=u;let[p,m]=(0,G.useState)(0),h=(0,G.useRef)(t);h.current=t;let g=(0,G.useRef)(0),_=(0,G.useCallback)(()=>c.current?[...c.current.children].filter(e=>e.hasAttribute(gc)).map(e=>e.getAttribute(gc)):[],[]);(0,G.useLayoutEffect)(()=>{let e=_(),t=f.current;if(!e.length)return;for(let t of[...l.keys()])e.includes(t)||l.delete(t);let n=e.filter(e=>t[e]!=null||l.get(e)?.initial!=null),r=n.reduce((e,n)=>e+(t[n]??l.get(n).initial),0),i=e.length>n.length?Math.max(0,100-r)/(e.length-n.length):0,a=e.map(e=>t[e]??l.get(e)?.initial??i),o=a.reduce((e,t)=>e+t,0)||1;a=a.map(e=>e*100/o),e.length===Object.keys(t).length&&e.every((e,n)=>Math.abs((t[e]??-1)-a[n])<hc)||d(Object.fromEntries(e.map((e,t)=>[e,a[t]])))},[p,_,l]);let v=(0,G.useCallback)(()=>(m(e=>e+1),()=>m(e=>e+1)),[]),y=(0,G.useMemo)(()=>({direction:e,sizes:u,configs:l,step:n,register:v,read:()=>_().map(e=>f.current[e]??0),dragging:e=>c.current?.toggleAttribute(`data-resizing`,e),resize:(e,t,n)=>{let r=_(),i=xc(e),a=i?r.indexOf(i):-1;if(a<0||a>=r.length-1)return;let o=r.map(e=>f.current[e]??0),s=t(o,r.map(e=>l.get(e)??{min:0,max:100,collapsible:!1,collapsed:0}),a);if(!s||s.every((e,t)=>Math.abs(e-o[t])<hc))return;let u=c.current;u&&n&&(u.setAttribute(`data-snap`,``),window.clearTimeout(g.current),g.current=window.setTimeout(()=>u.removeAttribute(`data-snap`),240));let p=Object.fromEntries(r.map((e,t)=>[e,s[t]]));f.current=p,d(p),h.current?.(s.map(e=>Math.round(e*100)/100))}}),[e,u,l,n,v,_]),b=(0,G.useCallback)(e=>{c.current=e,wc(o,e)},[o]);return(0,K.jsxs)(mc.Provider,{value:y,children:[(0,K.jsx)(`style`,{href:`ui-resizable`,precedence:`default`,children:Tc}),(0,K.jsx)(`div`,{ref:b,className:[`ui-rsz`,r].filter(Boolean).join(` `),"data-direction":e,style:i,...s,children:a})]})}function vc({defaultSize:e,minSize:t=0,maxSize:n=100,collapsible:r=!1,collapsedSize:i=0,id:a,className:o,style:s,children:c,...l}){let u=(0,G.useContext)(mc),d=(0,G.useId)(),f=a??d,p=bc(t,0,100);u?.configs.set(f,{min:p,max:bc(n,p,100),collapsible:r,collapsed:bc(i,0,p),initial:e}),(0,G.useLayoutEffect)(()=>{if(u)return u.register()},[f]);let m=u?.sizes[f]??e,h=u?.configs.get(f),g=!!h?.collapsible&&m!=null&&m<=h.collapsed+hc,_=g&&m<=hc;return(0,K.jsx)(`div`,{id:f,className:[`ui-rsz__panel`,o].filter(Boolean).join(` `),[gc]:f,"data-collapsed":g?``:void 0,inert:_||void 0,style:{flex:`${m??1} 1 0px`,...s},...l,children:c})}function yc({withHandle:e=!1,className:t,"aria-label":n,...r}){let i=(0,G.useContext)(mc),a=(0,G.useRef)(null),o=(0,G.useRef)(null),s=(0,G.useRef)({}),[c,l]=(0,G.useState)({}),[u,d]=(0,G.useState)(!1),f=(i?.direction??`horizontal`)===`horizontal`;if((0,G.useLayoutEffect)(()=>{let e=a.current;if(!e)return;let t=xc(e)??void 0,n=Sc(e)??void 0;(t!==c.before||n!==c.after)&&l({before:t,after:n})}),!i)return null;let p=c.before?i.configs.get(c.before):void 0,m=c.before?i.sizes[c.before]:void 0,h=()=>f&&!!a.current&&getComputedStyle(a.current).direction===`rtl`,g=e=>{let t=a.current,n=t?.parentElement;if(e.button!==0||!t||!n)return;e.preventDefault(),t.focus({preventScroll:!0});let r=n.getBoundingClientRect(),s=f?r.width/(n.offsetWidth||1):r.height/(n.offsetHeight||1),c=[...n.children].filter(e=>e.hasAttribute(gc)).reduce((e,t)=>e+(f?t.offsetWidth:t.offsetHeight),0)*(s||1);o.current={pos:f?e.clientX:e.clientY,px:Math.max(1,c),sizes:i.read(),sign:h()?-1:1},t.setPointerCapture(e.pointerId),d(!0),i.dragging(!0)},_=e=>{let t=o.current;if(!t||!a.current||!t.sizes.length)return;let n=((f?e.clientX:e.clientY)-t.pos)/t.px*100*t.sign;i.resize(a.current,(e,r,i)=>Cc(t.sizes,r,i,n))},v=()=>{o.current&&(o.current=null,d(!1),i.dragging(!1))},y=()=>{let e=a.current;e&&i.resize(e,(e,t,n)=>{let r=t[n].collapsible?n:t[n+1].collapsible?n+1:-1;if(r<0)return null;let i=t[r],a=r===n?c.before:c.after,o=r===n?1:-1;return e[r]<=i.collapsed+hc?Cc(e,t,n,(bc(s.current[a??``]??i.initial??i.min,i.min,i.max)-e[r])*o,!0):(a&&(s.current[a]=e[r]),Cc(e,t,n,(i.collapsed-e[r])*o))},!0)};return(0,K.jsx)(`div`,{ref:a,className:[`ui-rsz__handle`,t].filter(Boolean).join(` `),role:`separator`,tabIndex:0,"aria-orientation":f?`vertical`:`horizontal`,"aria-label":n??`Resize`,"aria-controls":c.before,"aria-valuenow":m==null?void 0:Math.round(m),"aria-valuemin":p?Math.round(p.collapsible?p.collapsed:p.min):0,"aria-valuemax":p?Math.round(p.max):100,"data-dragging":u||void 0,onPointerDown:g,onPointerMove:_,onPointerUp:v,onPointerCancel:v,onLostPointerCapture:v,onDoubleClick:()=>{let e=a.current;e&&i.resize(e,(e,t,n)=>t[n].initial==null?null:Cc(e,t,n,t[n].initial-e[n],!0),!0)},onKeyDown:e=>{let t=a.current;if(!t)return;let n=i.step*(e.shiftKey?2:1),r=f?h()?`ArrowRight`:`ArrowLeft`:`ArrowUp`,o=f?h()?`ArrowLeft`:`ArrowRight`:`ArrowDown`;e.key===r||e.key===o?(e.preventDefault(),i.resize(t,(t,r,i)=>Cc(t,r,i,e.key===o?n:-n,!0),!0)):e.key===`Home`||e.key===`End`?(e.preventDefault(),i.resize(t,(t,n,r)=>Cc(t,n,r,(e.key===`Home`?n[r].min:n[r].max)-t[r],!0),!0)):e.key===`Enter`&&(e.preventDefault(),y())},...r,children:e&&(0,K.jsx)(`span`,{className:`ui-rsz__grip`,"aria-hidden":`true`})})}var bc=(e,t,n)=>Math.min(n,Math.max(t,e));function xc(e){let t=e.previousElementSibling;for(;t&&!t.hasAttribute(gc);)t=t.previousElementSibling;return t?.getAttribute(gc)??null}function Sc(e){let t=e.nextElementSibling;for(;t&&!t.hasAttribute(gc);)t=t.nextElementSibling;return t?.getAttribute(gc)??null}function Cc(e,t,n,r,i=!1){let a=e.slice();if(Math.abs(r)<hc)return a;let o=r>0?n:n+1,s=[];if(r>0)for(let t=n+1;t<e.length;t++)s.push(t);else for(let e=n;e>=0;e--)s.push(e);let c=t[o],l=Math.abs(r),u=c.collapsible&&e[o]<=c.collapsed+hc&&c.min>c.collapsed;if(u){if(!i&&l<(c.min-c.collapsed)/2)return a;l=Math.max(l,c.min-c.collapsed)}if(l=Math.min(l,c.max-e[o]),l<=hc)return a;let d=0;for(let n of s){let r=t[n],i=l-d;if(i<=hc)break;let u=Math.max(0,e[n]-r.min),f=!(r.collapsible&&e[n]<=r.collapsed+hc);if(n===s[0]&&r.collapsible&&f&&i>u+(r.min-r.collapsed)/2&&e[o]+(e[n]-r.collapsed)<=c.max+hc){d+=e[n]-r.collapsed,a[n]=r.collapsed;break}if(!f)continue;let p=Math.min(u,i);a[n]=e[n]-p,d+=p}return u&&d<c.min-c.collapsed-hc?e.slice():(a[o]=e[o]+d,a)}function wc(e,t){typeof e==`function`?e(t):e&&(e.current=t)}var Tc=`
/* Colors as variables – override them on .ui-rsz (see Theming in the docs) */
.ui-rsz {
  --ui-rsz-line: var(--aui-border, #ececec);
  --ui-rsz-line-active: #c4c4c8;
  --ui-rsz-grip: var(--aui-surface, #ffffff);
  --ui-rsz-grip-edge: #e1e1e4;
  --ui-rsz-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-rsz-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* Fills what it is put in; the panes share it by their sizes */
  display: flex;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.ui-rsz[data-direction="vertical"] { flex-direction: column; }
.ui-rsz *, .ui-rsz *::before, .ui-rsz *::after { box-sizing: border-box; }
.ui-rsz[data-resizing] { user-select: none; -webkit-user-select: none; }
.ui-rsz[data-direction="horizontal"][data-resizing] { cursor: col-resize; }
.ui-rsz[data-direction="vertical"][data-resizing] { cursor: row-resize; }
/* While dragging, iframes and text under the pointer don't catch it */
.ui-rsz[data-resizing] > .ui-rsz__panel { pointer-events: none; }

/* A pane: its share of the room, never pushed wider by its content; it scrolls when the content doesn't fit */
.ui-rsz__panel { position: relative; min-width: 0; min-height: 0; overflow: auto; }
.ui-rsz[data-snap] > .ui-rsz__panel { transition: flex-grow 220ms var(--ui-rsz-ease); }

/* The handle: a 1px line in the layout, a 12px grab strip over it */
.ui-rsz__handle {
  position: relative;
  z-index: 1;
  flex: none;
  outline: none;
  touch-action: none;
  user-select: none;
  border: 0 solid var(--ui-rsz-line);
  transition: border-color 150ms ease;
}
.ui-rsz[data-direction="horizontal"] > .ui-rsz__handle { width: 0; border-inline-start-width: 1px; cursor: col-resize; }
.ui-rsz[data-direction="vertical"] > .ui-rsz__handle { height: 0; border-top-width: 1px; cursor: row-resize; }
.ui-rsz__handle::after { content: ""; position: absolute; border-radius: 4px; }
.ui-rsz[data-direction="horizontal"] > .ui-rsz__handle::after { top: 0; bottom: 0; left: -6px; right: -6px; }
.ui-rsz[data-direction="vertical"] > .ui-rsz__handle::after { left: 0; right: 0; top: -6px; bottom: -6px; }
/* The line firms up under the pointer (after a short rest, so passing over it stays calm) and while dragging */
.ui-rsz__handle:hover { border-color: var(--ui-rsz-line-active); transition-delay: 120ms; }
.ui-rsz__handle[data-dragging], .ui-rsz__handle:focus-visible { border-color: var(--ui-rsz-line-active); transition-delay: 0ms; }
/* Keyboard focus: the ring around the grab strip, inside it, so the panes' edges never cut it */
.ui-rsz__handle:focus-visible::after { outline: 2px solid var(--ui-rsz-focus); outline-offset: -2px; }

/* The grip: a small white pill on the line, a 1px edge */
.ui-rsz__grip {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: var(--ui-rsz-grip);
  box-shadow: 0 0 0 1px var(--ui-rsz-grip-edge), 0 1px 2px rgba(0, 0, 0, 0.06);
  pointer-events: none;
}
.ui-rsz[data-direction="horizontal"] .ui-rsz__grip { width: 8px; height: 28px; }
.ui-rsz[data-direction="vertical"] .ui-rsz__grip { width: 28px; height: 8px; }

/* Touch screens: a wider strip for the finger and a bigger grip */
@media (pointer: coarse) {
  .ui-rsz[data-direction="horizontal"] > .ui-rsz__handle::after { left: -12px; right: -12px; }
  .ui-rsz[data-direction="vertical"] > .ui-rsz__handle::after { top: -12px; bottom: -12px; }
  .ui-rsz[data-direction="horizontal"] .ui-rsz__grip { width: 10px; height: 36px; }
  .ui-rsz[data-direction="vertical"] .ui-rsz__grip { width: 36px; height: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-rsz[data-snap] > .ui-rsz__panel { transition: none; }
  .ui-rsz__handle { transition: none; }
}

/* Windows high contrast: the line keeps a system color */
@media (forced-colors: active) {
  .ui-rsz__handle { border-color: CanvasText; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-rsz {
  --ui-rsz-line: var(--aui-border, #26262a);
  --ui-rsz-line-active: #4a4a50;
  --ui-rsz-grip: var(--aui-surface, #1c1c1e);
  --ui-rsz-grip-edge: #34343a;
  --ui-rsz-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
`;function Ec({title:e,text:t,action:n,icon:r=jc,bare:i,tall:a,className:o,...s}){return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`style`,{href:`ui-empty-state`,precedence:`default`,children:Mc}),(0,K.jsxs)(`div`,{className:[`ui-est`,o].filter(Boolean).join(` `),"data-bare":i||void 0,"data-tall":a||void 0,...s,children:[r!=null&&r!==!1&&(0,K.jsx)(`span`,{className:`ui-est__icon`,"aria-hidden":`true`,children:(0,K.jsx)(Oc,{icon:r})}),(0,K.jsx)(`p`,{className:`ui-est__title`,children:e}),t!=null&&t!==!1&&(0,K.jsx)(`p`,{className:`ui-est__text`,children:t}),n!=null&&n!==!1&&(0,K.jsx)(`div`,{className:`ui-est__action`,children:n})]})]})}var Dc=e=>Array.isArray(e)&&e.length>0&&e.every(e=>Array.isArray(e)&&typeof e[0]==`string`);function Oc({icon:e}){return Dc(e)?(0,K.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,focusable:`false`,children:e.map(([e,{key:t,...n}],r)=>(0,G.createElement)(e,{...n,key:String(t??r),...`strokeWidth`in n?{strokeWidth:kc}:null}))}):(0,K.jsx)(K.Fragment,{children:e})}var kc=1.75,Ac={stroke:`currentColor`,strokeLinecap:`round`,strokeLinejoin:`round`,strokeWidth:`1.5`},jc=[[`path`,{d:`M8 17H16`,...Ac}],[`path`,{d:`M8 13H12`,...Ac}],[`path`,{d:`M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z`,...Ac}]],Mc=`
/* Colors as variables – override them on .ui-est (see Theming in the docs) */
.ui-est {
  --ui-est-title: var(--aui-ink, #171717);
  --ui-est-text: var(--aui-muted, #737373);
  --ui-est-icon: var(--aui-muted, #737373);
  --ui-est-tile: var(--aui-surface, #ffffff);
  --ui-est-tile-line: var(--aui-border, #e5e5e5);
  --ui-est-tile-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  --ui-est-frame: #fafafa;
  --ui-est-line: var(--aui-border, #e5e5e5);

  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  min-width: 0;
  padding: 48px 24px 52px;
  border: 1px dashed var(--ui-est-line);
  border-radius: calc(var(--aui-radius, 12px) + 4px);
  background: var(--ui-est-frame);
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 14px;
  line-height: 21px;
  letter-spacing: -0.01em;
  text-align: center;
  -webkit-font-smoothing: antialiased;
}
/* bare: no frame – the panel or page around it is the frame */
.ui-est[data-bare] {
  padding: 0;
  border: 0;
  background: none;
}
/* tall: fills its parent's height, the content in the middle */
.ui-est[data-tall] {
  justify-content: center;
  min-height: 100%;
}

/* The icon on a small white card */
.ui-est__icon {
  display: grid;
  place-items: center;
  flex: none;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  border: 1px solid var(--ui-est-tile-line);
  border-radius: 12px;
  background: var(--ui-est-tile);
  box-shadow: var(--ui-est-tile-shadow);
  color: var(--ui-est-icon);
}
.ui-est__icon > svg,
.ui-est__icon > img {
  display: block;
  width: 20px;
  height: 20px;
}
.ui-est__title {
  max-width: 100%;
  margin: 0;
  font-weight: 500;
  color: var(--ui-est-title);
  overflow-wrap: anywhere;
}
.ui-est__icon + .ui-est__title { margin-top: 16px; }
.ui-est__text {
  max-width: 430px;
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ui-est-text);
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.ui-est__action {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 20px;
}

/* Small screens: a tighter frame */
@media (max-width: 560px) {
  .ui-est:not([data-bare]) {
    padding: 36px 18px 40px;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-est {
  --ui-est-title: var(--aui-ink, #ededed);
  --ui-est-text: var(--aui-muted, #8f8f8f);
  --ui-est-icon: var(--aui-muted, #8f8f8f);
  --ui-est-tile: var(--aui-surface, #232326);
  --ui-est-tile-line: var(--aui-border, rgba(255, 255, 255, 0.1));
  --ui-est-tile-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-est-frame: rgba(255, 255, 255, 0.02);
  --ui-est-line: var(--aui-border, rgba(255, 255, 255, 0.12));
}
`;function Nc(e){let{items:t,size:n=`md`,variant:r=`tray`,disabled:i=!1,"aria-label":a,"aria-labelledby":o,className:s}=e,c=e.type===`single`,l=(0,G.useMemo)(()=>{let e=new Set;return(Array.isArray(t)?t:[]).filter(t=>!t||t.value==null||e.has(String(t.value))?!1:(e.add(String(t.value)),!0))},[t]),u=n===`sm`||n===`lg`?n:`md`,d=r===`buttons`?`buttons`:`tray`,[f,p]=(0,G.useState)(()=>Pc(e.defaultValue)),m=e.value!==void 0,h=m?Pc(e.value):f,g=(0,G.useRef)(null),[_,v]=(0,G.useState)(null),y=t=>{let n=l.find(e=>e.value===t);if(!n||n.disabled||i)return;let r=h.includes(t),a=c?r?[]:[t]:l.map(e=>e.value).filter(e=>e===t?!r:h.includes(e));m||p(a),e.type===`single`?e.onChange?.(a[0]??null):e.onChange?.(a)},b=l.filter(e=>!e.disabled&&!i),x=b.find(e=>e.value===_)?.value??b.find(e=>h.includes(e.value))?.value??b[0]?.value;return(0,K.jsxs)(`div`,{ref:g,role:`group`,"aria-label":a,"aria-labelledby":o,"aria-disabled":i||void 0,className:[`ui-tgl`,s].filter(Boolean).join(` `),"data-size":u,"data-variant":d,"data-disabled":i||void 0,onKeyDown:e=>{if(!b.length||e.altKey||e.ctrlKey||e.metaKey)return;let t=Array.from(g.current?.querySelectorAll(`:scope > .ui-tgl__item:not(:disabled)`)??[]),n=t.indexOf(document.activeElement);if(n<0)return;let r=g.current?getComputedStyle(g.current).direction===`rtl`:!1,i=r?`ArrowLeft`:`ArrowRight`,a=r?`ArrowRight`:`ArrowLeft`,o=-1;e.key===i||e.key===`ArrowDown`?o=(n+1)%t.length:e.key===a||e.key===`ArrowUp`?o=(n-1+t.length)%t.length:e.key===`Home`?o=0:e.key===`End`&&(o=t.length-1),o<0||(e.preventDefault(),t[o].focus())},children:[(0,K.jsx)(`style`,{href:`ui-toggle-group`,precedence:`default`,children:Fc}),l.map(e=>{let t=h.includes(e.value),n=e.label??(e.icon?null:String(e.value)),r=n==null;return(0,K.jsxs)(`button`,{type:`button`,className:`ui-tgl__item`,"aria-pressed":t,"aria-label":e.ariaLabel,title:r?e.ariaLabel:void 0,"data-icon-only":r||void 0,disabled:e.disabled||i,tabIndex:e.value===x?0:-1,onFocus:()=>v(e.value),onClick:()=>y(e.value),children:[e.icon!=null&&(0,K.jsx)(`span`,{className:`ui-tgl__icon`,"aria-hidden":`true`,children:e.icon}),n!=null&&(0,K.jsx)(`span`,{className:`ui-tgl__label`,dir:`auto`,children:n})]},String(e.value))})]})}function Pc(e){return Array.isArray(e)?e.filter(e=>e!=null):e==null?[]:[e]}var Fc=`
/* Colors as variables – override them on .ui-tgl (see Theming in the docs) */
.ui-tgl {
  --ui-tgl-tray: var(--aui-subtle, #f0f0f0);
  --ui-tgl-pill: var(--aui-surface, #ffffff);
  --ui-tgl-pill-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.08), 0 2px 8px -2px rgba(0, 0, 0, 0.06);
  --ui-tgl-line: var(--aui-border, #e5e5e5);
  --ui-tgl-line-strong: #d4d4d4;
  --ui-tgl-chip: var(--aui-surface, #ffffff);
  --ui-tgl-fill: #f0f0f0;
  --ui-tgl-wash: rgba(0, 0, 0, 0.04);
  --ui-tgl-ink: var(--aui-ink, #171717);
  --ui-tgl-text: var(--aui-muted, #737373);
  --ui-tgl-hover-text: var(--aui-ink, #404040);
  --ui-tgl-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-tgl-ease: var(--aui-ease, cubic-bezier(0.22, 1, 0.36, 1));
  /* Size: md */
  --ui-tgl-h: 30px;
  --ui-tgl-px: 12px;
  --ui-tgl-fs: 13.5px;
  --ui-tgl-icon-size: 15px;
  --ui-tgl-gap: 8px;
  --ui-tgl-pad: 3px;
  --ui-tgl-r: calc(var(--aui-radius, 10px) + 1px);

  box-sizing: border-box;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ui-tgl-gap);
  max-width: 100%;
  min-width: 0;
  vertical-align: middle;
  font-family: var(--aui-font, "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--ui-tgl-fs);
  font-weight: 500;
  line-height: 20px;
  color: var(--ui-tgl-text);
  -webkit-font-smoothing: antialiased;
}
.ui-tgl[data-size="sm"] { --ui-tgl-h: 26px; --ui-tgl-px: 10px; --ui-tgl-fs: 12.5px; --ui-tgl-icon-size: 14px; --ui-tgl-gap: 6px; --ui-tgl-pad: 2px; --ui-tgl-r: calc(var(--aui-radius, 10px) - 1px); }
.ui-tgl[data-size="lg"] { --ui-tgl-h: 36px; --ui-tgl-px: 16px; --ui-tgl-fs: 14px; --ui-tgl-icon-size: 16px; --ui-tgl-pad: 4px; --ui-tgl-r: calc(var(--aui-radius, 10px) + 3px); }
.ui-tgl[data-disabled] { opacity: 0.5; }
.ui-tgl *, .ui-tgl *::before, .ui-tgl *::after { box-sizing: border-box; }
/* Nothing to show – no empty track */
.ui-tgl:not(:has(> .ui-tgl__item)) { display: none; }

/* An item: the pressed fill is its own layer, so it can grow in from the middle */
.ui-tgl__item {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 6px;
  max-width: 100%;
  min-width: var(--ui-tgl-h);
  height: var(--ui-tgl-h);
  margin: 0;
  padding: 0 var(--ui-tgl-px);
  border: 0;
  border-radius: calc(var(--ui-tgl-r) - var(--ui-tgl-pad));
  background: transparent;
  color: inherit;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: color 200ms ease, background-color 160ms ease, box-shadow 160ms ease, transform 200ms var(--ui-tgl-ease);
}
.ui-tgl__item::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--ui-tgl-pill);
  box-shadow: var(--ui-tgl-pill-shadow);
  opacity: 0;
  transform: scale(0.86);
  pointer-events: none;
  transition: opacity 160ms ease, transform 320ms var(--ui-tgl-ease);
}
.ui-tgl__item[aria-pressed="true"] { color: var(--ui-tgl-ink); }
.ui-tgl__item[aria-pressed="true"]::before { opacity: 1; transform: none; }
.ui-tgl__item[data-icon-only] { padding: 0; width: var(--ui-tgl-h); }
.ui-tgl__item:active:not(:disabled) { transform: scale(0.96); }
.ui-tgl__item:disabled { opacity: 0.4; cursor: not-allowed; }
.ui-tgl[data-disabled] .ui-tgl__item:disabled { opacity: 1; }
.ui-tgl__item:focus-visible { outline: 2px solid var(--ui-tgl-focus); outline-offset: 2px; }
@media (hover: hover) {
  .ui-tgl__item:not([aria-pressed="true"]):not(:disabled):hover { color: var(--ui-tgl-hover-text); }
}

.ui-tgl__icon, .ui-tgl__label { position: relative; z-index: 1; }
.ui-tgl__icon { display: grid; flex: none; place-items: center; width: var(--ui-tgl-icon-size); height: var(--ui-tgl-icon-size); overflow: hidden; }
.ui-tgl__icon svg, .ui-tgl__icon img { display: block; width: 100%; height: 100%; object-fit: contain; }
/* Long labels end in … instead of pushing the row wider than its container */
.ui-tgl__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* Tray (default): the light-gray track of the Segmented Control; it scrolls sideways if it doesn't fit */
.ui-tgl[data-variant="tray"] {
  flex-wrap: nowrap;
  gap: 0;
  padding: var(--ui-tgl-pad);
  overflow-x: auto;
  border-radius: var(--ui-tgl-r);
  background: var(--ui-tgl-tray);
  scrollbar-width: none;
}
.ui-tgl[data-variant="tray"]::-webkit-scrollbar { display: none; }
.ui-tgl[data-variant="tray"] .ui-tgl__item:focus-visible { outline-offset: -2px; }

/* Buttons: separate white chips with an edge; pressed ones sink into a gray fill. Many of them wrap */
.ui-tgl[data-variant="buttons"] .ui-tgl__item {
  border-radius: calc(var(--ui-tgl-r) - 2px);
  background: var(--ui-tgl-chip);
  box-shadow: inset 0 0 0 1px var(--ui-tgl-line), 0 1px 2px rgba(0, 0, 0, 0.04);
}
.ui-tgl[data-variant="buttons"] .ui-tgl__item::before { background: var(--ui-tgl-fill); box-shadow: inset 0 0 0 1px var(--ui-tgl-line-strong); }
.ui-tgl[data-variant="buttons"] .ui-tgl__item[aria-pressed="true"] { box-shadow: none; }
@media (hover: hover) {
  .ui-tgl[data-variant="buttons"] .ui-tgl__item:not([aria-pressed="true"]):not(:disabled):hover { background: var(--aui-subtle, #fafafa); box-shadow: inset 0 0 0 1px var(--ui-tgl-line-strong), 0 1px 2px rgba(0, 0, 0, 0.04); }
}

/* Touch screens: every item at least 36px tall */
@media (pointer: coarse) {
  .ui-tgl[data-size] { --ui-tgl-h: 36px; }
  .ui-tgl[data-size="lg"] { --ui-tgl-h: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-tgl__item, .ui-tgl__item::before { transition: none; }
  .ui-tgl__item:active:not(:disabled) { transform: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tgl {
  --ui-tgl-tray: var(--aui-subtle, #111113);
  --ui-tgl-pill: var(--aui-surface, #26262a);
  --ui-tgl-pill-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-tgl-line: var(--aui-border, #2a2a2e);
  --ui-tgl-line-strong: #3a3a3f;
  --ui-tgl-chip: var(--aui-surface, #161618);
  --ui-tgl-fill: #26262a;
  --ui-tgl-wash: rgba(255, 255, 255, 0.05);
  --ui-tgl-ink: var(--aui-ink, #ededed);
  --ui-tgl-text: var(--aui-muted, #8b8b92);
  --ui-tgl-hover-text: var(--aui-ink, #c8c8cc);
  --ui-tgl-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-tgl[data-variant="buttons"] .ui-tgl__item { box-shadow: inset 0 0 0 1px var(--ui-tgl-line); }
`,Ic={trigger:`Starts every run on its schedule, or when you run it by hand. Everything else waits for it.`,automated:`Runs on its own with the data the step before hands it, then passes its result on.`,ai:`Recommends and explains in plain words. It never decides and never writes; a check after it confirms every figure it uses.`,check:`Holds every row to its rule. Rows that pass go on; when it fails, the run takes the failure path instead.`,approval:`Pauses the run until the approver says yes. A rejected run goes back to the decide step with the reason; nothing is written without a yes.`,exception:`Only runs when the step before it fails – a safe fallback so the run still ends cleanly.`},Lc={browse:`Reads one gold table, read-only, and hands its rows on. Nothing is written back.`,"read-kpis":`Reads KPIs that are already computed in the registry, read-only.`,upload:`Reads a CSV or Excel file you upload once; every run uses that file until you replace it.`,connect:`Reads from a connected source (Drive, SharePoint, a database) at the start of each run, read-only.`,breakdown:`Splits the figures by the dimensions you choose, so later steps see where a change came from.`,compare:`Sets each figure against the baseline you choose and hands on the differences.`,aggregate:`Totals the rows it gets at the grain you choose and hands the totals on.`,join:`Links two inputs on a shared key; rows without a match are counted and left out.`,schedule:`Decides whether a run goes ahead unattended or waits for someone to start it.`,provenance:`Records what was read, computed and said in this run, so every figure can be traced.`,render:`Builds the report and dashboard from everything before it.`,deliver:`Sends the finished report to the recipients, once every check before it has passed.`,flag:`Sends a short notification by email or Teams when the run has something to report.`,dashboard:`Publishes the results to a live dashboard that updates after each run.`,outbox:`Writes the approved change to the target system – as a dry run first, and never without an approval before it.`,load_data:`Checks types and keys, then builds the clean tables: parts, BOM, stock (usable = on_hand − quality_hold), schedule and scenarios.`,explode_bom:`Sums, over every BOM path from a product to a part, the product of qty_per along the path: the part's use per unit, and its depth.`,build_plant_graph:`Builds the knowledge graph from the clean tables – product → assembly → part, product → line → plant – and passes it on as data.`,trace_where_used:`Walks the graph for each event: every product, line and scheduled batch on or after notice_date that uses the part, and the certifications they need.`,screen_untrusted_text:`Guards supplier spec text before any AI reads it, with rules only: words off the spec vocabulary, instruction words and record ids are cut out or flagged, and the safe text goes to clean.part_text_safe.`,read_spec_text:`Turns each candidate's spec_text into dimensions, tolerance, rating with unit, material and certifications. Rules read the structured text; a model reads the free-form text, and its output is validated and repaired.`,match_hard_specs:`Applies the hard-spec rule: same family, every dimension within ± tolerance, rating at least the original's after unit conversion, the same material. Ranks by unit_cost, lead time + recert days, part_id, and says which spec each near-miss fails.`,choose_substitute:`Confirms one substitute per event – the hard-spec checker's top choice, or none – with evidence quotes. With use_agent on and a model, an agent reviews the unclear events with lookup tools; code re-checks its answer, and anything it can't settle goes to a person.`,substitute_approval:`The engineer approves the substitute once per event. Nothing is planned or ordered before that; after it, the switch point is tuned within limits.`,plan_switchover:`Picks each affected line's switch batch on scenario 0: zero stoppage first, then the least scrap at its plant, then the earliest – never before the first batch on or after expected arrival.`,replan_switchover:`Replays each scenario day by day and moves the switch point as actual use, defects and delays come in, using only rows dated before each move.`,check_switch_limits:`The safety inspector: re-checks every move chain – at most 3 batches a day, never before the expected-arrival floor, only batches not yet run – and clamps, re-chains and logs any break.`,prepare_drafts:`Decides which events get drafts: only those with a substitute and status ok. Events a person must still decide get no notice and no order, and are listed as waiting.`,draft_change_notice:`Writes one change notice per affected line to the outbox: the old part, the substitute and the switch batch.`,draft_purchase_order:`Writes one purchase order per event to the outbox: each plant's need from the switch to the horizon, plus the old part's safety stock.`,recommend_leftover_stock_reuse:`Replays scenario 0 with the checked switch points. Where a batch would stop for want of the old part, recommends moving another plant's usable surplus (after its line switched) over a confirmed transfer route – only if the whole shortfall arrives in time and no batch that ran before stops. Recommends only; moves nothing.`},Rc={read:`Reads its subject area's gold tables, read-only, and hands the rows on.`,aggregate:`Totals its subject area's rows at the grain you choose and hands the totals on.`,compare:`Sets each figure against the baseline you choose and hands on the differences.`,check:Ic.check,ai:Ic.ai,approval:Ic.approval,deliver:`Sends the results to the recipients once every check before it has passed.`},zc={trigger:`about 10 ms`,automated:`0.1–0.4 s`,ai:`1.3–1.6 s`,check:`0.2–0.35 s`,approval:`0.5–0.7 s in a Studio run; in a live run, until the approver answers`,exception:`only on failure`};function Bc(e){let t=Z[e],n=Pi.find(t=>t.blocks.some(t=>t.id===e)),r=n?.blocks.find(t=>t.id===e),i=ys().state===`up`?ys().blocks[e]:void 0,a=i?.description??Lc[e]??(r?Rc[r.type]:Ic[t.kind]),o=i?i.outputs.map(e=>e.name):Object.keys(Yi[e]??{});return{how:a,from:n?{name:n.name,tables:n.goldTables}:null,settings:t.fields.map(e=>({label:e.label,required:`required`in e&&!!e.required})),output:o.length?o:t.kind===`check`?[`passed`,`flagged`]:t.kind===`ai`?[`recommendation`,`explanation`]:[`rows`],runTime:zc[t.kind]}}var Vc={week:`This week`,month:`This month`,quarter:`This quarter`},Hc={week:12,month:12,quarter:8},Uc=(e,t,n)=>e===`week`?`W${49-(n-1-t)}`:e===`month`?[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`,`Jul`,`Aug`,`Sep`,`Oct`,`Nov`,`Dec`][t%12]:`Q${t%4+1} ’${24+Math.floor(t/4)}`,Wc=e=>[...e].reduce((e,t)=>e*31+t.charCodeAt(0)>>>0,11),Gc=e=>{let t=Wc(e);return t=Math.imul(t^t>>>16,73244475),t=Math.imul(t^t>>>16,73244475),((t^t>>>16)>>>0)/4294967296};function Kc(e){let t=e.toLowerCase();return/%|rate|ctr|share|sell-through|margin vs|vs plan|vs forecast|vs budget|uplift|engagement|accuracy/.test(t)?`pct`:/hours/.test(t)?`hours`:/roas|multiplier/.test(t)?`ratio`:/sales|cac|clv|cost|spend|scrap|value/.test(t)?`money`:/days/.test(t)?`days`:/weeks/.test(t)?`weeks`:`count`}var qc=e=>/cac|bounce|unsubscribe|refund|churn|cost|spend|days in transit|weeks of cover|fatigue|scrap|stoppage|violation|lead time|hold|re-cert|defect|bom depth/i.test(e);function Jc(e,t){let n=Gc(e);switch(t){case`pct`:return/vs |uplift/i.test(e)?(n-.5)*6:/accuracy|pairs|within limits/i.test(e)?88+n*10:8+n*50;case`ratio`:return 1.4+n*3;case`money`:return/scrap/i.test(e)?4e3+n*18e3:/unit cost|per unit/i.test(e)?8+n*30:/cost/i.test(e)?2e3+n*6e3:8e5+n*4e6;case`days`:return 2+n*5;case`weeks`:return 4+n*8;case`hours`:return 4+n*30;default:return 200+n*9e3}}function Yc(e,t,n=``){switch(t){case`pct`:return/vs |uplift/i.test(n)?`${e>=0?`+`:`−`}${Math.abs(e).toFixed(1)} pts`:`${e.toFixed(1)}%`;case`ratio`:return`${e.toFixed(2)}×`;case`money`:return e>=1e6?`$${(e/1e6).toFixed(2)}M`:e>=1e4?`$${(e/1e3).toFixed(1)}K`:e<100?`$${e.toFixed(2)}`:`$${new Intl.NumberFormat(`en`).format(Math.round(e))}`;case`days`:return`${e.toFixed(1)} days`;case`weeks`:return`${e.toFixed(1)} wks`;case`hours`:return`${e.toFixed(1)} h`;default:return new Intl.NumberFormat(`en`).format(Math.round(e))}}function Xc(e,t){let n=Kc(e.name),r=Hc[t],i=Jc(e.name,n),a=n===`pct`&&/vs |uplift/i.test(e.name)?1.2:Math.abs(i)*.08+.4,o=Array.from({length:r},(n,r)=>i+Math.sin(r/1.7+Gc(e.name+t)*6)*a*.6+(Gc(`${e.name}${t}${r}`)-.5)*a);if(n===`pct`&&!/vs |uplift/i.test(e.name))for(let e=0;e<r;e++)o[e]=Math.min(99.9,Math.max(0,o[e]));let s=o.map((t,n)=>t-a*.4+(Gc(`${e.name}c${n}`)-.5)*a*.8),c=o[r-1],l=Math.abs(o[r-1]-s[r-1])<a*.08?s[r-1]-a*.25:s[r-1],u=c>=l,d=n===`pct`,f=d?c-l:(c-l)/Math.max(1e-4,Math.abs(l))*100,p=`${u?`+`:`−`}${Math.abs(f).toFixed(1)}${d?` pts`:`%`}`;return{...e,unit:n,value:Yc(c,n,e.name),delta:p,direction:u?`up`:`down`,lowerIsBetter:qc(e.name),good:qc(e.name)?!u:u,series:o,compare:s,labels:o.map((e,n)=>Uc(t,n,r))}}var Zc={plant:[`Plant A · Pune`,`Plant B · Chennai`,`Plant C · Hosur`],line:[`L02`,`L05`,`L07`,`L09`,`L11`],event:[`EV-01`,`EV-03`,`EV-04`,`EV-07`,`EV-09`],"part family":[`Bearings`,`Fasteners`,`Seals`,`Connectors`,`Springs`],scenario:[`Scenario 0`,`Scenario 12`,`Scenario 27`,`Scenario 41`],supplier:[`S-04`,`S-09`,`S-14`,`S-21`],customer:[`Customer 118`,`Customer 204`,`Customer 331`,`Customer 457`],product:[`PR-012`,`PR-019`,`PR-027`,`PR-033`,`PR-038`],week:[`W45`,`W46`,`W47`,`W48`,`W49`]};function Qc(e,t,n){let r=Zc[e.toLowerCase()]??[`A`,`B`,`C`,`D`].map(t=>`${e} ${t}`),i=r.map(t=>.3+Gc(`${e}${t}${n}`)),a=Math.max(...i),o=r.map((e,r)=>{let o=(Gc(`${e}${t.name}${n}`)-.45)*6,s=qc(t.name)?o<0:o>=0;return{label:e,value:Yc(t.unit===`money`?i[r]*6e5:t.unit===`pct`&&!/vs /i.test(t.name)?10+i[r]*40:i[r]*5,t.unit,t.name),share:i[r]/a,delta:`${o>=0?`+`:`−`}${Math.abs(o).toFixed(1)}${t.unit===`pct`?` pts`:`%`}`,direction:o>=0?`up`:`down`,good:s}}).sort((e,t)=>t.share-e.share);return{by:e,kpi:t.name,rows:o}}function $c(e){let t=Za(e).filter(e=>!e.off),n=e=>t.find(e),r=e=>e.type,i=e=>Pi.flatMap(e=>e.blocks).find(t=>t.id===e.type)?.type;return{read:n(e=>[`browse`,`read-kpis`,`upload`,`connect`].includes(r(e))||i(e)===`read`),shape:n(e=>[`breakdown`,`aggregate`].includes(r(e))||i(e)===`aggregate`),compare:n(e=>r(e)===`compare`||i(e)===`compare`),explain:n(e=>$(e).kind===`ai`),check:t.slice(Math.max(0,t.findIndex(e=>$(e).kind===`ai`))).find(e=>$(e).kind===`check`),output:n(e=>[`deliver`,`flag`,`dashboard`].includes(r(e)))??n(e=>r(e)===`render`),approval:n(e=>$(e).kind===`approval`),write:n(e=>r(e)===`outbox`)}}function el(e){if(!Ai(e.kind).changesSystem)return[];let t=e.area;return(t===`engineering-change`||t===`production-planning`||t===`procurement`||t===`quality`?[[`EV-03 · Approve P-1187 as the substitute for P-0421`,`Same family, dimensions within ±0.05 mm, rating 12 kN ≥ 10 kN, steel · lowest unit_cost of 2 qualifying parts`,`No re-certification · 21 days lead time`],[`EV-05 · Approve P-0655 for P-0612 (needs re-certification)`,`The only qualifying part, written free-form and read by the agent; lacks ISO-13485 that PR-027 requires · +30 recert days`,`L05 switch held until it arrives`],[`EV-08 · No part qualifies for P-0918`,`2 near-misses: P-0940 fails rating (A vs kN), P-0611 fails material (brass vs steel)`,`Escalate: RFQ to approved suppliers`]]:t===`sales-service`?[[`Offer the retrofit kit to Customer 204`,`14 installed units use P-0421; service contract renews in January`,`+$18.6K offer value`],[`Reprice quote Q-3310 at the substitute's cost`,`Unit cost +$1.20 on 4,000 units; margin stays above floor`,`Keeps margin at 22%`]]:[[`Hold the scrap write-off for EV-03`,`Old stock is used up by batch 36 in every plant`,`Avoids $12.4K of scrap`],[`Re-forecast the cost of change for Q1`,`Substitute unit cost +4% on 3 events`,`Plan accuracy back within 2%`]]).map(([e,t,n],r)=>({id:`rec-${r}`,title:e,detail:t,impact:n}))}var tl=e=>Array.isArray(e)?e:[],nl=e=>typeof e==`string`?e:``;function rl(e,t,n){let r=Ni(e.area),i=Ai(e.kind),a=(r?.subjectAreas??[]).filter(t=>e.subjects.includes(t.id)),o=ss(e).slice(0,4).map(e=>Xc(e,n)),s=tl(e.values.breakdowns).length?tl(e.values.breakdowns):r?.breakdowns??[`week`],c=o[0]?s.filter(e=>e!==`week`).slice(0,2).map(e=>Qc(e,o[0],n)):[],l=$c(t),u=t.nodes.find(e=>$(e).kind===`trigger`),d=nl(e.values.compare)&&nl(e.values.compare)!==`No comparison`?nl(e.values.compare):`Period before`,f=[],[p,m]=o;if(p){let e=[...c[0]?.rows??[]].sort((e,t)=>Math.abs(parseFloat(t.delta.replace(`−`,`-`)))-Math.abs(parseFloat(e.delta.replace(`−`,`-`))))[0];f.push(`${p.name} is ${p.value}, ${p.delta} against the ${d.toLowerCase()}${e?`; ${e.label} moved it most (${e.delta})`:``}.`)}m&&f.push(`${m.name} ${m.good?`improved`:`slipped`} to ${m.value} (${m.delta}).`),i.changesSystem&&f.push(`${el(e).length} recommendations are waiting for approval; nothing is changed until they're approved.`);let h=[];return o.length||h.push({text:`No KPIs: add them to the spec or pick a subject area`,fix:`spec:kpis`}),l.read||h.push({text:`Nothing reads data yet: add a source or a subject-area read block`,fix:`blocks`}),!l.output&&!l.write&&h.push({text:`Nothing sends the report: add Deliver, Notify or Dashboard`,fix:`blocks`}),l.explain&&!l.check&&h.push({text:`The AI narrative isn't checked: add a check after it`,fix:`blocks`}),{title:e.title,areaName:r?.name??``,subjects:a.map(e=>e.name),kpis:o,breakdowns:c,narrative:f,compareLabel:d,vs:`vs ${d.toLowerCase()}`,recipients:tl(e.values.recipients),channel:nl(e.values.channel)||(l.output?.type===`dashboard`?`Dashboard only`:`Email`),schedule:nl(u?.config.when)||null,planned:nl(e.values.frequency)||nl(e.values.cadence)||null,sources:l,recommendations:el(e),gaps:h}}function il(e,t,n){if(!n)return[];let r=Ai(e.kind),i=$c(t),a=rl(e,t,`week`),o=a.schedule??a.planned??``,s=(/monday|week/i.test(o)?7:/month/i.test(o)?30:1)*864e5,c=tl(e.values.recipients).join(`, `)||`the recipients`;return Array.from({length:6},(t,a)=>{let o=new Date(n-(a+1)*s);o.setHours(7,0,0,0);let l=Gc(`${e.title}${a}`),u=i.check&&l<.17?`held`:r.changesSystem?`waiting`:`passed`,d=u===`held`?`A figure in the narrative didn't match the data, so the report would have been held back`:u===`waiting`?`${el(e).length} recommendations would have gone for approval`:`Would have been sent to ${c}`;return{id:`sbx-${a}`,slot:o,status:u,ms:Math.round(28e3+l*3e4),note:d}})}var al=[[/scrap|cost of change|unit cost/i,tn],[/stoppage|hours/i,bn],[/lines|batches|bom|graph/i,Rt],[/accuracy|spec|violation/i,Wt],[/moves|limit/i,sn],[/cert|hold|defect/i,Vt],[/lead time|arrival/i,$t],[/roas|return on|multiplier/i,fn],[/spend|budget|cost/i,tn],[/cac|acquisition|clv|customer|loyal|churn|retention|repeat/i,Jt],[/margin/i,en],[/ctr|click|traffic|session|visit|bounce|conversion/i,qt],[/open rate|email|unsubscribe|send/i,Gn],[/discount|promo|markdown|uplift|offer/i,Xt],[/stock|cover|inventory|sell-through|units|availability/i,Qt],[/transit|delivery|ship|fulfil/i,$t],[/forecast|plan|target/i,dn],[/engagement|social|share|reach|follower/i,Yt],[/sales|revenue|order|basket|aov/i,rn]],ol={money:tn,pct:en,count:or,days:Dn,weeks:Dn,hours:bn,ratio:sn};function sl(e){return al.find(([t])=>t.test(e))?.[1]??ol[Kc(e)]}function cl({type:e,onAdd:t,onInspect:n,inspected:r,compact:i}){let a=Z[e],o=t=>{t.dataTransfer.setData(lo,e),t.dataTransfer.setData(`text/plain`,a.title),t.dataTransfer.effectAllowed=`copy`,n?.(e)},s=Wi[e]??a.description,c=(0,K.jsx)(q,{variant:i?`ghost`:`secondary`,size:i?`sm`:`md`,className:`palette-item`,"data-compact":i||void 0,"data-inspected":r||void 0,"aria-pressed":n?!!r:void 0,iconRight:i?void 0:(0,K.jsx)(Q,{icon:Bn}),draggable:!0,onDragStart:o,onClick:()=>n?n(e):t?.(e),onDoubleClick:()=>n&&t?.(e),"aria-label":n?`${a.title}: ${s}. Click for details, double-click to add after the selected step, or drag onto the canvas.`:`${a.title}: ${s}. Click to add after the selected step, or drag onto the canvas.`,children:(0,K.jsxs)(`span`,{className:`palette-item__who`,children:[(0,K.jsx)(Ys,{type:e,small:!0}),a.title]})});return n?c:(0,K.jsx)(Si,{content:s,side:`right`,delay:500,children:c})}function ll({group:e,onAdd:t,onInspect:n,inspected:r,compact:i,open:a}){let o=e,[s,c]=(0,G.useState)(!1),l=!o.collapsible||i||a||s;return(0,K.jsxs)(`section`,{className:`palette-group`,"aria-label":e.title,children:[o.collapsible&&!i?(0,K.jsxs)(`button`,{type:`button`,className:`eyebrow palette-group__title palette-group__toggle`,"aria-expanded":l,onClick:()=>c(e=>!e),children:[(0,K.jsx)(Q,{icon:l?vn:An,size:12}),e.title,` `,(0,K.jsx)(`span`,{className:`eyebrow__count`,children:e.types.length}),!l&&(0,K.jsx)(`span`,{className:`muted palette-group__hint`,children:`Always available`})]}):(0,K.jsxs)(`h3`,{className:`eyebrow palette-group__title`,children:[o.icon&&!i&&(0,K.jsx)(Q,{icon:o.icon,size:12}),e.title,` `,(0,K.jsx)(`span`,{className:`eyebrow__count`,children:e.types.length})]}),o.tables&&!i&&(0,K.jsx)(`ul`,{className:`palette-group__tables`,"aria-label":`Tables in ${e.title}`,children:o.tables.map(e=>(0,K.jsx)(`li`,{children:e},e))}),l&&(0,K.jsx)(`div`,{className:`palette-group__list`,children:e.types.map(e=>(0,K.jsx)(cl,{type:e,onAdd:t,onInspect:n,inspected:r===e,compact:i},e))})]})}function ul({label:e,head:t,children:n,note:r,action:i,onClose:a}){return(0,K.jsxs)(`section`,{className:`details`,"aria-label":e,"aria-live":`polite`,children:[(0,K.jsxs)(`header`,{className:`details__head`,children:[t,a&&(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:hr,label:`Close: ${e}`,onClick:a})]}),(0,K.jsx)(`div`,{className:`details__body`,children:(0,K.jsx)(`div`,{className:`details__card`,children:n})}),(r||i)&&(0,K.jsxs)(`footer`,{className:`details__foot`,children:[r&&(0,K.jsx)(`p`,{className:`muted small`,children:r}),i]})]})}function dl({label:e,children:t}){return(0,K.jsxs)(`div`,{className:`details__fact`,children:[(0,K.jsx)(`dt`,{children:e}),(0,K.jsx)(`dd`,{children:t})]})}function fl({items:e}){return(0,K.jsx)(`span`,{className:`details__chips`,children:e.map(e=>(0,K.jsx)(`code`,{className:`details__chip`,children:e},e))})}function pl({type:e,onAdd:t,addLabel:n,onClose:r}){let i=Z[e],a=Bc(e);return(0,K.jsxs)(ul,{label:`About ${i.title}`,onClose:r,head:(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(Ys,{type:e}),(0,K.jsxs)(`span`,{className:`details__name`,children:[(0,K.jsx)(`span`,{className:`details__title`,title:i.title,children:i.title}),(0,K.jsx)(`span`,{className:`details__sub`,children:a.from?`${so[i.kind]} · ${a.from.name}`:so[i.kind]})]})]}),note:t?`Double-click it in the list, or drag it onto the canvas to place it.`:void 0,action:t&&(0,K.jsx)(q,{variant:`primary`,size:`sm`,className:`details__button`,icon:(0,K.jsx)(Q,{icon:$n}),onClick:t,children:n??`Add to the flow`}),children:[(0,K.jsx)(`p`,{className:`details__desc`,children:Wi[e]??i.description}),(0,K.jsxs)(`dl`,{className:`details__facts`,children:[(0,K.jsx)(dl,{label:`How it runs`,children:a.how}),a.from&&(0,K.jsx)(dl,{label:`Reads`,children:(0,K.jsx)(fl,{items:a.from.tables})}),(0,K.jsx)(dl,{label:`You set`,children:a.settings.length?(0,K.jsx)(`ul`,{className:`details__settings`,children:a.settings.map(e=>(0,K.jsxs)(`li`,{children:[(0,K.jsx)(`span`,{children:e.label}),e.required&&(0,K.jsx)(Y,{tone:`warning`,children:`needed`})]},e.label))}):`Nothing – it works as is`}),(0,K.jsx)(dl,{label:`Passes on`,children:(0,K.jsx)(fl,{items:a.output})}),(0,K.jsx)(dl,{label:`In a run`,children:a.runTime})]})]})}function ml({area:e,areaName:t,covered:n,action:r,onClose:i}){return(0,K.jsxs)(ul,{label:`About ${e.name}`,onClose:i,head:(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`span`,{className:`subject__tile`,children:(0,K.jsx)(Q,{icon:e.icon,size:16})}),(0,K.jsxs)(`span`,{className:`details__name`,children:[t&&(0,K.jsx)(`span`,{className:`details__eyebrow muted`,children:t}),(0,K.jsx)(`span`,{className:`details__title`,title:e.name,children:e.name})]})]}),action:r,children:[(0,K.jsxs)(`section`,{className:`details__group`,"aria-label":`KPIs`,children:[(0,K.jsx)(`h4`,{className:`details__label`,children:`KPIs`}),(0,K.jsx)(`ul`,{className:`details__list`,children:e.kpis.map(t=>{let r=is({...e,kpis:[t]},n).length>0;return(0,K.jsxs)(`li`,{className:`details__row`,children:[(0,K.jsx)(Q,{icon:sl(t),size:15,className:`details__dim`}),(0,K.jsx)(`span`,{children:t}),r&&(0,K.jsx)(Y,{tone:`success`,className:`details__aside`,children:`Asked for`})]},t)})})]}),(0,K.jsxs)(`section`,{className:`details__group`,"aria-label":`Gold tables`,children:[(0,K.jsx)(`h4`,{className:`details__label`,children:`Gold tables`}),(0,K.jsx)(`ul`,{className:`details__list`,children:e.goldTables.map(e=>(0,K.jsxs)(`li`,{className:`details__row`,children:[(0,K.jsx)(Q,{icon:lr,size:15,className:`details__dim`}),(0,K.jsx)(`span`,{className:`mono details__mono`,children:e})]},e))})]})]})}function hl({onPick:e}){let[t,n]=(0,G.useState)(``),r=t.trim().toLowerCase(),i=ns().groups.map(e=>({...e,types:e.types.filter(e=>!r||`${Z[e].title} ${Z[e].description}`.toLowerCase().includes(r))})).filter(e=>e.types.length);return(0,K.jsxs)(`div`,{className:`picker`,children:[(0,K.jsx)(wt,{"aria-label":`Search blocks`,placeholder:`Search blocks…`,size:`sm`,prefix:(0,K.jsx)(Q,{icon:rr}),value:t,onChange:e=>n(e.target.value),autoFocus:!0}),(0,K.jsx)(Ba,{className:`picker__list`,fade:!0,children:(0,K.jsxs)(`div`,{className:`palette`,children:[i.map(t=>(0,K.jsx)(ll,{group:t,onAdd:e,compact:!0},t.id)),!i.length&&(0,K.jsxs)(`p`,{className:`muted small panel__empty`,children:[`No blocks match “`,t,`”.`]})]})})]})}function gl({title:e,id:t,name:n=e}){return(0,K.jsx)(Ws,{children:(0,K.jsx)(Gs,{icon:(0,K.jsx)(Q,{icon:sl(n),size:18}),title:e,description:(0,K.jsx)(`code`,{children:t}),titleAs:`h4`})})}function _l({index:e,label:t,ready:n,current:r,onSelect:i}){return(0,K.jsx)(`li`,{className:`flow-row`,"data-state":n?`ready`:`needs`,"data-current":r||void 0,children:(0,K.jsxs)(`button`,{type:`button`,className:`flow-row__label`,onClick:i,"aria-current":r?`step`:void 0,children:[(0,K.jsx)(`span`,{className:`flow-row__n`,"data-n":e,"aria-hidden":`true`}),(0,K.jsxs)(`span`,{className:`flow-row__text`,children:[(0,K.jsx)(`span`,{className:`flow-row__title`,children:t}),(0,K.jsx)(`span`,{className:`flow-row__state`,children:n?`Ready`:`Needs input`})]})]})})}var vl={blocks:`blocks`,data:`data`,flow:`outline`},yl={blocks:`blocks`,data:`data`,outline:`flow`},bl=(e,t)=>`${e} ${t}${e===1?``:`s`}`;function xl({area:e,selected:t,onPick:n,onOpen:r,suggested:i}){return(0,K.jsxs)(`div`,{className:`subject`,"data-selected":t||void 0,children:[(0,K.jsxs)(`button`,{type:`button`,role:`radio`,"aria-checked":t,className:`subject__main`,onClick:n,children:[(0,K.jsx)(`span`,{className:`subject__tile`,children:(0,K.jsx)(Q,{icon:e.icon,size:16})}),(0,K.jsxs)(`span`,{className:`subject__text`,children:[(0,K.jsx)(`span`,{className:`subject__name`,children:e.name}),i&&(0,K.jsx)(`span`,{className:`subject__hint small`,children:`Suggested`})]})]}),(0,K.jsx)(Si,{content:`Show its blocks`,side:`right`,delay:400,children:(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:wn,label:`Show the ${e.name} blocks`,onClick:r})})]})}function Sl({table:e}){return(0,K.jsx)(q,{variant:`secondary`,size:`sm`,className:`palette-item`,iconRight:(0,K.jsx)(Q,{icon:Bn}),draggable:!0,onDragStart:t=>{t.dataTransfer.setData(lo,`browse|table=${encodeURIComponent(e)}`),t.dataTransfer.setData(`text/plain`,e),t.dataTransfer.effectAllowed=`copy`},"aria-label":`${e}: drag onto the canvas to read this table`,children:(0,K.jsxs)(`span`,{className:`palette-item__who`,children:[(0,K.jsx)(Q,{icon:lr}),(0,K.jsx)(`span`,{className:`mono`,children:e})]})})}function Cl({flow:e,onAdd:t,useCase:n,onUseCase:r,validated:i,section:a,onSection:o,spec:s,onSpec:c}){let l=vl[a],u=e=>o(yl[e]),d=ns(),[f,p]=(0,G.useState)(``),[m,h]=(0,G.useState)(null),[g,_]=(0,G.useState)(!0),v=(0,G.useRef)(null),y=f.trim().toLowerCase(),b=!s.subjectsPicked||!d.subjects.length,x=d.groups.map(e=>({...e,types:e.types.filter(e=>!y||`${Z[e].title} ${Z[e].description}`.toLowerCase().includes(y))})).filter(e=>e.types.length),S=Za(e.graph).filter(to),C=d.area?.subjectAreas??[],w=Array.isArray(s.values.kpis)?s.values.kpis:[],T=ss(s),E=C.find(e=>e.id===s.subjects[0])??null,D=e.graph.nodes.find(t=>t.id===e.selected)?.title,O=e=>{c(t=>({...t,subjects:[e]})),_(!0)},k=()=>{c(e=>({...e,subjectsPicked:!1})),h(null)},A=(0,K.jsx)(ka,{"aria-label":`Business area`,label:`Business area`,size:`sm`,value:s.area,onChange:e=>{e!==s.area&&(c(t=>({...t,area:e,subjects:[],subjectsPicked:!1})),h(null))},options:Mi.map(e=>({value:e.id,label:e.name,icon:(0,K.jsx)(Q,{icon:e.icon}),description:e.subjectAreas.length?bl(e.subjectAreas.length,`subject area`):`Coming soon`,disabled:!e.subjectAreas.length}))}),j=l===`blocks`&&b&&g&&E?(0,K.jsx)(ml,{area:E,areaName:d.area?.name,covered:is(E,w),onClose:()=>{_(!1),requestAnimationFrame(()=>v.current?.querySelector(`.subject[data-selected] .subject__main`)?.focus())},action:(0,K.jsx)(q,{variant:`primary`,size:`sm`,className:`details__button`,iconRight:(0,K.jsx)(Q,{icon:wn}),onClick:()=>c(e=>({...e,subjectsPicked:!0})),children:`Show its blocks`})}):l===`blocks`&&!b&&m&&Z[m]?(0,K.jsx)(pl,{type:m,onAdd:()=>t(m),addLabel:D?`Add after ${D}`:`Add to the flow`,onClose:()=>h(null)}):null;return(0,K.jsxs)(`div`,{className:`panel`,role:`region`,"aria-label":`Library`,ref:v,children:[(0,K.jsxs)(`div`,{className:`panel__head`,children:[(0,K.jsx)(Fo,{"aria-label":`Library`,kind:`tabs`,size:`sm`,fullWidth:!0,value:l,onChange:u,options:[{value:`blocks`,label:`Blocks`},{value:`data`,label:`Data`},{value:`outline`,label:`Outline`}]}),l!==`outline`&&b&&l===`blocks`&&A,l!==`outline`&&!b&&(0,K.jsxs)(`div`,{className:`scope-bar`,children:[(0,K.jsx)(Lr,{variant:`ghost`,size:`sm`,icon:ln,label:`Change the subject area`,onClick:k}),(0,K.jsxs)(`span`,{className:`scope-bar__path`,title:`${d.area?.name} / ${E?.name}`,children:[(0,K.jsx)(`span`,{className:`muted`,children:d.area?.name}),(0,K.jsx)(`span`,{className:`muted`,"aria-hidden":!0,children:`/`}),E&&(0,K.jsx)(Q,{icon:E.icon,size:14}),(0,K.jsx)(`span`,{className:`scope-bar__subject`,children:E?.name})]})]}),l===`blocks`&&!b&&(0,K.jsx)(wt,{"aria-label":`Search blocks`,placeholder:`Search blocks`,size:`sm`,prefix:(0,K.jsx)(Q,{icon:rr}),value:f,onChange:e=>p(e.target.value),clearable:!0})]}),(0,K.jsxs)(_c,{direction:`vertical`,className:`panel__split`,children:[(0,K.jsx)(vc,{id:j?b?`list-short-subject`:`list-short`:`list-tall`,minSize:25,children:(0,K.jsxs)(Ba,{className:`panel__body`,fade:!0,children:[l===`blocks`&&b&&(0,K.jsxs)(`div`,{className:`subjects`,children:[(0,K.jsxs)(`h3`,{className:`eyebrow subjects__title`,children:[`Subject area `,(0,K.jsx)(`span`,{className:`eyebrow__count`,children:C.length})]}),(0,K.jsx)(`div`,{className:`subjects__list`,role:`radiogroup`,"aria-label":`Subject areas in ${d.area?.name??`this business area`}`,children:C.map(e=>(0,K.jsx)(xl,{area:e,selected:E?.id===e.id,onPick:()=>O(e.id),onOpen:()=>c(t=>({...t,subjects:[e.id],subjectsPicked:!0})),suggested:is(e,w).length>0},e.id))})]}),l===`blocks`&&!b&&(0,K.jsxs)(`div`,{className:`palette`,children:[x.map(e=>(0,K.jsx)(ll,{group:e,onAdd:t,onInspect:h,inspected:m,open:!!y},e.id)),!x.length&&(0,K.jsxs)(`p`,{className:`muted small panel__empty`,children:[`No blocks match “`,f,`”.`]}),!d.kind.changesSystem&&!y&&(0,K.jsxs)(`section`,{className:`palette-group`,"aria-label":`Write`,children:[(0,K.jsx)(`h3`,{className:`eyebrow palette-group__title`,children:`Write`}),(0,K.jsx)(`div`,{className:`palette-group__list`,children:(0,K.jsx)(q,{variant:`secondary`,size:`md`,className:`palette-item`,disabled:!0,"aria-label":`Write blocks: not used for ${d.kind.title}`,children:(0,K.jsx)(`span`,{className:`palette-item__who`,children:(0,K.jsx)(`span`,{className:`muted`,children:`Not used for ${d.kind.title}`})})})})]})]}),l===`data`&&(b?(0,K.jsx)(`div`,{className:`panel__pad`,children:(0,K.jsx)(Ec,{title:`Pick a subject area first`,text:`Its gold tables show here, ready to drag onto the canvas as sources.`,action:(0,K.jsx)(q,{variant:`secondary`,size:`sm`,onClick:()=>o(`blocks`),children:`Pick a subject area`})})}):(0,K.jsxs)(K.Fragment,{children:[d.subjects.map(e=>(0,K.jsxs)(ac,{title:e.name,aside:(0,K.jsx)(`span`,{className:`small muted`,children:bl(e.goldTables.length,`gold table`)}),children:[(0,K.jsx)(`div`,{className:`palette-group__list`,children:e.goldTables.map(e=>(0,K.jsx)(Sl,{table:e},e))}),(0,K.jsx)(`p`,{className:`muted small`,children:`KPIs: ${e.kpis.join(` · `)}`})]},e.id)),(0,K.jsxs)(ac,{title:`KPIs in this use case`,aside:(0,K.jsx)(Y,{tone:`warning`,dot:!0,children:`${T.length} in gold`}),children:[T.map(e=>(0,K.jsx)(gl,{id:e.id,name:e.name,title:e.from?`${e.name} · ${e.from}`:`${e.name} · not in the subject area`},e.id)),!T.length&&(0,K.jsx)(`p`,{className:`muted small`,children:`Pick a subject area or add KPIs to the spec.`})]})]})),l===`outline`&&(0,K.jsx)(ac,{title:`Run order`,aside:(0,K.jsx)(`span`,{className:`small muted`,children:`${S.filter(t=>!Xa(t,e.graph).length).length} of ${S.length} ready`}),children:(0,K.jsx)(`ol`,{className:`flow-list`,children:S.map((t,n)=>(0,K.jsx)(_l,{index:n+1,label:t.title,ready:Xa(t,e.graph).length===0,current:e.selected===t.id,onSelect:()=>e.select(t.id)},t.id))})}),l===`outline`&&(0,K.jsxs)(Tl,{spec:s,onSpec:c,owner:n.owner,children:[(0,K.jsxs)(ac,{title:`Use case`,children:[(0,K.jsxs)(`div`,{className:`onb-field`,children:[(0,K.jsx)(fc,{label:`Title`,status:`empty`}),(0,K.jsx)(wt,{size:`sm`,"aria-label":`Title`,value:n.title,onChange:e=>r({...n,title:e.target.value})})]}),(0,K.jsxs)(`div`,{className:`onb-field`,children:[(0,K.jsx)(fc,{label:`Goal`,status:n.goal.trim()?`set`:`needed`}),(0,K.jsx)(Fa,{"aria-label":`Goal`,"data-field":`goal`,placeholder:`What it does, for whom, and how often`,value:n.goal,onChange:e=>r({...n,goal:e.target.value}),minRows:2,maxRows:5})]}),(0,K.jsxs)(`div`,{className:`onb-field`,children:[(0,K.jsx)(fc,{label:`Owner`,status:n.owner.trim()?`set`:`needed`}),(0,K.jsx)(wt,{size:`sm`,"aria-label":`Owner`,"data-field":`owner`,placeholder:`Name or team`,error:i&&!n.owner.trim()?`Add an owner before this goes live.`:void 0,value:n.owner,onChange:e=>r({...n,owner:e.target.value})}),(0,K.jsx)(`span`,{className:`onb-field__hint`,children:`Who answers for it once it's live.`})]})]}),(0,K.jsx)(El,{spec:s,onSpec:c})]})]})},`list`),j&&(0,K.jsx)(yc,{"aria-label":`Resize the details`}),j&&(0,K.jsx)(vc,{id:b?`details-subject`:`details`,defaultSize:b?46:42,minSize:20,maxSize:75,children:j},b?`subject`:`block`)]})]})}function wl(e,t){let{kind:n,area:r}=t;return n.fields.filter(t=>Wo(t,e.values,e.touched,r)===`proposed`).map(t=>[t.key,Uo(t,e.values,r)])}function Tl({spec:e,onSpec:t,owner:n,children:r}){let i=ns(),a=Go(i.kind,e.values,e.touched,i.area).needed+ +!n.trim(),o=wl(e,i),[s]=(0,G.useState)(()=>a>0);return(0,K.jsxs)(`details`,{className:`outline-spec`,open:s,children:[(0,K.jsxs)(`summary`,{className:`outline-spec__summary`,children:[(0,K.jsx)(Q,{icon:An,size:14,className:`outline-spec__chev`}),(0,K.jsx)(`span`,{className:`eyebrow outline-spec__title`,children:`Spec`}),(0,K.jsxs)(`span`,{className:`outline-spec__counts`,children:[a?(0,K.jsx)(Y,{tone:`warning`,dot:!0,children:`${a} needed`}):(0,K.jsx)(Y,{tone:`success`,dot:!0,children:`Complete`}),o.length>0&&(0,K.jsx)(Y,{tone:`purple`,children:`${o.length} proposed`})]})]}),o.length>0&&(0,K.jsxs)(`div`,{className:`outline-spec__accept`,children:[(0,K.jsx)(`span`,{className:`small muted`,children:o.length===1?`One proposed value to check.`:`${o.length} proposed values to check.`}),(0,K.jsx)(q,{variant:`secondary`,size:`sm`,onClick:()=>t(e=>({...e,values:{...e.values,...Object.fromEntries(o)},touched:[...new Set([...e.touched,...o.map(([e])=>e)])]})),children:`Accept all`})]}),r]})}function El({spec:e,onSpec:t}){let{kind:n,area:r,subjects:i}=ns(),a=(e,n)=>t(t=>({...t,values:{...t.values,[e]:n},touched:[...new Set([...t.touched,e])]})),o=ds(n.fields.filter(e=>e.key!==`goal`));return(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(ac,{title:`Scope`,children:(0,K.jsxs)(`dl`,{className:`spec-facts small`,children:[(0,K.jsx)(`dt`,{children:`Kind`}),(0,K.jsx)(`dd`,{children:n.title}),(0,K.jsx)(`dt`,{children:`Business area`}),(0,K.jsx)(`dd`,{children:r?.name??`–`}),r&&(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(`dt`,{children:`Approved by`}),(0,K.jsx)(`dd`,{children:`The ${r.approverRole}`})]}),(0,K.jsx)(`dt`,{children:i.length>1?`Subject areas`:`Subject area`}),(0,K.jsx)(`dd`,{children:i.length?i.map(e=>e.name).join(`, `):(0,K.jsx)(`span`,{className:`muted`,children:`None yet – pick one in Blocks`})})]})}),o.map(({group:t,title:n,fields:o})=>(0,K.jsx)(ac,{title:n,children:o.map(t=>(0,K.jsx)(pc,{field:t,area:r,subjects:i,compact:!0,status:Wo(t,e.values,e.touched,r),value:Uo(t,e.values,r),onChange:e=>a(t.key,e),onAccept:()=>a(t.key,Uo(t,e.values,r))},t.key))},t))]})}export{Yo as $,fn as $n,Wr as $t,Ks as A,Un as An,ua as At,xs as B,tr as Bn,Qi as Bt,cc as C,Ut as Cn,oo as Ct,Qs as D,hn as Dn,ga as Dt,Xs as E,Vn as En,ka as Et,Ls as F,Rt as Fn,Ji as Ft,ds as G,rr as Gn,ki as Gt,ts as H,nr as Hn,Mi as Ht,Rs as I,Xn as In,Zi as It,es as J,ar as Jn,_i as Jt,ss as K,ir as Kn,zi as Kt,Ms as L,Zn as Ln,Ui as Lt,Hs as M,Gn as Mn,Q as Mt,Us as N,Kn as Nn,sa as Nt,Zs as O,Hn as On,pa as Ot,ps as P,Jn as Pn,Z as Pt,$o as Q,pn as Qn,Yr as Qt,Os as R,$n as Rn,Yi as Rt,ac as S,mn as Sn,$a as St,Ys as T,gn as Tn,Fa as Tt,Go as U,Ht as Un,ji as Ut,vs as V,zt as Vn,Ni as Vt,Jo as W,Wt as Wn,Ai as Wt,Wo as X,sr as Xn,oi as Xt,Qo as Y,yn as Yn,fi as Yt,as as Z,lr as Zn,li as Zt,vc as _,Mn as _n,Za as _t,Cl as a,wn as an,Nt as ar,To as at,pc as b,xn as bn,Ua as bt,ml as c,En as cn,ct as cr,Ja as ct,rl as d,Zt as dn,at as dr,to as dt,Lr as en,dr as er,ns as et,il as f,On as fn,rt as fr,so as ft,yc as g,jn as gn,qa as gt,Ec as h,An as hn,Xa as ht,gl as i,Cn as in,Sn as ir,Fo as it,Gs as j,Wn as jn,fa as jt,Ws as k,cn as kn,ha as kt,sl as l,Bt as ln,pt as lr,$ as lt,Nc as m,kn as mn,no as mt,hl as n,gr as nn,mr as nr,Bo as nt,cl as o,Tn as on,wt as or,uo as ot,$c as p,vn as pn,it as pr,co as pt,Ko as q,Vt as qn,Si as qt,_l as r,Pt as rn,hr as rr,Ro as rt,ll as s,Lt as sn,q as sr,lo as st,pl as t,Y as tn,pr as tr,Uo as tt,Vc as u,Dn as un,ht as ur,ro as ut,_c as v,_n as vn,Ga as vt,nc as w,Ln as wn,Ba as wt,ic as x,Fn as xn,Qa as xt,fc as y,bn as yn,Wa as yt,Is as z,er as zn,Xi as zt};