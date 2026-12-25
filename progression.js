/* Move the progress to another device or to the installed version: copy a text, paste it there. */
const PACK="TECH-WITH-ADA-1:";
const packed=()=>PACK+JSON.stringify(S);
/* Returns the saved data, or null when the text is not one of ours */
function unpack(t){try{t=t.trim();const i=t.indexOf(PACK),s=fill(JSON.parse(i<0?t:t.slice(i+PACK.length)));return s.profile.done&&typeof s.progress.lessons==="object"&&typeof s.cards.c==="object"&&typeof s.mine.c==="object"?s:null}catch{return null}}
const sizeOf=s=>`${many(LES.filter(l=>s.progress.lessons[l.id]?.ok).length,"lesson")}, ${many(Object.keys(s.cards.c).length,"card")}, ${many(Object.values(s.progress.ex).filter(x=>x.ok).length,"exercise")}`;
const moveBox=()=>`<section class="band" id="move"><div class="wrap narrow"><h2>Move my progress</h2><p>This page and the installed app don’t share their progress. Copy it here, then paste it there.</p><div class="tools">${btn("pcopy","Copy my progress","btn soft")}</div>
  <label for="pin">Paste a progress here</label><textarea id="pin" rows="3" spellcheck="false" autocomplete="off"></textarea><div class="tools">${btn("pload","Look at this progress","btn soft")}</div><div id="pmsg" role="status"></div></div></section>`;
function offer(s){R.back=s;$("#pmsg").innerHTML=s?`<p><strong>Found: ${sizeOf(s)}.</strong> It will replace what is here now: ${sizeOf(S)}.</p><div class="tools">${btn("pyes","Replace my progress","btn")}${btn("pno","Keep what I have","btn soft")}</div>`:"<p>This text is not a progress of Tech with Ada, or a part is missing.</p>"}
const progressV0=VIEWS.progress;VIEWS.progress=()=>progressV0()+moveBox();
Object.assign(ACT,{
  pcopy(){copy(packed(),"Progress copied. Paste it in the other version.")},
  pload(){offer(unpack($("#pin").value))},
  pno(){R.back=null;$("#pmsg").textContent=""},
  pyes(){if(!R.back)return;LS.set("before",S);S=clone(R.back);R={};Object.keys(S).forEach(k=>dirty.add(k));save("profile");render();scrollTo(0,0);toast("Your progress is here.")}
});
