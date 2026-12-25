/* Screens and actions */
let R={}, view=["today",""], tick=0;
const NAV=[["today","Today"],["course","Course"],["review","Review"],["practice","Practice"],["glossary","Glossary"],["progress","Progress"]];
const TABOF={m:"course",l:"course",sum:"course",exam:"practice",mix:"practice",mistakes:"review",match:"practice",speed:"practice",explain:"practice",projects:"practice",p:"practice",ex:"practice",x:"practice",labs:"practice",lab:"practice",int:"practice",mine:"course"};
const app=$("#app");
const btn=(a,t,c="",v="")=>`<button type="button" class="${c}" data-a="${a}"${v!==""?` data-v="${esc(v)}"`:""}>${t}</button>`;
const link=(h,t,c="btn")=>`<a class="${c}" href="#${h}">${t}</a>`;
const fr=t=>S.profile.fr?` <span class="fr" lang="fr">${esc(t.f)}</span>`:"";
const speak=(t,label)=>`<button type="button" class="say" data-a="say" data-v="${esc(t)}" aria-label="${esc(label||"Listen to "+t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9q3 3 0 6M18.500 6.500q5.500 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
const bar=(n,t)=>`<span class="bar"><i style="width:${t?n/t*100:0}%"></i></span>`;
const crumb=(h,t)=>`<a class="back" href="#${h}">Back to ${esc(t)}</a>`;

/* ---------- Text of a lesson ---------- */
function body(t){
  const out=[];let list=null;
  for(const line of t.split("\n")){
    const u=line.match(/^\* (.*)/),n=line.match(/^\d+\. (.*)/),k=u?"ul":n?"ol":null;
    if(k){if(list?.k!==k)out.push(list={k,x:[]});list.x.push((u||n)[1])}
    else{list=null;if(line.trim())out.push(line)}
  }
  return out.map(b=>typeof b==="string"?`<p>${md(b)}</p>`:`<${b.k}>${b.x.map(x=>`<li>${md(x)}</li>`).join("")}</${b.k}>`).join("");
}
const KW={python:/\b(def|return|for|in|if|else|elif|while|import|from|as|class|with|try|except|raise|async|await|lambda|not|and|or|is|None|True|False|print|assert|break)\b/,
  javascript:/\b(const|let|function|return|for|of|in|if|else|while|import|from|export|class|new|async|await|try|catch|throw|true|false|null|undefined)\b/,
  html:/<\/?[a-z][a-z0-9]*|\/?>/,css:/[a-z-]+(?=\s*:)|@media/,hcl:/\b(resource|provider|variable|output|module|terraform)\b/,
  sql:/\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LEFT JOIN|ON|AS|DESC|COUNT|AVG|CREATE INDEX|BEGIN|UPDATE|SET|COMMIT)\b/,
  dockerfile:/\b(FROM|WORKDIR|COPY|RUN|EXPOSE|CMD)\b/};
function code({lang,t}){
  if(lang==="jsx")lang="javascript";
  const rem={sql:"--.*",html:"<!--[\\s\\S]*?-->",css:"\\/\\*[\\s\\S]*?\\*\\/",javascript:"(?:^|(?<=\\s))\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/"}[lang]||"(?:^|(?<=\\s))#.*";
  const parts=["(?<c>"+rem+")","(?<s>f?\"\"\"[\\s\\S]*?\"\"\"|f?\"[^\"\\n]*\"|f?'[^'\\n]*')"];
  if(KW[lang])parts.push("(?<k>"+KW[lang].source+")");
  let h="",at=0;
  if(lang==="text")h=esc(t);else{
    for(const m of t.matchAll(new RegExp(parts.join("|"),"gm"))){const g=m.groups;h+=esc(t.slice(at,m.index))+`<i class="${g.c?"c":g.s?"s":"k"}">${esc(m[0])}</i>`;at=m.index+m[0].length}
    h+=esc(t.slice(at))}
  const name={python:"Python",bash:"Terminal",sql:"SQL",dockerfile:"Dockerfile",yaml:"YAML",text:"Prompt",html:"HTML",css:"CSS",javascript:"JavaScript",hcl:"Terraform"}[lang]||lang;
  return `<figure class="code"><figcaption>${name}${btn("copy","Copy")}</figcaption><pre tabindex="0"><code>${h}</code></pre></figure>`;
}

/* ---------- Today ---------- */
const GREET=["Forgetting is normal. Coming back at the right moment is the whole method.","Ten minutes today are worth more than two hours next month.","If you can explain it simply, you have understood it.","Say the answer before you turn the card. That effort is what makes you remember.","A wrong answer is useful: I bring it back until you know it."];
function vToday(){
  const nx=nextLesson(),due=dueCards().length,old=staleLessons(),bad=missed().length,t=today(),goal=S.profile.goal||60;
  const stops=[];
  if(due||t.a.cards)stops.push(["review",due?`Review ${many(due,"card")}`:"Cards reviewed",due?"The words that you are about to forget":"Come back tomorrow for the next ones",!due]);
  if(old.length||t.a.refresh)stops.push([old.length?"l-"+old[0].id:"course",old.length?`Refresh: ${old[0].t}`:"Lesson refreshed",old.length?"You learned it a while ago. Three questions are enough":"Nothing else to refresh today",!old.length,"refresh"]);
  if(nx)stops.push(["l-"+nx.id,`${t.a.lesson?"One more lesson":"New lesson"}: ${nx.t}`,nx.m.t,false]);
  const xn=nextEx();if(xn||t.a.ex)stops.push([xn?"x-"+xn.id:"ex",xn?`${t.a.ex?"One more exercise":"Exercise"}: ${xn.t}`:"Exercises done",xn?`${KIND[xn.k]}, ${MBY[xn.m].t}`:"Learn a new lesson to open the next ones",!xn]);
  if(bad)stops.push(["mistakes",`Repair ${many(bad,"mistake")}`,"Three good answers and a mistake is gone",!!t.a.mistakes]);
  stops.push(["mix","Mixed questions","Ten questions from everything you have learned",!!t.a.mix]);
  return `<section class="hero"><div class="wrap"><div class="hello">${ada(t.x>=goal?"wow":"happy")}<div><h1>${S.profile.name?`Hello ${esc(S.profile.name)}, `:""}${LES.some(l=>passed(l.id))?"where were we?":"let’s start the journey"}</h1><p>${GREET[parseDay(day()).getDate()%GREET.length]}</p></div></div>
  <div class="mapw">${metro(5)}</div><div class="mapn">${metro(3)}</div></div></section>
  <section class="band"><div class="wrap two"><div><h2>Your stops today</h2><ol class="stops">${stops.map(s=>`<li class="${s[3]?"ok":""}"><a href="#${s[0]}"${s[4]?` data-a="${s[4]}"`:""}><strong>${esc(s[1])}</strong><span>${esc(s[2])}</span></a></li>`).join("")}</ol></div>
  <div class="figures"><h2>Your day</h2><p class="big">${t.x||0}<small> of ${goal} points</small></p>${bar(Math.min(t.x||0,goal),goal)}
  <dl><div><dt>Days in a row</dt><dd>${streak()}</dd></div><div><dt>Lessons done</dt><dd>${LES.filter(l=>passed(l.id)).length}<small> of ${LES.length}</small></dd></div><div><dt>Terms in memory</dt><dd>${Object.values(S.cards.c).filter(c=>c[0]>=3).length}<small> of ${TERMS.length+own().length}</small></dd></div><div><dt>Exercises solved</dt><dd>${EXOS.filter(e=>exDone(e.id)).length}<small> of ${EXOS.length}</small></dd></div></dl></div></div></section>`;
}

/* ---------- Course ---------- */
function vCourse(){
  return `<section class="band"><div class="wrap"><h1>The course</h1><p class="lead">${LES.length} short lessons, from the inside of a computer to AI agents. Follow the lines, or get off wherever you need.</p>
  <a href="#mine" class="mod minelink"><strong>My own courses</strong><span>Write your notes from university, make your own cards. They come back in the same reviews.</span><em>${many(Object.keys(S.mine.n).length,"course")}, ${many(Object.keys(S.mine.c).length,"card")}</em></a>
  ${LINES.map(([n,c,a,b])=>`<div class="line ${c}"><h2>${n}</h2><div class="mods">${MODS.slice(a,b+1).map(m=>{const d=modDone(m);return `<a href="#m-${m.id}" class="mod"><strong>${esc(m.t)}</strong><span>${esc(m.d)}</span><em>${d} of ${m.L.length} lessons${examOk(m.id)?", exam passed":""}</em>${bar(d,m.L.length)}</a>`}).join("")}</div></div>`).join("")}</div></section>`;
}
function vModule(id){
  const m=MBY[id];if(!m)return vLost();const e=S.progress.exams[id],pr=PROJECTS.filter(p=>p.mods.includes(id)),xs=EXOS.filter(x=>x.m===id),labs=LABS.filter(b=>b.l.some(x=>LBY[x].m.id===id)),nx=m.L.find(l=>!passed(l.id));
  return `<section class="head ${m.line[1]}"><div class="wrap">${crumb("course","the course")}<h1>${esc(m.t)}</h1><p>${esc(m.d)}</p></div></section>
  <section class="band"><div class="wrap two"><div><h2>Lessons</h2><ol class="track ${m.line[1]}">${m.L.map(l=>`<li class="${passed(l.id)?"ok":""}${l===nx?" now":""}"><a href="#l-${l.id}"><strong>${esc(l.t)}</strong><span>${md(l.idea)}</span></a></li>`).join("")}</ol></div>
  <div class="side"><h2>Revise this module</h2><p>The summary puts every key idea of the module on one page. Read it before an exam or an interview.</p>${link("sum-"+id,"Open the summary")}
  <h3>Exam</h3><p>12 questions. You need 75% to pass.${e?` Your best score: <strong>${e.best}%</strong>.`:""}</p>${link("exam-"+id,e?"Take it again":"Take the exam","btn soft")}
  <h3>Exercises</h3><p>${xs.filter(x=>exDone(x.id)).length} of ${xs.length} solved.</p>${link("ex-"+id,"Open the exercises","btn soft")}
  ${labs.length?`<h3>See it move</h3>${labs.map(b=>`<p>${esc(b.d)}</p>${link("lab-"+b.id,esc(b.t),"btn soft")}`).join("")}`:""}
  ${pr.length?`<h3>Build something</h3>${pr.map(p=>`<p>${esc(p.d)}</p>${link("p-"+p.id,esc(p.t),"btn soft")}`).join("")}`:""}</div></div></section>`;
}
function vSummary(id){
  const m=MBY[id];if(!m)return vLost();
  return `<section class="head ${m.line[1]}"><div class="wrap">${crumb("m-"+id,m.t)}<h1>${esc(m.t)} on one page</h1><p>The idea, the trap and the terms of each lesson.</p></div></section>
  <section class="band"><div class="wrap sums">${m.L.map(l=>`<article><h2><a href="#l-${l.id}">${esc(l.t)}</a></h2><p><strong>${md(l.idea)}</strong></p><p>${md(l.trap)}</p><dl>${l.terms.map(([t,d,f])=>`<dt>${esc(t)}${fr({f})}</dt><dd>${esc(d)}</dd>`).join("")}</dl></article>`).join("")}</div></section>`;
}

/* ---------- Lesson ---------- */
function vLesson(id){
  const l=LBY[id];if(!l)return vLost();
  const i=LES.indexOf(LBY[id]),nx=LES[i+1],p=S.progress.lessons[id],st=R.step&&R.les===id?R.step:"learn";
  const tabs=[["learn","Learn"],["terms","Terms"],["quiz","Questions"]].map(([k,t])=>`<button type="button" data-a="step" data-v="${k}" aria-pressed="${st===k}">${t}</button>`).join("");
  let h="";
  if(st==="learn")h=`<div class="lesson"><div class="text"><p class="idea">${md(l.idea)}</p><div class="tools">${speakAll()}</div>${body(l.body)}${l.code?code(l.code):""}<div class="tools">${btn("step","Continue to the terms","btn","terms")}</div>${tryIt(id)}</div>
   <aside><div class="like">${ada("think")}<div><h2>Picture it</h2><p>${md(l.like)}</p></div></div><div class="trap"><h2>Don’t get caught</h2><p>${md(l.trap)}</p></div></aside></div>`;
  if(st==="terms")h=`<p class="lead">Say each definition aloud before you read it. They become review cards when you pass the questions.</p><dl class="terms">${l.terms.map(([t,d,f])=>`<div><dt>${esc(t)} ${speak(t)}</dt><dd>${esc(d)}${fr({f})}</dd></div>`).join("")}</dl><div class="tools">${btn("step","Go to the questions","btn","quiz")}${frBtn()}</div>`;
  if(st==="quiz")h=`<div id="run">${vRun()}</div>`;
  return `<section class="head ${l.m.line[1]}"><div class="wrap">${crumb("m-"+l.m.id,l.m.t)}<h1>${esc(l.t)}</h1><p>Lesson ${l.j+1} of ${l.m.L.length}${p?`. Done, best score ${p.best}%`:""}</p></div></section>
  <section class="band"><div class="wrap"><div class="tabs">${tabs}</div>${h}${nx&&p?`<p class="after">Next: <a href="#l-${nx.id}">${esc(nx.t)}</a></p>`:""}</div></section>`;
}
const tryIt=id=>{const x=EXOS.filter(e=>e.l===id),b=LABS.filter(b=>b.l.includes(id));
  return x.length+b.length?`<div class="tryit"><h2>Now with your hands</h2>${b.map(b=>`<a href="#lab-${b.id}"><strong>${esc(b.t)}</strong><span>Moving diagram</span></a>`).join("")}${x.map(e=>`<a href="#x-${e.id}"><strong>${esc(e.t)}</strong><span>${KIND[e.k]}${exDone(e.id)?", solved":""}</span></a>`).join("")}</div>`:""};
const speakAll=()=>btn("read","Listen to the lesson","btn soft voice");
const frBtn=()=>btn("fr",S.profile.fr?"Hide the French words":"Show the French words","btn soft");
function openQuiz(id){R.les=id;R.step="quiz";R.run=make(quizKeys([LBY[id]]),{kind:"lesson",id})}

/* ---------- Questions: one engine for lessons, mix, mistakes, exams ---------- */
const make=(keys,o)=>({...o,i:0,qs:keys.map(question).filter(Boolean),a:[]});
function vRun(){
  const r=R.run;if(!r)return "";
  if(!r.qs.length)return `<div class="empty">${ada("happy")}<div><h2>Nothing here yet</h2><p>Finish a first lesson, and questions will appear here.</p>${link("today","Back to today")}</div></div>`;
  if(r.i>=r.qs.length)return vResult(r);
  const q=r.qs[r.i],a=r.a[r.i],exam=r.kind==="exam",done=a!=null;
  return `<div class="quiz"><p class="count">Question ${r.i+1} of ${r.qs.length}</p>${bar(r.i+(done?1:0),r.qs.length)}<h2 tabindex="-1" id="q">${md(q.q)}</h2>
  <div class="opts">${q.o.map((o,j)=>{const c=!done?"":exam?(j===a?"picked":""):o===q.ok?"good":j===a?"bad":"";
    return `<button type="button" class="${c}" data-a="pick" data-v="${j}"${done&&!exam?" disabled":""}>${md(o)}${c==="good"?"<b>Right answer</b>":c==="bad"?"<b>Your answer</b>":""}</button>`}).join("")}</div>
  ${done&&!exam?`<div class="why">${ada(q.o[a]===q.ok?"wow":"sad")}<div><strong>${q.o[a]===q.ok?"Yes!":"Not quite."}</strong><p>${md(q.why)}</p>${r.kind!=="lesson"&&q.l&&q.o[a]!==q.ok?`<p><a href="#l-${q.l}">Read the lesson again: ${esc(LBY[q.l].t)}</a></p>`:""}</div></div>`:""}
  <div class="tools">${done?btn("next",r.i+1<r.qs.length?"Next question":exam?"Hand in the exam":"See the result","btn"):""}</div></div>`;
}
const score=r=>{const n=r.qs.filter((q,i)=>q.o[r.a[i]]===q.ok).length;return [n,Math.round(n/r.qs.length*100)]};
function finish(r){
  if(r.end)return;r.end=1;const [n,p]=score(r);
  if(r.kind==="exam"){r.qs.forEach((q,i)=>mark(q.k,q.o[r.a[i]]===q.ok));
    const e=S.progress.exams[r.id];S.progress.exams[r.id]={best:Math.max(e?.best||0,p),last:p,t:day()};save("progress");log("exam",n*2+(p>=75?30:0))}
  if(r.kind==="lesson"){const was=S.progress.lessons[r.id],stale=was?.next<=day();r.first=!was;
    if(n>=2){passLesson(r.id,p);log(stale?"refresh":"lesson",was?10:20)}else log("",5)}
  if(r.kind==="mix")log("mix",10);
  if(r.kind==="mistakes")log("mistakes",5);
}
function vResult(r){
  const [n,p]=score(r),wrong=r.qs.filter((q,i)=>q.o[r.a[i]]!==q.ok),ok=r.kind==="exam"?p>=75:n>=r.qs.length*.6;
  const nx=nextLesson();
  const msg=r.kind==="lesson"?(n>=2?(r.first?`Lesson done. Its ${LBY[r.id].terms.length} terms are now in your review cards, and the lesson comes back in a week.`:"Refreshed. This lesson will come back later, after a longer pause."):"Read the lesson once more, then try again. You need two good answers.")
    :r.kind==="exam"?(ok?"You passed. Look at the questions below if you missed any.":"Not yet. You need 75%. Read the summary, then come back.")
    :r.kind==="mistakes"?`${many(missed().length,"mistake")} left in your notebook.`:"Your mistakes went into your notebook. They will come back.";
  const acts=r.kind==="lesson"?(n>=2&&nx?link("l-"+nx.id,"Next lesson")+link("today","Back to today","btn soft"):btn("step","Read the lesson again","btn","learn")+btn("again","Try again","btn soft"))
    :r.kind==="exam"?link(r.id==="final"?"course":"sum-"+r.id,r.id==="final"?"Back to the course":"Open the summary")+btn("again","Take it again","btn soft")
    :btn("again","Ten more questions")+link("today","Back to today","btn soft");
  return `<div class="result"><div class="score">${ada(ok?"wow":"think")}<div><h2 tabindex="-1" id="q">${n} of ${r.qs.length}</h2><p>${msg}</p><div class="tools">${acts.replace('class=""','class="btn"')}</div></div></div>
  ${wrong.length?`<h3>To remember</h3><ul class="wrong">${wrong.map(q=>`<li><strong>${md(q.q)}</strong><p>Right answer: ${md(q.ok)}</p><p>${md(q.why)}</p>${r.kind==="lesson"||!q.l?"":`<a href="#l-${q.l}">${esc(LBY[q.l].t)}</a>`}</li>`).join("")}</ul>`:""}</div>`;
}
function startRun(kind,id=""){
  const seen=LES.filter(l=>passed(l.id));let ks=[];
  if(kind==="mix"){const bad=pick(missed(),3),pool=seen.length?seen:[];ks=[...bad,...pick([...quizKeys(pool),...pick(own(),6),...pick(termKeys(pool),pool.length*2)].filter(k=>!bad.includes(k)),10-bad.length)];ks=shuffle(ks)}
  if(kind==="mistakes")ks=pick(missed(),10);
  if(kind==="lesson")return openQuiz(id);
  if(kind==="exam"){const ls=id==="final"?LES:MBY[id].L,n=id==="final"?30:12,q=pick(quizKeys(ls),n*2/3);
    ks=shuffle([...q,...pick(termKeys(ls),n-q.length)])}
  R.run=make(ks,{kind,id});
}
function vRunPage(kind,id,title,text,line=""){
  if(!R.run||R.run.kind!==kind||R.run.id!==id)startRun(kind,id);
  return `<section class="head ${line}"><div class="wrap">${crumb(kind==="exam"&&id!=="final"?"m-"+id:kind==="mistakes"?"review":"practice",kind==="exam"&&id!=="final"?MBY[id].t:kind==="mistakes"?"review":"practice")}<h1>${title}</h1><p>${text}</p></div></section><section class="band"><div class="wrap" id="run">${vRun()}</div></section>`;
}

/* ---------- Review cards ---------- */
function vReview(){
  const due=dueCards(),known=Object.keys(S.cards.c).length,bad=missed().length;
  if(!R.cards)return `<section class="band"><div class="wrap"><h1>Review</h1><p class="lead">A card comes back after 1, 3, 7, 30, then 90 days. Each good answer sends it further away.</p>
   ${known?`<div class="due">${ada(due.length?"happy":"wow")}<div><p class="big">${due.length}<small> ${due.length===1?"card":"cards"} due today</small></p>${due.length?btn("cards",`Start${due.length>20?" with 20 cards":""}`,"btn","due"):"<p>All done for today. The next cards arrive when you are about to forget them.</p>"}${btn("cards","Practise ten random cards","btn soft","any")}</div></div>
   <h2>Where your terms are</h2><div class="boxes">${[1,2,3,4,5].map(b=>{const n=Object.values(S.cards.c).filter(c=>c[0]===b).length;return `<div><strong>${n}</strong><span>${["","New or forgotten","3 days","1 week","1 month","3 months"][b]}</span>${bar(n,known)}</div>`}).join("")}</div>`
   :`<div class="empty">${ada("happy")}<div><h2>Your cards arrive with your lessons</h2><p>When you pass the questions of a lesson, its terms come here and return just before you forget them.</p>${link("l-"+(nextLesson()||LES[0]).id,"Start a lesson")}</div></div>`}
   <h2>Mistakes notebook</h2><p>${bad?`${many(bad,"question")} to repair. A question leaves the notebook after three good answers.`:"Empty for now. Every wrong answer will be kept here until you know it."}</p>${bad?link("mistakes","Repair my mistakes"):""}</div></section>`;
  const c=R.cards;
  if(c.i>=c.q.length)return `<section class="band"><div class="wrap narrow"><div class="score">${ada("wow")}<div><h1 id="q" tabindex="-1">${many(c.n,"card")} reviewed</h1><p>${c.bad?`${many(c.bad,"card")} forgotten: back tomorrow.`:"You remembered everything."}</p><div class="tools">${dueCards().length?btn("cards","Continue","btn","due"):""}${link("today","Back to today","btn soft")}</div></div></div></div></section>`;
  const t=term(c.q[c.i]),front=c.i%2===0;
  return `<section class="band"><div class="wrap narrow"><h1 class="sr">Review cards</h1><p class="count">Card ${c.i+1} of ${c.q.length}</p>${bar(c.i,c.q.length)}
   <div class="card ${t.l.m.line[1]}"><p class="from">${esc(t.l.m.s)}</p>${front?`<h2 id="q" tabindex="-1">${esc(t.t)}</h2><p>What does it mean?</p>`:`<h2 id="q" tabindex="-1" class="def">${esc(t.d)}</h2><p>Which term is it?</p>`}
   ${c.back?`<div class="answer"><p><strong>${esc(front?t.d:t.t)}</strong> ${speak(front?t.t+". "+t.d:t.t)}</p>${t.f?fr(t):""}${t.l.id?`<p>${md(t.l.idea)}</p><a href="#l-${t.l.id}">${esc(t.l.t)}</a>`:""}</div>`:""}</div>
   <div class="grades">${c.back?`${btn("grade","I forgot","bad",0)}${btn("grade","It was hard","mid",1)}${btn("grade","I knew it","good",2)}`:btn("flip","Show the answer","btn")}</div></div></section>`;
}

/* ---------- Practice ---------- */
function vPractice(){
  const g=S.progress.games,f=S.progress.exams.final;
  const box=(h,t,d,x="")=>`<a class="mod" href="#${h}"><strong>${t}</strong><span>${d}</span>${x?`<em>${x}</em>`:""}</a>`;
  return `<section class="band"><div class="wrap"><h1>Practice</h1><p class="lead">Different ways to pull the same knowledge out of your memory.</p>
  <div class="line amber"><h2>Do it yourself</h2><div class="mods">${box("ex","Exercises","Write code that really runs, find the wrong line, put steps in order, compute.",`${EXOS.filter(e=>exDone(e.id)).length} of ${EXOS.length} solved`)}${box("labs","Moving diagrams","Change a number, press a button, and watch what happens.",many(LABS.length,"diagram"))}${box("int","Interview","Five questions, ninety seconds each, then a model answer.",many(Object.keys(S.progress.int).length,"question")+` answered of ${INTERVIEW.length}`)}${box("mine","My own courses","Your notes and your cards.",many(Object.keys(S.mine.c).length,"card"))}</div></div>
  <div class="line blue"><h2>Train your memory</h2><div class="mods">${box("mix","Mixed questions","Ten questions from all your lessons, starting with your mistakes.")}${box("explain","Explain it","Write an idea in your own words, then compare. The best preparation for an interview.",many(Object.keys(S.progress.explain).length,"explanation")+" written")}${box("match","Match","Connect six terms with their meaning as fast as you can.",g.match?`Best time: ${g.match} seconds`:"")}${box("speed","Speed round","Sixty seconds. True or false?",g.speed?`Best score: ${g.speed}`:"")}</div></div>
  <div class="line red"><h2>Test yourself</h2><div class="mods">${MODS.map(m=>{const e=S.progress.exams[m.id];return box("exam-"+m.id,esc(m.s)+" exam","12 questions",e?`Best score: ${e.best}%`:"")}).join("")}${box("exam-final","Final exam","30 questions from the whole course.",f?`Best score: ${f.best}%`:"")}</div></div>
  <div class="line green"><h2>Build</h2><div class="mods">${PROJECTS.map(p=>{const n=(S.progress.projects[p.id]||[]).filter(Boolean).length;return box("p-"+p.id,esc(p.t),esc(p.d),`${n} of ${p.steps.length} steps`)}).join("")}</div></div></div></section>`;
}
function vProject(id){
  const p=PROJECTS.find(p=>p.id===id);if(!p)return vLost();const d=S.progress.projects[id]||[];
  return `<section class="head green"><div class="wrap">${crumb("practice","practice")}<h1>${esc(p.t)}</h1><p>${esc(p.d)}</p></div></section><section class="band"><div class="wrap two"><div><h2>Steps</h2><ul class="steps">${p.steps.map(([t,h],i)=>`<li><label><input type="checkbox" id="st-${id}-${i}" data-step="${i}"${d[i]?" checked":""}><span>${md(t)}<small>${md(h)}</small></span></label></li>`).join("")}</ul></div>
  <div class="side"><h2>You will use</h2><p>${esc(p.learn)}.</p><h3>Lessons to read again</h3><ul>${p.mods.map(i=>`<li><a href="#m-${i}">${esc(MBY[i].t)}</a></li>`).join("")}</ul><h3>When you are stuck</h3><p>Copy this request, and paste it into any AI assistant. It asks for help, not for the solution.</p>${btn("askhelp","Copy the request","btn soft",id)}</div></div></section>`;
}
const pool=()=>{const k=knownTerms();return k.length>=12?k:TERMS.filter(t=>t.l.m.i===(nextLesson()||LES[0]).m.i)};
function vMatch(){
  const g=R.match;
  if(!g){const s=[];for(const t of shuffle(pool()))if(s.length<6)s.push(t.k);R.match={l:shuffle(s),r:shuffle(s),ok:[],sel:null,t0:Date.now(),miss:0};return vMatch()}
  const end=g.ok.length===6,cell=(k,side)=>`<button type="button" data-a="match" data-v="${side}|${k}" class="${g.ok.includes(k)?"gone":g.sel===side+"|"+k?"sel":g.bad?.includes(side+"|"+k)?"bad":""}"${g.ok.includes(k)?" disabled":""}>${esc(side==="l"?term(k).t:term(k).d)}</button>`;
  return `<section class="band"><div class="wrap">${crumb("practice","practice")}<h1>Match</h1>${end?`<div class="score">${ada("wow")}<div><h2 id="q" tabindex="-1">${g.time} seconds</h2><p>${g.miss?many(g.miss,"wrong pair"):"No mistake at all."}</p><div class="tools">${btn("newmatch","Play again","btn")}${link("practice","Back to practice","btn soft")}</div></div></div>`
   :`<p class="lead">Choose a term, then its meaning.</p><div class="match"><div>${g.l.map(k=>cell(k,"l")).join("")}</div><div>${g.r.map(k=>cell(k,"r")).join("")}</div></div>`}</div></section>`;
}
function speedNext(){const p=pool(),t=pick(p,1)[0],truth=Math.random()<.5,o=truth?t:pick(p.filter(x=>x.k!==t.k),1)[0];R.speed.cur={t:t.t,d:o.d,ok:truth,real:t.d}}
function vSpeed(){
  const g=R.speed;
  const top=`<section class="band"><div class="wrap narrow">${crumb("practice","practice")}<h1>Speed round</h1>`;
  if(!g)return top+`<p class="lead">A term and a meaning. Do they go together? You have sixty seconds.</p>${btn("speedstart","Start","btn")}</div></section>`;
  const left=Math.max(0,Math.ceil((g.end-Date.now())/1000));
  if(g.over)return top+`<div class="score">${ada(g.n>=12?"wow":"happy")}<div><h2 id="q" tabindex="-1">${many(g.n,"point")}</h2><p>${g.miss.length?"Look at these again:":"Not a single mistake."}</p></div></div>${g.miss.length?`<dl class="terms">${g.miss.slice(0,8).map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`:""}<div class="tools">${btn("speedstart","Play again","btn")}${link("practice","Back to practice","btn soft")}</div></div></section>`;
  return top+`<p class="count"><b id="left">${left}</b> seconds left, ${many(g.n,"point")}</p><div class="card blue"><h2 id="q" tabindex="-1">${esc(g.cur.t)}</h2><p>${esc(g.cur.d)}</p></div><div class="grades">${btn("speed","False","bad","0")}${btn("speed","True","good","1")}</div></div></section>`;
}
function vExplain(){
  const done=LES.filter(l=>passed(l.id)),l=LBY[R.ex?.id]||pick(done.length?done:[LES[0]],1)[0];R.ex=R.ex||{id:l.id,open:0};
  const old=S.progress.explain[l.id];
  return `<section class="band"><div class="wrap">${crumb("practice","practice")}<h1>Explain it: ${esc(l.t)}</h1><p class="lead">Imagine an interview. Answer in three or four sentences, without looking at the lesson.</p>
  <label for="ex">Your explanation</label><textarea id="ex" rows="6" data-draft>${esc(R.ex.txt??"")}</textarea>
  <div class="tools">${R.ex.open?"":btn("reveal","Compare with the lesson","btn")}${btn("newex","Another idea","btn soft")}</div>
  ${R.ex.open?`<div class="two"><div><h2>The idea</h2><p class="idea">${md(l.idea)}</p><p>${md(l.like)}</p><p><a href="#l-${l.id}">Open the lesson</a></p></div><div><h2>Did you use these words?</h2><ul class="steps">${l.terms.map(([t,d],i)=>`<li><label><input type="checkbox" id="ex-${i}"><span>${esc(t)}<small>${esc(d)}</small></span></label></li>`).join("")}</ul>${btn("askfix","Copy my text with a request for correction","btn soft",l.id)}</div></div>`:""}
  ${old&&!R.ex.open?`<h2>What you wrote on ${esc(old.t)}</h2><p class="mine">${esc(old.x)}</p>`:""}</div></section>`;
}

/* ---------- Glossary, progress, welcome ---------- */
function vGlossary(){
  return `<section class="band"><div class="wrap"><h1>Glossary</h1><p class="lead">${TERMS.length} terms. Search in English or in French.</p><div class="find"><label for="find" class="sr">Search a term</label><input id="find" type="search" placeholder="Search: overfitting, jeton, volume…" value="${esc(R.find||"")}" autocomplete="off">${frBtn()}</div><div id="found">${found()}</div></div></section>`;
}
const plain=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function found(){
  const f=plain(R.find||"").trim(),l=TERMS.filter(t=>!f||plain(t.t+" "+t.f+" "+t.d).includes(f)).sort((a,b)=>(f?plain(b.t).startsWith(f)-plain(a.t).startsWith(f):0)||a.t.localeCompare(b.t,"en",{sensitivity:"base"}));
  if(!l.length)return `<p>No term matches “${esc(R.find)}”. Try a shorter word.</p>`;
  return `<dl class="gloss">${l.map(t=>`<div><dt>${esc(t.t)}${fr(t)}</dt><dd>${esc(t.d)} <a href="#l-${t.l.id}">${esc(t.l.t)}</a></dd></div>`).join("")}</dl>`;
}
function vProgress(){
  const days=[...Array(28)].map((_,i)=>addDays(day(),i-27)),max=Math.max(60,...days.map(d=>S.days.d[d]?.x||0));
  return `<section class="band"><div class="wrap"><h1>Your progress</h1><dl class="stats"><div><dt>Points</dt><dd>${points()}</dd></div><div><dt>Days in a row</dt><dd>${streak()}</dd></div><div><dt>Lessons</dt><dd>${LES.filter(l=>passed(l.id)).length}<small> of ${LES.length}</small></dd></div><div><dt>Exams passed</dt><dd>${MODS.filter(m=>examOk(m.id)).length}<small> of ${MODS.length}</small></dd></div><div><dt>Exercises</dt><dd>${EXOS.filter(e=>exDone(e.id)).length}<small> of ${EXOS.length}</small></dd></div></dl>
  <h2>The last four weeks</h2><div class="weeks" role="img" aria-label="Points per day over the last 28 days: ${days.filter(d=>S.days.d[d]?.x).length} active days">${days.map(d=>{const x=S.days.d[d]?.x||0;return `<span title="${d}: ${x} points"><i style="height:${x?Math.max(8,x/max*100):0}%"></i></span>`}).join("")}</div><p class="ends"><span>${parseDay(days[0]).toLocaleDateString("en-GB",{day:"numeric",month:"long"})}</span><span>Today</span></p>
  <div class="two"><div><h2>By module</h2><ul class="bymod">${MODS.map(m=>`<li class="${m.line[1]}"><a href="#m-${m.id}">${esc(m.t)}</a>${bar(modDone(m),m.L.length)}<span>${modDone(m)} of ${m.L.length}</span></li>`).join("")}</ul></div><div><h2>Settings</h2>${form(0)}</div></div></div></section>`;
}
function form(first){
  const p=S.profile,o=(n,v,t,d,c)=>`<label class="choice"><input type="radio" name="${n}" id="${n}-${v}" value="${v}"${c?" checked":""}><span>${t}${d?`<small>${d}</small>`:""}</span></label>`;
  return `<form id="setup"><label for="name">Your first name</label><input id="name" name="name" type="text" maxlength="30" autocomplete="given-name" value="${esc(p.name||"")}">
  <fieldset><legend>Where do you get on?</legend>${[["how-computers-work","From the beginning","Computers, Linux, Python, Git, databases"],["web-front-end","At web, APIs and Docker","I already write Python"],["maths-and-statistics-for-ai","At maths and machine learning","I want to understand models first"],["large-language-models","At modern AI","LLMs, RAG and agents, straight away"]].map(([v,t,d],i,a)=>o("start",v,t,d,startId()===v||i===1&&startId()==="apis-and-fastapi"||i===2&&startId()==="machine-learning")).join("")}</fieldset>
  <fieldset><legend>How much each day?</legend>${o("goal",30,"A little, about 10 minutes","",p.goal===30)}${o("goal",60,"Steady, about 20 minutes","",!p.goal||p.goal===60)}${o("goal",100,"A lot, 30 minutes or more","",p.goal===100)}</fieldset>
  <label class="choice"><input type="checkbox" id="frhelp" name="fr"${p.fr?" checked":""}><span>Show the French word next to each term</span></label><button class="btn">${first?"Start the journey":"Save my settings"}</button></form>`;
}
function vWelcome(){return `<section class="hero"><div class="wrap"><div class="hello">${ada("wow")}<div><h1>I’m Ada. Let’s learn tech, and this time, remember it.</h1><p>${MODS.length} stations, from how a computer works to AI agents. Short lessons, and reviews that come back just before you forget.</p></div></div><div class="mapw">${metro(5)}</div><div class="mapn">${metro(3)}</div></div></section><section class="band"><div class="wrap narrow"><h2>Prepare your ticket</h2>${form(1)}</div></section>`}
const vLost=()=>`<section class="band"><div class="wrap"><div class="empty">${ada("think")}<div><h1>This station does not exist</h1><p>The address may have changed.</p>${link("course","Open the course")}</div></div></div></section>`;

/* ---------- Routing ---------- */
const VIEWS={today:vToday,course:vCourse,m:vModule,sum:vSummary,l:vLesson,review:vReview,practice:vPractice,p:vProject,match:vMatch,speed:vSpeed,explain:vExplain,glossary:vGlossary,progress:vProgress,welcome:vWelcome,
  mix:()=>vRunPage("mix","","Mixed questions","From all the lessons you have done.","blue"),mistakes:()=>vRunPage("mistakes","","Repair your mistakes","Three good answers, and a question leaves the notebook.","blue"),
  exam:id=>id==="final"?vRunPage("exam",id,"Final exam","30 questions from the whole course. The answers come at the end.","red"):MBY[id]?vRunPage("exam",id,esc(MBY[id].t)+" exam","12 questions. The answers come at the end.",MBY[id].line[1]):vLost()};
function parse(){const h=location.hash.slice(1)||"today",i=h.indexOf("-"),a=i<0?h:h.slice(0,i);return VIEWS[a]?[a,i<0?"":h.slice(i+1)]:h==="app"?view:["today",""]}
function render(focus){
  if(!S.profile.done)view=["welcome",""];else if(view[0]==="welcome")view=["today",""];
  app.innerHTML=VIEWS[view[0]](view[1]);
  const tab=TABOF[view[0]]||view[0];
  $("#nav").innerHTML=S.profile.done?NAV.map(([k,t])=>`<a href="#${k}"${k===tab?' aria-current="page"':""}>${icon(k)}<span>${t}</span></a>`).join(""):"";
  document.body.classList.toggle("first",!S.profile.done);
  if(focus)$("#q")?.focus({preventScroll:true});
}
function go(){
  const old=view.join("-");view=parse();stopVoice();
  if(view.join("-")!==old){
    clearInterval(tick);R.cards=null;R.match=null;R.speed=null;R.ex=null;R.x=null;R.lab=null;R.int=null;R.del=null;clearTimeout(xT);
    if(view[0]==="l"&&R.les!==view[1])R={...R,les:view[1],step:"learn",run:null};
    else if(view[0]!=="l")R.run=null,R.les=null;
    scrollTo(0,0)}
  render();
  if(view.join("-")!==old){const h=$("h1",app);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
}
addEventListener("hashchange",go);

/* ---------- Actions ---------- */
const copy=async(t,ok)=>{try{await navigator.clipboard.writeText(t);toast(ok)}catch{toast("Copying is blocked here. Select the text and copy it by hand.")}};
function endSpeed(){clearInterval(tick);const g=R.speed;if(!g||g.over)return;g.over=1;S.progress.games.speed=Math.max(S.progress.games.speed||0,g.n);save("progress");log("game",Math.min(g.n,15));render(1)}
const ACT={
  step(v){if(v==="quiz")openQuiz(view[1]);else{R.step=v;R.les=view[1]}render(1);scrollTo(0,0)},
  refresh(){const l=staleLessons()[0];if(!l)return;R={les:l.id,step:"quiz"};openQuiz(l.id)},
  say:v=>say(v),read(){const l=LBY[view[1]];say([l.t+".",l.idea,...l.body.split("\n").filter(x=>x.trim()).map(x=>x.replace(/^\* /,"")),l.like,l.trap])},
  copy(v,b){copy($("code",b.closest("figure")).textContent,"Code copied")},
  fr(){S.profile.fr=!S.profile.fr;save("profile");render()},
  pick(v){const r=R.run,ex=r.kind==="exam";if(r.a[r.i]!=null&&!ex)return;r.a[r.i]=+v;const q=r.qs[r.i];
    if(!ex){const ok=q.o[v]===q.ok;mark(q.k,ok);if(ok)log("",1)}render();$('[data-a="next"]')?.focus({preventScroll:true})},
  next(){const r=R.run;if(r.a[r.i]==null)return;if(++r.i>=r.qs.length)finish(r);render(1);scrollTo(0,0)},
  again(){const r=R.run;startRun(r.kind,r.id);render(1);scrollTo(0,0)},
  cards(v){const q=v==="due"?shuffle(dueCards()).slice(0,20):pick(Object.keys(S.cards.c).filter(k=>term(k)),10);R.cards={q,i:0,n:0,bad:0,again:{},free:v!=="due"};render(1);scrollTo(0,0)},
  flip(){R.cards.back=1;render();$('.grades [data-v="2"]')?.focus({preventScroll:true})},
  grade(v){const c=R.cards,k=c.q[c.i];if(!c.back)return;v=+v;
    if(!c.again[k]){if(!c.free||v===0)gradeCard(k,v);c.n++;if(v===0)c.bad++;log("",1)}
    if(v===0&&!(c.again[k]>1)){c.q.push(k);c.again[k]=(c.again[k]||0)+1}
    c.back=0;c.i++;if(c.i>=c.q.length&&!c.free&&!dueCards().length)log("cards",5);render(1)},
  match(v){const g=R.match,[s,k]=v.split("|");g.bad=null;
    if(!g.sel||g.sel[0]===s)g.sel=g.sel===v?null:v;
    else{const k2=g.sel.slice(2);if(k2===k){g.ok.push(k);if(g.ok.length===6){g.time=Math.round((Date.now()-g.t0)/1000);const b=S.progress.games.match;S.progress.games.match=b?Math.min(b,g.time):g.time;save("progress");log("game",8)}}else{g.miss++;g.bad=[g.sel,v]}g.sel=null}
    const f=document.activeElement?.dataset?.v;render(g.ok.length===6);if(g.ok.length<6)$$(".match button").find(b=>b.dataset.v===f)?.focus({preventScroll:true})},
  newmatch(){R.match=null;render()},
  speedstart(){R.speed={end:Date.now()+60000,n:0,miss:[]};speedNext();clearInterval(tick);tick=setInterval(speedTick,250);render()},
  speed(v){const g=R.speed;if(!g||g.over)return;if((v==="1")===g.cur.ok)g.n++;else g.miss.push([g.cur.t,g.cur.real]);speedNext();render();$(`.grades [data-v="${v}"]`)?.focus({preventScroll:true})},
  reveal(){const t=$("#ex").value.trim();if(t.split(/\s+/).filter(Boolean).length<5){toast("Write at least one full sentence first.");$("#ex").focus();return}
    R.ex.txt=t;R.ex.open=1;S.progress.explain[R.ex.id]={x:t.slice(0,1500),t:day()};save("progress");log("explain",10);render()},
  newex(){const last=R.ex?.id;R.ex=null;for(let i=0;i<5;i++){render();if(R.ex.id!==last)break;if(i<4)R.ex=null}},
  askfix(v){copy(`I am a computer science student. I explained "${LBY[v].t}" from memory. Correct my explanation: first what is right, then what is wrong or missing, then one better version in simple English (4 sentences maximum). Also correct my English mistakes.\n\nMy explanation:\n${$("#ex").value}`,"Copied. Paste it into Claude or another assistant.")},
  askhelp(v){const p=PROJECTS.find(p=>p.id===v),d=S.progress.projects[v]||[],s=p.steps.find((_,i)=>!d[i])||p.steps.at(-1);copy(`I am a student and I am building this project: ${p.t}. ${p.d}\nI am stuck at this step: ${s[0].replace(/`/g,"")}\nDon't give me the full solution. Ask me what I have tried, then give me one hint at a time.`,"Copied. Paste it into Claude or another assistant.")}
};
function speedTick(){const g=R.speed;if(!g||g.over){clearInterval(tick);return}const l=Math.ceil((g.end-Date.now())/1000);if(l<=0)endSpeed();else if($("#left"))$("#left").textContent=l}
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b&&!b.disabled)ACT[b.dataset.a](b.dataset.v,b)});
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches("input,textarea,select"))return;
  const n="1234".indexOf(e.key);
  if(R.cards&&view[0]==="review"&&R.cards.i<R.cards.q.length){if(!R.cards.back&&e.key===" "&&!e.target.matches("button,a")){e.preventDefault();ACT.flip()}else if(R.cards.back&&n>=0&&n<3)ACT.grade(n)}
  else if(R.run&&n>=0&&e.key){const b=$$(".opts button")[n];if(b&&!b.disabled)b.click()}
});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="find"){R.find=t.value;$("#found").innerHTML=found()}if(t.id==="ex")R.ex.txt=t.value});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.step!=null){const id=view[1],a=S.progress.projects[id]||(S.progress.projects[id]=[]);const i=+t.dataset.step;for(let j=0;j<i;j++)a[j]??=0;a[i]=t.checked?1:0;save("progress");if(t.checked)log("project",10)}});
document.addEventListener("submit",e=>{e.preventDefault();if(e.target.id!=="setup")return;
  const f=new FormData(e.target),first=!S.profile.done;Object.assign(S.profile,{name:f.get("name").trim(),start:f.get("start"),goal:+f.get("goal"),fr:!!f.get("fr"),done:1});S.profile.since||=day();save("profile");
  if(first){view=["today",""];if(location.hash&&location.hash!=="#today")location.hash="today";else render();scrollTo(0,0)}else{render();toast("Settings saved")}});
$("#stop").addEventListener("click",stopVoice);

/* ---------- Start: called by start.js, after the other screens ---------- */
async function start(d){
  view=parse();
  if(d?.R){R=d.R;if(R.speed)R.speed=null}else if(view[0]==="l")R={les:view[1],step:"learn"};
  if(window.claude?.use)claude.use("tts").then(t=>{tts=t;t?.onState(e=>speaking(e.state!=="idle"));document.body.classList.toggle("novoice",!hasVoice())}).catch(()=>{});
  document.body.classList.toggle("novoice",!hasVoice());
  window.claude?.hot?.snapshot?.(()=>({R}));
  await connect(()=>{if(["today","course","m","progress","welcome","practice"].includes(view[0])&&!document.activeElement?.matches("input,textarea"))render()});
  showStatus();render();
}
