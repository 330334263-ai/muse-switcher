(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))n(o);new MutationObserver(o=>{for(const r of o)if(r.type==="childList")for(const c of r.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&n(c)}).observe(document,{childList:!0,subtree:!0});function s(o){const r={};return o.integrity&&(r.integrity=o.integrity),o.referrerPolicy&&(r.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?r.credentials="include":o.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(o){if(o.ep)return;o.ep=!0;const r=s(o);fetch(o.href,r)}})();const xe="muse_mobile_relay_conn_v1";function ze(e){const t=e.length%4===0?"":"=".repeat(4-e.length%4),s=(e+t).replace(/-/g,"+").replace(/_/g,"/"),n=atob(s),o=new Uint8Array(n.length);for(let r=0;r<n.length;r++)o[r]=n.charCodeAt(r);return o}function Me(e){let t="";for(let s=0;s<e.length;s++)t+=String.fromCharCode(e[s]);return btoa(t)}function Ie(e){const t=atob(e),s=new Uint8Array(t.length);for(let n=0;n<t.length;n++)s[n]=t.charCodeAt(n);return s}function Re(e,t){const s=(e||"").trim();if(!s)return null;let n="",o=t||"";if(s.includes("#")){const y=s.indexOf("#"),b=s.slice(0,y);if(n=s.slice(y+1),/^https?:\/\//i.test(b))try{o=new URL(b).origin}catch{}}else if(s.includes("?")){const y=s.indexOf("?"),b=s.slice(0,y);if(n=s.slice(y+1),/^https?:\/\//i.test(b))try{o=new URL(b).origin}catch{}}else if(s.includes("="))n=s;else return null;const r=new URLSearchParams(n),c=(r.get("relay")||"").trim(),u=(r.get("room")||"").trim(),a=(r.get("key")||"").trim();if(c&&u&&a)return{mode:"relay",relayUrl:c.replace(/\/+$/,""),roomId:u,e2eeKey:a};const d=(r.get("pair")||r.get("token")||"").trim(),p=(r.get("host")||o||"").trim().replace(/\/+$/,"");return d&&p&&/^https?:\/\//i.test(p)?{mode:"lan",hostUrl:p,token:d}:null}function Ke(){try{const e=localStorage.getItem(xe);if(!e)return null;const t=JSON.parse(e);if(t&&t.mode==="lan"&&t.hostUrl&&t.token||t&&t.mode==="relay"&&t.relayUrl&&t.roomId&&t.e2eeKey)return t}catch{}return null}function Ue(e){return e.mode==="relay"?`#relay=${encodeURIComponent(e.relayUrl)}&room=${encodeURIComponent(e.roomId)}&key=${encodeURIComponent(e.e2eeKey)}`:typeof window<"u"&&window.location.origin===e.hostUrl?`#pair=${encodeURIComponent(e.token)}`:`#host=${encodeURIComponent(e.hostUrl)}&pair=${encodeURIComponent(e.token)}`}function Ve(e){return`${typeof window<"u"?`${window.location.origin}${window.location.pathname}`:"https://fallahibagaskara.github.io/muse-switcher/mobile/"}${Ue(e)}`}function He(e){try{const t=Ue(e);window.location.hash!==t&&window.history.replaceState(null,"",`${window.location.pathname}${window.location.search}${t}`)}catch{}}function qe(e){try{localStorage.setItem(xe,JSON.stringify(e))}catch{}He(e)}function Je(){try{localStorage.removeItem(xe)}catch{}try{window.history.replaceState(null,"",window.location.pathname+window.location.search)}catch{}}function Xe(){const e=window.location.hash||"";if(!e||e.length<4)return null;const t=Re(window.location.href,window.location.origin);return t&&qe(t),t}class Qe{constructor(t,s){this.ws=null,this.cryptoKey=null,this.pending=new Map,this.reconnectTimer=null,this.pingTimer=null,this.lastRxAt=0,this.onWakeBound=null,this.destroyed=!1,this.status={connected:!1,hostOnline:!1,latencyMs:null,error:null},this.cfg=t,this.onStatusChange=s}get config(){return this.cfg}emitStatus(t){this.status={...this.status,...t},this.onStatusChange(this.status)}async connect(){if(this.cfg.mode==="lan"){this.emitStatus({connected:!0,hostOnline:!0,error:null});return}if(!this.cryptoKey){const t=ze(this.cfg.e2eeKey);if(t.length!==32){this.emitStatus({connected:!1,hostOnline:!1,error:"Invalid pairing key format (must be 32 bytes)"});return}const s=t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength);this.cryptoKey=await crypto.subtle.importKey("raw",s,"AES-GCM",!1,["encrypt","decrypt"])}this.attachWakeListeners(),this.openWebSocket()}attachWakeListeners(){this.onWakeBound||typeof window>"u"||(this.onWakeBound=()=>{if(this.destroyed||this.cfg.mode!=="relay"||typeof document<"u"&&document.visibilityState==="hidden")return;const t=this.lastRxAt>0&&Date.now()-this.lastRxAt>2e4;if(!this.ws||this.ws.readyState!==WebSocket.OPEN||t)this.forceReconnect();else try{this.ws.send(JSON.stringify({type:"ping",ts:Date.now()}))}catch{this.forceReconnect()}},window.addEventListener("online",this.onWakeBound),window.addEventListener("focus",this.onWakeBound),typeof document<"u"&&document.addEventListener("visibilitychange",this.onWakeBound))}forceReconnect(){if(this.destroyed||this.cfg.mode!=="relay")return;this.reconnectTimer&&(window.clearTimeout(this.reconnectTimer),this.reconnectTimer=null),this.pingTimer&&(window.clearInterval(this.pingTimer),this.pingTimer=null);const t=this.ws;if(this.ws=null,t){t.onclose=null,t.onerror=null,t.onmessage=null;try{t.close()}catch{}}this.openWebSocket()}openWebSocket(){if(this.destroyed||this.cfg.mode!=="relay"||this.ws&&(this.ws.readyState===WebSocket.OPEN||this.ws.readyState===WebSocket.CONNECTING))return;const s=`${this.cfg.relayUrl.replace(/^http:\/\//i,"ws://").replace(/^https:\/\//i,"wss://")}/ws?room=${encodeURIComponent(this.cfg.roomId)}&role=client`;try{const n=new WebSocket(s);this.ws=n,this.lastRxAt=Date.now(),n.onopen=()=>{this.ws===n&&(this.lastRxAt=Date.now(),this.emitStatus({connected:!0,error:null}),this.pingTimer&&window.clearInterval(this.pingTimer),this.pingTimer=window.setInterval(()=>{if(!(this.ws!==n||n.readyState!==WebSocket.OPEN)){if(Date.now()-this.lastRxAt>34e3){this.forceReconnect();return}try{n.send(JSON.stringify({type:"ping",ts:Date.now()}))}catch{this.forceReconnect()}}},15e3))},n.onmessage=o=>{this.ws===n&&(this.lastRxAt=Date.now(),this.handleWsMessage(String(o.data||"")))},n.onerror=()=>{this.ws===n&&this.emitStatus({error:"Relay connection error — retrying…"})},n.onclose=()=>{this.ws===n&&(this.ws=null,this.emitStatus({connected:!1,hostOnline:!1}),this.pingTimer&&(window.clearInterval(this.pingTimer),this.pingTimer=null),this.destroyed||(this.reconnectTimer&&window.clearTimeout(this.reconnectTimer),this.reconnectTimer=window.setTimeout(()=>this.openWebSocket(),2200)))}}catch(n){this.emitStatus({connected:!1,hostOnline:!1,error:n instanceof Error?n.message:"Could not establish a WebSocket connection"})}}async handleWsMessage(t){let s;try{s=JSON.parse(t)}catch{return}if(s.type==="presence"||s.type==="pong"){this.emitStatus({connected:!0,hostOnline:!!s.hostOnline,error:s.hostOnline?null:"Muse Switcher on the desktop is offline"});return}if(s.type==="error"){const n=typeof s.id=="string"?s.id:"",o=s.message==="host_offline"?"Muse Switcher on the desktop is offline — make sure the app is open on the computer and Phone Link is on":String(s.message||"Relay returned an error");if(n&&this.pending.has(n)){const r=this.pending.get(n);window.clearTimeout(r.timer),this.pending.delete(n),r.reject(new Error(o))}else this.emitStatus({hostOnline:s.message!=="host_offline",error:o});return}if(s.type==="e2ee"&&typeof s.iv=="string"&&typeof s.ct=="string"&&this.cryptoKey)try{const n=Ie(s.iv),o=Ie(s.ct),r=n.buffer.slice(n.byteOffset,n.byteOffset+n.byteLength),c=o.buffer.slice(o.byteOffset,o.byteOffset+o.byteLength),u=await crypto.subtle.decrypt({name:"AES-GCM",iv:r},this.cryptoKey,c),a=new TextDecoder().decode(u),d=JSON.parse(a);if(d.id&&this.pending.has(d.id)){const p=this.pending.get(d.id);window.clearTimeout(p.timer),this.pending.delete(d.id),d.ok?p.resolve(d.data):p.reject(new Error(d.error||"Desktop execution failed"))}}catch{}}async rpc(t,s={},n=25e3){const o=performance.now();if(this.cfg.mode==="lan"){const p=new AbortController,y=window.setTimeout(()=>p.abort(),n);try{const b=await fetch(`${this.cfg.hostUrl}/api/rpc`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${this.cfg.token}`},body:JSON.stringify({method:t,params:s}),signal:p.signal});if(window.clearTimeout(y),b.status===401)throw new Error("Pairing token expired — scan the QR code on the desktop to pair again");const w=await b.json(),x=Math.round(performance.now()-o);if(!w.ok)throw new Error(w.error||`Request failed (${b.status})`);return this.emitStatus({connected:!0,hostOnline:!0,latencyMs:x,error:null}),w.data}catch(b){window.clearTimeout(y);const w=b instanceof Error&&b.name==="AbortError"?"Request timed out — check that your phone and computer are on the same network":b instanceof Error?b.message:"Failed to connect to the computer";throw this.emitStatus({connected:!1,hostOnline:!1,error:w}),new Error(w)}}if(this.cryptoKey||await this.connect(),!this.ws||this.ws.readyState!==WebSocket.OPEN)throw this.openWebSocket(),new Error("Connecting to the public encrypted relay — please retry in a moment…");const r=`m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`,c=new TextEncoder().encode(JSON.stringify({id:r,method:t,params:s})),u=crypto.getRandomValues(new Uint8Array(12)),a=await crypto.subtle.encrypt({name:"AES-GCM",iv:u},this.cryptoKey,c),d={v:1,type:"e2ee",id:r,iv:Me(u),ct:Me(new Uint8Array(a))};return new Promise((p,y)=>{const b=window.setTimeout(()=>{this.pending.delete(r),y(new Error("Remote response timed out — check that the desktop is online"))},n);this.pending.set(r,{resolve:w=>{this.emitStatus({connected:!0,hostOnline:!0,latencyMs:Math.round(performance.now()-o),error:null}),p(w)},reject:y,timer:b}),this.ws.send(JSON.stringify(d))})}destroy(){this.destroyed=!0,this.onWakeBound&&typeof window<"u"&&(window.removeEventListener("online",this.onWakeBound),window.removeEventListener("focus",this.onWakeBound),typeof document<"u"&&document.removeEventListener("visibilitychange",this.onWakeBound),this.onWakeBound=null),this.reconnectTimer&&window.clearTimeout(this.reconnectTimer),this.pingTimer&&window.clearInterval(this.pingTimer);for(const t of this.pending.values())window.clearTimeout(t.timer),t.reject(new Error("Connection closed"));this.pending.clear();try{this.ws?.close()}catch{}this.ws=null}}const Oe="muse_mobile_last_account_v1",je="https://github.com/fallahibagaskara/muse-switcher",Ze='<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.94c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';let h=null,L={connected:!1,hostOnline:!1,latencyMs:null,error:null},S=null,g="account_chat",i=null,C=null,B=!1,I=!1,Se=!1,H=!1,Y=!1,_=new Map,ue=new Map,fe=new Map,he=new Map,Q=null,ae=!1,ne=!1,X=0,te=null,$=null,ie="native",z=!1,Be=new Map,pe=new Map,re=new Map,D=!1,ge=null,ye=null,we=null,T="",le="",F="";function l(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Ne(e){const t=String(e||"").replace(/\[\[hatch_widget:[^\]]+\]\]/gi,"").trim();let s=l(t);return s=s.replace(/```([\s\S]*?)```/g,(n,o)=>`<pre><code>${o.trim()}</code></pre>`),s=s.replace(/`([^`\n]+)`/g,"<code>$1</code>"),s=s.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>"),s=s.replace(/(https?:\/\/[^\s<>"')]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'),s}function v(e,t=2200){ge=e,Ce(),ye&&window.clearTimeout(ye),ye=window.setTimeout(()=>{ge=null,Ce()},t)}function Ce(){let e=document.getElementById("muse-mobile-toast");if(!ge){e?.remove();return}e||(e=document.createElement("div"),e.id="muse-mobile-toast",e.className="toast",document.body.appendChild(e)),e.textContent=ge}function V(e){return(e||"M").trim().slice(0,1).toUpperCase()}function et(e){try{localStorage.setItem(Oe,e)}catch{}}function tt(){try{return localStorage.getItem(Oe)}catch{return null}}function Le(){return[...S?.accounts??[]].sort((t,s)=>+!!s.pinned-+!!t.pinned)}function K(){const e=Le();if(e.length===0){i=null;return}if(i&&e.some(s=>s.id===i))return;const t=tt();if(t&&e.some(s=>s.id===t)){i=t;return}if(S?.activeAccountId&&e.some(s=>s.id===S.activeAccountId)){i=S.activeAccountId;return}i=e[0].id}function Z(){return h?L.connected&&L.hostOnline?"ok":L.connected?"warn":"err":""}function ce(e){return e.botState==="needs_auth"?"warn":e.botState==="working"?"working":e.authState==="authenticated"?"ok":e.authState==="logged_out"?"err":""}function ve(e){const t=e.quotaDetail;if(t){const n=t.planUsedPercent??e.quotaPercent??0;return n>=99&&t.extraLabel?{pct:t.extraUsedPercent??0,label:`Base full · Extra ${t.extraUsedPercent??0}%`,isExtra:!0}:{pct:n,label:`${t.planLabel||"Base"} ${n}%`,isExtra:!1}}const s=e.quotaPercent??0;return{pct:s,label:e.quotaText||(e.quotaPercent!=null?`Used ${s}%`:"Online"),isExtra:!1}}function P(e){e.style.height="auto",e.style.height=`${Math.min(118,Math.max(32,e.scrollHeight))}px`}function Pe(e){const t=_.get(e.id),s=pe.get(e.id),n=[...t?.messages??[]];s&&Date.now()-s.atMs<45e3&&(n.some(p=>p.role==="user"&&p.content.trim()===s.text.trim())||n.push({role:"user",content:s.text}));const o=!!(t?.isGenerating||e.botState==="working"),r=!!(t?.hasPendingApproval||e.botState==="needs_auth"),c=`${e.id}|${o?1:0}|${r?1:0}|${n.length}|${n[n.length-1]?.content.slice(-80)||""}|${t?1:0}`;if(!t&&n.length===0)return{fp:c,isWorking:o,needsApproval:r,html:`
        <div class="skeleton-wrap">
          <div class="skel-bubble" style="width:68%;align-self:flex-start"></div>
          <div class="skel-bubble" style="width:52%;align-self:flex-end"></div>
          <div class="skel-bubble" style="width:76%;align-self:flex-start;height:66px"></div>
        </div>
      `};const u=n.length===0?`<div class="empty-state">
          <div>No messages in this chat yet — send one to get started</div>
          <button class="btn sm" id="btn-sync-history-empty" style="margin-top:12px">↻ Re-sync history</button>
        </div>`:`<div class="history-top-bar">
            <button class="history-pill-btn" id="btn-load-earlier">↑ Load earlier history</button>
          </div>`+n.map((d,p)=>{const b=(p>0?n[p-1].role:null)!==d.role,w=Array.isArray(d.images)&&d.images.length>0?`<div class="msg-imgs">${d.images.map(k=>`<img class="msg-img" src="${l(k)}" alt="" loading="lazy" />`).join("")}</div>`:"",x=d.content?Ne(d.content):"",W=b?d.role==="assistant"?`<div class="msg-sender">
                    <span class="msg-mini-av">${e.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e.alias))}</span>
                    <span>${l(e.alias)}</span>
                  </div>`:'<div class="msg-sender user-side"><span>Me</span></div>':"";return`
            <div class="msg-row ${d.role}">
              ${W}
              <div class="bubble">${x}${w}</div>
            </div>
          `}).join("");return{fp:c,isWorking:o,needsApproval:r,html:u+(o?`<div class="msg-row assistant">
        <div class="bubble" style="display:inline-flex;align-items:center;gap:9px;color:var(--text-muted)">
          <span class="typing-dots"><i></i><i></i><i></i></span>
          <span style="font-size:13.5px">Muse is thinking…</span>
        </div>
      </div>`:"")}}function De(e){const t=e?.messages??[],s=t[t.length-1],n=`${e?.id||""}|${t.length}|${s?.status||""}|${s?.content.slice(-80)||""}`;if(t.length===0)return{fp:n,html:'<div class="empty-state">No messages in this group chat yet — @ a member below or just send one</div>'};const o=t.map(r=>{const c=r.role==="user",u=r.status==="streaming"||r.status==="pending"?'<span class="badge working"><span class="pulse-dot"></span>Replying…</span>':r.status==="error"||r.status==="needs_auth"?`<span class="badge err">${r.status==="needs_auth"?"Awaiting authorization":"Failed"}</span>`:"";return`
        <div class="msg-row ${c?"user":"assistant"}">
          ${c?"":`<div class="msg-sender">${l(r.senderName)} ${u}</div>`}
          <div class="bubble">${Ne(r.content||r.error||(r.status==="pending"?"Waiting for a reply…":""))}</div>
        </div>
      `}).join("");return{fp:n,html:o}}function q(){const e=h?L.hostOnline?`${h.config.mode==="relay"?"E2EE":"LAN"}${L.latencyMs!=null?` · ${L.latencyMs}ms`:""}`:L.error?"Reconnecting…":"Connecting…":"Phone Link";return`
    <div class="brand-bar">
      <div class="brand-bar-left">
        <img class="brand-mini-ico" src="./icon-192.png" alt="" />
        <span class="brand-title">Muse Switcher</span>
      </div>
      <div class="brand-bar-right">
        ${h?`<button class="brand-status-pill ${g==="relay_settings"?"active":""}" id="btn-open-relay-settings" title="Relay Phone Link connection settings" aria-label="Relay connection settings">
                <span class="conn-dot ${Z()}"></span>
                <span id="brand-status-text">${l(e)}</span>
              </button>`:`<span class="brand-status-pill">
                <span class="conn-dot ${Z()}"></span>
                <span>${l(e)}</span>
              </span>`}
        <a class="brand-gh-link" href="${je}" target="_blank" rel="noopener noreferrer" title="Muse Switcher GitHub" aria-label="GitHub open-source repo">
          ${Ze}
        </a>
      </div>
    </div>
  `}function j(){if(!h)return"";const e=S?.groups.length??0,t=g==="account_chat",s=g==="spaces",n=g==="groups"||g==="group_chat",o=g==="account_settings";return`
    <nav class="bottom-tabbar" aria-label="Muse navigation">
      <button class="tabbar-btn ${t?"active":""}" data-nav-tab="account_chat">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <span>Chat</span>
      </button>
      <button class="tabbar-btn ${s?"active":""}" data-nav-tab="spaces">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>
        <span>Spaces</span>
      </button>
      <button class="tabbar-btn ${n?"active":""}" data-nav-tab="groups">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        ${e>0?`<span class="tabbar-badge">${e}</span>`:""}
        <span>Group chat</span>
      </button>
      <button class="tabbar-btn ${o?"active":""}" data-nav-tab="account_settings">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Account settings</span>
      </button>
    </nav>
  `}function st(){if(!I)return"";const e=i?S?.accounts.find(o=>o.id===i):null,t=i?ue.get(i):null,s=t?.threads??[],n=t?.newSideChatLabel?`+ ${t.newSideChatLabel.replace(/^\+\s*/,"")}`:"+ New chat";return`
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
          <button class="btn sm" id="btn-drawer-new-chat" data-new-side-label="${l(t?.newSideChatLabel||"")}">${l(n)}</button>
          <button class="icon-btn" id="btn-drawer-refresh-threads" style="width:30px;height:30px" title="Refresh side chat list" aria-label="Refresh side chats">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
      <div class="switcher-list">
        ${Se&&s.length===0?'<div class="empty-state" style="padding:24px 12px">Opening and syncing the side chat list from the desktop…</div>':s.length===0?`<div class="empty-state" style="padding:20px 12px">
                  <div>No side chat entries found — tap ↻ at the top right to retry, or use the buttons below to open the main chat, Spaces, or Account settings</div>
                </div>`:s.map((o,r)=>`
                  <button class="thread-item ${o.active?"active":""}" data-select-thread-idx="${r}" data-thread-href="${l(o.href||"")}" data-thread-label="${l(o.title)}">
                    <div class="thread-ico">
                      ${o.isSideChat?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'}
                      ${o.unread?'<span class="unread-dot" style="top:-2px;right:-2px"></span>':""}
                    </div>
                    <div class="thread-meta">
                      <div class="thread-title">${l(o.title)}</div>
                      ${o.preview?`<div class="thread-sub">${l(o.preview)}</div>`:""}
                    </div>
                    ${o.active?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':""}
                  </button>
                `).join("")}
      </div>
      <div class="switcher-foot">
        <button class="sw-foot-btn" id="btn-drawer-go-main">💬 Main chat</button>
        <button class="sw-foot-btn" id="btn-drawer-go-spaces">🗂️ Spaces</button>
        <button class="sw-foot-btn" id="btn-drawer-go-acc-settings">⚙️ Account settings</button>
      </div>
    </div>
  `}function nt(){return`
    <header class="app-header">
      ${q()}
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
        <p>• <strong>LAN / Tailscale direct connection</strong>：Phone and computer on the same Wi-Fi (or Tailscale) connect with zero setup.</p>
        <p style="margin-bottom:0">• <strong>Remote connection over 4G/5G</strong>：Set a free Cloudflare Worker relay address on the desktop — all chats are sent with AES-256-GCM end-to-end encryption.</p>
      </div>
    </main>
  `}function N(){if(!B)return"";const e=Le();return`
    <div class="switcher-backdrop" id="switcher-backdrop"></div>
    <div class="switcher-sheet" role="dialog" aria-modal="true" aria-label="Switch Muse account">
      <div class="sheet-grabber-wrap" id="btn-close-sheet">
        <div class="sheet-grabber"></div>
      </div>
      <div class="switcher-panel-head">
        <div class="switcher-panel-title">
          <span class="conn-dot ${Z()}"></span>
          <span>Switch Muse account (${e.length})</span>
        </div>
        <button class="icon-btn" id="btn-sw-refresh" style="width:30px;height:30px" title="Sync status & quota" aria-label="Sync status">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
        </button>
      </div>
      ${e.length>0?`<div class="avatar-rail">
              ${e.map(t=>`
                    <button class="avatar-rail-btn ${g==="account_chat"&&i===t.id?"active":""}" data-switch-account="${l(t.id)}">
                      <div class="sw-av-wrap">
                        <div class="avatar lg">${t.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t.alias))}</div>
                        <span class="sw-status-dot ${ce(t)}"></span>
                      </div>
                      <span class="avatar-rail-name">${l(t.alias)}</span>
                    </button>
                  `).join("")}
            </div>`:""}
      <div class="switcher-list">
        ${e.length===0?'<div class="empty-state" style="padding:20px 10px">No accounts yet — add one on the desktop first</div>':e.map(t=>{const s=g==="account_chat"&&i===t.id,n=ve(t),o=t.botState==="needs_auth"?'<span class="badge warn">Awaiting authorization</span>':t.botState==="working"?'<span class="badge working"><span class="pulse-dot"></span>Working</span>':"";return`
                    <button class="switcher-item ${s?"active":""}" data-switch-account="${l(t.id)}">
                      <div class="sw-meta">
                        <div class="sw-name-row">
                          <span class="sw-name">${t.pinned?"📌 ":""}${l(t.alias)}</span>
                          ${o}
                        </div>
                        <div class="sw-quota-mini">
                          <div class="quota-bar"><div class="quota-fill ${n.isExtra?"extra":n.pct>=98?"full":""}" style="width:${Math.min(100,Math.max(0,n.pct))}%"></div></div>
                          <span>${l(n.label)}</span>
                        </div>
                      </div>
                      ${s?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':""}
                    </button>
                  `}).join("")}
      </div>
      <div class="switcher-foot">
        <button class="sw-foot-btn" id="btn-sw-best">⚡ Most quota</button>
        <button class="sw-foot-btn ${g==="account_settings"?"active":""}" id="btn-sw-acc-settings">⚙️ Account settings</button>
        <button class="sw-foot-btn ${g==="relay_settings"?"active":""}" id="btn-sw-relay-conn">🔗 Relay connection</button>
      </div>
    </div>
  `}function We(){const e=Le(),t=e.find(o=>o.id===i)||e[0]||null,s=e.some(o=>o.botState==="needs_auth"),n=e.length;return`
    <button class="composer-av-btn" data-open-switcher="1" aria-expanded="${B?"true":"false"}" aria-label="Switch Muse account">
      <div class="composer-av-circle">
        ${t?.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t?.alias||"M"))}
      </div>
      ${s?'<span class="composer-av-badge warn">!</span>':n>1?`<span class="composer-av-badge">${n}</span>`:""}
    </button>
  `}function at(e){const t=e?S?.accounts.find(a=>a.id===e):null;if(!t)return`
      <header class="app-header">
        ${q()}
        <div class="header-main-row">
          <div class="header-left">
            <span class="conn-dot ${Z()}"></span>
            <div>
              <div class="header-title">Syncing accounts</div>
              <div class="header-sub">${l(L.error||"Connecting to the desktop…")}</div>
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
        <div class="empty-state">${S?"No Muse accounts added on the desktop yet":"Connecting to Muse Switcher on the desktop…"}</div>
      </main>
      ${j()}
      ${N()}
    `;const s=Pe(t);T=s.fp;const n=S?.quickPrompts??[],o=ve(t),c=!!ue.get(t.id)?.threads?.some(a=>a.unread),u=s.isWorking?"Muse is replying…":L.error?L.error:o.label;return`
    <header class="app-header">
      ${q()}
      <div class="header-main-row">
        <button class="icon-btn hamburger-btn" id="btn-open-threads" title="Side chats & conversations" aria-label="Side chat list">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="16" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          ${c?'<span class="unread-dot"></span>':""}
        </button>
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${t.avatarUrl?`<img src="${l(t.avatarUrl)}" alt="" />`:l(V(t.alias))}</div>
            <span class="sw-status-dot ${ce(t)}"></span>
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">${l(t.alias)}</span>
              <svg class="header-chevron ${B?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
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
      ${s.needsApproval?`<div class="approval-banner">
              <span>⚠️ This account has a tool authorization awaiting confirmation</span>
              <button class="btn sm primary" id="btn-approve-pending">Allow all</button>
            </div>`:""}
    </div>
    <div class="chat-messages" id="chat-messages-scroll">${s.html}</div>
    ${Y&&n.length?`<div class="quick-chips">
            ${n.map(a=>`<button class="chip" data-quick-prompt="${l(a.content)}">${l(a.label)}</button>`).join("")}
          </div>`:""}
    <div class="composer-bar">
      ${We()}
      <div class="composer-pill">
        ${n.length?`<button class="composer-inline-btn ${Y?"active":""}" id="btn-toggle-prompts" title="Shortcuts" aria-label="Shortcuts">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>
              </button>`:""}
        <textarea id="chat-input" class="composer-input" rows="1" enterkeyhint="send" placeholder="Message ${l(t.alias)}…"></textarea>
        <button id="btn-send-chat" class="send-btn" ${D?"disabled":""} aria-label="Send">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
        </button>
      </div>
    </div>
    ${j()}
    ${st()}
    ${N()}
  `}function it(e){const t=`<script>
