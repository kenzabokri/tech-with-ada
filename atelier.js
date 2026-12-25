/* Exercises: code that runs (Python, SQL), order, wrong line, fill in, compute */
const KIND={py:"Write Python",np:"Write Python with numpy",pd:"Write Python with pandas",sql:"Write SQL",order:"Put in order",bug:"Find the wrong line",fill:"Complete",num:"Compute"};
const isCode=e=>["py","np","pd","sql"].includes(e.k);
let xT=0;

/* ---------- Engines, each in its own worker ---------- */
const ENG={};
function engine(e){
  const n=e.k==="sql"?"sql":e.k==="py"?"py":e.k;
  if(!ENG[n]){const w=n==="sql"?new Worker("moteurs/sql.js"):new Worker("moteurs/python.js",{type:"module"});ENG[n]={w,n}}
  return ENG[n];
}
/* Resolves with the answer of the worker, {late:1} after an endless loop, or {ko:reason} when the engine cannot start */
function runCode(e,code,check){
  return new Promise(res=>{
    let g;try{g=engine(e)}catch(x){return res({ko:String(x)})}
    const big=e.k==="np"||e.k==="pd"?e.k:"",kill=r=>{clearTimeout(g.t);g.w.terminate();delete ENG[g.n];res(r)};
    clearTimeout(g.t);g.t=setTimeout(()=>kill({ko:"slow"}),big?90000:30000);
    g.w.onerror=x=>{x.preventDefault?.();kill({ko:x.message||"no worker"})};
    g.w.onmessage=({data:d})=>{
      if(d.ready){clearTimeout(g.t);g.t=setTimeout(()=>kill({late:1}),big?15000:6000);return}
      clearTimeout(g.t);if(d.ko)kill(d);else res(d);
    };
    g.w.postMessage(e.k==="sql"?{code,sol:check?e.sol:""}:{code,test:check?e.test:"",big});
  });
}
const LINEOF=t=>{const m=[...String(t||"").matchAll(/File "your code", line (\d+)/g)].at(-1);return m?+m[1]:0};
const HELP={SyntaxError:"Python cannot read this line. Look for a missing colon, bracket or quote, here or just above.",IndentationError:"Check the spaces at the beginning of the line.",
  NameError:"This name does not exist. Check its spelling, or create it before you use it.",TypeError:"Two values don’t go together, or a function received the wrong thing. A function without return gives None.",
  IndexError:"This position does not exist in the list. The last position is len(list) - 1.",KeyError:"This key is not in the dictionary. You can use .get(key, 0).",ZeroDivisionError:"You divide by zero. Test this case first.",
  AttributeError:"This object has no such method. Check the type of the value and the spelling.",ImportError:"This module is not available here. You can solve the exercise without it.",ValueError:"The type is right, but not the value."};

/* ---------- Lists ---------- */
function vExos(mid){
  if(!mid){const n=nextEx();return `<section class="band"><div class="wrap"><h1>Exercises</h1><p class="lead">${EXOS.length} exercises, at least five for each station. The Python and the SQL really run, here in your browser.</p>
  ${n?`<div class="tools">${link("x-"+n.id,"Do the next one: "+esc(n.t))}</div>`:""}
  ${LINES.map(([t,c,a,b])=>`<div class="line ${c}"><h2>${t}</h2><div class="mods">${MODS.slice(a,b+1).map(m=>{const x=EXOS.filter(e=>e.m===m.id),d=x.filter(e=>exDone(e.id)).length;return `<a class="mod" href="#ex-${m.id}"><strong>${esc(m.t)}</strong><span>${[...new Set(x.map(e=>KIND[e.k]))].join(", ")}</span><em>${d} of ${x.length} solved</em>${bar(d,x.length)}</a>`}).join("")}</div></div>`).join("")}</div></section>`}
  const m=MBY[mid];if(!m)return vLost();
  return `<section class="head ${m.line[1]}"><div class="wrap">${crumb("ex","all the exercises")}<h1>Exercises: ${esc(m.t)}</h1><p>Do them after the lesson, or try them first to see what you still know.</p></div></section>
  <section class="band"><div class="wrap narrow"><ol class="track ${m.line[1]}">${EXOS.filter(e=>e.m===mid).map(e=>`<li class="${exDone(e.id)?"ok":""}"><a href="#x-${e.id}"><strong>${esc(e.t)}</strong><span>${KIND[e.k]}, lesson “${esc(LBY[e.l].t)}”</span></a></li>`).join("")}</ol></div></section>`;
}

