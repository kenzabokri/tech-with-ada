/* Moving diagrams: change something, and watch. Each lab: id, title, d(escription), l(essons), start(), draw(state), see (what to notice), try (questions) */
const slide=(k,label,min,max,step,v,show)=>`<label class="slide" for="lab-${k}"><span>${label}: <b id="labv-${k}">${show??v}</b></span><input type="range" id="lab-${k}" data-lab="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
const lab=(v,t,c="btn soft")=>btn("lab",t,c,v);
const svg=(w,h,label,inner)=>`<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const fix=(n,d=2)=>Number.isFinite(n)?(Math.abs(n)<.5*10**-d?0:n).toFixed(d):"too large";
/* always the same "random" numbers, so that everybody sees the same picture */
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;

/* 1. gradient descent */
const GF=w=>.06*w**4-.75*w*w+.45*w+3.2,GD=w=>.24*w**3-1.5*w+.45;
const GX=w=>300+w*68,GY=v=>280-v*42;
/* 2. overfitting: least squares on a polynomial, solved with a small ridge to keep numbers stable */
const PTS=(()=>{const r=seeded(77),g=()=>(r()+r()+r()+r()-2)*.32,f=x=>Math.sin(x*2.6)*.8,o=[];for(let i=0;i<22;i++){const x=-1+2*(i+.3+r()*.4)/22;o.push([x,f(x)+g(),i%2])}return o})();
function fitPoly(p,deg){
  const n=deg+1,A=[...Array(n)].map((_,i)=>[...Array(n+1)].map((_,j)=>p.reduce((s,[x,y])=>s+x**i*(j<n?x**j:y),0)+(i===j?1e-9:0)));
  for(let i=0;i<n;i++){let k=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[k][i]))k=r;[A[i],A[k]]=[A[k],A[i]];
    for(let r=0;r<n;r++)if(r!==i){const q=A[r][i]/A[i][i];for(let c=i;c<=n;c++)A[r][c]-=q*A[i][c]}}
  const w=A.map((r,i)=>r[n]/r[i]);return x=>w.reduce((s,a,i)=>s+a*x**i,0);
}
const FITS=[...Array(10)].map((_,d)=>{const tr=PTS.filter(p=>!p[2]),te=PTS.filter(p=>p[2]),f=fitPoly(tr,d),e=s=>s.reduce((a,[x,y])=>a+(f(x)-y)**2,0)/s.length;return {f,tr:e(tr),te:e(te)}});
/* 3. threshold */
const MAILS=(()=>{const r=seeded(4242),o=[];for(let i=0;i<40;i++){const spam=i<16,m=spam?.68:.32;o.push([Math.min(.985,Math.max(.015,m+(r()+r()+r()-1.5)*.42)),spam?1:0])}return o})();
/* 4. temperature */
const NEXT=[["sofa",3.2],["floor",2.5],["bed",2.3],["roof",1.2],["keyboard",.7],["moon",-1]];
function probsOf(t,p){const e=NEXT.map(([,s])=>Math.exp(s/t)),z=e.reduce((a,b)=>a+b),q=e.map(x=>x/z);let c=0;const keep=q.map(x=>{const k=c<p-1e-9;c+=x;return k}),y=q.reduce((a,x,i)=>a+(keep[i]?x:0),0);return q.map((x,i)=>keep[i]?x/y:0)}
/* 5. RAG */
const CH=[["Refunds are possible for 30 days with the receipt.",150,90,"Refunds"],["Send the parcel back with the free label.",205,150,"Returns"],["Delivery takes 3 to 5 working days.",400,95,"Delivery"],["Express delivery costs 9 dinars.",455,160,"Express"],["The shop opens at 9 and closes at 19.",120,270,"Hours"],["Gift cards are valid for one year.",265,240,"Gift cards"],["To change your password, open your profile.",465,285,"Password"]];
const QS=[["Can I get my money back?",225,70,"Yes, for 30 days, if you have the receipt [1]. A free label lets you send the parcel back [2]."],["When will my parcel arrive?",350,60,"In 3 to 5 working days [1]. Express delivery costs 9 dinars [2]."],["Who is the president of the company?",350,290,"I can’t find it in the documents."]];
const near=q=>CH.map((c,i)=>[Math.hypot(c[1]-q[1],c[2]-q[2]),i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]);
/* 6. agent */
const AG=[["user","Goal","Will I need an umbrella in Tunis tomorrow? If yes, add it to my list."],["model","The model thinks","I need the weather first. I ask for the tool weather(city=\"Tunis\", day=\"tomorrow\")."],["code","Your code checks","weather is allowed, and the arguments are valid. I run it."],["tool","The tool answers","{\"rain\": 80, \"temp\": 14}"],["model","The model thinks","80% of rain: yes. Now I ask for add_item(text=\"umbrella\")."],["code","Your code checks","add_item changes something, but it is small and can be undone. Allowed."],["tool","The tool answers","{\"ok\": true, \"items\": 4}"],["model","The model answers","Yes, take an umbrella: 80% chance of rain. I added it to your list."]];
/* 7. tokens: byte-pair encoding on the learner's own text */
const words0=t=>t.toLowerCase().split(/\s+/).filter(Boolean).slice(0,40).map(w=>[...w].slice(0,24));
function bestPair(ws){const c=new Map();ws.forEach(w=>{for(let i=0;i<w.length-1;i++){const k=w[i]+"\u0001"+w[i+1];c.set(k,(c.get(k)||0)+1)}});let b=null;c.forEach((n,k)=>{if(!b||n>b[1])b=[k,n]});return b&&b[1]>1?[...b[0].split("\u0001"),b[1]]:null}
const joinPair=(ws,[a,b])=>ws.map(w=>{const o=[];for(let i=0;i<w.length;i++)if(w[i]===a&&w[i+1]===b){o.push(a+b);i++}else o.push(w[i]);return o});
/* 8. docker layers: text, seconds, what makes it run again */
const DK={good:[["FROM python:3.12-slim",6,"base"],["COPY requirements.txt .",1,"req"],["RUN pip install -r requirements.txt",48,""],["COPY . .",1,"code"],["CMD uvicorn main:app",0,""]],bad:[["FROM python:3.12-slim",6,"base"],["COPY . .",1,"code"],["RUN pip install -r requirements.txt",48,""],["CMD uvicorn main:app",0,""]]};