document.addEventListener("click", function(ev) {
  var t = ev.target && ev.target.closest ? ev.target.closest('[data-muse-act-id], a, button, [role="button"], [role="tab"], [role="switch"], input[type="checkbox"]') : null;
  if (!t) return;
  var actId = t.getAttribute("data-muse-act-id") || "";
  var label = ((t.innerText || t.getAttribute("aria-label") || t.getAttribute("title") || "") + "").replace(/\\s+/g, " ").trim().slice(0, 80);
  if (actId || label) {
    ev.preventDefault();
    ev.stopPropagation();
    window.parent.postMessage({ type: "__muse_phone_space_act__", actId: actId, label: label }, "*");
  }
}, true);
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
</style>`;if(e.spaceIsFullDoc&&e.spaceHtml){let w=e.spaceHtml.replace(/\[\[hatch_widget:[^\]]+\]\]/gi,"");const x='<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=yes" />';return/<head[^>]*>/i.test(w)?w=w.replace(/<head([^>]*)>/i,`<head$1>${x}${s}`):w=`${x}${s}${w}`,/<\/body>/i.test(w)?w=w.replace(/<\/body>/i,`${t}</body>`):w+=t,w}const n=(e.spaceCss||"").replace(/<\/style/gi,"<\\/style"),o=(e.spaceHtml||"").replace(/<script\b[\s\S]*?<\/script>/gi,"").replace(/\[\[hatch_widget:[^\]]+\]\]/gi,""),r=(e.spaceLinks??[]).filter(w=>/^https?:\/\//i.test(w)).slice(0,16).map(w=>`<link rel="stylesheet" href="${l(w)}" />`).join(`
`),c=/^https?:\/\//i.test(e.spaceBaseUrl||"")?e.spaceBaseUrl:/^https?:\/\//i.test(e.url||"")?e.url:"https://muse.ai/",u=e.spaceHtmlClass?` class="${l(e.spaceHtmlClass)}"`:"",a=e.spaceHtmlTheme?` data-theme="${l(e.spaceHtmlTheme)}"`:"",d=e.spaceHtmlStyle?` style="${l(e.spaceHtmlStyle)}"`:"",y=!e.spaceBg||e.spaceBg==="rgba(0, 0, 0, 0)"||e.spaceBg==="transparent"?"":`background:${e.spaceBg};`,b=e.spaceColor?`color:${e.spaceColor};`:"";return`<!doctype html>
<html${u}${a}${d}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=yes" />
<base href="${l(c)}" target="_blank" />
${r}
<style>${n}</style>
${s}
<style>
  html, body { ${y} ${b} }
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
${o}
${t}
</body>
</html>`}function ot(){const e=i?S?.accounts.find(c=>c.id===i):null;if(Q!==!1&&i){const c=he.get(i),u=!!c?.snapshotDataUrl;return`
      <header class="app-header">
        ${q()}
        <div class="header-main-row">
          <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
            <div class="sw-av-wrap">
              <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
              ${e?`<span class="sw-status-dot ${ce(e)}"></span>`:""}
            </div>
            <div style="min-width:0;text-align:left">
              <div class="header-title-row">
                <span class="header-title">Spaces · ${l(e?.alias||"Muse")}</span>
                <svg class="header-chevron ${B?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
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
        ${u?`<div id="mobile-mirror-stage" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none">
                <img id="mobile-mirror-img" src="${c.snapshotDataUrl}" alt="Muse Space" draggable="false" style="max-width:100%;max-height:100%;width:auto;height:auto;display:block;pointer-events:none;background:#fff" />
              </div>`:`<div class="empty-state" style="padding:36px 20px">
                <div style="font-size:14px;font-weight:600;margin-bottom:6px">Loading ${l(e?.alias||"Muse")} mobile Space…</div>
                <div style="font-size:12px;color:var(--text-muted)">The first open syncs this account’s Muse mobile page — about 2–3 seconds</div>
              </div>`}
        <div id="mobile-mirror-busy" class="space-mirror-progress" style="display:${ae?"block":"none"}">
          <div class="space-mirror-progress-bar"></div>
        </div>
      </div>
      ${j()}
      ${N()}
    `}if($&&$.accountId===i){const c=$,u=c.tabs??[],a=c.items??[],d=c.actions??[],p=c.messages??[],y=(c.spaceHtml||"").trim(),b=/<(?:img|svg|table|canvas|h1|h2|h3|article|section|button)/i.test(y),w=typeof c.visibleTextLen=="number"?c.visibleTextLen:y.replace(/<[^>]+>/g,"").trim().length,x=y.length>=40&&(w>=10||b||!!c.spaceIsFullDoc),W=!!c.snapshotDataUrl,k=c.diag?`Source: ${c.diag.source||"main"} · Child frames: ${c.diag.childFrames??0}/${c.diag.iframeCount??0}`:"";return`
      <header class="app-header">
        ${q()}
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
            ${c.hasComposer||p.length>0?'<button class="btn sm primary" id="btn-space-open-chat">💬 Chat</button>':""}
            <button class="icon-btn" id="btn-refresh-space-detail" title="Refresh Space" aria-label="Refresh Space">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>
      </header>
      ${x?`<div class="space-full-wrap">
              <iframe id="space-live-iframe" class="space-full-iframe" sandbox="allow-scripts"></iframe>
              ${z||H?'<div class="space-mirror-busy"><span class="space-mirror-busy-pill">Syncing Space…</span></div>':""}
            </div>`:W?`<div class="space-full-wrap" style="overflow-y:auto;-webkit-overflow-scrolling:touch">
                <div class="space-snap-stage" id="space-mirror-stage" style="width:100%">
                  <img class="space-mirror-img" id="space-mirror-img" src="${c.snapshotDataUrl}" alt="${l(c.title)}" draggable="false" />
                </div>
                ${z||H?'<div class="space-mirror-busy"><span class="space-mirror-busy-pill">Syncing Space…</span></div>':""}
              </div>`:`<main class="main-scroll">
                ${u.length>0?`<div class="sub-tabs">
                        ${u.map(f=>`<button class="sub-tab ${f.active?"active":""}" data-open-space-href="${l(f.href||"")}" data-open-space-label="${l(f.label)}">${l(f.label)}</button>`).join("")}
                      </div>`:""}
                ${d.length>0?`<div class="action-pills">
                        ${d.slice(0,6).map(f=>`<button class="chip" data-space-action="${l(f.label)}">${l(f.label)}</button>`).join("")}
                      </div>`:""}
                ${a.length>0?`<div class="spaces-list" style="margin-bottom:12px">
                        ${a.map(f=>`
                          <button class="space-card" data-open-space-href="${l(f.href||"")}" data-open-space-label="${l(f.title)}">
                            <div class="space-card-meta">
                              <div class="space-card-title">${l(f.title)}</div>
                              ${f.subtitle?`<div class="space-card-sub">${l(f.subtitle)}</div>`:""}
                            </div>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
                          </button>
                        `).join("")}
                      </div>`:""}
                <div class="card">
                  <h2>${l(c.title)}</h2>
                  <p style="margin-bottom:10px">This Space is still loading on the desktop. Tap below to sync again, or open it on the desktop first.</p>
                  ${k?`<p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">${l(k)}</p>`:""}
                  <div style="display:flex;gap:8px">
                    <button class="btn primary sm" id="btn-refresh-space-empty" style="flex:1">↻ Sync again</button>
                    <button class="btn sm" id="btn-spaces-focus-desktop" style="flex:1">🖥️ Show on desktop</button>
                  </div>
                </div>
              </main>`}
      ${j()}
      ${N()}
    `}const t=i?fe.get(i):null,s=i?ue.get(i)?.spaces??[]:[],n=t?.items&&t.items.length>0?t.items.filter(c=>!c.isToggle&&c.title&&c.title.length>=2).slice(0,24).map((c,u)=>({id:c.href||`sp_item_${u}`,title:c.title,preview:c.subtitle||"",href:c.href||""})):[],o=(t?.spaces&&t.spaces.length>0?t.spaces:s.length>0?s:n)??[],r=t?.newSpaceLabel||"";return`
    <header class="app-header">
      ${q()}
      <div class="header-main-row">
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
            ${e?`<span class="sw-status-dot ${ce(e)}"></span>`:""}
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">Spaces · ${l(e?.alias||"Muse")}</span>
              <svg class="header-chevron ${B?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <div class="header-sub">${o.length>0?`${o.length} spaces · tap to sync the page`:"Sync this account’s Muse Spaces"}</div>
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
      ${H&&o.length===0?`<div class="skeleton-wrap">
              <div class="skel-bubble" style="width:100%;height:64px"></div>
              <div class="skel-bubble" style="width:100%;height:64px"></div>
              <div class="skel-bubble" style="width:100%;height:64px"></div>
            </div>`:o.length>0?`<div class="spaces-list">
                ${o.map(c=>`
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
    ${j()}
    ${N()}
  `}function rt(){const e=S?.groups??[];return`
    <header class="app-header">
      ${q()}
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
    ${j()}
    ${N()}
  `}function lt(e){const t=re.get(e)||S?.groups.find(o=>o.id===e),s=De(t);le=s.fp;const n=t?.members??[];return`
    <header class="app-header">
      ${q()}
      <div class="header-main-row">
        <div class="header-left">
          <button class="icon-btn" id="btn-back-groups" aria-label="Back to group chat list">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div style="min-width:0">
            <div class="header-title">${l(t?.name||"Group chat")}</div>
            <div class="header-sub">${n.length} members · ${l(t?.workflowMode||"parallel")}</div>
          </div>
        </div>
        <div class="header-actions">
          <button class="icon-btn" id="btn-refresh-group" aria-label="Refresh group chat">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
    </header>
    <div class="chat-messages" id="chat-messages-scroll">${s.html}</div>
    <div class="quick-chips">
      <button class="chip" data-mention="@Muse ">@Muse auto-select</button>
      ${n.map(o=>`<button class="chip" data-mention="@${l(o.name)} ">@${l(o.name)}</button>`).join("")}
    </div>
    <div class="composer-bar">
      ${We()}
      <div class="composer-pill">
        <textarea id="group-input" class="composer-input" rows="1" enterkeyhint="send" placeholder="Message the group — @ a member or @Muse…"></textarea>
        <button id="btn-send-group" class="send-btn" ${D?"disabled":""} aria-label="Send">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
        </button>
      </div>
    </div>
    ${j()}
    ${N()}
  `}function ct(){const e=i?S?.accounts.find(u=>u.id===i):null,t=e?.quotaDetail,s=e?ve(e):null,n=Be.get(`${i||""}:settings`),o=n?.tabs??[],r=n?.items??[],c=n?.actions??[];return`
    <header class="app-header">
      ${q()}
      <div class="header-main-row">
        <button class="header-account-btn" data-open-switcher="1" aria-label="Switch Muse account">
          <div class="sw-av-wrap">
            <div class="avatar sm">${e?.avatarUrl?`<img src="${l(e.avatarUrl)}" alt="" />`:l(V(e?.alias||"M"))}</div>
            ${e?`<span class="sw-status-dot ${ce(e)}"></span>`:""}
          </div>
          <div style="min-width:0;text-align:left">
            <div class="header-title-row">
              <span class="header-title">${l(e?.alias||"Muse")} · Account settings</span>
              <svg class="header-chevron ${B?"open":""}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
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
              <div class="kv-row"><span>${l(t?.planLabel||"Base quota")}</span><span>${l(t?.planValue||s?.label||"-")}</span></div>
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
        <p>${l(n?.url?n.url.replace(/^https?:\/\//,""):"Syncing this account's Muse web settings from the desktop…")}</p>
        ${o.length>0?`<div class="sub-tabs">
                ${o.map(u=>`<button class="sub-tab ${u.active?"active":""}" data-open-settings-href="${l(u.href||"")}" data-open-settings-label="${l(u.label)}">${l(u.label)}</button>`).join("")}
              </div>`:""}
        ${c.length>0?`<div class="action-pills">
                ${c.slice(0,6).map(u=>`<button class="chip" data-open-settings-label="${l(u.label)}">${l(u.label)}</button>`).join("")}
              </div>`:""}
        ${H&&!n?`<div class="skeleton-wrap">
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
                </div>`:n?.summaryText?`<div class="summary-pre">${l(n.summaryText)}</div>`:'<p style="margin-bottom:0">No web settings items found for this account yet — tap ↻ at the top right to retry, or tap “Show on desktop” above to view them directly.</p>'}
      </div>
    </main>
    ${j()}
    ${N()}
  `}function dt(){const e=h?.config;return`
    <header class="app-header">
      ${q()}
      <div class="header-main-row">
        <div class="header-left">
          <button class="icon-btn" id="btn-back-from-relay" aria-label="Back">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div>
            <div class="header-title">Muse Relay Link settings</div>
            <div class="header-sub">${L.hostOnline?"Desktop online":L.error||"Waiting to connect"}</div>
          </div>
        </div>
      </div>
    </header>
    <main class="main-scroll">
      <div class="card">
        <h2>Phone Link connection status</h2>
        <div class="kv-row"><span>Connection method</span><span>${e?.mode==="relay"?"Public E2EE relay":"LAN / Tailscale direct connection"}</span></div>
        <div class="kv-row"><span>Target address</span><span>${l(e?.mode==="relay"?e.relayUrl:e?.hostUrl||"-")}</span></div>
        <div class="kv-row"><span>Host computer</span><span>${l(S?.hostName||"-")} (${l(S?.platform||"-")})</span></div>
        <div class="kv-row"><span>Desktop version</span><span>${S?.appVersion?`v${l(S.appVersion)}`:"-"}</span></div>
        <div class="kv-row"><span>Round-trip latency</span><span>${L.latencyMs!=null?`${L.latencyMs} ms`:"-"}</span></div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button id="btn-copy-pair-url" class="btn" style="flex:1">Copy pairing link</button>
          <button id="btn-reconnect" class="btn primary" style="flex:1">Reconnect</button>
          <button id="btn-unpair" class="btn danger" style="flex:1">Unpair</button>
        </div>
      </div>
      <div class="card">
        <h2>About Muse Switcher</h2>
        <p style="margin-bottom:0">• <strong>iPhone Safari</strong>：Tap “Share” at the bottom → “Add to Home Screen” to open full-screen instantly and remember the pairing.<br/>• <strong>Open source</strong>：<a href="${je}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600">github.com/fallahibagaskara/muse-switcher</a></p>
      </div>
    </main>
    ${j()}
    ${N()}
  `}function be(e){if(g!=="account_chat"||i!==e)return!1;const t=S?.accounts.find(u=>u.id===e),s=document.getElementById("chat-messages-scroll");if(!t||!s)return!1;const n=Pe(t);if(n.fp===T)return!0;const o=s.scrollHeight-s.scrollTop-s.clientHeight<120;T=n.fp,s.innerHTML=n.html,Fe(),o&&(s.scrollTop=s.scrollHeight);const r=document.getElementById("chat-header-sub");if(r){const u=ve(t);r.textContent=n.isWorking?"Muse is replying…":`${u.label}${L.latencyMs!=null?` · ${L.latencyMs}ms`:""}`}const c=document.getElementById("approval-banner-slot");return c&&(c.innerHTML=n.needsApproval?`<div class="approval-banner">
          <span>⚠️ This account has a tool authorization awaiting confirmation</span>
          <button class="btn sm primary" id="btn-approve-pending">Allow all</button>
        </div>`:"",document.getElementById("btn-approve-pending")?.addEventListener("click",()=>void Ge())),!0}function ut(e){if(g!=="group_chat"||C!==e)return!1;const t=document.getElementById("chat-messages-scroll");if(!t)return!1;const s=re.get(e)||S?.groups.find(r=>r.id===e),n=De(s);if(n.fp===le)return!0;const o=t.scrollHeight-t.scrollTop-t.clientHeight<120;return le=n.fp,t.innerHTML=n.html,o&&(t.scrollTop=t.scrollHeight),!0}let Te="";function m(e=!1){const t=document.getElementById("app");if(!t)return;const s=document.activeElement,n=s?.id||"",o=s&&(n==="chat-input"||n==="group-input"||n==="pair-url-input")?s.value:null;let r="";if(h?g==="group_chat"&&C?r=lt(C):g==="groups"?r=rt():g==="spaces"?(K(),r=ot()):g==="account_settings"?(K(),r=ct()):g==="relay_settings"?r=dt():(K(),r=at(i)):r=nt(),r===Te){if(e){const u=document.getElementById("chat-messages-scroll");u&&(u.scrollTop=u.scrollHeight)}return}if(Te=r,t.innerHTML=r,o!==null&&n){const u=document.getElementById(n);u&&(u.value=o,u instanceof HTMLTextAreaElement&&P(u),u.focus())}const c=document.getElementById("chat-messages-scroll");c&&e&&(c.scrollTop=c.scrollHeight),mt()}async function O(e=!0){if(h)try{const t=i,s=await h.rpc("relay.snapshot"),n=JSON.stringify({a:s.accounts.map(r=>[r.id,r.alias,r.authState,r.botState,r.quotaPercent,r.quotaText]),g:s.groups.map(r=>[r.id,r.messageCount])});S=s,K();const o=!t&&!!i;o||!B&&n!==F&&g!=="account_chat"?(F=n,m(o)):n!==F&&(F=n,i&&!be(i)&&!B&&m(!1)),g==="account_chat"&&i&&(!_.has(i)||i!==t)&&A(i,!0)}catch(t){e||v(t instanceof Error?t.message:"Refresh failed")}}async function A(e,t=!0){if(h)try{const s=_.has(e),n=await h.rpc("relay.getChat",{accountId:e});if(_.set(e,n),g==="account_chat"&&i===e){if(!be(e))m(!s);else if(!s){const o=document.getElementById("chat-messages-scroll");o&&(o.scrollTop=o.scrollHeight)}}}catch(s){t||v(s instanceof Error?s.message:"Failed to load chat")}}async function me(e,t=!0){if(h)try{const s=re.has(e),n=await h.rpc("relay.getGroup",{groupId:e});re.set(e,n),g==="group_chat"&&C===e&&(ut(e)||m(!s))}catch(s){t||v(s instanceof Error?s.message:"Failed to load group chat")}}function ht(){we&&window.clearInterval(we);let e=0;we=window.setInterval(()=>{!h||document.hidden||(e+=1,g==="account_chat"&&i?(A(i,!0),e%4===0&&O(!0)):g==="spaces"&&i&&Q!==!1&&!ae&&!ne?e%2===0&&U(i,"refresh",void 0,!0):g==="group_chat"&&C?me(C,!0):O(!0))},2400)}async function Ee(e){He(e),h?.destroy(),h=new Qe(e,t=>{L=t;const s=document.getElementById("brand-status-text"),n=document.getElementById("btn-open-relay-settings");if(s&&n){const o=t.hostOnline?`${e.mode==="relay"?"E2EE":"LAN"}${t.latencyMs!=null?` · ${t.latencyMs}ms`:""}`:t.error?"Reconnecting…":"Connecting…";s.textContent=o;const r=n.querySelector(".conn-dot");r&&(r.className=`conn-dot ${Z()}`)}else{const o=document.querySelector(".conn-dot");o&&(o.className=`conn-dot ${Z()}`)}}),m(!1),await h.connect(),e.mode==="relay"?window.setTimeout(()=>void O(!0),450):await O(!1),ht()}function ke(e){if(i=e,et(e),B=!1,I=!1,Y=!1,$=null,g==="spaces"){m(!1),Q!==!1?U(e,"openSpaces"):de(e,!1);return}if(g==="account_settings"){m(!1),oe(e,"settings",!1,{targetBucket:"settings"});return}g="account_chat",T="",m(!0),A(e,!1)}async function U(e,t,s,n=!1){if(!h||n&&(ae||ne))return;te&&(window.clearTimeout(te),te=null);const o=++X,r=c=>{ae=c;const u=document.getElementById("mobile-mirror-busy");u&&(u.style.display=c?"block":"none")};ne=!0,n||r(!0);try{const c=he.get(e),u=t==="openSpaces"||t==="reload"?18e3:11e3,a=await h.rpc("relay.mobileMirror",{accountId:e,action:t,rx:s?.rx,ry:s?.ry,deltaY:s?.deltaY,lastHash:t==="refresh"?c?.frameHash:void 0},u);if(Q=!0,n&&o<X)return;if(a.unchanged&&c){he.set(e,{...c,title:a.title||c.title,url:a.url||c.url});return}const d=!!c?.snapshotDataUrl,p=a.snapshotDataUrl?a:{...a,snapshotDataUrl:c?.snapshotDataUrl,frameHash:a.frameHash||c?.frameHash};if(he.set(e,p),!n&&o===X&&r(!1),g==="spaces"&&i===e){const y=document.getElementById("mobile-mirror-img");y&&d&&p.snapshotDataUrl?(y.style.transition="",y.style.transform="",y.src=p.snapshotDataUrl):m(!1)}(t==="tap"||t==="openSpaces"||t==="back")&&(te=window.setTimeout(()=>{te=null,g==="spaces"&&i===e&&!ae&&!ne&&U(e,"refresh",void 0,!0)},950))}catch(c){const u=c instanceof Error?c.message:String(c);/未知 Relay 指令|unknown/i.test(u)?(Q=!1,g==="spaces"&&i===e&&(o===X&&r(!1),m(!1),de(e,!1))):!n&&o===X&&v(u||"Space sync timed out — please try again")}finally{o===X&&(ne=!1,n||r(!1))}}async function Ae(e,t=!0){if(h){Se=!0,I&&m(!1);try{const s=await h.rpc("relay.listThreads",{accountId:e},18e3);ue.set(e,s),Array.isArray(s.spaces)&&s.spaces.length>0&&fe.set(e,{accountId:e,title:"Spaces",url:s.url,spaces:s.spaces,navTabs:s.navTabs,newSpaceLabel:s.newSpaceLabel})}catch(s){t||v(s instanceof Error?s.message:"Failed to sync side chat list")}finally{Se=!1,(I||g==="account_chat")&&m(!1)}}}async function de(e,t=!0){if(h){H=!0,g==="spaces"&&m(!1);try{const s=await h.rpc("relay.listSpaces",{accountId:e},2e4);fe.set(e,s)}catch(s){t||v(s instanceof Error?s.message:"Failed to sync the Spaces list")}finally{H=!1,g==="spaces"&&m(!1)}}}async function se(e,t){if(!h||!i)return;const s=i;H=!0,ie="native",v(t?`Opening “${t}”…`:"Syncing the current Space…",1600),$&&m(!1);try{const n=await h.rpc("relay.openSpace",{accountId:s,href:e||void 0,label:t||void 0,wantSnapshot:!1},3e4);$=n,n.messages&&n.messages.length>0&&_.set(s,{accountId:s,title:n.title,url:n.url,isGenerating:!!n.isGenerating,hasPendingApproval:!1,messages:n.messages})}catch(n){v(n instanceof Error?n.message:"Failed to open Space")}finally{H=!1,m(!1)}}async function G(e,t){if(!h||!i||!$||z)return;const s=i,n=$.title,o=$.cropRect||void 0;z=!0,m(!1);try{const r=await h.rpc("relay.interactSpace",{accountId:s,action:e,title:n,cropRect:o,rx:t?.rx,ry:t?.ry,deltaY:t?.deltaY,actId:t?.actId,label:t?.label,wantSnapshot:t?.wantSnapshot??(ie==="snapshot"||e==="snapshot")},26e3);$=r,r.messages&&r.messages.length>0&&_.set(s,{accountId:s,title:r.title,url:r.url,isGenerating:!!r.isGenerating,hasPendingApproval:!1,messages:r.messages})}catch(r){v(r instanceof Error?r.message:"Failed to sync the page action")}finally{z=!1,m(!1)}}async function $e(e,t){if(!h||!i)return;const s=i;I=!1,g="account_chat",v(`Switching to “${t||"Chat"}”…`,1400),m(!1);try{const n=await h.rpc("relay.selectThread",{accountId:s,href:e||void 0,label:t||void 0},22e3);_.set(s,n),T="",i===s&&g==="account_chat"&&m(!0)}catch(n){v(n instanceof Error?n.message:"Failed to switch side chat")}}async function oe(e,t,s=!0,n){if(h){H=!0,(g==="spaces"||g==="account_settings")&&m(!1);try{const o=await h.rpc("relay.navigateSection",{accountId:e,section:t,url:n?.url,clickLabel:n?.clickLabel},22e3),r=n?.targetBucket??(t==="settings"||g==="account_settings"?"settings":"spaces");Be.set(`${e}:${r}`,o)}catch(o){s||v(o instanceof Error?o.message:"Failed to load page")}finally{H=!1,m(!1)}}}function R(e){if(B=!1,I=!1,Y=!1,e==="groups"){g="groups",C=null,m(!1),O(!0);return}if(e==="spaces"){K(),$=null,g="spaces",m(!1),i&&(Q!==!1?U(i,"openSpaces"):de(i,!1));return}if(e==="account_settings"){K(),g="account_settings",m(!1),i&&oe(i,"settings",!1,{targetBucket:"settings"});return}if(e==="relay_settings"){g="relay_settings",m(!1);return}if(K(),g="account_chat",T="",m(!0),i){const t=i;h?.rpc("relay.navigateSection",{accountId:t,section:"chat"}).catch(()=>{}),A(t,!0)}}async function Ge(){if(!(!i||!h))try{await h.rpc("relay.approvePending",{accountId:i}),v("Approval sent"),window.setTimeout(()=>i&&void A(i,!0),900)}catch(e){v(e instanceof Error?e.message:"Authorization failed")}}async function pt(){if(!i||!h)return;const e=i,t=document.getElementById("btn-load-earlier");t&&(t.disabled=!0,t.textContent="Loading earlier history…");try{const s=await h.rpc("relay.loadEarlierChat",{accountId:e},2e4);_.set(e,s),g==="account_chat"&&i===e&&(T="",be(e))}catch(s){v(s instanceof Error?s.message:"Failed to load earlier history"),t&&(t.disabled=!1,t.textContent="↑ Load earlier history")}}function Fe(){document.getElementById("btn-load-earlier")?.addEventListener("click",()=>void pt()),document.getElementById("btn-sync-history-empty")?.addEventListener("click",()=>{i&&(v("Syncing this account’s history…",1600),T="",A(i,!1))})}function mt(){Fe(),document.getElementById("btn-pair-submit")?.addEventListener("click",()=>{const a=document.getElementById("pair-url-input")?.value||"",d=Re(a,window.location.origin);if(!d){/^wss?:\/\//i.test(a.trim())||a.includes(".workers.dev")?v("This is a bare relay address — go back to the desktop and tap “Copy public pairing link” (includes room ID and key), then paste it here",4e3):v("Pairing link not recognized — tap “Copy pairing link” on the desktop and paste the full link",3200);return}qe(d),Ee(d),v("Paired — connecting to the desktop…")}),document.querySelectorAll("[data-open-switcher]").forEach(a=>{a.addEventListener("click",()=>{I=!1,B=!B,m(!1)})}),document.getElementById("btn-open-threads")?.addEventListener("click",()=>{B=!1,I=!I,m(!1),I&&i&&Ae(i,!1)}),document.getElementById("threads-backdrop")?.addEventListener("click",()=>{I=!1,m(!1)}),document.getElementById("btn-close-threads")?.addEventListener("click",()=>{I=!1,m(!1)}),document.getElementById("btn-drawer-refresh-threads")?.addEventListener("click",()=>{i&&Ae(i,!1)}),document.getElementById("btn-open-relay-settings")?.addEventListener("click",()=>{R("relay_settings")}),document.getElementById("btn-back-from-relay")?.addEventListener("click",()=>{R("account_chat")}),document.getElementById("btn-drawer-new-chat")?.addEventListener("click",async a=>{if(!i||!h)return;const d=a.currentTarget?.dataset.newSideLabel||"";I=!1;try{d?(await $e("",d),v("New side chat started")):(await h.rpc("relay.newChat",{accountId:i}),_.delete(i),pe.delete(i),T="",v("New chat started"),m(!0),window.setTimeout(()=>i&&void A(i,!0),1200))}catch(p){v(p instanceof Error?p.message:"Failed to start a new chat")}}),document.querySelectorAll("[data-select-thread-idx]").forEach(a=>{a.addEventListener("click",()=>{$e(a.dataset.threadHref||"",a.dataset.threadLabel||"")})}),document.querySelectorAll("[data-open-muse-nav-label]").forEach(a=>{a.addEventListener("click",async()=>{if(!i)return;const d=a.dataset.openMuseNavHref||"",p=a.dataset.openMuseNavLabel||"";I=!1,/spaces|空间/i.test(d+" "+p)?R("spaces"):/settings|设置/i.test(d+" "+p)?R("account_settings"):(g="spaces",m(!1),await oe(i,"openItem",!1,{url:d,clickLabel:p,targetBucket:"spaces"}))})}),document.getElementById("btn-drawer-go-main")?.addEventListener("click",()=>{$e("https://muse.ai/","Main chat")}),document.getElementById("btn-drawer-go-spaces")?.addEventListener("click",()=>R("spaces")),document.getElementById("btn-drawer-go-acc-settings")?.addEventListener("click",()=>R("account_settings")),document.querySelectorAll("[data-nav-tab]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.navTab;d&&R(d)})}),document.getElementById("btn-refresh-spaces")?.addEventListener("click",()=>{i&&de(i,!1)}),document.getElementById("btn-spaces-reload")?.addEventListener("click",()=>{i&&de(i,!1)}),document.getElementById("btn-spaces-live-current")?.addEventListener("click",()=>{se("","")}),document.getElementById("btn-new-space")?.addEventListener("click",a=>{const d=a.currentTarget?.dataset.newSpaceLabel||"New space";se("",d)}),document.getElementById("btn-back-spaces-list")?.addEventListener("click",()=>{$=null,m(!1)}),document.getElementById("btn-refresh-space-detail")?.addEventListener("click",()=>{$&&G("refresh")}),document.getElementById("btn-refresh-space-empty")?.addEventListener("click",()=>{$&&se($.url||"",$.title||"")}),document.getElementById("btn-toggle-space-view")?.addEventListener("click",()=>{$&&(ie==="snapshot"?(ie="native",m(!1)):(ie="snapshot",$.snapshotDataUrl?m(!1):G("snapshot",{wantSnapshot:!0})))}),document.getElementById("btn-mirror-back")?.addEventListener("click",()=>{i&&U(i,"back")}),document.getElementById("btn-mirror-refresh")?.addEventListener("click",()=>{i&&U(i,"reload")});const e=document.getElementById("mobile-mirror-stage");if(e){let a=0,d=0,p=!1,y=0;const b=(k,f)=>{const E=(document.getElementById("mobile-mirror-img")||e).getBoundingClientRect();return E.width<20||E.height<20?null:{rx:Math.max(0,Math.min(1,(k-E.left)/E.width)),ry:Math.max(0,Math.min(1,(f-E.top)/E.height)),rect:E}},w=(k,f)=>{const M=e.getBoundingClientRect(),E=document.createElement("span");E.className="space-tap-dot",E.style.left=`${k-M.left}px`,E.style.top=`${f-M.top}px`,e.appendChild(E),window.setTimeout(()=>E.remove(),420)};e.addEventListener("touchstart",k=>{if(k.touches.length!==1)return;p=!0,a=k.touches[0].clientX,d=k.touches[0].clientY;const f=document.getElementById("mobile-mirror-img");f&&(f.style.transition="none")},{passive:!0}),e.addEventListener("touchmove",k=>{if(!p||k.touches.length!==1)return;k.preventDefault();const f=k.touches[0].clientY-d,M=k.touches[0].clientX-a;if(Math.abs(f)>8&&Math.abs(f)>=Math.abs(M)){const E=document.getElementById("mobile-mirror-img");if(E){const J=Math.max(-68,Math.min(68,Math.round(f*.35)));E.style.transform=`translateY(${J}px)`}}},{passive:!1}),e.addEventListener("touchend",k=>{if(!p||!i)return;p=!1,y=Date.now();const f=document.getElementById("mobile-mirror-img"),M=k.changedTouches[0];if(!M){f&&(f.style.transition="transform 160ms ease",f.style.transform="");return}const E=M.clientX-a,J=M.clientY-d,ee=b(M.clientX,M.clientY);if(!ee){f&&(f.style.transition="transform 160ms ease",f.style.transform="");return}if(Math.abs(J)>=20&&Math.abs(J)>=Math.abs(E)){const Ye=Math.round(-J*1.8);f&&(f.style.transition="transform 180ms ease",f.style.transform=""),U(i,"scroll",{rx:ee.rx,ry:ee.ry,deltaY:Ye})}else f&&(f.style.transition="transform 120ms ease",f.style.transform=""),Math.hypot(E,J)<18&&(w(M.clientX,M.clientY),U(i,"tap",{rx:ee.rx,ry:ee.ry}))}),e.addEventListener("click",k=>{if(Date.now()-y<500||!i)return;const f=b(k.clientX,k.clientY);f&&(w(k.clientX,k.clientY),U(i,"tap",{rx:f.rx,ry:f.ry}))});let x=null,W=0;e.addEventListener("wheel",k=>{if(k.preventDefault(),!i)return;W+=k.deltaY;const f=b(k.clientX,k.clientY)||{rx:.5,ry:.5};x&&window.clearTimeout(x),x=window.setTimeout(()=>{const M=Math.round(W);W=0,i&&Math.abs(M)>=10&&U(i,"scroll",{rx:f.rx,ry:f.ry,deltaY:M})},120)},{passive:!1})}const t=document.getElementById("space-live-iframe");t&&$&&$.spaceHtml&&(t.srcdoc=it($)),document.getElementById("btn-space-snap-refresh")?.addEventListener("click",()=>{G("snapshot",{wantSnapshot:!0})}),document.getElementById("btn-space-scroll-up")?.addEventListener("click",()=>{G("scroll",{deltaY:-440,wantSnapshot:!0})}),document.getElementById("btn-space-scroll-down")?.addEventListener("click",()=>{G("scroll",{deltaY:440,wantSnapshot:!0})}),document.getElementById("space-mirror-stage")?.addEventListener("click",a=>{if(z)return;const d=a.currentTarget,p=document.getElementById("space-mirror-img");if(!d||!p)return;const y=p.getBoundingClientRect();if(y.width<20||y.height<20)return;const b=Math.max(0,Math.min(1,(a.clientX-y.left)/y.width)),w=Math.max(0,Math.min(1,(a.clientY-y.top)/y.height)),x=document.createElement("span");x.className="space-tap-dot",x.style.left=`${b*100}%`,x.style.top=`${w*100}%`,d.appendChild(x),window.setTimeout(()=>x.remove(),480),G("tap",{rx:b,ry:w,wantSnapshot:!0})}),document.getElementById("btn-space-open-chat")?.addEventListener("click",()=>{g="account_chat",T="",m(!0),i&&A(i,!0)}),document.getElementById("btn-spaces-focus-desktop")?.addEventListener("click",async()=>{!i||!h||(await h.rpc("relay.navigateSection",{accountId:i,section:"focusDesktop"}),v("Switched to this account on the desktop"))}),document.querySelectorAll("[data-open-space-label]").forEach(a=>{a.addEventListener("click",()=>{se(a.dataset.openSpaceHref||"",a.dataset.openSpaceLabel||"")})}),document.querySelectorAll("[data-space-action]").forEach(a=>{a.addEventListener("click",()=>{se("",a.dataset.spaceAction||"")})}),document.getElementById("btn-set-refresh-quota")?.addEventListener("click",async()=>{v("Syncing all account quotas…",1400);try{await h?.rpc("relay.refreshQuota",{})}catch{}F="",await O(!1),m(!1)}),document.getElementById("btn-set-reload-web")?.addEventListener("click",async()=>{!i||!h||(v("Refreshing this account’s Muse web page…",1500),await h.rpc("relay.navigateSection",{accountId:i,section:"reload"}),v("Page refreshed"))}),document.getElementById("btn-set-open-muse-settings")?.addEventListener("click",()=>{i&&(v("Syncing this account's Muse web settings…",1500),oe(i,"settings",!1,{targetBucket:"settings"}))}),document.getElementById("btn-set-focus-desktop")?.addEventListener("click",async()=>{!i||!h||(await h.rpc("relay.navigateSection",{accountId:i,section:"focusDesktop"}),v("Switched to this account on the desktop"))}),document.getElementById("btn-set-go-chat")?.addEventListener("click",()=>R("account_chat")),document.querySelectorAll("[data-open-settings-label]").forEach(a=>{a.addEventListener("click",async()=>{if(!i)return;const d=a.dataset.openSettingsHref||"",p=a.dataset.openSettingsLabel||"";v(`Syncing “${p}”…`,1400),await oe(i,"openItem",!1,{url:d,clickLabel:p,targetBucket:"settings"})})}),document.getElementById("switcher-backdrop")?.addEventListener("click",()=>{B=!1,m(!1)}),document.getElementById("btn-close-sheet")?.addEventListener("click",()=>{B=!1,m(!1)}),document.querySelectorAll("[data-switch-account]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.switchAccount;d&&ke(d)})}),document.getElementById("btn-sw-refresh")?.addEventListener("click",async()=>{v("Syncing all account statuses…",1200);try{await h?.rpc("relay.refreshQuota",{})}catch{}F="",await O(!1),m(!1)}),document.getElementById("btn-sw-best")?.addEventListener("click",async()=>{if(h){B=!1;try{const a=await h.rpc("relay.switchBest",{handoff:!1});a?.accountId&&(v(`Switched to the account with the most quota: ${a.alias||""}`),ke(a.accountId))}catch(a){v(a instanceof Error?a.message:"Switch failed")}}}),document.getElementById("btn-sw-acc-settings")?.addEventListener("click",()=>R("account_settings")),document.getElementById("btn-sw-relay-conn")?.addEventListener("click",()=>R("relay_settings")),document.getElementById("btn-refresh-snapshot")?.addEventListener("click",async()=>{v("Syncing desktop status…",1200),F="",await O(!1),m(!1)}),document.querySelectorAll("[data-open-group]").forEach(a=>{a.addEventListener("click",()=>{const d=a.dataset.openGroup;d&&(C=d,g="group_chat",le="",m(!0),me(d,!1))})}),document.getElementById("btn-back-groups")?.addEventListener("click",()=>{C=null,g="groups",m(!1),O(!0)}),document.getElementById("btn-refresh-chat")?.addEventListener("click",()=>{i&&(T="",A(i,!1))}),document.getElementById("btn-refresh-group")?.addEventListener("click",()=>{C&&(le="",me(C,!1))}),document.getElementById("btn-new-chat")?.addEventListener("click",async()=>{if(!(!i||!h))try{await h.rpc("relay.newChat",{accountId:i}),_.delete(i),pe.delete(i),T="",v("New chat started"),m(!0),window.setTimeout(()=>i&&void A(i,!0),1200)}catch(a){v(a instanceof Error?a.message:"Failed to start a new chat")}}),document.getElementById("btn-handoff-chat")?.addEventListener("click",async()=>{if(!(!i||!h)){v("Extracting context and switching to the account with the most quota…");try{const a=await h.rpc("relay.switchBest",{currentAccountId:i,handoff:!0});a?.accountId&&(v(`Continued on ${a.alias||"the account with the most quota"}`),ke(a.accountId))}catch(a){v(a instanceof Error?a.message:"Failed to continue on another account")}}}),document.getElementById("btn-approve-pending")?.addEventListener("click",()=>void Ge()),document.getElementById("btn-toggle-prompts")?.addEventListener("click",()=>{Y=!Y,m(!1)}),document.querySelectorAll("[data-quick-prompt]").forEach(a=>{a.addEventListener("click",()=>{const d=document.getElementById("chat-input");if(!d)return;d.value=a.dataset.quickPrompt||"",P(d),Y=!1,m(!1);const p=document.getElementById("chat-input");p&&(p.value=a.dataset.quickPrompt||"",P(p),p.focus())})}),document.querySelectorAll("[data-mention]").forEach(a=>{a.addEventListener("click",()=>{const d=document.getElementById("group-input");if(!d)return;const p=a.dataset.mention||"";d.value=d.value?`${d.value.trimEnd()} ${p}`:p,P(d),d.focus()})});const s=document.getElementById("chat-input");s?.addEventListener("input",()=>P(s));const n=document.getElementById("group-input");n?.addEventListener("input",()=>P(n));const o=document.getElementById("app"),r=a=>{o?.classList.toggle("kb-open",a)};s?.addEventListener("focus",()=>r(!0)),s?.addEventListener("blur",()=>window.setTimeout(()=>r(!1),120)),n?.addEventListener("focus",()=>r(!0)),n?.addEventListener("blur",()=>window.setTimeout(()=>r(!1),120));const c=async()=>{const a=document.getElementById("chat-input");if(!a||!i||!h||D)return;const d=a.value.trim();if(!d)return;const p=i;D=!0,a.value="",P(a),pe.set(p,{text:d,atMs:Date.now()}),be(p);const y=document.getElementById("btn-send-chat");y&&(y.disabled=!0);try{await h.rpc("relay.sendChat",{accountId:p,text:d},35e3),window.setTimeout(()=>i===p&&void A(p,!0),900)}catch(b){v(b instanceof Error?b.message:"Send failed")}finally{D=!1;const b=document.getElementById("btn-send-chat");b&&(b.disabled=!1)}};document.getElementById("btn-send-chat")?.addEventListener("click",()=>void c()),s?.addEventListener("keydown",a=>{a.key==="Enter"&&!a.shiftKey&&!a.isComposing&&(a.preventDefault(),c())});const u=async()=>{const a=document.getElementById("group-input");if(!a||!C||!h||D)return;const d=a.value.trim();if(!d)return;const p=C;D=!0,a.value="",P(a);const y=document.getElementById("btn-send-group");y&&(y.disabled=!0);try{await h.rpc("relay.sendGroup",{groupId:p,text:d},35e3),await me(p,!0)}catch(b){v(b instanceof Error?b.message:"Failed to send group message")}finally{D=!1;const b=document.getElementById("btn-send-group");b&&(b.disabled=!1)}};document.getElementById("btn-send-group")?.addEventListener("click",()=>void u()),n?.addEventListener("keydown",a=>{a.key==="Enter"&&!a.shiftKey&&!a.isComposing&&(a.preventDefault(),u())}),document.getElementById("btn-copy-pair-url")?.addEventListener("click",async()=>{if(!h)return;const a=Ve(h.config);try{await navigator.clipboard.writeText(a),v("Pairing link copied — open it directly in Safari")}catch{v("Copy the link from the browser address bar instead",2800)}}),document.getElementById("btn-reconnect")?.addEventListener("click",()=>{h&&(Ee(h.config),v("Reconnecting…"))}),document.getElementById("btn-unpair")?.addEventListener("click",()=>{h?.destroy(),h=null,S=null,_.clear(),ue.clear(),fe.clear(),$=null,Be.clear(),re.clear(),i=null,C=null,B=!1,I=!1,Je(),v("Unpaired"),m(!1)})}window.addEventListener("message",e=>{const t=e.data;!t||t.type!=="__muse_phone_space_act__"||g!=="spaces"||!$||z||G("clickAct",{actId:typeof t.actId=="string"?t.actId:"",label:typeof t.label=="string"?t.label:"",wantSnapshot:!1})});if("serviceWorker"in navigator&&window.location.protocol!=="file:"){let e=!1;navigator.serviceWorker.addEventListener("controllerchange",()=>{e||(e=!0,window.location.reload())}),window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(t=>{t.update().catch(()=>{}),document.addEventListener("visibilitychange",()=>{document.hidden||t.update().catch(()=>{})})}).catch(()=>{})})}const gt=Xe(),_e=gt||Ke();_e?Ee(_e):m(!1);
