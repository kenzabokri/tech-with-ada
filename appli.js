/* Installed version: install button, updates, backup file, microphone */
const isApp=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
let instEvt=null;
const instShow=()=>{$("#install").hidden=isApp()||!S.profile.done};
addEventListener("beforeinstallprompt",e=>{e.preventDefault();instEvt=e;instShow()});
addEventListener("appinstalled",()=>{instEvt=null;instShow();toast("Installed. Look for Ada among your apps.")});
const canFile=()=>{try{return !!navigator.canShare?.({files:[new File(["a"],"a.txt",{type:"text/plain"})]})}catch{return false}};
const HOWTO=()=>`<section class="band" id="app-help"><div class="wrap narrow"><h2>Install the app</h2><p>On a Samsung phone, open this page with Chrome, then touch Install. If nothing happens, open the menu ⋮, choose “Add to Home screen”, then “Install”. After that, the app opens without the internet.</p>${isApp()?"<p><strong>You are already in the installed app.</strong></p>":`<div class="tools">${btn("install","Install","btn")}</div>`}
  <h2>Keep a copy</h2><p>Your progress is saved in this device only. Keep a copy from time to time, for example in your Drive.</p><div class="tools">${btn("savefile","Save a backup file","btn soft")}${canFile()?btn("sharefile","Send the backup","btn soft"):""}<label class="btn soft file">Open a backup<input type="file" id="backfile" accept=".json,.txt,application/json,text/plain"></label></div></div></section>`;
const backup=()=>new File([packed()],`tech-with-ada-${day()}.txt`,{type:"text/plain"});
const progressV=VIEWS.progress;VIEWS.progress=()=>{const h=progressV(),i=h.lastIndexOf('<section class="band" id="move">');return h.slice(0,i)+gSettings()+HOWTO()+h.slice(i)};
Object.assign(ACT,{
  async install(){if(instEvt){instEvt.prompt();const r=await instEvt.userChoice.catch(()=>null);instEvt=null;if(r?.outcome==="accepted")toast("The installation begins.")}
    else{location.hash="progress";setTimeout(()=>{$("#app-help")?.scrollIntoView();toast("Open the menu ⋮ of Chrome, then Add to Home screen.")},120)}},
  savefile(){const f=backup(),a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.hidden=true;$("#toast").after(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.replaceWith()},5000);toast("Backup saved in your downloads.")},
  async sharefile(){try{await navigator.share({files:[backup()],title:"Tech with Ada"})}catch(e){if(e.name!=="AbortError")toast("Sending did not work. Save the file instead.")}},
  update(){newer?.postMessage("update")}
});
document.addEventListener("change",async e=>{if(e.target.id!=="backfile")return;const f=e.target.files[0];if(!f)return;
  const s=f.size<5e6?unpack(await f.text().catch(()=>"")):null;e.target.value="";$("#move").scrollIntoView();offer(s)});

/* ---------- Microphone: one sentence at a time, added to a text box ---------- */
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
const micB=id=>Rec?`<button type="button" class="btn soft" data-a="mic" data-v="${id}">${rec?"Stop listening":"Speak"}</button>`:"";
ACT.mic=(id,b)=>{
  if(rec){rec.stop();return}
  stopVoice();const r=rec=new Rec();r.lang="en-US";r.interimResults=false;r.continuous=false;b.textContent="Stop listening";b.setAttribute("aria-pressed","true");
  r.onresult=e=>{const t=e.results[e.results.length-1][0].transcript.trim(),x=document.getElementById(id);if(!x||!t)return;x.value=(x.value.trimEnd()+" "+t[0].toUpperCase()+t.slice(1)+(/[.!?]$/.test(t)?"":".")).trimStart();x.dispatchEvent(new Event("input",{bubbles:true}))};
  r.onerror=e=>toast({"not-allowed":"The microphone is blocked. Allow it in the settings of the site.","no-speech":"I heard nothing. Come closer and try again.",network:"The microphone needs the internet."}[e.error]||"The microphone did not work. Try again.");
  r.onend=()=>{rec=null;$$("[data-a=mic]").forEach(b=>{b.textContent="Speak";b.setAttribute("aria-pressed","false")})};
  try{r.start()}catch{r.onend()}
};
const intV=VIEWS.int;VIEWS.int=()=>intV().replace('<button type="button" class="btn" data-a="iopen">',m=>micB("ia")+m);
const exV=VIEWS.explain;VIEWS.explain=()=>{const h=exV();return R.ex.open?h:h.replace('<button type="button" class="btn" data-a="reveal">',m=>micB("ex")+m)};

/* ---------- Works without the internet, and updates itself when the learner agrees ---------- */
let newer=null;
if("serviceWorker" in navigator&&location.protocol!=="file:")addEventListener("load",()=>{
  let had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had)location.reload();had=true});
  const ready=w=>{newer=w;const s=$("#update");s.hidden=false;s.innerHTML=`A new version is ready. ${btn("update","Open it","linkish")}`};
  navigator.serviceWorker.register("sw.js").then(r=>{
    if(r.waiting&&navigator.serviceWorker.controller)ready(r.waiting);
    r.addEventListener("updatefound",()=>{const w=r.installing;w?.addEventListener("statechange",()=>{if(w.state==="installed"&&navigator.serviceWorker.controller)ready(w)})});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})});
  }).catch(()=>{});
  navigator.storage?.persist?.().catch(()=>{});
});
/* In the installed app, saving on the device is normal: no warning */
const statusV=showStatus;showStatus=()=>{statusV();if(mode==="local")$("#status").hidden=true;instShow()};
document.addEventListener("submit",()=>setTimeout(instShow,50));