const LABS=[
{id:"gradient",t:"The ball in the valley",d:"Gradient descent, one step at a time.",l:["loss-and-gradient-descent","derivatives-and-gradients"],
 start:()=>({w:3.1,lr:.1,way:[3.1]}),
 draw(s){const pts=[...Array(121)].map((_,i)=>{const w=-4.2+i*.07;return `${GX(w)} ${GY(GF(w))}`}).join("L"),ok=Math.abs(s.w)<4.3,g=GD(s.w);
  return svg(600,320,`Loss curve with two valleys. Weight ${fix(s.w)}, loss ${fix(GF(s.w))}`,`<path class="axis" d="M20 296H580"/><text x="580" y="314" text-anchor="end">weight w</text><text x="24" y="22">loss</text><path class="curve" d="M${pts}"/>${s.way.filter(w=>Math.abs(w)<4.3).map(w=>`<circle class="trail" cx="${GX(w)}" cy="${GY(GF(w))}" r="5"/>`).join("")}${ok?`<circle class="ball" cx="${GX(s.w)}" cy="${GY(GF(s.w))}" r="12"/>`:'<text x="300" y="60" text-anchor="middle" class="alert">The ball jumped out: the steps are too large</text>'}`)
  +`<p class="read">Step ${s.way.length-1}. Weight <b>${fix(s.w)}</b>, slope <b>${fix(g)}</b>, loss <b>${fix(GF(s.w))}</b></p>`
  +slide("lr","Learning rate",.01,1,.01,s.lr,fix(s.lr))+`<div class="tools">${lab("step","One step","btn")}${lab("ten","Ten steps")}${lab("left","Start on the left")}${lab("right","Start on the right")}</div>`},
 act(s,v){const go=()=>{if(Math.abs(s.w)<50){s.w-=s.lr*GD(s.w);s.way.push(s.w);if(s.way.length>41)s.way.shift()}};if(v==="step")go();if(v==="ten")for(let i=0;i<10;i++)go();if(v==="left"){s.w=-3.9;s.way=[s.w]}if(v==="right"){s.w=3.1;s.way=[s.w]}},
 see:"Each step goes down the slope: new w = w − learning rate × slope. Near the bottom the slope is small, so the steps become small by themselves.",
 tr:["Set 0.01 and press Ten steps. Why is it slow?","Set 0.60, start on the left, then press One step. In which valley does the ball arrive?","Now set 1.00, start on the left and press Ten steps. What happens?","Start on the right, then on the left. Do you reach the same valley?"]},
{id:"overfitting",t:"The curve that learns too much",d:"Underfitting and overfitting, with a slider.",l:["train-validation-test-and-overfitting"],
 start:()=>({deg:1}),
 draw(s){const F=FITS[s.deg],X=x=>300+x*265,Y=y=>150-y*88,c=[...Array(161)].map((_,i)=>{const x=-1+i/80;return `${X(x).toFixed(1)} ${Math.max(-40,Math.min(360,Y(F.f(x)))).toFixed(1)}`}).join("L"),mx=.42,b=(v,c)=>`<i class="${c}" style="height:${Math.min(100,v/mx*100)}%"></i>`;
  return svg(600,300,`Points and a curve of degree ${s.deg}`,`<path class="curve" d="M${c}"/>${PTS.map(([x,y,t])=>t?`<rect class="test" x="${X(x)-6}" y="${Y(y)-6}" width="12" height="12"/>`:`<circle class="train2" cx="${X(x)}" cy="${Y(y)}" r="7"/>`).join("")}`)
  +`<p class="read"><b class="k1">●</b> points for training, error <b>${fix(F.tr,3)}</b><br><b class="k2">■</b> new points, error <b>${fix(F.te,3)}</b></p>`+slide("deg","Freedom of the curve (degree)",0,9,1,s.deg)
  +`<h3>Error for each degree</h3><div class="pairs" role="img" aria-label="${FITS.map((f,i)=>`degree ${i}: training ${fix(f.tr)}, new points ${fix(f.te)}`).join("; ")}">${FITS.map((f,i)=>`<span class="${i===s.deg?"on":""}"><em>${b(f.tr,"k1")}${b(f.te,"k2")}</em>${i}</span>`).join("")}</div>`},
 see:"The error on the training points always goes down when the curve gets more freedom. The error on the new points goes down, then up again: that is overfitting.",
 tr:["Which degree gives the smallest error on the new points?","At degree 9, look at the ends of the curve. What does it follow: the shape or the noise?","At degree 0, are both errors large? What is this problem called?"]},
{id:"threshold",t:"Where do you draw the line?",d:"Move the threshold of a spam filter, and watch precision and recall.",l:["measuring-a-classifier"],
 start:()=>({th:.5}),
 draw(s){const y=n=>MAILS.filter(m=>m[1]===n),q=(a,b)=>MAILS.filter(m=>m[1]===a&&(m[0]>=s.th)===b).length,tp=q(1,true),fp=q(0,true),fn=q(1,false),tn=q(0,false),X=v=>30+v*540;
  const row=(n,base)=>{const seen={};return y(n).map(([v])=>{const k=Math.round(v*36);seen[k]=(seen[k]||0)+1;return `<circle class="${n?"spam":"ham"}" cx="${X(k/36)}" cy="${base-(seen[k]-1)*15}" r="6.500"/>`}).join("")};
  return svg(600,230,`40 emails placed by their spam score, threshold ${fix(s.th)}`,`<rect class="zone" x="${X(s.th)}" y="10" width="${X(1)-X(s.th)}" height="185"/>${row(1,90)}${row(0,185)}<path class="cut" d="M${X(s.th)} 6V200"/><path class="axis" d="M30 200H570"/><text x="30" y="220">score 0: surely normal</text><text x="570" y="220" text-anchor="end">score 1: surely spam</text><text x="32" y="24">spam</text><text x="32" y="120">normal</text>`)
  +slide("th","Threshold",.05,.95,.01,s.th,fix(s.th))
  +`<dl class="stats small"><div><dt>Precision</dt><dd>${tp+fp?Math.round(tp/(tp+fp)*100)+"%":"none"}</dd></div><div><dt>Recall</dt><dd>${Math.round(tp/(tp+fn)*100)}%</dd></div></dl>
  <p class="read">In the spam folder: <b>${tp}</b> real spam and <b>${fp}</b> normal emails by mistake.<br>In the inbox: <b>${tn}</b> normal emails and <b>${fn}</b> spam that got through.</p>`},
 see:"Everything on the right of the line goes to the spam folder. When you move the line to the right, the folder is cleaner (precision), but more spam gets through (recall).",
 tr:["Find a threshold with 100% precision. What recall is left?","For a test that finds a serious illness, on which side would you move the line?"]},
{id:"temperature",t:"The next word",d:"Temperature and top-p change the chances of each word.",l:["generation-settings"],
 start:()=>({t:1,p:1,n:NEXT.map(()=>0),last:-1}),
 draw(s){const p=probsOf(s.t,s.p),tot=s.n.reduce((a,b)=>a+b);
  return `<p class="saying">The cat sleeps on the <b>${s.last<0?"…":NEXT[s.last][0]}</b></p><div class="chances">${NEXT.map(([w],i)=>`<div class="${p[i]?"":"off"}"><span>${w}</span><span class="bar"><i style="width:${p[i]*100}%"></i></span><b>${Math.round(p[i]*100)}%</b><small>${s.n[i]?"drawn "+s.n[i]:""}</small></div>`).join("")}</div>`
  +slide("t","Temperature",.1,2,.1,s.t,fix(s.t,1))+slide("p","Top-p",.1,1,.05,s.p,fix(s.p))+`<div class="tools">${lab("one","Draw a word","btn")}${lab("many","Draw 100 words")}${lab("zero","Clear")}</div><p class="read">${tot?many(tot,"word")+" drawn.":""}</p>`},
 act(s,v){const d=()=>{const p=probsOf(s.t,s.p);let r=Math.random(),i=0;while(r>p[i]&&i<p.length-1)r-=p[i++];while(!p[i])i--;s.n[i]++;s.last=i};if(v==="one")d();if(v==="many")for(let i=0;i<100;i++)d();if(v==="zero"){s.n=NEXT.map(()=>0);s.last=-1}},
 see:"The scores of the model never change here. The temperature only makes the differences sharper (low) or flatter (high). Top-p removes the least likely words. The scores are invented for this example.",
 tr:["At 0.1, draw 100 words. How many different words do you get?","At 2.0, does the moon appear?","Keep 2.0 and lower top-p. What disappears first?"]},
{id:"rag",t:"The road of a question",d:"A RAG, from the question to the answer, step by step.",l:["why-rag","the-rag-prompt-and-citations","embeddings-meaning-as-numbers"],
 start:()=>({q:0,s:0}),
 draw(s){const q=QS[s.q],n=near(q),far=s.q===2;
  const T=["The documents were cut into passages. Each one is a point: passages with close meanings are neighbours.","The question becomes a vector too, so it gets a place on the same map.","The database returns the three nearest passages. It always finds something, even when nothing is useful.","The passages and the question go into the prompt.","The model writes the answer from the passages."];
  return `<div class="tools" role="group" aria-label="Choose a question">${QS.map((x,i)=>`<button type="button" class="btn ${i===s.q?"":"soft"}" data-a="lab" data-v="q${i}" aria-pressed="${i===s.q}">${esc(x[0])}</button>`).join("")}</div>`
  +svg(600,340,"Map of the passages",`${s.s>=2?n.map(i=>`<path class="tie" d="M${q[1]} ${q[2]}L${CH[i][1]} ${CH[i][2]}"/>`).join(""):""}${CH.map((c,i)=>`<circle class="${s.s>=2&&n.includes(i)?"hitp":"chunk"}" cx="${c[1]}" cy="${c[2]}" r="13"/><text x="${c[1]}" y="${c[2]+32}" text-anchor="middle">${c[3]}</text>`).join("")}${s.s>=1?`<path class="star" d="M${q[1]} ${q[2]-17}l15 17-15 17-15-17z"/><text class="alert" x="${q[1]}" y="${q[2]-22}" text-anchor="middle">Question</text>`:""}`)
  +`<p class="read"><b>${s.s+1} of 5.</b> ${T[s.s]}</p>${s.s>=3?`<pre class="out">Answer only with the passages. Cite them.
If the answer is not there, say so.
${n.map((i,k)=>`[${k+1}] ${CH[i][0]}`).join("\n")}
Question: ${q[0]}</pre>`:""}${s.s>=4?`<p class="saying">${esc(q[3])}</p>`:""}<div class="tools">${s.s<4?lab("next","Next step","btn"):lab("again","Start again","btn")}</div>`},
 act(s,v){if(v[0]==="q"){s.q=+v[1];s.s=0}else if(v==="next")s.s++;else s.s=0},
 see:"A real map has hundreds of dimensions, not two. But the idea is the same: near means similar.",
 tr:["Follow the third question. Which rule of the prompt prevents an invented answer?","Which step would you check first if the answer is wrong?"]},
{id:"agent",t:"Inside an agent",d:"Who does what: the model, your code, the tool.",l:["what-is-an-agent","tool-calling"],
 start:()=>({s:0}),
 draw(s){const c=AG[s.s][0],b=(k,x,y,t)=>`<rect class="box ${c===k?"on":""}" x="${x}" y="${y}" width="150" height="62" rx="14"/><text class="${c===k?"onbox":""}" x="${x+75}" y="${y+38}" text-anchor="middle">${t}</text>`;
  return svg(600,230,"The user, the model, your code and the tool. Now: "+AG[s.s][1],`<path class="tie" d="M165 45H225M375 45H435M510 76V150M435 181H375M300 150V76"/>${b("user",15,14,"User")}${b("model",225,14,"Model")}${b("code",435,14,"Your code")}${b("tool",435,150,"Tool")}<rect class="box" x="225" y="150" width="150" height="62" rx="14"/><text x="300" y="188" text-anchor="middle">History</text>`)
  +`<ol class="talk">${AG.slice(0,s.s+1).map(([k,t,x])=>`<li class="k-${k}"><strong>${t}</strong><span>${esc(x)}</span></li>`).join("")}</ol><div class="tools">${s.s<AG.length-1?lab("next","Next step","btn"):lab("again","Start again","btn")}</div>`},
 act(s,v){s.s=v==="next"?s.s+1:0},
 see:"The model only writes requests. It never opens a file or a website itself. Your code is between the model and the world: that is where you put the limits.",
 tr:["At which step could you ask the user for permission?","What would happen without a maximum number of steps?"]},
{id:"tokens",t:"How words become tokens",d:"Byte-pair encoding on your own text.",l:["tokens-and-the-context-window","preparing-text"],
 start:()=>({x:"low lower lowest new newer newest",ws:words0("low lower lowest new newer newest"),m:[]}),
 draw(s){const n=bestPair(s.ws),c=s.ws.flat();let i=0;
  return `<label for="lab-txt">Your text</label><input type="text" id="lab-txt" data-labtext value="${esc(s.x)}" maxlength="200" autocomplete="off"><div class="chips">${s.ws.map(w=>`<span>${w.map(t=>`<b class="h${i++%4}">${esc(t)}</b>`).join("")}</span>`).join("")}</div><p class="read"><b>${c.length}</b> tokens, <b>${new Set(c).size}</b> different ones.${n?` The most frequent pair is “${esc(n[0])}” + “${esc(n[1])}”, seen ${n[2]} times.`:" No pair appears twice: nothing left to merge."}</p>
  <div class="tools">${n?lab("merge","Merge this pair","btn")+lab("all","Merge everything"):""}${lab("zero","Back to letters")}</div>${s.m.length?`<p class="read">Merges, in order: ${s.m.map(m=>`<code>${esc(m)}</code>`).join(" ")}</p>`:""}`},
 act(s,v){if(v==="zero"){s.ws=words0(s.x);s.m=[];return}let n;do{n=bestPair(s.ws);if(!n)break;s.ws=joinPair(s.ws,n);s.m.push(n[0]+n[1])}while(v==="all"&&s.m.length<60)},
 see:"The start is one token per letter. At each step, the pair that appears most often becomes one new token. Real models learn tens of thousands of merges on huge texts.",
 tr:["Write one word five times, then merge everything. How many tokens for each copy?","Write a rare name. Why does it need more tokens?"]},
{id:"docker",t:"What does Docker build again?",d:"The order of the lines decides how long you wait.",l:["writing-a-dockerfile"],
 start:()=>({o:"bad",c:"first"}),
 draw(s){const L=DK[s.o];let broken=s.c==="first",tot=0;
  const rows=L.map(([t,sec,k])=>{if(k===s.c||s.c==="req"&&k==="code")broken=true;if(broken)tot+=sec;return [t,sec,broken]});
  const pick=(k,v,t)=>`<button type="button" class="btn ${s[k]===v?"":"soft"}" data-a="lab" data-v="${k}:${v}" aria-pressed="${s[k]===v}">${t}</button>`;
  return `<h3>What has changed?</h3><div class="tools">${pick("c","first","First build")}${pick("c","code","A line of my code")}${pick("c","req","The list of packages")}${pick("c","none","Nothing")}</div><h3>Order of the Dockerfile</h3><div class="tools">${pick("o","bad","Copy everything first")}${pick("o","good","Packages first")}</div>
  <ol class="layers">${rows.map(([t,sec,b])=>`<li class="${b?"built":"kept"}"><code>${esc(t)}</code><span>${b?sec+" s":"from the cache"}</span></li>`).join("")}</ol><p class="big">${tot}<small> seconds (example times)</small></p>`},
 act(s,v){const[k,x]=v.split(":");s[k]=x},
 see:"Docker reads from the top. When a line has changed, this layer and all the layers below it are built again.",
 tr:["Change one line of code in both orders. How many seconds do you save?","Why are both orders equal for the first build?"]}
];
const BBY=Object.fromEntries(LABS.map(b=>[b.id,b]));
function vLabs(){return `<section class="band"><div class="wrap">${crumb("practice","practice")}<h1>Moving diagrams</h1><p class="lead">Some ideas are easier to understand when you can touch them.</p><div class="mods">${LABS.map(b=>`<a class="mod" href="#lab-${b.id}"><strong>${esc(b.t)}</strong><span>${esc(b.d)}</span><em>${esc(LBY[b.l[0]].m.s)}</em></a>`).join("")}</div></div></section>`}
function vLab(id){
  const b=BBY[id];if(!b)return vLost();if(R.lab?.id!==id)R.lab={id,s:b.start()};
  return `<section class="head ${LBY[b.l[0]].m.line[1]}"><div class="wrap">${crumb("labs","the moving diagrams")}<h1>${esc(b.t)}</h1><p>${esc(b.d)}</p></div></section>
  <section class="band"><div class="wrap two"><div id="lab">${b.draw(R.lab.s)}</div><div class="side"><h2>What to see</h2><p>${esc(b.see)}</p><h3>Try this</h3><ul class="text">${b.tr.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><h3>The lesson behind it</h3>${b.l.map(i=>`<p><a href="#l-${i}">${esc(LBY[i].t)}</a></p>`).join("")}</div></div></section>`;
}
/* Redraw, but give the keyboard focus back to the same control */
function labDraw(){const a=document.activeElement,id=a?.id,v=a?.dataset?.v,box=$("#lab");box.innerHTML=BBY[R.lab.id].draw(R.lab.s);const n=id?document.getElementById(id):v!=null?$$("[data-a=lab]",box).find(x=>x.dataset.v===v)||$("[data-a=lab]",box):null;n?.focus({preventScroll:true});return n}
Object.assign(VIEWS,{labs:vLabs,lab:vLab});
Object.assign(ACT,{lab(v){BBY[R.lab.id].act?.(R.lab.s,v);labDraw();log("lab",0)}});
document.addEventListener("input",e=>{const t=e.target;
  if(t.dataset?.lab){R.lab.s[t.dataset.lab]=+t.value;
    /* the slider itself stays in the page while the finger moves it */
    const keep=t.closest("label"),box=$("#lab"),d=document.createElement("div");d.innerHTML=BBY[R.lab.id].draw(R.lab.s);
    const fresh=d.querySelector(`label[for="${t.id}"]`);keep.querySelector("b").textContent=fresh.querySelector("b").textContent;
    const a=[...box.children],b=[...d.children];a.forEach((c,i)=>{if(c!==keep&&b[i])c.replaceWith(b[i])});}
  if(t.dataset?.labtext!=null){const p=t.selectionStart;R.lab.s.x=t.value;R.lab.s.ws=words0(t.value);R.lab.s.m=[];const n=labDraw();n?.setSelectionRange?.(p,p)}
});
