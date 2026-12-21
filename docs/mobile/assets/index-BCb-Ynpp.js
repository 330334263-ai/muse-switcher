(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))s(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const c of r.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&s(c)}).observe(document,{childList:!0,subtree:!0});function n(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(i){if(i.ep)return;i.ep=!0;const r=n(i);fetch(i.href,r)}})();const Ce="muse_mobile_relay_conn_v1";function Ze(e){const t=e.length%4===0?"":"=".repeat(4-e.length%4),n=(e+t).replace(/-/g,"+").replace(/_/g,"/"),s=atob(n),i=new Uint8Array(s.length);for(let r=0;r<s.length;r++)i[r]=s.charCodeAt(r);return i}function _e(e){let t="";for(let n=0;n<e.length;n++)t+=String.fromCharCode(e[n]);return btoa(t)}function Re(e){const t=atob(e),n=new Uint8Array(t.length);for(let s=0;s<t.length;s++)n[s]=t.charCodeAt(s);return n}function Pe(e,t){const n=(e||"").trim();if(!n)return null;let s="",i=t||"";if(n.includes("#")){const y=n.indexOf("#"),v=n.slice(0,y);if(s=n.slice(y+1),/^https?:\/\//i.test(v))try{i=new URL(v).origin}catch{}}else if(n.includes("?")){const y=n.indexOf("?"),v=n.slice(0,y);if(s=n.slice(y+1),/^https?:\/\//i.test(v))try{i=new URL(v).origin}catch{}}else if(n.includes("="))s=n;else return null;const r=new URLSearchParams(s),c=(r.get("relay")||"").trim(),u=(r.get("room")||"").trim(),a=(r.get("key")||"").trim();if(c&&u&&a&&/^(?:https?|wss?):\/\//i.test(c))return{mode:"relay",relayUrl:c.replace(/\/+$/,""),roomId:u,e2eeKey:a};const d=(r.get("pair")||r.get("token")||"").trim(),h=(r.get("host")||i||"").trim().replace(/\/+$/,"");return d&&h&&/^https?:\/\//i.test(h)?{mode:"lan",hostUrl:h,token:d}:null}function et(){try{const e=localStorage.getItem(Ce);if(!e)return null;const t=JSON.parse(e);if(t&&t.mode==="lan"&&t.hostUrl&&t.token||t&&t.mode==="relay"&&t.relayUrl&&t.roomId&&t.e2eeKey)return t}catch{}return null}function tt(e){return e.mode==="relay"?`#relay=${encodeURIComponent(e.relayUrl)}&room=${encodeURIComponent(e.roomId)}&key=${encodeURIComponent(e.e2eeKey)}`:typeof window<"u"&&window.location.origin===e.hostUrl?`#pair=${encodeURIComponent(e.token)}`:`#host=${encodeURIComponent(e.hostUrl)}&pair=${encodeURIComponent(e.token)}`}function nt(e){return`${typeof window<"u"?`${window.location.origin}${window.location.pathname}`:"https://fallahibagaskara.github.io/muse-switcher/mobile/"}${tt(e)}`}function De(e){try{window.location.hash&&window.history.replaceState(null,"",`${window.location.pathname}${window.location.search}`)}catch{}}function We(e){try{localStorage.setItem(Ce,JSON.stringify(e))}catch{}De()}function st(){try{localStorage.removeItem(Ce)}catch{}try{window.history.replaceState(null,"",window.location.pathname+window.location.search)}catch{}}function at(){const e=window.location.hash||"";if(!e||e.length<4)return null;const t=Pe(window.location.href,window.location.origin);return t&&We(t),t}class it{constructor(t,n){this.ws=null,this.cryptoKey=null,this.pending=new Map,this.reconnectTimer=null,this.pingTimer=null,this.lastRxAt=0,this.onWakeBound=null,this.destroyed=!1,this.status={connected:!1,hostOnline:!1,latencyMs:null,error:null},this.cfg=t,this.onStatusChange=n}get config(){return this.cfg}emitStatus(t){this.status={...this.status,...t},this.onStatusChange(this.status)}async connect(){if(this.cfg.mode==="lan"){this.emitStatus({connected:!0,hostOnline:!0,error:null});return}if(!this.cryptoKey){let t;try{t=Ze(this.cfg.e2eeKey)}catch{this.emitStatus({connected:!1,hostOnline:!1,error:"Invalid pairing key format; please scan the pairing code again"});return}if(t.length!==32){this.emitStatus({connected:!1,hostOnline:!1,error:"Invalid pairing key format (must be 32 bytes)"});return}const n=t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength);this.cryptoKey=await crypto.subtle.importKey("raw",n,"AES-GCM",!1,["encrypt","decrypt"])}this.attachWakeListeners(),this.openWebSocket()}attachWakeListeners(){this.onWakeBound||typeof window>"u"||(this.onWakeBound=()=>{if(this.destroyed||this.cfg.mode!=="relay"||typeof document<"u"&&document.visibilityState==="hidden")return;const t=this.lastRxAt>0&&Date.now()-this.lastRxAt>2e4;if(!this.ws||this.ws.readyState!==WebSocket.OPEN||t)this.forceReconnect();else try{this.ws.send(JSON.stringify({type:"ping",ts:Date.now()}))}catch{this.forceReconnect()}},window.addEventListener("online",this.onWakeBound),window.addEventListener("focus",this.onWakeBound),typeof document<"u"&&document.addEventListener("visibilitychange",this.onWakeBound))}forceReconnect(){if(this.destroyed||this.cfg.mode!=="relay")return;this.reconnectTimer&&(window.clearTimeout(this.reconnectTimer),this.reconnectTimer=null),this.pingTimer&&(window.clearInterval(this.pingTimer),this.pingTimer=null);const t=this.ws;if(this.ws=null,t){t.onclose=null,t.onerror=null,t.onmessage=null;try{t.close()}catch{}}this.openWebSocket()}openWebSocket(){if(this.destroyed||this.cfg.mode!=="relay"||this.ws&&(this.ws.readyState===WebSocket.OPEN||this.ws.readyState===WebSocket.CONNECTING))return;const n=`${this.cfg.relayUrl.replace(/^http:\/\//i,"ws://").replace(/^https:\/\//i,"wss://")}/ws?room=${encodeURIComponent(this.cfg.roomId)}&role=client`;try{const s=new WebSocket(n);this.ws=s,this.lastRxAt=Date.now(),s.onopen=()=>{this.ws===s&&(this.lastRxAt=Date.now(),this.emitStatus({connected:!0,error:null}),this.pingTimer&&window.clearInterval(this.pingTimer),this.pingTimer=window.setInterval(()=>{if(!(this.ws!==s||s.readyState!==WebSocket.OPEN)){if(Date.now()-this.lastRxAt>34e3){this.forceReconnect();return}try{s.send(JSON.stringify({type:"ping",ts:Date.now()}))}catch{this.forceReconnect()}}},15e3))},s.onmessage=i=>{this.ws===s&&(this.lastRxAt=Date.now(),this.handleWsMessage(String(i.data||"")))},s.onerror=()=>{this.ws===s&&this.emitStatus({error:"Relay connection error — retrying…"})},s.onclose=()=>{this.ws===s&&(this.ws=null,this.emitStatus({connected:!1,hostOnline:!1}),this.pingTimer&&(window.clearInterval(this.pingTimer),this.pingTimer=null),this.destroyed||(this.reconnectTimer&&window.clearTimeout(this.reconnectTimer),this.reconnectTimer=window.setTimeout(()=>this.openWebSocket(),2200)))}}catch(s){this.emitStatus({connected:!1,hostOnline:!1,error:s instanceof Error?s.message:"Could not establish a WebSocket connection"})}}async handleWsMessage(t){let n;try{n=JSON.parse(t)}catch{return}if(n.type==="presence"||n.type==="pong"){this.emitStatus({connected:!0,hostOnline:!!n.hostOnline,error:n.hostOnline?null:"Muse Switcher on the desktop is offline"});return}if(n.type==="error"){const s=typeof n.id=="string"?n.id:"",i=n.message==="host_offline"?"Muse Switcher on the desktop is offline — make sure the app is open on the computer and Phone Link is on":String(n.message||"Relay returned an error");if(s&&this.pending.has(s)){const r=this.pending.get(s);window.clearTimeout(r.timer),this.pending.delete(s),r.reject(new Error(i))}else this.emitStatus({hostOnline:n.message!=="host_offline",error:i});return}if(n.type==="e2ee"&&typeof n.iv=="string"&&typeof n.ct=="string"&&this.cryptoKey)try{const s=Re(n.iv),i=Re(n.ct),r=s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength),c=i.buffer.slice(i.byteOffset,i.byteOffset+i.byteLength),u=await crypto.subtle.decrypt({name:"AES-GCM",iv:r},this.cryptoKey,c),a=new TextDecoder().decode(u),d=JSON.parse(a);if(d.dir&&d.dir!=="h2c"||d.roomId&&this.cfg.mode==="relay"&&d.roomId!==this.cfg.roomId)return;if(d.id&&this.pending.has(d.id)){const h=this.pending.get(d.id);window.clearTimeout(h.timer),this.pending.delete(d.id),d.ok?h.resolve(d.data):h.reject(new Error(d.error||"Desktop execution failed"))}}catch{}}async rpc(t,n={},s=25e3){const i=performance.now();if(this.cfg.mode==="lan"){const h=new AbortController,y=window.setTimeout(()=>h.abort(),s);try{const v=await fetch(`${this.cfg.hostUrl}/api/rpc`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${this.cfg.token}`},body:JSON.stringify({method:t,params:n}),signal:h.signal});if(window.clearTimeout(y),v.status===401)throw new Error("Pairing token expired — scan the QR code on the desktop to pair again");const E=await v.json(),B=Math.round(performance.now()-i);if(!E.ok)throw new Error(E.error||`Request failed (${v.status})`);return this.emitStatus({connected:!0,hostOnline:!0,latencyMs:B,error:null}),E.data}catch(v){window.clearTimeout(y);const E=v instanceof Error&&v.name==="AbortError"?"Request timed out — check that your phone and computer are on the same network":v instanceof Error?v.message:"Failed to connect to the computer";throw this.emitStatus({connected:!1,hostOnline:!1,error:E}),new Error(E)}}if(this.cryptoKey||await this.connect(),!this.ws||this.ws.readyState!==WebSocket.OPEN)throw this.openWebSocket(),new Error("Connecting to the public encrypted relay — please retry in a moment…");const r=`m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`,c=new TextEncoder().encode(JSON.stringify({id:r,method:t,params:n,ts:Date.now(),dir:"c2h",roomId:this.cfg.roomId})),u=crypto.getRandomValues(new Uint8Array(12)),a=await crypto.subtle.encrypt({name:"AES-GCM",iv:u},this.cryptoKey,c),d={v:1,type:"e2ee",id:r,iv:_e(u),ct:_e(new Uint8Array(a))};return new Promise((h,y)=>{const v=window.setTimeout(()=>{this.pending.delete(r),y(new Error("Remote response timed out — check that the desktop is online"))},s);this.pending.set(r,{resolve:E=>{this.emitStatus({connected:!0,hostOnline:!0,latencyMs:Math.round(performance.now()-i),error:null}),h(E)},reject:y,timer:v}),this.ws.send(JSON.stringify(d))})}destroy(){this.destroyed=!0,this.onWakeBound&&typeof window<"u"&&(window.removeEventListener("online",this.onWakeBound),window.removeEventListener("focus",this.onWakeBound),typeof document<"u"&&document.removeEventListener("visibilitychange",this.onWakeBound),this.onWakeBound=null),this.reconnectTimer&&window.clearTimeout(this.reconnectTimer),this.pingTimer&&window.clearInterval(this.pingTimer);for(const t of this.pending.values())window.clearTimeout(t.timer),t.reject(new Error("Connection closed"));this.pending.clear();try{this.ws?.close()}catch{}this.ws=null}}const Fe="muse_mobile_last_account_v1",Ge="https://github.com/fallahibagaskara/muse-switcher",ot='<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.94c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';let p=null,I={connected:!1,hostOnline:!1,latencyMs:null,error:null},$=null,f="account_chat",o=null,C=null,L=!1,M=!1,Ie=!1,R=!1,Y=!1,U=new Map,he=new Map,ke=new Map,me=new Map,Z=null,oe=!1,ae=!1,X=0,ne=null,S=null,re="native",N=!1,ie=0,Q=0,ve="";function be(){ie+=1,Q+=1,S=null,R=!1,N=!1}let Te=new Map,fe=new Map,le=new Map,F=!1,ye=null,Ee=null,xe=null,T="",de="",z="";function l(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function we(e){const t=String(e||"").trim();return/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(t)?t:""}function rt(e){const t=String(e||"").trim();return/^https?:\/\/[^\s"'<>]+$/i.test(t)?t:we(t)}function Ue(e){const t=String(e||"").trim();return!t||/[<>;{}()\\]|url\s*\(|expression\s*\(/i.test(t)?"":t.slice(0,64)}function qe(e,t){const n=String(e||"").replace(/\[\[hatch_widget:[^\]]+\]\]/gi,"");try{const i=new DOMParser().parseFromString(n,"text/html");return i.querySelectorAll("script, iframe, object, embed, applet, frame, frameset, meta[http-equiv], base").forEach(r=>r.remove()),i.querySelectorAll("*").forEach(r=>{for(const c of Array.from(r.attributes)){const u=c.name.toLowerCase(),a=c.value.trim();(u.startsWith("on")||u==="srcdoc"||(u==="href"||u==="src"||u==="action"||u==="formaction"||u==="xlink:href")&&/^(?:javascript|vbscript|data:text\/html):/i.test(a.replace(/[\s\u0000-\u001f]+/g,"")))&&r.removeAttribute(c.name)}}),t?`<!doctype html>
${i.documentElement.outerHTML}`:i.body.innerHTML}catch{return l(n)}}function ct(){const e=new Uint8Array(12);return typeof crypto<"u"&&crypto.getRandomValues&&crypto.getRandomValues(e),Array.from(e,t=>t.toString(16).padStart(2,"0")).join("")||String(Date.now())}function ze(e){const t=String(e||"").replace(/\[\[hatch_widget:[^\]]+\]\]/gi,"").trim();let n=l(t);return n=n.replace(/```([\s\S]*?)```/g,(s,i)=>`<pre><code>${i.trim()}</code></pre>`),n=n.replace(/`([^`\n]+)`/g,"<code>$1</code>"),n=n.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>"),n=n.replace(/(https?:\/\/[^\s<>"')]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'),n}function g(e,t=2200){ye=e,He(),Ee&&window.clearTimeout(Ee),Ee=window.setTimeout(()=>{ye=null,He()},t)}function He(){let e=document.getElementById("muse-mobile-toast");if(!ye){e?.remove();return}e||(e=document.createElement("div"),e.id="muse-mobile-toast",e.className="toast",document.body.appendChild(e)),e.textContent=ye}function V(e){return(e||"M").trim().slice(0,1).toUpperCase()}function lt(e){try{localStorage.setItem(Fe,e)}catch{}}function dt(){try{return localStorage.getItem(Fe)}catch{return null}}function Ae(){return[...$?.accounts??[]].sort((t,n)=>+!!n.pinned-+!!t.pinned)}function K(){const e=Ae();if(e.length===0){o=null;return}if(o&&e.some(n=>n.id===o))return;const t=dt();if(t&&e.some(n=>n.id===t)){o=t;return}if($?.activeAccountId&&e.some(n=>n.id===$.activeAccountId)){o=$.activeAccountId;return}o=e[0].id}function ee(){return p?I.connected&&I.hostOnline?"ok":I.connected?"warn":"err":""}function ue(e){return e.botState==="needs_auth"?"warn":e.botState==="working"?"working":e.authState==="authenticated"?"ok":e.authState==="logged_out"?"err":""}function $e(e){const t=e.quotaDetail;if(t){const s=t.planUsedPercent??e.quotaPercent??0;return s>=99&&t.extraLabel?{pct:t.extraUsedPercent??0,label:`Base full · Extra ${t.extraUsedPercent??0}%`,isExtra:!0}:{pct:s,label:`${t.planLabel||"Base"} ${s}%`,isExtra:!1}}const n=e.quotaPercent??0;return{pct:n,label:e.quotaText||(e.quotaPercent!=null?`Used ${n}%`:"Online"),isExtra:!1}}function W(e){e.style.height="auto",e.style.height=`${Math.min(118,Math.max(32,e.scrollHeight))}px`}function Ye(e){const t=U.get(e.id),n=fe.get(e.id),s=[...t?.messages??[]];n&&Date.now()-n.atMs<45e3&&(s.some(h=>h.role==="user"&&h.content.trim()===n.text.trim())||s.push({role:"user",content:n.text}));const i=!!(t?.isGenerating||e.botState==="working"),r=!!(t?.hasPendingApproval||e.botState==="needs_auth"),c=`${e.id}|${i?1:0}|${r?1:0}|${s.length}|${s[s.length-1]?.content.slice(-80)||""}|${t?1:0}`;if(!t&&s.length===0)return{fp:c,isWorking:i,needsApproval:r,html:`
        <div class="skeleton-wrap">
          <div class="skel-bubble" style="width:68%;align-self:flex-start"></div>
          <div class="skel-bubble" style="width:52%;align-self:flex-end"></div>
          <div class="skel-bubble" style="width:76%;align-self:flex-start;height:66px"></div>
        </div>
      `};const u=s.length===0?`<div class="empty-state">
          <div>No messages in this chat yet — send one to get started</div>
          <button class="btn sm" id="btn-sync-history-empty" style="margin-top:12px">↻ Re-sync history</button>
        </div>`:`<div class="history-top-bar">
            <button class="history-pill-btn" id="btn-load-earlier">↑ Load earlier history</button>
          </div>`+s.map((d,h)=>{const v=(h>0?s[h-1].role:null)!==d.role,E=Array.isArray(d.images)&&d.images.length>0?`<div class="msg-imgs">${d.images.map(w=>rt(w)).filter(Boolean).map(w=>`<img class="msg-img" src="${l(w)}" alt="" loading="lazy" />`).join("")}</div>`:"",B=d.content?ze(d.content):"",A=d.role==="user"?"user":"assistant",b=v?A==="assistant"?`<div class="msg-sender">
                    <span class="msg-mini-av">${e.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e.alias))}</span>
                    <span>${l(e.alias)}</span>
                  </div>`:'<div class="msg-sender user-side"><span>Me</span></div>':"";return`
            <div class="msg-row ${A}">
              ${b}
              <div class="bubble">${B}${E}</div>
            </div>
          `}).join("");return{fp:c,isWorking:i,needsApproval:r,html:u+(i?`<div class="msg-row assistant">
        <div class="bubble" style="display:inline-flex;align-items:center;gap:9px;color:var(--text-muted)">
          <span class="typing-dots"><i></i><i></i><i></i></span>
          <span style="font-size:13.5px">Muse is thinking…</span>
        </div>
      </div>`:"")}}function Ke(e){const t=e?.messages??[],n=t[t.length-1],s=`${e?.id||""}|${t.length}|${n?.status||""}|${n?.content.slice(-80)||""}`;if(t.length===0)return{fp:s,html:'<div class="empty-state">No messages in this group chat yet — @ a member below or just send one</div>'};const i=t.map(r=>{const c=r.role==="user",u=r.status==="streaming"||r.status==="pending"?'<span class="badge working"><span class="pulse-dot"></span>Replying…</span>':r.status==="error"||r.status==="needs_auth"?`<span class="badge err">${r.status==="needs_auth"?"Awaiting authorization":"Failed"}</span>`:"";return`
        <div class="msg-row ${c?"user":"assistant"}">
          ${c?"":`<div class="msg-sender">${l(r.senderName)} ${u}</div>`}
          <div class="bubble">${ze(r.content||r.error||(r.status==="pending"?"Waiting for a reply…":""))}</div>
        </div>
      `}).join("");return{fp:s,html:i}}function O(){const e=p?I.hostOnline?`${p.config.mode==="relay"?"E2EE":"LAN"}${I.latencyMs!=null?` · ${I.latencyMs}ms`:""}`:I.error?"Reconnecting…":"Connecting…":"Phone Link";return`
    <div class="brand-bar">
      <div class="brand-bar-left">
        <img class="brand-mini-ico" src="./icon-192.png" alt="" />
        <span class="brand-title">Muse Switcher</span>
      </div>
      <div class="brand-bar-right">
        ${p?`<button class="brand-status-pill ${f==="relay_settings"?"active":""}" id="btn-open-relay-settings" title="Relay Phone Link connection settings" aria-label="Relay connection settings">
                <span class="conn-dot ${ee()}"></span>
                <span id="brand-status-text">${l(e)}</span>
              </button>`:`<span class="brand-status-pill">
                <span class="conn-dot ${ee()}"></span>
                <span>${l(e)}</span>
              </span>`}
        <a class="brand-gh-link" href="${Ge}" target="_blank" rel="noopener noreferrer" title="Muse Switcher GitHub" aria-label="GitHub open-source repo">
          ${ot}
        </a>
      </div>
    </div>
  `}function P(){if(!p)return"";const e=$?.groups.length??0,t=f==="account_chat",n=f==="spaces",s=f==="groups"||f==="group_chat",i=f==="account_settings";return`
    <nav class="bottom-tabbar" aria-label="Muse navigation">
      <button class="tabbar-btn ${t?"active":""}" data-nav-tab="account_chat">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <span>Chat</span>
      </button>
      <button class="tabbar-btn ${n?"active":""}" data-nav-tab="spaces">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>
        <span>Spaces</span>
      </button>
      <button class="tabbar-btn ${s?"active":""}" data-nav-tab="groups">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        ${e>0?`<span class="tabbar-badge">${e}</span>`:""}
        <span>Group chat</span>
      </button>
      <button class="tabbar-btn ${i?"active":""}" data-nav-tab="account_settings">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Account settings</span>
      </button>
    </nav>
  `}function ut(){if(!M)return"";const e=o?$?.accounts.find(i=>i.id===o):null,t=o?he.get(o):null,n=t?.threads??[],s=t?.newSideChatLabel?`+ ${t.newSideChatLabel.replace(/^\+\s*/,"")}`:"+ New chat";return`
    <div class="switcher-backdrop" id="threads-backdrop"></div>
    <div class="switcher-sheet" role="dialog" aria-modal="true" aria-label="Side chats & conversations">
      <div class="sheet-grabber-wrap" id="btn-close-threads">
        <div class="sheet-grabber"></div>
      </div>
      <div class="switcher-panel-head">
        <div class="switcher-panel-title">
          <span>Side chats · ${l(e?.alias||"Muse")}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="btn sm" id="btn-drawer-new-chat" data-new-side-label="${l(t?.newSideChatLabel||"")}">${l(s)}</button>
          <button class="icon-btn" id="btn-drawer-refresh-threads" style="width:30px;height:30px" title="Refresh side chat list" aria-label="Refresh side chats">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
      <div class="switcher-list">
        ${Ie&&n.length===0?'<div class="empty-state" style="padding:24px 12px">Opening and syncing the side chat list from the desktop…</div>':n.length===0?`<div class="empty-state" style="padding:20px 12px">
                  <div>No side chat entries found — tap ↻ at the top right to retry, or use the buttons below to open the main chat, Spaces, or Account settings</div>
                </div>`:n.map((i,r)=>`
                  <button class="thread-item ${i.active?"active":""}" data-select-thread-idx="${r}" data-thread-href="${l(i.href||"")}" data-thread-label="${l(i.title)}">
                    <div class="thread-ico">
                      ${i.isSideChat?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'}
                      ${i.unread?'<span class="unread-dot" style="top:-2px;right:-2px"></span>':""}
                    </div>
                    <div class="thread-meta">
                      <div class="thread-title">${l(i.title)}</div>
                      ${i.preview?`<div class="thread-sub">${l(i.preview)}</div>`:""}
                    </div>
                    ${i.active?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':""}
                  </button>
                `).join("")}
      </div>
      <div class="switcher-foot">
        <button class="sw-foot-btn" id="btn-drawer-go-main">💬 Main chat</button>
        <button class="sw-foot-btn" id="btn-drawer-go-spaces">🗂️ Spaces</button>
        <button class="sw-foot-btn" id="btn-drawer-go-acc-settings">⚙️ Account settings</button>
      </div>
    </div>
  `}function pt(){return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <div class="header-left">
          <div class="avatar sm" style="background:transparent"><img src="./icon-192.png" alt="Muse Switcher" /></div>
          <div>
            <div class="header-title">Phone Link · Pair computer</div>
            <div class="header-sub">Manage all Muse accounts on your computer from your phone</div>
          </div>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      <div class="card">
        <h2>Scan the QR code or paste a pairing link</h2>
        <p>On the desktop, open Muse Switcher and turn on “Phone Link” in the top bar, then scan the QR code with your phone camera to connect automatically — or paste a pairing link below:</p>
        <div class="field">
          <label for="pair-url-input">Full pairing link (tap “Copy pairing link” on the desktop)</label>
          <textarea id="pair-url-input" rows="3" autocapitalize="none" autocorrect="off" placeholder="Paste the full link copied from the desktop (must contain #pair=... or #relay=...&room=...&key=...)"></textarea>
        </div>
        <button id="btn-pair-submit" class="btn primary" style="width:100%">Connect to desktop</button>
      </div>
      <div class="card">
        <h2>Tips</h2>
        <p>• <strong>LAN / Tailscale direct connection</strong>: Phone and computer on the same Wi-Fi (or Tailscale) connect with zero setup.</p>
        <p>• <strong>Remote connection over 4G/5G</strong>: Set a free Cloudflare Worker relay address on the desktop — all chats are sent with AES-256-GCM end-to-end encryption.</p>
        <p style="margin-bottom:0">• <strong>Credential safety</strong>: For home-screen PWA compatibility the pairing key is kept in this browser's local storage (<code>localStorage</code>). On a shared device or after screen sharing, use "Reset pairing key" on the desktop to invalidate the old token immediately.</p>
      </div>
    </main>
  `}function D(){if(!L)return"";const e=Ae();return`
    <div class="switcher-backdrop" id="switcher-backdrop"></div>
    <div class="switcher-sheet" role="dialog" aria-modal="true" aria-label="Switch Muse account">
      <div class="sheet-grabber-wrap" id="btn-close-sheet">
        <div class="sheet-grabber"></div>
      </div>
      <div class="switcher-panel-head">
        <div class="switcher-panel-title">
          <span class="conn-dot ${ee()}"></span>
          <span>Switch Muse account (${e.length})</span>
        </div>
        <button class="icon-btn" id="btn-sw-refresh" style="width:30px;height:30px" title="Sync status & quota" aria-label="Sync status">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
        </button>
      </div>
      ${e.length>0?`<div class="avatar-rail">
              ${e.map(t=>`
                    <button class="avatar-rail-btn ${f==="account_chat"&&o===t.id?"active":""}" data-switch-account="${l(t.id)}">
                      <div class="sw-av-wrap">
                        <div class="avatar lg">${t.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t.alias))}</div>
                        <span class="sw-status-dot ${ue(t)}"></span>
                      </div>
                      <span class="avatar-rail-name">${l(t.alias)}</span>
                    </button>
                  `).join("")}
            </div>`:""}
      <div class="switcher-list">
        ${e.length===0?'<div class="empty-state" style="padding:20px 10px">No accounts yet — add one on the desktop first</div>':e.map(t=>{const n=f==="account_chat"&&o===t.id,s=$e(t),i=t.botState==="needs_auth"?'<span class="badge warn">Awaiting authorization</span>':t.botState==="working"?'<span class="badge working"><span class="pulse-dot"></span>Working</span>':"";return`
                    <button class="switcher-item ${n?"active":""}" data-switch-account="${l(t.id)}">
                      <div class="sw-meta">
                        <div class="sw-name-row">
                          <span class="sw-name">${t.pinned?"📌 ":""}${l(t.alias)}</span>
                          ${i}
                        </div>
                        <div class="sw-quota-mini">
                          <div class="quota-bar"><div class="quota-fill ${s.isExtra?"extra":s.pct>=98?"full":""}" style="width:${Math.min(100,Math.max(0,s.pct))}%"></div></div>
                          <span>${l(s.label)}</span>
                        </div>
                      </div>
                      ${n?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':""}
                    </button>
                  `}).join("")}
      </div>
      <div class="switcher-foot">
        <button class="sw-foot-btn" id="btn-sw-best">⚡ Most quota</button>
        <button class="sw-foot-btn ${f==="account_settings"?"active":""}" id="btn-sw-acc-settings">⚙️ Account settings</button>
        <button class="sw-foot-btn ${f==="relay_settings"?"active":""}" id="btn-sw-relay-conn">🔗 Relay connection</button>
      </div>
    </div>
  `}function Ve(){const e=Ae(),t=e.find(i=>i.id===o)||e[0]||null,n=e.some(i=>i.botState==="needs_auth"),s=e.length;return`
    <button class="composer-av-btn" data-open-switcher="1" aria-expanded="${L?"true":"false"}" aria-label="Switch Muse account">
      <div class="composer-av-circle">
        ${t?.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t?.alias||"M"))}
      </div>
      ${n?'<span class="composer-av-badge warn">!</span>':s>1?`<span class="composer-av-badge">${s}</span>`:""}
    </button>
  `}function ht(e){const t=e?$?.accounts.find(a=>a.id===e):null;if(!t)return`
      <header class="app-header">
        ${O()}
        <div class="header-main-row">
          <div class="header-left">
            <span class="conn-dot ${ee()}"></span>
            <div>
              <div class="header-title">Syncing accounts</div>
              <div class="header-sub">${l(I.error||"Connecting to the desktop…")}</div>
            </div>
          </div>
          <div class="header-actions">
            <button class="icon-btn" id="btn-refresh-snapshot" aria-label="Refresh">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>
      </header>
      <main class="main-scroll">
        <div class="empty-state">${$?"No Muse accounts added on the desktop yet":"Connecting to Muse Switcher on the desktop…"}</div>
      </main>
      ${P()}
      ${D()}
    `;const n=Ye(t);T=n.fp;const s=$?.quickPrompts??[],i=$e(t),c=!!he.get(t.id)?.threads?.some(a=>a.unread),u=n.isWorking?"Muse is replying…":I.error?I.error:i.label;return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <button class="icon-btn hamburger-btn" id="btn-open-threads" title="Side chats & conversations" aria-label="Side chat list">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="16" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          ${c?'<span class="unread-dot"></span>':""}
        </button>
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${t.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t.alias))}</div>
            <span class="sw-status-dot ${ue(t)}"></span>
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">${l(t.alias)}</span>
              <svg class="header-chevron ${L?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <div class="header-sub" id="chat-header-sub">${l(u)}</div>
          </div>
        </button>
        <div class="header-actions">
          <button class="btn sm" id="btn-handoff-chat" title="Continue with context on the account with the most quota">↪ Continue</button>
          <button class="icon-btn" id="btn-new-chat" title="New chat" aria-label="New chat">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <button class="icon-btn" id="btn-refresh-chat" title="Refresh messages" aria-label="Refresh messages">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <div id="approval-banner-slot">
      ${n.needsApproval?`<div class="approval-banner">
              <span>⚠️ This account has a tool authorization awaiting confirmation</span>
              <button class="btn sm primary" id="btn-approve-pending">Allow all</button>
            </div>`:""}
    </div>
    <div class="chat-messages" id="chat-messages-scroll">${n.html}</div>
    ${Y&&s.length?`<div class="quick-chips">
            ${s.map(a=>`<button class="chip" data-quick-prompt="${l(a.content)}">${l(a.label)}</button>`).join("")}
          </div>`:""}
    <div class="composer-bar">
      ${Ve()}
      <div class="composer-pill">
        ${s.length?`<button class="composer-inline-btn ${Y?"active":""}" id="btn-toggle-prompts" title="Shortcuts" aria-label="Shortcuts">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>
              </button>`:""}
        <textarea id="chat-input" class="composer-input" rows="1" enterkeyhint="send" placeholder="Message ${l(t.alias)}…"></textarea>
        <button id="btn-send-chat" class="send-btn" ${F?"disabled":""} aria-label="Send">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
        </button>
      </div>
    </div>
    ${P()}
    ${ut()}
    ${D()}
  `}function mt(e){ve=ct();const n=`<script>
(function(){
var __nonce = ${JSON.stringify(ve)};
document.addEventListener("click", function(ev) {
  var t = ev.target && ev.target.closest ? ev.target.closest('[data-muse-act-id], a, button, [role="button"], [role="tab"], [role="switch"], input[type="checkbox"]') : null;
  if (!t) return;
  var actId = t.getAttribute("data-muse-act-id") || "";
  var label = ((t.innerText || t.getAttribute("aria-label") || t.getAttribute("title") || "") + "").replace(/\\s+/g, " ").trim().slice(0, 80);
  if (actId || label) {
    ev.preventDefault();
    ev.stopPropagation();
    window.parent.postMessage({ type: "__muse_phone_space_act__", nonce: __nonce, actId: actId, label: label }, "*");
  }
}, true);
})();
<\/script>`,s=`<style>
  *, *::before, *::after { box-sizing: border-box !important; }
  html, body {
    margin: 0 !important;
    padding: 12px 14px 36px !important;
    width: 100% !important;
    max-width: 100vw !important;
    height: auto !important;
    min-height: 100% !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    -webkit-overflow-scrolling: touch !important;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  }
  .sr-only, .visually-hidden, [hidden] { display: none !important; }
  img, video, svg, canvas, table, pre { max-width: 100% !important; height: auto; }
  table { display: block; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  pre { overflow-x: auto; white-space: pre-wrap; word-break: break-word; }
  @media (max-width: 600px) {
    [style*="min-width"] { min-width: 0 !important; }
    [style*="grid-template-columns"] { grid-template-columns: minmax(0, 1fr) !important; }
  }
  a, button, [role="button"], [role="tab"], [data-muse-act-id] {
    cursor: pointer !important;
    -webkit-tap-highlight-color: rgba(0, 100, 224, 0.14);
  }
</style>`;if(e.spaceIsFullDoc&&e.spaceHtml){let b=qe(e.spaceHtml,!0);const w='<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=yes" />';return/<head[^>]*>/i.test(b)?b=b.replace(/<head([^>]*)>/i,`<head$1>${w}${s}`):b=`${w}${s}${b}`,/<\/body>/i.test(b)?b=b.replace(/<\/body>/i,`${n}</body>`):b+=n,b}const i=(e.spaceCss||"").replace(/<\/style/gi,"<\\/style"),r=qe(e.spaceHtml||"",!1),c=(e.spaceLinks??[]).filter(b=>/^https?:\/\//i.test(b)).slice(0,16).map(b=>`<link rel="stylesheet" href="${l(b)}" />`).join(`
`),u=/^https?:\/\//i.test(e.spaceBaseUrl||"")?e.spaceBaseUrl:/^https?:\/\//i.test(e.url||"")?e.url:"https://muse.ai/",a=e.spaceHtmlClass?` class="${l(e.spaceHtmlClass)}"`:"",d=e.spaceHtmlTheme?` data-theme="${l(e.spaceHtmlTheme)}"`:"",h=e.spaceHtmlStyle?` style="${l(e.spaceHtmlStyle)}"`:"",y=Ue(e.spaceBg),v=Ue(e.spaceColor),B=!y||y==="rgba(0, 0, 0, 0)"||y==="transparent"?"":`background:${y};`,A=v?`color:${v};`:"";return`<!doctype html>
<html${a}${d}${h}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=yes" />
<base href="${l(u)}" target="_blank" />
${c}
<style>${i}</style>
${s}
<style>
  html, body { ${B} ${A} }
  body > div, body > main, body > section {
    max-width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    position: static !important;
    transform: none !important;
  }
</style>
</head>
<body>
${r}
${n}
</body>
</html>`}function ft(){const e=o?$?.accounts.find(c=>c.id===o):null;if(Z!==!1&&o){const c=me.get(o),u=we(c?.snapshotDataUrl),a=!!u;return`
      <header class="app-header">
        ${O()}
        <div class="header-main-row">
          <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
            <div class="sw-av-wrap">
              <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
              ${e?`<span class="sw-status-dot ${ue(e)}"></span>`:""}
            </div>
            <div style="min-width:0;text-align:left">
              <div class="header-title-row">
                <span class="header-title">Spaces · ${l(e?.alias||"Muse")}</span>
                <svg class="header-chevron ${L?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
              <div class="header-sub">Muse mobile page sync · tap and swipe to control it directly</div>
            </div>
          </button>
          <div class="header-actions">
            <button class="icon-btn" id="btn-mirror-back" title="Back to previous page" aria-label="Back">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button class="icon-btn" id="btn-mirror-refresh" title="Refresh view" aria-label="Refresh view">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>
      </header>
      <div class="space-full-wrap" style="background:#f5f7fa;touch-action:none">
        ${a?`<div id="mobile-mirror-stage" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none">
                <img id="mobile-mirror-img" src="${l(u)}" alt="Muse Space" draggable="false" style="max-width:100%;max-height:100%;width:auto;height:auto;display:block;pointer-events:none;background:#fff" />
              </div>`:`<div class="empty-state" style="padding:36px 20px">
                <div style="font-size:14px;font-weight:600;margin-bottom:6px">Loading ${l(e?.alias||"Muse")} mobile Space…</div>
                <div style="font-size:12px;color:var(--text-muted)">The first open syncs this account’s Muse mobile page — about 2–3 seconds</div>
              </div>`}
        <div id="mobile-mirror-busy" class="space-mirror-progress" style="display:${oe?"block":"none"}">
          <div class="space-mirror-progress-bar"></div>
        </div>
      </div>
      ${P()}
      ${D()}
    `}if(S&&S.accountId===o){const c=S,u=c.tabs??[],a=c.items??[],d=c.actions??[],h=c.messages??[],y=(c.spaceHtml||"").trim(),v=/<(?:img|svg|table|canvas|h1|h2|h3|article|section|button)/i.test(y),E=typeof c.visibleTextLen=="number"?c.visibleTextLen:y.replace(/<[^>]+>/g,"").trim().length,B=y.length>=40&&(E>=10||v||!!c.spaceIsFullDoc),A=we(c.snapshotDataUrl),b=!!A,w=c.diag?`Source: ${c.diag.source||"main"} · Child frames: ${c.diag.childFrames??0}/${c.diag.iframeCount??0}`:"";return`
      <header class="app-header">
        ${O()}
        <div class="header-main-row">
          <div class="header-left">
            <button class="icon-btn" id="btn-back-spaces-list" aria-label="Back to Spaces list">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <div style="min-width:0">
              <div class="header-title">${l(c.title)}</div>
              <div class="header-sub">${l(e?.alias||"Muse")} · Space</div>
            </div>
          </div>
          <div class="header-actions">
            ${c.hasComposer||h.length>0?'<button class="btn sm primary" id="btn-space-open-chat">💬 Chat</button>':""}
            <button class="icon-btn" id="btn-refresh-space-detail" title="Refresh Space" aria-label="Refresh Space">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>
      </header>
      ${B?`<div class="space-full-wrap">
              <iframe id="space-live-iframe" class="space-full-iframe" sandbox="allow-scripts"></iframe>
              ${N||R?'<div class="space-mirror-busy"><span class="space-mirror-busy-pill">Syncing Space…</span></div>':""}
            </div>`:b?`<div class="space-full-wrap" style="overflow-y:auto;-webkit-overflow-scrolling:touch">
                <div class="space-snap-stage" id="space-mirror-stage" style="width:100%">
                  <img class="space-mirror-img" id="space-mirror-img" src="${l(A)}" alt="${l(c.title)}" draggable="false" />
                </div>
                ${N||R?'<div class="space-mirror-busy"><span class="space-mirror-busy-pill">Syncing Space…</span></div>':""}
              </div>`:`<main class="main-scroll">
                ${u.length>0?`<div class="sub-tabs">
                        ${u.map(k=>`<button class="sub-tab ${k.active?"active":""}" data-open-space-href="${l(k.href||"")}" data-open-space-label="${l(k.label)}">${l(k.label)}</button>`).join("")}
                      </div>`:""}
                ${d.length>0?`<div class="action-pills">
                        ${d.slice(0,6).map(k=>`<button class="chip" data-space-action="${l(k.label)}">${l(k.label)}</button>`).join("")}
                      </div>`:""}
                ${a.length>0?`<div class="spaces-list" style="margin-bottom:12px">
                        ${a.map(k=>`
                          <button class="space-card" data-open-space-href="${l(k.href||"")}" data-open-space-label="${l(k.title)}">
                            <div class="space-card-meta">
                              <div class="space-card-title">${l(k.title)}</div>
                              ${k.subtitle?`<div class="space-card-sub">${l(k.subtitle)}</div>`:""}
                            </div>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
                          </button>
                        `).join("")}
                      </div>`:""}
                <div class="card">
                  <h2>${l(c.title)}</h2>
                  <p style="margin-bottom:10px">This Space is still loading on the desktop. Tap below to sync again, or open it on the desktop first.</p>
                  ${w?`<p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">${l(w)}</p>`:""}
                  <div style="display:flex;gap:8px">
                    <button class="btn primary sm" id="btn-refresh-space-empty" style="flex:1">↻ Sync again</button>
                    <button class="btn sm" id="btn-spaces-focus-desktop" style="flex:1">🖥️ Show on desktop</button>
                  </div>
                </div>
              </main>`}
      ${P()}
      ${D()}
    `}const t=o?ke.get(o):null,n=o?he.get(o)?.spaces??[]:[],s=t?.items&&t.items.length>0?t.items.filter(c=>!c.isToggle&&c.title&&c.title.length>=2).slice(0,24).map((c,u)=>({id:c.href||`sp_item_${u}`,title:c.title,preview:c.subtitle||"",href:c.href||""})):[],i=(t?.spaces&&t.spaces.length>0?t.spaces:n.length>0?n:s)??[],r=t?.newSpaceLabel||"";return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
            ${e?`<span class="sw-status-dot ${ue(e)}"></span>`:""}
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">Spaces · ${l(e?.alias||"Muse")}</span>
              <svg class="header-chevron ${L?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <div class="header-sub">${i.length>0?`${i.length} spaces · tap to sync the page`:"Sync this account’s Muse Spaces"}</div>
          </div>
        </button>
        <div class="header-actions">
          ${r?`<button class="btn sm" id="btn-new-space" data-new-space-label="${l(r)}">+ New</button>`:""}
          <button class="icon-btn" id="btn-refresh-spaces" title="Refresh Spaces" aria-label="Refresh Spaces">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      ${R&&i.length===0?`<div class="skeleton-wrap">
              <div class="skel-bubble" style="width:100%;height:64px"></div>
              <div class="skel-bubble" style="width:100%;height:64px"></div>
              <div class="skel-bubble" style="width:100%;height:64px"></div>
            </div>`:i.length>0?`<div class="spaces-list">
                ${i.map(c=>`
                  <button class="space-card" data-open-space-href="${l(c.href||"")}" data-open-space-label="${l(c.title)}">
                    <div class="thread-ico">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>
                      ${c.unread?'<span class="unread-dot" style="top:-2px;right:-2px"></span>':""}
                    </div>
                    <div class="space-card-meta">
                      <div class="space-card-title">${l(c.title)}</div>
                      ${c.preview?`<div class="space-card-sub">${l(c.preview)}</div>`:""}
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                `).join("")}
              </div>`:`<div class="card">
                <h2>${l(e?.alias||"Current account")} · Spaces</h2>
                <p>No spaces found in the sidebar yet. Sync again, or view the live page currently open on the desktop.</p>
                <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
                  <button class="btn primary sm" id="btn-spaces-reload" style="flex:1">↻ Reload Spaces</button>
                  <button class="btn sm" id="btn-spaces-live-current" style="flex:1">🖥️ View live desktop page</button>
                </div>
                <div style="margin-top:8px">
                  <button class="btn sm" id="btn-spaces-focus-desktop" style="width:100%">Switch to this account on the desktop</button>
                </div>
              </div>`}
    </main>
    ${P()}
    ${D()}
  `}function gt(){const e=$?.groups??[];return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <div class="header-left">
          <div>
            <div class="header-title">Multi-account group chat</div>
            <div class="header-sub">Supports @member mentions and @Muse auto account selection</div>
          </div>
        </div>
        <div class="header-actions">
          <button class="icon-btn" id="btn-refresh-snapshot" aria-label="Refresh">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      ${e.length===0?'<div class="empty-state">No group chats created on the desktop yet — create one in “Group Chat Room” on the desktop</div>':`<div class="section-list">
              ${e.map(t=>`
                  <article class="group-card" data-open-group="${l(t.id)}">
                    <div class="acc-top">
                      <div class="avatar" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">G</div>
                      <div class="acc-meta">
                        <div class="acc-name-row">
                          <span class="acc-name">${l(t.name)}</span>
                          <span class="badge">${t.members.length} members</span>
                        </div>
                        <div class="acc-email">${l(t.lastPreview||`${t.messageCount} messages`)}</div>
                      </div>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </div>
                  </article>
                `).join("")}
            </div>`}
    </main>
    ${P()}
    ${D()}
  `}function vt(e){const t=le.get(e)||$?.groups.find(i=>i.id===e),n=Ke(t);de=n.fp;const s=t?.members??[];return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <div class="header-left">
          <button class="icon-btn" id="btn-back-groups" aria-label="Back to group chat list">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div style="min-width:0">
            <div class="header-title">${l(t?.name||"Group chat")}</div>
            <div class="header-sub">${s.length} members · ${l(t?.workflowMode||"parallel")}</div>
          </div>
        </div>
        <div class="header-actions">
          <button class="icon-btn" id="btn-refresh-group" aria-label="Refresh group chat">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <div class="chat-messages" id="chat-messages-scroll">${n.html}</div>
    <div class="quick-chips">
      <button class="chip" data-mention="@Muse ">@Muse auto-select</button>
      ${s.map(i=>`<button class="chip" data-mention="@${l(i.name)} ">@${l(i.name)}</button>`).join("")}
    </div>
    <div class="composer-bar">
      ${Ve()}
      <div class="composer-pill">
        <textarea id="group-input" class="composer-input" rows="1" enterkeyhint="send" placeholder="Message the group — @ a member or @Muse…"></textarea>
        <button id="btn-send-group" class="send-btn" ${F?"disabled":""} aria-label="Send">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
        </button>
      </div>
    </div>
    ${P()}
    ${D()}
  `}function bt(){const e=o?$?.accounts.find(u=>u.id===o):null,t=e?.quotaDetail,n=e?$e(e):null,s=Te.get(`${o||""}:settings`),i=s?.tabs??[],r=s?.items??[],c=s?.actions??[];return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
            ${e?`<span class="sw-status-dot ${ue(e)}"></span>`:""}
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">${l(e?.alias||"Muse")} · Account settings</span>
              <svg class="header-chevron ${L?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <div class="header-sub">${l(e?.email||"Single-account Muse web settings & quota sync")}</div>
          </div>
        </button>
        <div class="header-actions">
          <button class="icon-btn" id="btn-set-open-muse-settings" title="Re-sync Muse settings" aria-label="Sync settings">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      ${e?`<div class="card">
              <h2>${l(e.alias)} · Quota & quick controls</h2>
              ${e.email?`<div class="kv-row"><span>Linked email</span><span>${l(e.email)}</span></div>`:""}
              <div class="kv-row"><span>${l(t?.planLabel||"Base quota")}</span><span>${l(t?.planValue||n?.label||"-")}</span></div>
              ${t?.planSubtext?`<div class="kv-row"><span>Reset time</span><span>${l(t.planSubtext)}</span></div>`:""}
              ${t?.extraLabel?`<div class="kv-row"><span>${l(t.extraLabel)}</span><span>${l(t.extraValue||`${t.extraUsedPercent??0}%`)}</span></div>`:""}
              <div class="settings-quick-grid">
                <button class="settings-quick-btn" id="btn-set-refresh-quota">⚡ Sync quota</button>
                <button class="settings-quick-btn" id="btn-set-reload-web">🔄 Refresh page</button>
                <button class="settings-quick-btn" id="btn-set-focus-desktop">🖥️ Show on desktop</button>
                <button class="settings-quick-btn" id="btn-set-go-chat">💬 Back to chat</button>
              </div>
            </div>`:""}
      <div class="card">
        <h2>${l(e?.alias||"Current account")} · Muse web settings</h2>
        <p>${l(s?.url?s.url.replace(/^https?:\/\//,""):"Syncing this account's Muse web settings from the desktop…")}</p>
        ${i.length>0?`<div class="sub-tabs">
                ${i.map(u=>`<button class="sub-tab ${u.active?"active":""}" data-open-settings-href="${l(u.href||"")}" data-open-settings-label="${l(u.label)}">${l(u.label)}</button>`).join("")}
              </div>`:""}
        ${c.length>0?`<div class="action-pills">
                ${c.slice(0,6).map(u=>`<button class="chip" data-open-settings-label="${l(u.label)}">${l(u.label)}</button>`).join("")}
              </div>`:""}
        ${R&&!s?`<div class="skeleton-wrap">
                <div class="skel-bubble" style="width:100%;height:54px"></div>
                <div class="skel-bubble" style="width:100%;height:54px"></div>
              </div>`:r.length>0?`<div class="spaces-list">
                  ${r.slice(0,20).map(u=>`
                    <button class="space-card" data-open-settings-href="${l(u.href||"")}" data-open-settings-label="${l(u.title)}">
                      <div class="space-card-meta">
                        <div class="space-card-title">${l(u.title)}</div>
                        ${u.subtitle?`<div class="space-card-sub">${l(u.subtitle)}</div>`:""}
                      </div>
                      ${u.isToggle?`<span class="badge ${u.checked?"ok":""}">${u.checked?"On":"Off"}</span>`:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>'}
                    </button>
                  `).join("")}
                </div>`:s?.summaryText?`<div class="summary-pre">${l(s.summaryText)}</div>`:'<p style="margin-bottom:0">No web settings items found for this account yet — tap ↻ at the top right to retry, or tap “Show on desktop” above to view them directly.</p>'}
      </div>
    </main>
    ${P()}
    ${D()}
  `}function yt(){const e=p?.config;return`
    <header class="app-header">
      ${O()}
      <div class="header-main-row">
        <div class="header-left">
          <button class="icon-btn" id="btn-back-from-relay" aria-label="Back">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div>
            <div class="header-title">Muse Relay Link settings</div>
            <div class="header-sub">${l(I.hostOnline?"Desktop online":I.error||"Waiting to connect")}</div>
          </div>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      <div class="card">
        <h2>Phone Link connection status</h2>
        <div class="kv-row"><span>Connection method</span><span>${e?.mode==="relay"?"Public E2EE relay":"LAN / Tailscale direct connection"}</span></div>
        <div class="kv-row"><span>Target address</span><span>${l(e?.mode==="relay"?e.relayUrl:e?.hostUrl||"-")}</span></div>
        <div class="kv-row"><span>Host computer</span><span>${l($?.hostName||"-")} (${l($?.platform||"-")})</span></div>
        <div class="kv-row"><span>Desktop version</span><span>${$?.appVersion?`v${l($.appVersion)}`:"-"}</span></div>
        <div class="kv-row"><span>Round-trip latency</span><span>${I.latencyMs!=null?`${I.latencyMs} ms`:"-"}</span></div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button id="btn-copy-pair-url" class="btn" style="flex:1">Copy pairing link</button>
          <button id="btn-reconnect" class="btn primary" style="flex:1">Reconnect</button>
          <button id="btn-unpair" class="btn danger" style="flex:1">Unpair</button>
        </div>
      </div>
      <div class="card">
        <h2>About Muse Switcher</h2>
        <p style="margin-bottom:0">• <strong>iPhone Safari</strong>：Tap “Share” at the bottom → “Add to Home Screen” to open full-screen instantly and remember the pairing.<br/>• <strong>Open source</strong>：<a href="${Ge}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600">github.com/fallahibagaskara/muse-switcher</a></p>
      </div>
    </main>
    ${P()}
    ${D()}
  `}function Se(e){if(f!=="account_chat"||o!==e)return!1;const t=$?.accounts.find(u=>u.id===e),n=document.getElementById("chat-messages-scroll");if(!t||!n)return!1;const s=Ye(t);if(s.fp===T)return!0;const i=n.scrollHeight-n.scrollTop-n.clientHeight<120;T=s.fp,n.innerHTML=s.html,Xe(),i&&(n.scrollTop=n.scrollHeight);const r=document.getElementById("chat-header-sub");if(r){const u=$e(t);r.textContent=s.isWorking?"Muse is replying…":`${u.label}${I.latencyMs!=null?` · ${I.latencyMs}ms`:""}`}const c=document.getElementById("approval-banner-slot");return c&&(c.innerHTML=s.needsApproval?`<div class="approval-banner">
          <span>⚠️ This account has a tool authorization awaiting confirmation</span>
          <button class="btn sm primary" id="btn-approve-pending">Allow all</button>
        </div>`:"",document.getElementById("btn-approve-pending")?.addEventListener("click",()=>void Je())),!0}function wt(e){if(f!=="group_chat"||C!==e)return!1;const t=document.getElementById("chat-messages-scroll");if(!t)return!1;const n=le.get(e)||$?.groups.find(r=>r.id===e),s=Ke(n);if(s.fp===de)return!0;const i=t.scrollHeight-t.scrollTop-t.clientHeight<120;return de=s.fp,t.innerHTML=s.html,i&&(t.scrollTop=t.scrollHeight),!0}let Oe="";function m(e=!1){const t=document.getElementById("app");if(!t)return;const n=document.activeElement,s=n?.id||"",i=n&&(s==="chat-input"||s==="group-input"||s==="pair-url-input")?n.value:null;let r="";if(p?f==="group_chat"&&C?r=vt(C):f==="groups"?r=gt():f==="spaces"?(K(),r=ft()):f==="account_settings"?(K(),r=bt()):f==="relay_settings"?r=yt():(K(),r=ht(o)):r=pt(),r===Oe){if(e){const u=document.getElementById("chat-messages-scroll");u&&(u.scrollTop=u.scrollHeight)}return}if(Oe=r,t.innerHTML=r,i!==null&&s){const u=document.getElementById(s);u&&(u.value=i,u instanceof HTMLTextAreaElement&&W(u),u.focus())}const c=document.getElementById("chat-messages-scroll");c&&e&&(c.scrollTop=c.scrollHeight),St()}async function j(e=!0){if(p)try{const t=o,n=await p.rpc("relay.snapshot"),s=JSON.stringify({a:n.accounts.map(r=>[r.id,r.alias,r.authState,r.botState,r.quotaPercent,r.quotaText]),g:n.groups.map(r=>[r.id,r.messageCount])});$=n,K();const i=!t&&!!o;i||!L&&s!==z&&f!=="account_chat"?(z=s,m(i)):s!==z&&(z=s,o&&!Se(o)&&!L&&m(!1)),f==="account_chat"&&o&&(!U.has(o)||o!==t)&&_(o,!0)}catch(t){e||g(t instanceof Error?t.message:"Refresh failed")}}async function _(e,t=!0){if(p)try{const n=U.has(e),s=await p.rpc("relay.getChat",{accountId:e});if(U.set(e,s),f==="account_chat"&&o===e){if(!Se(e))m(!n);else if(!n){const i=document.getElementById("chat-messages-scroll");i&&(i.scrollTop=i.scrollHeight)}}}catch(n){t||g(n instanceof Error?n.message:"Failed to load chat")}}async function ge(e,t=!0){if(p)try{const n=le.has(e),s=await p.rpc("relay.getGroup",{groupId:e});le.set(e,s),f==="group_chat"&&C===e&&(wt(e)||m(!n))}catch(n){t||g(n instanceof Error?n.message:"Failed to load group chat")}}function kt(){xe&&window.clearInterval(xe);let e=0;xe=window.setInterval(()=>{!p||document.hidden||(e+=1,f==="account_chat"&&o?(_(o,!0),e%4===0&&j(!0)):f==="spaces"&&o&&Z!==!1&&!oe&&!ae?e%2===0&&H(o,"refresh",void 0,!0):f==="group_chat"&&C?ge(C,!0):j(!0))},2400)}async function Me(e){De(),p?.destroy(),p=new it(e,t=>{I=t;const n=document.getElementById("brand-status-text"),s=document.getElementById("btn-open-relay-settings");if(n&&s){const i=t.hostOnline?`${e.mode==="relay"?"E2EE":"LAN"}${t.latencyMs!=null?` · ${t.latencyMs}ms`:""}`:t.error?"Reconnecting…":"Connecting…";n.textContent=i;const r=s.querySelector(".conn-dot");r&&(r.className=`conn-dot ${ee()}`)}else{const i=document.querySelector(".conn-dot");i&&(i.className=`conn-dot ${ee()}`)}}),m(!1),await p.connect(),e.mode==="relay"?window.setTimeout(()=>void j(!0),450):await j(!1),kt()}function Be(e){if(o=e,lt(e),L=!1,M=!1,Y=!1,be(),f==="spaces"){m(!1),Z!==!1?H(e,"openSpaces"):pe(e,!1);return}if(f==="account_settings"){m(!1),ce(e,"settings",!1,{targetBucket:"settings"});return}f="account_chat",T="",m(!0),_(e,!1)}async function H(e,t,n,s=!1){if(!p||s&&(oe||ae))return;ne&&(window.clearTimeout(ne),ne=null);const i=++X,r=c=>{oe=c;const u=document.getElementById("mobile-mirror-busy");u&&(u.style.display=c?"block":"none")};ae=!0,s||r(!0);try{const c=me.get(e),u=t==="openSpaces"||t==="reload"?18e3:11e3,a=await p.rpc("relay.mobileMirror",{accountId:e,action:t,rx:n?.rx,ry:n?.ry,deltaY:n?.deltaY,lastHash:t==="refresh"?c?.frameHash:void 0},u);if(Z=!0,s&&i<X)return;if(a.unchanged&&c){me.set(e,{...c,title:a.title||c.title,url:a.url||c.url});return}const d=!!c?.snapshotDataUrl,h=a.snapshotDataUrl?a:{...a,snapshotDataUrl:c?.snapshotDataUrl,frameHash:a.frameHash||c?.frameHash};if(me.set(e,h),!s&&i===X&&r(!1),f==="spaces"&&o===e){const y=document.getElementById("mobile-mirror-img"),v=we(h.snapshotDataUrl);y&&d&&v?(y.style.transition="",y.style.transform="",y.src=v):m(!1)}(t==="tap"||t==="openSpaces"||t==="back")&&(ne=window.setTimeout(()=>{ne=null,f==="spaces"&&o===e&&!oe&&!ae&&H(e,"refresh",void 0,!0)},950))}catch(c){const u=c instanceof Error?c.message:String(c);/未知 Relay 指令|unknown/i.test(u)?(Z=!1,f==="spaces"&&o===e&&(i===X&&r(!1),m(!1),pe(e,!1))):!s&&i===X&&g(u||"Space sync timed out — please try again")}finally{i===X&&(ae=!1,s||r(!1))}}async function je(e,t=!0){if(p){Ie=!0,M&&m(!1);try{const n=await p.rpc("relay.listThreads",{accountId:e},18e3);he.set(e,n),Array.isArray(n.spaces)&&n.spaces.length>0&&ke.set(e,{accountId:e,title:"Spaces",url:n.url,spaces:n.spaces,navTabs:n.navTabs,newSpaceLabel:n.newSpaceLabel})}catch(n){t||g(n instanceof Error?n.message:"Failed to sync side chat list")}finally{Ie=!1,(M||f==="account_chat")&&m(!1)}}}async function pe(e,t=!0){if(p){R=!0,f==="spaces"&&m(!1);try{const n=await p.rpc("relay.listSpaces",{accountId:e},2e4);ke.set(e,n)}catch(n){t||g(n instanceof Error?n.message:"Failed to sync the Spaces list")}finally{R=!1,f==="spaces"&&m(!1)}}}async function se(e,t){if(!p||!o)return;const n=o,s=++ie;Q+=1,N=!1,R=!0,re="native",g(t?`Opening “${t}”…`:"Syncing the current Space…",1600),S&&m(!1);try{const i=await p.rpc("relay.openSpace",{accountId:n,href:e||void 0,label:t||void 0,wantSnapshot:!1},3e4);if(s!==ie||o!==n||f!=="spaces")return;S=i,i.messages&&i.messages.length>0&&U.set(n,{accountId:n,title:i.title,url:i.url,isGenerating:!!i.isGenerating,hasPendingApproval:!1,messages:i.messages})}catch(i){s===ie&&g(i instanceof Error?i.message:"Failed to open Space")}finally{s===ie&&(R=!1,m(!1))}}async function G(e,t){if(!p||!o||!S||N)return;const n=o,s=++Q,i=S.title,r=S.cropRect||void 0;N=!0,m(!1);try{const c=await p.rpc("relay.interactSpace",{accountId:n,action:e,title:i,cropRect:r,rx:t?.rx,ry:t?.ry,deltaY:t?.deltaY,actId:t?.actId,label:t?.label,wantSnapshot:t?.wantSnapshot??(re==="snapshot"||e==="snapshot")},26e3);if(s!==Q||o!==n||f!=="spaces")return;S=c,c.messages&&c.messages.length>0&&U.set(n,{accountId:n,title:c.title,url:c.url,isGenerating:!!c.isGenerating,hasPendingApproval:!1,messages:c.messages})}catch(c){s===Q&&g(c instanceof Error?c.message:"Failed to sync the page action")}finally{s===Q&&(N=!1,m(!1))}}async function Le(e,t){if(!p||!o)return;const n=o;M=!1,f="account_chat",g(`Switching to “${t||"Chat"}”…`,1400),m(!1);try{const s=await p.rpc("relay.selectThread",{accountId:n,href:e||void 0,label:t||void 0},22e3);U.set(n,s),T="",o===n&&f==="account_chat"&&m(!0)}catch(s){g(s instanceof Error?s.message:"Failed to switch side chat")}}async function ce(e,t,n=!0,s){if(p){R=!0,(f==="spaces"||f==="account_settings")&&m(!1);try{const i=await p.rpc("relay.navigateSection",{accountId:e,section:t,url:s?.url,clickLabel:s?.clickLabel},22e3),r=s?.targetBucket??(t==="settings"||f==="account_settings"?"settings":"spaces");Te.set(`${e}:${r}`,i)}catch(i){n||g(i instanceof Error?i.message:"Failed to load page")}finally{R=!1,m(!1)}}}function q(e){if(L=!1,M=!1,Y=!1,e==="groups"){f="groups",C=null,m(!1),j(!0);return}if(e==="spaces"){K(),be(),f="spaces",m(!1),o&&(Z!==!1?H(o,"openSpaces"):pe(o,!1));return}if(e==="account_settings"){K(),f="account_settings",m(!1),o&&ce(o,"settings",!1,{targetBucket:"settings"});return}if(e==="relay_settings"){f="relay_settings",m(!1);return}if(K(),f="account_chat",T="",m(!0),o){const t=o;p?.rpc("relay.navigateSection",{accountId:t,section:"chat"}).catch(()=>{}),_(t,!0)}}async function Je(){if(!(!o||!p))try{await p.rpc("relay.approvePending",{accountId:o}),g("Approval sent"),window.setTimeout(()=>o&&void _(o,!0),900)}catch(e){g(e instanceof Error?e.message:"Authorization failed")}}async function $t(){if(!o||!p)return;const e=o,t=document.getElementById("btn-load-earlier");t&&(t.disabled=!0,t.textContent="Loading earlier history…");try{const n=await p.rpc("relay.loadEarlierChat",{accountId:e},2e4);U.set(e,n),f==="account_chat"&&o===e&&(T="",Se(e))}catch(n){g(n instanceof Error?n.message:"Failed to load earlier history"),t&&(t.disabled=!1,t.textContent="↑ Load earlier history")}}function Xe(){document.getElementById("btn-load-earlier")?.addEventListener("click",()=>void $t()),document.getElementById("btn-sync-history-empty")?.addEventListener("click",()=>{o&&(g("Syncing this account’s history…",1600),T="",_(o,!1))})}function St(){Xe(),document.getElementById("btn-pair-submit")?.addEventListener("click",()=>{const a=document.getElementById("pair-url-input")?.value||"",d=Pe(a,window.location.origin);if(!d){/^wss?:\/\//i.test(a.trim())||a.includes(".workers.dev")?g("This is a bare relay address — go back to the desktop and tap “Copy public pairing link” (includes room ID and key), then paste it here",4e3):g("Pairing link not recognized — tap “Copy pairing link” on the desktop and paste the full link",3200);return}We(d),Me(d),g("Paired — connecting to the desktop…")}),document.querySelectorAll("[data-open-switcher]").forEach(a=>{a.addEventListener("click",()=>{M=!1,L=!L,m(!1)})}),document.getElementById("btn-open-threads")?.addEventListener("click",()=>{L=!1,M=!M,m(!1),M&&o&&je(o,!1)}),document.getElementById("threads-backdrop")?.addEventListener("click",()=>{M=!1,m(!1)}),document.getElementById("btn-close-threads")?.addEventListener("click",()=>{M=!1,m(!1)}),document.getElementById("btn-drawer-refresh-threads")?.addEventListener("click",()=>{o&&je(o,!1)}),document.getElementById("btn-open-relay-settings")?.addEventListener("click",()=>{q("relay_settings")}),document.getElementById("btn-back-from-relay")?.addEventListener("click",()=>{q("account_chat")}),document.getElementById("btn-drawer-new-chat")?.addEventListener("click",async a=>{if(!o||!p)return;const d=a.currentTarget?.dataset.newSideLabel||"";M=!1;try{d?(await Le("",d),g("New side chat started")):(await p.rpc("relay.newChat",{accountId:o}),U.delete(o),fe.delete(o),T="",g("New chat started"),m(!0),window.setTimeout(()=>o&&void _(o,!0),1200))}catch(h){g(h instanceof Error?h.message:"Failed to start a new chat")}}),document.querySelectorAll("[data-select-thread-idx]").forEach(a=>{a.addEventListener("click",()=>{Le(a.dataset.threadHref||"",a.dataset.threadLabel||"")})}),document.querySelectorAll("[data-open-muse-nav-label]").forEach(a=>{a.addEventListener("click",async()=>{if(!o)return;const d=a.dataset.openMuseNavHref||"",h=a.dataset.openMuseNavLabel||"";M=!1,/spaces|空间/i.test(d+" "+h)?q("spaces"):/settings|设置/i.test(d+" "+h)?q("account_settings"):(f="spaces",m(!1),await ce(o,"openItem",!1,{url:d,clickLabel:h,targetBucket:"spaces"}))})}),document.getElementById("btn-drawer-go-main")?.addEventListener("click",()=>{Le("https://muse.ai/","Main chat")}),document.getElementById("btn-drawer-go-spaces")?.addEventListener("click",()=>q("spaces")),document.getElementById("btn-drawer-go-acc-settings")?.addEventListener("click",()=>q("account_settings")),document.querySelectorAll("[data-nav-tab]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.navTab;d&&q(d)})}),document.getElementById("btn-refresh-spaces")?.addEventListener("click",()=>{o&&pe(o,!1)}),document.getElementById("btn-spaces-reload")?.addEventListener("click",()=>{o&&pe(o,!1)}),document.getElementById("btn-spaces-live-current")?.addEventListener("click",()=>{se("","")}),document.getElementById("btn-new-space")?.addEventListener("click",a=>{const d=a.currentTarget?.dataset.newSpaceLabel||"New space";se("",d)}),document.getElementById("btn-back-spaces-list")?.addEventListener("click",()=>{be(),m(!1)}),document.getElementById("btn-refresh-space-detail")?.addEventListener("click",()=>{S&&G("refresh")}),document.getElementById("btn-refresh-space-empty")?.addEventListener("click",()=>{S&&se(S.url||"",S.title||"")}),document.getElementById("btn-toggle-space-view")?.addEventListener("click",()=>{S&&(re==="snapshot"?(re="native",m(!1)):(re="snapshot",S.snapshotDataUrl?m(!1):G("snapshot",{wantSnapshot:!0})))}),document.getElementById("btn-mirror-back")?.addEventListener("click",()=>{o&&H(o,"back")}),document.getElementById("btn-mirror-refresh")?.addEventListener("click",()=>{o&&H(o,"reload")});const e=document.getElementById("mobile-mirror-stage");if(e){let a=0,d=0,h=!1,y=0;const v=(b,w)=>{const x=(document.getElementById("mobile-mirror-img")||e).getBoundingClientRect();return x.width<20||x.height<20?null:{rx:Math.max(0,Math.min(1,(b-x.left)/x.width)),ry:Math.max(0,Math.min(1,(w-x.top)/x.height)),rect:x}},E=(b,w)=>{const k=e.getBoundingClientRect(),x=document.createElement("span");x.className="space-tap-dot",x.style.left=`${b-k.left}px`,x.style.top=`${w-k.top}px`,e.appendChild(x),window.setTimeout(()=>x.remove(),420)};e.addEventListener("touchstart",b=>{if(b.touches.length!==1)return;h=!0,a=b.touches[0].clientX,d=b.touches[0].clientY;const w=document.getElementById("mobile-mirror-img");w&&(w.style.transition="none")},{passive:!0}),e.addEventListener("touchmove",b=>{if(!h||b.touches.length!==1)return;b.preventDefault();const w=b.touches[0].clientY-d,k=b.touches[0].clientX-a;if(Math.abs(w)>8&&Math.abs(w)>=Math.abs(k)){const x=document.getElementById("mobile-mirror-img");if(x){const J=Math.max(-68,Math.min(68,Math.round(w*.35)));x.style.transform=`translateY(${J}px)`}}},{passive:!1}),e.addEventListener("touchend",b=>{if(!h||!o)return;h=!1,y=Date.now();const w=document.getElementById("mobile-mirror-img"),k=b.changedTouches[0];if(!k){w&&(w.style.transition="transform 160ms ease",w.style.transform="");return}const x=k.clientX-a,J=k.clientY-d,te=v(k.clientX,k.clientY);if(!te){w&&(w.style.transition="transform 160ms ease",w.style.transform="");return}if(Math.abs(J)>=20&&Math.abs(J)>=Math.abs(x)){const Qe=Math.round(-J*1.8);w&&(w.style.transition="transform 180ms ease",w.style.transform=""),H(o,"scroll",{rx:te.rx,ry:te.ry,deltaY:Qe})}else w&&(w.style.transition="transform 120ms ease",w.style.transform=""),Math.hypot(x,J)<18&&(E(k.clientX,k.clientY),H(o,"tap",{rx:te.rx,ry:te.ry}))}),e.addEventListener("click",b=>{if(Date.now()-y<500||!o)return;const w=v(b.clientX,b.clientY);w&&(E(b.clientX,b.clientY),H(o,"tap",{rx:w.rx,ry:w.ry}))});let B=null,A=0;e.addEventListener("wheel",b=>{if(b.preventDefault(),!o)return;A+=b.deltaY;const w=v(b.clientX,b.clientY)||{rx:.5,ry:.5};B&&window.clearTimeout(B),B=window.setTimeout(()=>{const k=Math.round(A);A=0,o&&Math.abs(k)>=10&&H(o,"scroll",{rx:w.rx,ry:w.ry,deltaY:k})},120)},{passive:!1})}const t=document.getElementById("space-live-iframe");t&&S&&S.spaceHtml&&(t.srcdoc=mt(S)),document.getElementById("btn-space-snap-refresh")?.addEventListener("click",()=>{G("snapshot",{wantSnapshot:!0})}),document.getElementById("btn-space-scroll-up")?.addEventListener("click",()=>{G("scroll",{deltaY:-440,wantSnapshot:!0})}),document.getElementById("btn-space-scroll-down")?.addEventListener("click",()=>{G("scroll",{deltaY:440,wantSnapshot:!0})}),document.getElementById("space-mirror-stage")?.addEventListener("click",a=>{if(N)return;const d=a.currentTarget,h=document.getElementById("space-mirror-img");if(!d||!h)return;const y=h.getBoundingClientRect();if(y.width<20||y.height<20)return;const v=Math.max(0,Math.min(1,(a.clientX-y.left)/y.width)),E=Math.max(0,Math.min(1,(a.clientY-y.top)/y.height)),B=document.createElement("span");B.className="space-tap-dot",B.style.left=`${v*100}%`,B.style.top=`${E*100}%`,d.appendChild(B),window.setTimeout(()=>B.remove(),480),G("tap",{rx:v,ry:E,wantSnapshot:!0})}),document.getElementById("btn-space-open-chat")?.addEventListener("click",()=>{f="account_chat",T="",m(!0),o&&_(o,!0)}),document.getElementById("btn-spaces-focus-desktop")?.addEventListener("click",async()=>{if(!(!o||!p))try{await p.rpc("relay.navigateSection",{accountId:o,section:"focusDesktop"}),g("Switched to this account on the desktop")}catch(a){g(a instanceof Error?a.message:"Failed to switch to this account on the desktop")}}),document.querySelectorAll("[data-open-space-label]").forEach(a=>{a.addEventListener("click",()=>{se(a.dataset.openSpaceHref||"",a.dataset.openSpaceLabel||"")})}),document.querySelectorAll("[data-space-action]").forEach(a=>{a.addEventListener("click",()=>{se("",a.dataset.spaceAction||"")})}),document.getElementById("btn-set-refresh-quota")?.addEventListener("click",async()=>{g("Syncing all account quotas…",1400);try{await p?.rpc("relay.refreshQuota",{})}catch{}z="",await j(!1),m(!1)}),document.getElementById("btn-set-reload-web")?.addEventListener("click",async()=>{if(!(!o||!p)){g("Refreshing this account’s Muse web page…",1500);try{await p.rpc("relay.navigateSection",{accountId:o,section:"reload"}),g("Page refreshed")}catch(a){g(a instanceof Error?a.message:"Failed to refresh the page")}}}),document.getElementById("btn-set-open-muse-settings")?.addEventListener("click",()=>{o&&(g("Syncing this account's Muse web settings…",1500),ce(o,"settings",!1,{targetBucket:"settings"}))}),document.getElementById("btn-set-focus-desktop")?.addEventListener("click",async()=>{if(!(!o||!p))try{await p.rpc("relay.navigateSection",{accountId:o,section:"focusDesktop"}),g("Switched to this account on the desktop")}catch(a){g(a instanceof Error?a.message:"Failed to switch to this account on the desktop")}}),document.getElementById("btn-set-go-chat")?.addEventListener("click",()=>q("account_chat")),document.querySelectorAll("[data-open-settings-label]").forEach(a=>{a.addEventListener("click",async()=>{if(!o)return;const d=a.dataset.openSettingsHref||"",h=a.dataset.openSettingsLabel||"";g(`Syncing “${h}”…`,1400),await ce(o,"openItem",!1,{url:d,clickLabel:h,targetBucket:"settings"})})}),document.getElementById("switcher-backdrop")?.addEventListener("click",()=>{L=!1,m(!1)}),document.getElementById("btn-close-sheet")?.addEventListener("click",()=>{L=!1,m(!1)}),document.querySelectorAll("[data-switch-account]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.switchAccount;d&&Be(d)})}),document.getElementById("btn-sw-refresh")?.addEventListener("click",async()=>{g("Syncing all account statuses…",1200);try{await p?.rpc("relay.refreshQuota",{})}catch{}z="",await j(!1),m(!1)}),document.getElementById("btn-sw-best")?.addEventListener("click",async()=>{if(p){L=!1,m(!1);try{const a=await p.rpc("relay.switchBest",{handoff:!1});a?.accountId&&(g(`Switched to the account with the most quota: ${a.alias||""}`),Be(a.accountId))}catch(a){g(a instanceof Error?a.message:"Switch failed"),m(!1)}}}),document.getElementById("btn-sw-acc-settings")?.addEventListener("click",()=>q("account_settings")),document.getElementById("btn-sw-relay-conn")?.addEventListener("click",()=>q("relay_settings")),document.getElementById("btn-refresh-snapshot")?.addEventListener("click",async()=>{g("Syncing desktop status…",1200),z="",await j(!1),m(!1)}),document.querySelectorAll("[data-open-group]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.openGroup;d&&(C=d,f="group_chat",de="",m(!0),ge(d,!1))})}),document.getElementById("btn-back-groups")?.addEventListener("click",()=>{C=null,f="groups",m(!1),j(!0)}),document.getElementById("btn-refresh-chat")?.addEventListener("click",()=>{o&&(T="",_(o,!1))}),document.getElementById("btn-refresh-group")?.addEventListener("click",()=>{C&&(de="",ge(C,!1))}),document.getElementById("btn-new-chat")?.addEventListener("click",async()=>{if(!(!o||!p))try{await p.rpc("relay.newChat",{accountId:o}),U.delete(o),fe.delete(o),T="",g("New chat started"),m(!0),window.setTimeout(()=>o&&void _(o,!0),1200)}catch(a){g(a instanceof Error?a.message:"Failed to start a new chat")}}),document.getElementById("btn-handoff-chat")?.addEventListener("click",async()=>{if(!(!o||!p)){g("Extracting context and switching to the account with the most quota…");try{const a=await p.rpc("relay.switchBest",{currentAccountId:o,handoff:!0});a?.accountId&&(g(`Continued on ${a.alias||"the account with the most quota"}`),Be(a.accountId))}catch(a){g(a instanceof Error?a.message:"Failed to continue on another account")}}}),document.getElementById("btn-approve-pending")?.addEventListener("click",()=>void Je()),document.getElementById("btn-toggle-prompts")?.addEventListener("click",()=>{Y=!Y,m(!1)}),document.querySelectorAll("[data-quick-prompt]").forEach(a=>{a.addEventListener("click",()=>{const d=document.getElementById("chat-input");if(!d)return;d.value=a.dataset.quickPrompt||"",W(d),Y=!1,m(!1);const h=document.getElementById("chat-input");h&&(h.value=a.dataset.quickPrompt||"",W(h),h.focus())})}),document.querySelectorAll("[data-mention]").forEach(a=>{a.addEventListener("click",()=>{const d=document.getElementById("group-input");if(!d)return;const h=a.dataset.mention||"";d.value=d.value?`${d.value.trimEnd()} ${h}`:h,W(d),d.focus()})});const n=document.getElementById("chat-input");n?.addEventListener("input",()=>W(n));const s=document.getElementById("group-input");s?.addEventListener("input",()=>W(s));const i=document.getElementById("app"),r=a=>{i?.classList.toggle("kb-open",a)};n?.addEventListener("focus",()=>r(!0)),n?.addEventListener("blur",()=>window.setTimeout(()=>r(!1),120)),s?.addEventListener("focus",()=>r(!0)),s?.addEventListener("blur",()=>window.setTimeout(()=>r(!1),120));const c=async()=>{const a=document.getElementById("chat-input");if(!a||!o||!p||F)return;const d=a.value.trim();if(!d)return;const h=o;F=!0,a.value="",W(a),fe.set(h,{text:d,atMs:Date.now()}),Se(h);const y=document.getElementById("btn-send-chat");y&&(y.disabled=!0);try{await p.rpc("relay.sendChat",{accountId:h,text:d},35e3),window.setTimeout(()=>o===h&&void _(h,!0),900)}catch(v){g(v instanceof Error?v.message:"Send failed")}finally{F=!1;const v=document.getElementById("btn-send-chat");v&&(v.disabled=!1)}};document.getElementById("btn-send-chat")?.addEventListener("click",()=>void c()),n?.addEventListener("keydown",a=>{a.key==="Enter"&&!a.shiftKey&&!a.isComposing&&(a.preventDefault(),c())});const u=async()=>{const a=document.getElementById("group-input");if(!a||!C||!p||F)return;const d=a.value.trim();if(!d)return;const h=C;F=!0,a.value="",W(a);const y=document.getElementById("btn-send-group");y&&(y.disabled=!0);try{await p.rpc("relay.sendGroup",{groupId:h,text:d},35e3),await ge(h,!0)}catch(v){g(v instanceof Error?v.message:"Failed to send group message")}finally{F=!1;const v=document.getElementById("btn-send-group");v&&(v.disabled=!1)}};document.getElementById("btn-send-group")?.addEventListener("click",()=>void u()),s?.addEventListener("keydown",a=>{a.key==="Enter"&&!a.shiftKey&&!a.isComposing&&(a.preventDefault(),u())}),document.getElementById("btn-copy-pair-url")?.addEventListener("click",async()=>{if(!p)return;const a=nt(p.config);try{await navigator.clipboard.writeText(a),g("Pairing link copied — open it directly in Safari")}catch{g("Copy the link from the browser address bar instead",2800)}}),document.getElementById("btn-reconnect")?.addEventListener("click",()=>{p&&(Me(p.config),g("Reconnecting…"))}),document.getElementById("btn-unpair")?.addEventListener("click",()=>{p?.destroy(),p=null,$=null,U.clear(),he.clear(),ke.clear(),be(),Te.clear(),le.clear(),o=null,C=null,L=!1,M=!1,st(),g("Unpaired"),m(!1)})}window.addEventListener("message",e=>{const t=document.getElementById("space-live-iframe");if(!t||!t.contentWindow||e.source!==t.contentWindow)return;const n=e.data;!n||n.type!=="__muse_phone_space_act__"||!ve||n.nonce!==ve||f!=="spaces"||!S||N||G("clickAct",{actId:typeof n.actId=="string"?n.actId:"",label:typeof n.label=="string"?n.label:"",wantSnapshot:!1})});if("serviceWorker"in navigator&&window.location.protocol!=="file:"){let e=!1;navigator.serviceWorker.addEventListener("controllerchange",()=>{e||(e=!0,window.location.reload())}),window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(t=>{t.update().catch(()=>{}),document.addEventListener("visibilitychange",()=>{document.hidden||t.update().catch(()=>{})})}).catch(()=>{})})}const Et=at(),Ne=Et||et();Ne?Me(Ne):m(!1);
