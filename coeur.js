/* Core: helpers, course index, saving, spaced repetition, voice */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
const clone=x=>JSON.parse(JSON.stringify(x));
const many=(n,w,p)=>n+" "+(n===1?w:p||w+"s");
const LS={get(k,d){try{return JSON.parse(localStorage.getItem("ada:"+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("ada:"+k,JSON.stringify(v))}catch{}}};
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parseDay=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parseDay(s);d.setDate(d.getDate()+n);return day(d)};
/* `code`, **bold**, always escaped first */
const md=t=>String(t).split(/(`[^`]+`)/).map(p=>/^`.+`$/.test(p)?`<code>${esc(p.slice(1,-1))}</code>`:esc(p).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")).join("");

/* ---------- Course index ----------
   Saved keys: lesson id, "lesson:i" for question i, "lesson~i" for term i.
   Keep ids and the order of terms and questions when the content changes. */
const LINES=[["Foundations","blue",0,4],["Build and ship","green",5,10],["Learning from data","red",11,14],["Modern AI","amber",15,18]];
const SHORT=["Computers","Linux","Python","Git","Data","Web","FastAPI","Docker","Cloud","System design","Security","Maths","Machine learning","Deep learning","NLP","LLMs","RAG","Agents","Production"];
const MODS=COURSE.map((m,i)=>({...m,i,s:SHORT[i],line:LINES.find(l=>i>=l[2]&&i<=l[3])}));
const LES=MODS.flatMap(m=>m.L.map((l,j)=>({...l,m,j})));
const LBY=Object.fromEntries(LES.map(l=>[l.id,l]));
const MBY=Object.fromEntries(MODS.map(m=>[m.id,m]));
const TERMS=LES.flatMap(l=>l.terms.map(([t,d,f],i)=>({k:l.id+"~"+i,t,d,f,l})));
const TBY=Object.fromEntries(TERMS.map(t=>[t.k,t]));
const XBY=Object.fromEntries(EXOS.map(e=>[e.id,e]));
/* A term of the course, or one of the learner's own cards ("my!id") */
const MINE={id:"",i:-1,s:"My cards",t:"My courses",line:["My cards","amber"]};
const own=()=>Object.keys(S.mine.c).map(i=>"my!"+i);
function term(k){if(!k.startsWith("my!"))return TBY[k];const c=S.mine.c[k.slice(3)];return c?{k,t:c.t,d:c.d,f:"",l:{id:"",t:"",idea:"",m:MINE}}:null}
const DECKS=[0,1,3,7,30,90];

/* ---------- Saving ---------- */
const BLANK=()=>({profile:{},progress:{lessons:{},exams:{},games:{},projects:{},explain:{},ex:{},int:{}},cards:{c:{}},days:{d:{}},notebook:{err:{}},mine:{n:{},c:{}},code:{x:{}}});
let S=BLANK(), ref=null, ready=false, mode="wait", flushT=0, fails=0;
const dirty=new Set(), busy=new Set();
const merge=(a,b)=>{if(a&&b&&typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b)){const o={...a};for(const k in b)o[k]=k in a?merge(a[k],b[k]):b[k];return o}return b};
const fill=o=>{const b=BLANK();for(const k in b)b[k]={...b[k],...(o?.[k]||{})};return b};
function save(...docs){docs.forEach(d=>dirty.add(d));LS.set("data",S);clearTimeout(flushT);flushT=setTimeout(flush,500)}
async function flush(){
  if(!ref||!ready)return;
  for(const d of [...dirty]){
    if(busy.has(d))continue;
    dirty.delete(d);busy.add(d);
    try{await ref.doc(d).set(clone(S[d]));fails=0;if(mode!=="cloud"){mode="cloud";showStatus()}}
    catch(e){dirty.add(d);fails++;if(fails>3||!["unavailable","resource_exhausted"].includes(e?.code)){mode="ko";showStatus()}}
    finally{busy.delete(d)}
  }
  if(dirty.size&&fails<=3&&mode!=="ko"){clearTimeout(flushT);flushT=setTimeout(flush,1200+fails*3000)}
}
let showStatus=function(){
  const t={local:"Your progress is saved in this browser only.",
    late:"Your online progress is slow to answer. You can work: everything will be saved when it is back.",
    ko:"Online saving has stopped answering. Your work stays in this browser. Reload the page later."}[mode];
  const el=$("#status");el.hidden=!t;el.textContent=t||"";
}
async function connect(onChange){
  if(!window.claude?.use){S=fill(LS.get("data"));mode="local";ready=true;return}
  const work=(async()=>{
    const [db,user]=await Promise.all([claude.use("db"),claude.use("user")]);
    const id=db&&user?await user.id():null;
    if(!id){if(mode==="wait")S=fill(LS.get("data"));mode="local";ready=true;return}
    ref=db.collection("data/users/"+id);
    await new Promise(res=>ref.onSnapshot(snap=>{
      let changed=false;
      snap.docs.forEach(d=>{
        if(!(d.id in S)||busy.has(d.id))return;
        if(dirty.has(d.id)){if(!ready)S[d.id]=merge(clone(d.data()),S[d.id]);return}
        const v={...BLANK()[d.id],...clone(d.data())};
        if(JSON.stringify(v)!==JSON.stringify(S[d.id])){S[d.id]=v;changed=true}
      });
      if(snap.metadata.fromCache)return;
      if(!ready){ready=true;
        if(snap.empty){const l=LS.get("data");if(l?.profile?.done){S=merge(fill(l),S);Object.keys(S).forEach(k=>dirty.add(k))}}
        mode="cloud";flush();res()}
      showStatus();
      if(changed)onChange();
    },()=>{mode="ko";res()}));
  })().catch(()=>{mode="ko"});
  await Promise.race([work,new Promise(r=>setTimeout(r,10000))]);
  if(mode==="wait"){S=fill(LS.get("data"));mode="late";work.then(()=>{showStatus();onChange()})}
  else if(mode==="ko"&&!ready)S=fill(LS.get("data"));
}

/* ---------- Activity ---------- */
function log(act,xp=0){const t=day(),d=S.days.d[t]||(S.days.d[t]={x:0,a:{}});d.a||={};if(act)d.a[act]=1;d.x=(d.x||0)+xp;save("days")}
const today=()=>S.days.d[day()]||{x:0,a:{}};
function streak(){let n=0,t=day();if(!S.days.d[t]?.x)t=addDays(t,-1);while(S.days.d[t]?.x){n++;t=addDays(t,-1)}return n}
const points=()=>Object.values(S.days.d).reduce((a,d)=>a+(d.x||0),0);

/* ---------- Lessons, cards, mistakes ---------- */
const passed=id=>!!S.progress.lessons[id]?.ok;
/* The first version saved the start as a number, when there were 12 stations */
const START={0:"how-computers-work",4:"apis-and-fastapi",6:"machine-learning",8:"large-language-models"};
const startId=()=>MBY[S.profile.start]?S.profile.start:START[S.profile.start]||MODS[0].id;
const nextLesson=()=>LES.find(l=>l.m.i>=MBY[startId()].i&&!passed(l.id))||LES.find(l=>!passed(l.id));
const modDone=m=>m.L.filter(l=>passed(l.id)).length;
const examOk=id=>(S.progress.exams[id]?.best||0)>=75;
function passLesson(id,score){
  const p=S.progress.lessons[id]||{},b=Math.min((p.b||0)+1,4);
  S.progress.lessons[id]={ok:p.ok||day(),last:day(),best:Math.max(p.best||0,score),b,next:addDays(day(),[0,7,21,60,120][b])};
  LBY[id].terms.forEach((_,i)=>{S.cards.c[id+"~"+i]||=[1,addDays(day(),1)]});
  save("progress","cards");
}
/* A lesson comes back after 1 week, 3 weeks, 2 months, then 4 months */
const staleLessons=()=>LES.filter(l=>S.progress.lessons[l.id]?.next<=day()).sort((a,b)=>S.progress.lessons[a.id].next<S.progress.lessons[b.id].next?-1:1);
const dueCards=()=>Object.keys(S.cards.c).filter(k=>term(k)&&S.cards.c[k][1]<=day());
function gradeCard(k,g){const c=S.cards.c[k]||[1,day()],b=g===0?1:g===1?c[0]:Math.min(c[0]+1,5);S.cards.c[k]=[b,addDays(day(),DECKS[b])];save("cards")}
const knownTerms=()=>[...TERMS.filter(t=>S.cards.c[t.k]),...own().map(term)];
const missed=()=>Object.keys(S.notebook.err).filter(k=>question(k));
function mark(k,ok){
  const e=S.notebook.err[k];
  if(!ok)S.notebook.err[k]=[0,day()];
  else if(e){if(++e[0]>=3)delete S.notebook.err[k]}
  else return;
  save("notebook");
}

/* ---------- Exercises ---------- */
const exDone=id=>!!S.progress.ex[id]?.ok;
const nextEx=()=>EXOS.find(e=>passed(e.l)&&!exDone(e.id));
function passEx(id,tries,seen){
  const p=S.progress.ex[id];
  S.progress.ex[id]={ok:p?.ok||day(),last:day(),n:tries,s:p&&!p.s?0:seen?1:0};
  save("progress");log("ex",p?.ok?3:seen?5:12);
}

/* ---------- Questions ---------- */
function question(k){
  if(k.includes("~")){const t=term(k);if(!t)return null;
    const others=pick(TERMS.filter(x=>x.l.m===t.l.m&&x.k!==k),3).map(x=>x.t);
    return {k,q:`Which term means “${t.d}”?`,o:shuffle([t.t,...others]),ok:t.t,why:`**${t.t}**: ${t.d}.`,l:t.l.id}}
  if(k.startsWith("my!")){const t=term(k);if(!t)return null;
    const near=own().map(term).filter(x=>x.t!==t.t),o=[...new Set((near.length>=3?near:TERMS).map(x=>x.t))].filter(x=>x!==t.t);
    return {k,q:`Which term means “${t.d}”?`,o:shuffle([t.t,...pick(o,3)]),ok:t.t,why:`**${t.t}**: ${t.d}`,l:""}}
  const [id,i]=k.split(":"),q=LBY[id]?.quiz[+i];
  return q?{k,q:q.q,o:shuffle([q.ok,...q.no]),ok:q.ok,why:q.why,l:id}:null;
}
const quizKeys=ls=>ls.flatMap(l=>l.quiz.map((_,i)=>l.id+":"+i));
const termKeys=ls=>ls.flatMap(l=>l.terms.map((_,i)=>l.id+"~"+i));

/* ---------- Voice (English) ---------- */
let tts=null,ttsOff=false;
const synth=window.speechSynthesis;
const hasVoice=()=>!ttsOff&&(!!tts||!!synth);
const speaking=on=>{$("#stop").hidden=!on};
const spoken=t=>t.replace(/[`*]/g,"").replace(/→|·/g,", ").replace(/≈/g," is about ");
function say(lines){
  lines=[].concat(lines).map(spoken).filter(t=>/[a-z]/i.test(t));
  if(!lines.length||!hasVoice())return;
  if(tts)tts.speak(lines.map(t=>({text:t.slice(0,1900),language:"en"}))).catch(e=>{
    if(e.code==="not_granted"){ttsOff=true;document.body.classList.add("novoice");toast("The voice is turned off for this page.")}
    else if(["rate_limited","unavailable","upstream_error"].includes(e.code))browserSay(lines)});
  else browserSay(lines);
}
function browserSay(lines){
  if(!synth)return;
  synth.cancel();speaking(true);let left=lines.length;
  const end=()=>{if(--left<=0)speaking(false)},v=(synth.getVoices?.()||[]).find(x=>/^en/i.test(x.lang));
  lines.forEach(t=>{const u=new SpeechSynthesisUtterance(t);u.lang="en-US";if(v){u.voice=v;u.lang=v.lang}u.rate=.95;u.onend=u.onerror=end;synth.speak(u)});
  setTimeout(()=>{if(!synth.speaking)speaking(false)},4000);
}
function stopVoice(){tts?.stop?.()?.catch?.(()=>{});synth?.cancel();speaking(false)}
let toastT=0;
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove("on"),3600)}
