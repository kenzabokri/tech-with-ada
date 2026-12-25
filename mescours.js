/* The learner's own courses: notes, and cards that join the same reviews */
const NMAX=10000,ALLMAX=80000;
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const cardsOf=n=>Object.entries(S.mine.c).filter(([,c])=>c.n===n);
const mineSize=()=>JSON.stringify(S.mine).length;
function vMine(id){
  const N=S.mine.n,ids=Object.keys(N).sort((a,b)=>N[b].u<N[a].u?-1:1);
  if(!id)return `<section class="band"><div class="wrap"><h1>My own courses</h1><p class="lead">Put here what your teachers say. Write a course, add its important words as cards, and Ada brings them back at the right moment, with the others.</p>
  <form id="newnote"><label for="nt">Name of a new course</label><div class="find"><input id="nt" type="text" maxlength="80" autocomplete="off" placeholder="Compilers, chapter 2"><button class="btn">Create it</button></div></form>
  ${ids.length?`<div class="mods">${ids.map(i=>`<a class="mod" href="#mine-${i}"><strong>${esc(N[i].t)}</strong><span>${esc(N[i].x.slice(0,110)||"No text yet")}${N[i].x.length>110?"…":""}</span><em>${many(cardsOf(i).length,"card")}</em></a>`).join("")}</div>`:`<div class="empty">${ada("happy")}<div><h2>Nothing here yet</h2><p>Write the name of a course above to begin.</p></div></div>`}</div></section>`;
  const n=N[id];if(!n)return vLost();const cs=cardsOf(id);
  return `<section class="head amber"><div class="wrap">${crumb("mine","my courses")}<h1>${esc(n.t)}</h1><p>${many(cs.length,"card")}. Everything you write is saved by itself.</p></div></section>
  <section class="band"><div class="wrap two"><div><label for="nx">My notes</label><textarea id="nx" class="notes" rows="16" maxlength="${NMAX}">${esc("\n"+n.x)}</textarea><p class="count" id="nlen">${n.x.length} of ${NMAX} characters</p>
   <div class="tools">${btn("nread","Listen","btn soft voice")}${btn("nask","Copy a request to make cards","btn soft")}${window.IA?btn("iacards","Ada, make cards from my notes","btn soft"):""}${btn("ndel",R.del===id?"Really delete this course and its cards?":"Delete this course","btn soft",id)}</div><div id="iar"></div></div>
  <div><h2>Its cards</h2><form id="newcards"><label for="nc">Add cards, one per line: word = meaning</label><textarea id="nc" rows="5" spellcheck="false" placeholder="lexer = the part of a compiler that cuts the code into tokens">${esc(R.nc?"\n"+R.nc:"")}</textarea><button class="btn">Add these cards</button></form>
  ${cs.length?`<dl class="terms own">${cs.map(([k,c])=>`<div><dt>${esc(c.t)}</dt><dd>${esc(c.d)} ${btn("cdel","Delete","linkish",k)}</dd></div>`).join("")}</dl>`:"<p>No card yet.</p>"}
  ${cs.length?btn("ncards","Practise these cards now","btn soft",id):""}</div></div></section>`;
}
/* "word = meaning", "word : meaning" or a tab copied from a table */
const readCards=t=>t.split("\n").map(l=>l.replace(/^\s*[-*•]\s+/,"").trim()).filter(Boolean).map(l=>{const m=l.match(/^(.{1,80}?)(?:\s*=\s*|\t+|\s*:\s+|\s+[–—-]\s+)(.+)$/);return m?[m[1].trim(),m[2].trim().slice(0,400)]:[l]});
function addCards(note,list){let n=0;for(const [t,d] of list){if(!d||Object.values(S.mine.c).some(c=>c.n===note&&c.t.toLowerCase()===t.toLowerCase()))continue;
    const id=newId()+n;S.mine.c[id]={t,d,n:note};S.cards.c["my!"+id]=[1,day()];n++}
  if(n)save("mine","cards");return n}
VIEWS.mine=vMine;
Object.assign(ACT,{
  ndel(id){if(R.del!==id){R.del=id;render();$('[data-a="ndel"]').focus({preventScroll:true});return}
    cardsOf(id).forEach(([k])=>{delete S.mine.c[k];delete S.cards.c["my!"+k];delete S.notebook.err["my!"+k]});delete S.mine.n[id];R.del=null;save("mine","cards","notebook");toast("Course deleted.");location.hash="mine"},
  cdel(k){delete S.mine.c[k];delete S.cards.c["my!"+k];delete S.notebook.err["my!"+k];save("mine","cards","notebook");render()},
  nread(){say(S.mine.n[view[1]].x.split("\n"))},
  nask(){copy(`From my course notes below, make the 8 most useful revision cards. Answer only with lines in this form: word = short meaning in simple English (15 words maximum).\n\n${S.mine.n[view[1]].x}`,"Copied. Paste it into an assistant, then paste its lines in the box for cards.")},
  ncards(id){const q=shuffle(cardsOf(id).map(([k])=>"my!"+k)).slice(0,20);location.hash="review";setTimeout(()=>{R.cards={q,i:0,n:0,bad:0,again:{},free:true};render(1)},60)}
});
let nT=0;
const keepNote=()=>{clearTimeout(nT);nT=0;save("mine")};
document.addEventListener("input",e=>{const t=e.target;
  if(t.id==="nx"){const n=S.mine.n[view[1]];if(mineSize()-n.x.length+t.value.length>ALLMAX){$("#nlen").textContent="Your courses are full. Delete an old one before you write more.";return}
    n.x=t.value;n.u=new Date().toISOString();$("#nlen").textContent=`${n.x.length} of ${NMAX} characters`;clearTimeout(nT);nT=setTimeout(keepNote,1200)}
  if(t.id==="nc")R.nc=t.value});
addEventListener("pagehide",()=>{if(nT)keepNote()});addEventListener("hashchange",()=>{if(nT)keepNote()});
document.addEventListener("submit",e=>{const f=e.target;
  if(f.id==="newnote"){const t=$("#nt").value.trim();if(!t){toast("Give it a name first.");return}
    if(mineSize()>ALLMAX){toast("Your courses are full. Delete an old one first.");return}
    const id=newId();S.mine.n[id]={t,x:"",u:new Date().toISOString()};save("mine");location.hash="mine-"+id}
  if(f.id==="newcards"){const l=readCards($("#nc").value),bad=l.filter(x=>!x[1]).map(x=>x[0]),n=mineSize()>ALLMAX?0:addCards(view[1],l);if(n)log("own",Math.min(n,10));
    R.nc=bad.join("\n");render();toast(bad.length?`${many(n,"card")} added. ${many(bad.length,"line")} without = or : stayed in the box.`:n?`${many(n,"card")} added. Your first review is today.`:"Nothing new to add.")}
});