/* ---------- One exercise ---------- */
const HOLE=/\[\[(.+?)\]\](?!\])/g;
function xState(e){
  const x={id:e.id,n:0,res:null,hint:0,sol:0};
  if(isCode(e))x.code=S.code.x[e.id]??e.start;
  if(e.k==="order"){const l=e.x.split("\n");let p;do p=shuffle(l.map((_,i)=>i));while(p.every((v,i)=>v===i));x.left=p;x.put=[]}
  if(e.k==="bug")x.no=[];
  if(e.k==="fill"){x.o=[...e.x.matchAll(HOLE)].map(m=>shuffle(m[1].split("|")));x.v=x.o.map(()=>"")}
  if(e.k==="num")x.v="";
  return x;
}
function vExo(id){
  const e=XBY[id];if(!e)return vLost();
  if(R.x?.id!==id)R.x=xState(e);
  const m=MBY[e.m],all=EXOS.filter(x=>x.m===e.m);
  return `<section class="head ${m.line[1]}"><div class="wrap">${crumb("ex-"+e.m,"exercises: "+m.t)}<h1>${esc(e.t)}</h1><p>${KIND[e.k]}. Exercise ${all.indexOf(e)+1} of ${all.length}${exDone(id)?", already solved":""}</p></div></section>
  <section class="band"><div class="wrap${isCode(e)?" bench":" narrow"}"><div><p class="task">${md(e.q)}</p>${e.k==="sql"?tables():""}<p><a href="#l-${e.l}">Read the lesson: ${esc(LBY[e.l].t)}</a></p></div><div><div id="xw">${xWork(e)}</div><div id="xr" role="status">${xRes(e)}</div></div></div></section>`;
}
const T=(h,rows,cap)=>`<div class="scroll"><table>${cap?`<caption>${cap}</caption>`:""}<thead><tr>${h.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c===null?"<i>NULL</i>":esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
/* The same rows as in moteurs/sql.js */
const tables=()=>`<details${innerWidth>900?" open":""}><summary>The tables</summary><div class="tables">${T(["id","name","age","city"],[[1,"Ada",21,"Tunis"],[2,"Alan",19,"Sfax"],[3,"Grace",23,"Tunis"],[4,"Lina",20,"Sousse"],[5,"Sami",22,"Sfax"],[6,"Yasmine",19,"Tunis"],[7,"Omar",25,null],[8,"Nour",24,"Tunis"]],"students")}${T(["id","title"],[[1,"Python"],[2,"Databases"],[3,"Machine learning"]],"courses")}${T(["student_id","course_id","score"],[[1,1,18],[1,2,15],[1,3,17],[2,1,12],[2,2,9],[3,1,16],[3,3,19],[4,2,11],[5,1,14],[5,3,13],[6,2,16]],"grades")}</div></details>`;
const KEYS={py:["    ","(",")","[","]","{","}",":","\"","=","_","."],sql:["*","(",")",",","'","=",">","<",".",";"]};
function xWork(e){
  const x=R.x,ok=x.res?.ok;
  if(isCode(e)){const sql=e.k==="sql";
    return `<label for="xc">Your ${sql?"SQL":"code"}</label><textarea id="xc" class="editor" rows="${Math.min(22,Math.max(8,x.code.split("\n").length+2))}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off">${esc("\n"+x.code)}</textarea>
    <div class="keys" role="group" aria-label="Signs">${KEYS[sql?"sql":"py"].map(k=>`<button type="button" data-a="xkey" data-v="${esc(k)}" aria-label="${k.trim()?"Insert "+esc(k):"Indent"}">${k.trim()?esc(k):"Indent"}</button>`).join("")}</div>
    <div class="tools">${btn("xcheck","Check my answer","btn")}${btn("xrun",sql?"Show the result":"Run only","btn soft")}${btn("xreset","Start again","btn soft")}</div>`}
  if(e.k==="order"){const l=e.x.split("\n"),b=(i,a,t)=>`<button type="button" data-a="${a}" data-v="${i}" class="${x.res&&a==="xback"?(l[i]===l[x.put.indexOf(i)]?"good":"bad"):""}"${ok?" disabled":""}><span class="sr">${t}</span><code>${esc(l[i])}</code></button>`;
    return `<h2>Your order</h2><ol class="put">${x.put.map(i=>`<li>${b(i,"xback","Take back: ")}</li>`).join("")}</ol>${x.put.length?"":"<p class=\"ghost\">Touch the lines below, from the first to the last.</p>"}
    ${x.left.length?`<h2>Lines left</h2><div class="bank">${x.left.map(i=>b(i,"xput","Put next: ")).join("")}</div>`:ok?"":`<div class="tools">${btn("xcheck","Check my order","btn")}</div>`}`}
  if(e.k==="bug")return `<p>Touch the line that causes the problem.</p><ol class="buglines">${e.x.split("\n").map((l,i)=>{const bad=l.endsWith(" #!");return `<li><button type="button" data-a="xline" data-v="${i}" class="${ok&&bad?"good":x.no.includes(i)?"bad":""}"${ok||!l.trim()?" disabled":""}><code>${esc(l.replace(/ #!$/,""))||" "}</code></button></li>`}).join("")}</ol>`;
  if(e.k==="fill"){let i=-1,at=0,h="";for(const m of e.x.matchAll(HOLE)){i++;h+=esc(e.x.slice(at,m.index));at=m.index+m[0].length;const g=x.res?(x.v[i]===m[1].split("|")[0]?"good":"bad"):"";
      h+=`<select data-hole="${i}" id="hole-${i}" aria-label="Choice ${i+1}" class="${g}"${ok?" disabled":""}><option value="">choose</option>${x.o[i].map(o=>`<option${x.v[i]===o?" selected":""}>${esc(o)}</option>`).join("")}</select>`}
    return `<div class="holes" tabindex="0"><pre>${h+esc(e.x.slice(at))}</pre></div>${ok?"":`<div class="tools">${btn("xcheck","Check my choices","btn")}</div>`}`}
  return `<form id="xnum"><label for="xn">Your answer</label><input id="xn" type="text" inputmode="decimal" autocomplete="off" value="${esc(x.v)}"><button class="btn">Check my answer</button></form>`;
}
/* What happened, and what to do next */
function xRes(e){
  const x=R.x,r=x.res,o=[];
  if(x.wait)return `<p class="waiting">${x.wait}</p>`;
  if(r){
    if(r.ok&&r.done){const n=EXOS[EXOS.indexOf(e)+1];
      o.push(`<div class="why">${ada("wow")}<div><strong>${["Yes, solved!","That’s right!","Well done!"][x.n%3]}</strong>${r.table?T(r.table.cols,r.table.rows):""}${r.out?.trim()?`<pre class="out">${esc(r.out)}</pre>`:""}${e.f?`<p>Correct line:</p><pre class="out">${esc(e.f)}</pre>`:""}${e.w?`<p>${md(e.w)}</p>`:""}</div></div>
      <div class="tools">${n?link("x-"+n.id,"Next exercise"):""}${link("ex-"+e.m,"All the exercises of this station","btn soft")}${isCode(e)?btn("xsol",x.sol?"Hide the model answer":"Compare with a model answer","btn soft"):""}</div>`)}
    else if(r.ko)o.push(`<div class="why">${ada("think")}<div><strong>This engine cannot start here</strong><p>${e.k==="np"||e.k==="pd"?"The numpy and pandas engine comes from the internet, and this page could not load it. Copy your code into a notebook, or compare it with the model answer.":"Reload the page to try again. If it still fails, compare your code with the model answer."}</p></div></div><div class="tools">${btn("xsol",x.sol?"Hide the model answer":"Compare with a model answer","btn soft")}${btn("xself","My code does the same: mark as solved","btn soft")}</div>`);
    else if(r.show)o.push(r.table?(r.table.cols.length?T(r.table.cols,r.table.rows,many(r.table.rows.length,"row")):"<p>No table came back.</p>"):`<h3>What your code prints</h3><pre class="out">${esc(r.out?.trim()?r.out:"Nothing. Use print(...) to see a value.")}</pre>`);
    else{const ln=LINEOF(r.trace),t=r.late?"Your code did not stop. Look for a loop that never ends.":r.text||"Not yet.";
      o.push(`<div class="why">${ada("think")}<div><strong>${r.type&&r.type!=="AssertionError"?`${esc(r.type)}${ln?` at line ${ln}`:""}`:"Not yet"}</strong><p>${esc(t)}</p>${HELP[r.type]?`<p>${esc(HELP[r.type])}</p>`:""}${r.table?.cols.length?T(r.table.cols,r.table.rows,"Your result"):""}${r.out?.trim()?`<pre class="out">${esc(r.out)}</pre>`:""}</div></div>`)}
  }
  if(!r?.done){
    if(x.hint&&e.h)o.push(`<p class="hint"><strong>Hint.</strong> ${md(e.h)}</p>`);
    o.push(`<div class="tools">${e.h&&!x.hint?btn("xhint","Give me a hint","btn soft"):""}${!r?.ko&&(x.n>=2||x.hint&&x.n)?btn("xsol",x.sol?"Hide the answer":"Show me the answer","btn soft"):""}${x.n&&isCode(e)?btn("xask","Copy a request for help","btn soft"):""}${x.n&&window.IA?btn("iahint","Ask Ada","btn soft"):""}</div><div id="iar"></div>`);
  }
  if(x.sol)o.push(isCode(e)?code({lang:e.k==="sql"?"sql":"python",t:e.sol}):e.k==="order"?code({lang:"text",t:e.x}).replace("Prompt","The right order"):e.k==="fill"?code({lang:"text",t:e.x.replace(HOLE,(_,m)=>m.split("|")[0])}).replace("Prompt","Answer"):e.k==="num"?`<p class="hint">${md(e.w)}</p>`:`<p class="hint">Line ${e.x.split("\n").findIndex(l=>l.endsWith(" #!"))+1}. ${md(e.w)}</p>`);
  return o.join("");
}
const xDraw=(work,scroll)=>{const e=XBY[R.x.id];if(work)$("#xw").innerHTML=xWork(e);$("#xr").innerHTML=xRes(e);if(scroll){const b=$("#xr").getBoundingClientRect();if(b.top>innerHeight-160)$("#xr").scrollIntoView({block:"center"})}};
function xEnd(ok,more={}){
  const x=R.x,e=XBY[x.id];x.n++;x.res={...more,ok,done:ok?1:0};
  if(ok){passEx(e.id,x.n,x.sol);x.sol=0}
  xDraw(1,1);
}
function keepCode(){const x=R.x,e=x&&XBY[x.id];if(!e||!isCode(e))return;const t=x.code.slice(0,1500);
  if(t===e.start)delete S.code.x[e.id];else S.code.x[e.id]=t;save("code")}
async function xGo(check){
  const x=R.x,e=XBY[x.id];if(x.wait)return;
  x.code=$("#xc").value;keepCode();
  if(!x.code.trim()){toast("Write something first.");return}
  x.wait=ENG[e.k]?"Running…":e.k==="np"||e.k==="pd"?"Loading numpy. The first time can take a minute…":"Starting the engine…";xDraw();
  const r=await runCode(e,x.code,check);
  x.wait="";if(R.x!==x)return;
  if(r.ko){x.res=r;x.n++;xDraw(0,1)}
  else if(!check&&(r.ok||r.table)){x.res={show:1,...r};xDraw(0,1)}
  else if(!check){x.res=r;xDraw(0,1)}
  else{const foc=document.activeElement?.dataset?.a;x.n++;x.res={...r,done:r.ok?1:0};if(r.ok){passEx(e.id,x.n,x.sol);x.sol=0}xDraw(0,1);if(foc)$(`[data-a="${foc}"]`)?.focus({preventScroll:true})}
}
Object.assign(VIEWS,{ex:vExos,x:vExo});
Object.assign(ACT,{
  xcheck(){const x=R.x,e=XBY[x.id];
    if(isCode(e))return xGo(1);
    if(e.k==="order"){const l=e.x.split("\n"),n=x.put.filter((v,i)=>l[v]===l[i]).length;return xEnd(n===l.length,{text:`${n} of ${l.length} lines are in the right place. Touch the others to take them back.`})}
    if(e.k==="fill"){if(x.v.some(v=>!v)){toast("Make all the choices first.");return}
      const g=[...e.x.matchAll(HOLE)].map(m=>m[1].split("|")[0]),n=g.filter((v,i)=>v===x.v[i]).length;return xEnd(n===g.length,{text:`${n} of ${g.length} choices are right.`})}},
  xrun(){xGo(0)},
  xreset(){const e=XBY[R.x.id];delete S.code.x[e.id];save("code");R.x=xState(e);xDraw(1);$("#xc")?.focus()},
  xkey(v){const t=$("#xc");t.focus();t.setRangeText(v,t.selectionStart,t.selectionEnd,"end");R.x.code=t.value},
  xput(v){const x=R.x;v=+v;x.left=x.left.filter(i=>i!==v);x.put.push(v);x.res=null;xDraw(1);$(x.left.length?".bank button":'[data-a="xcheck"]')?.focus({preventScroll:true})},
  xback(v){const x=R.x;v=+v;x.put=x.put.filter(i=>i!==v);x.left.push(v);x.res=null;xDraw(1);$(".bank button:last-child")?.focus({preventScroll:true})},
  xline(v){const x=R.x,l=XBY[x.id].x.split("\n")[v];if(l.endsWith(" #!"))return xEnd(true);if(!x.no.includes(+v))x.no.push(+v);xEnd(false,{text:"This line is fine. Read the others again."})},
  xhint(){R.x.hint=1;xDraw()},xsol(){R.x.sol=R.x.sol?0:1;xDraw()},
  xself(){passEx(R.x.id,1,1);toast("Marked as solved.");location.hash="ex-"+XBY[R.x.id].m},
  xask(){const x=R.x,e=XBY[x.id],r=x.res||{};copy(`I am a student. Here is my exercise: ${e.q.replace(/`/g,"")}\n\nMy code:\n${x.code}\n\n${r.text?"The result: "+(r.type?r.type+", ":"")+r.text+"\n\n":""}Don't give me the full solution. Explain in simple English what is wrong, then give me one hint.`,"Copied. Paste it into Claude or another assistant.")}
});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="xc"){R.x.code=t.value;clearTimeout(xT);xT=setTimeout(keepCode,1500)}if(t.id==="xn")R.x.v=t.value});
document.addEventListener("change",e=>{const h=e.target.dataset?.hole;if(h!=null){R.x.v[h]=e.target.value;if(R.x.res){R.x.res=null;e.target.className="";$$("select[data-hole]").forEach(s=>s.className="");xDraw()}}});
document.addEventListener("submit",e=>{if(e.target.id!=="xnum")return;const x=R.x,ex=XBY[x.id],v=parseFloat(x.v.replace(/\s/g,"").replace(",","."));
  if(isNaN(v)){toast("Write a number.");return}
  xEnd(Math.abs(v-ex.a)<=Math.abs(ex.a)*.005+1e-9,{text:"This is not the right number. Write each step on paper."})});
/* Tab writes four spaces; Escape, then Tab, leaves the editor. Enter keeps the indentation. */
let leave=false;
document.addEventListener("keydown",e=>{
  if(e.target.id!=="xc")return;const t=e.target;
  if(e.key==="Escape"){leave=true;return}
  if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();xGo(1);return}
  if(e.key==="Tab"&&!leave&&!e.shiftKey){e.preventDefault();t.setRangeText("    ",t.selectionStart,t.selectionEnd,"end");R.x.code=t.value}
  if(e.key==="Enter"&&!e.shiftKey&&t.selectionStart===t.selectionEnd){const l=t.value.slice(0,t.selectionStart).split("\n").at(-1),p=l.match(/^ */)[0]+(l.trimEnd().endsWith(":")?"    ":"");if(p){e.preventDefault();t.setRangeText("\n"+p,t.selectionStart,t.selectionStart,"end");R.x.code=t.value}}
  leave=false;
});
