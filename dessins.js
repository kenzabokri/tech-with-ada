/* Drawings: Ada and the metro map */
function ada(mood="happy",cls=""){
  const eyes={happy:'<circle cx="45" cy="60" r="4"/><circle cx="75" cy="60" r="4"/>',
    think:'<circle cx="48" cy="57" r="4"/><circle cx="78" cy="57" r="4"/><path d="M69 47q8-5 14 0" fill="none" stroke="#2b1a22" stroke-width="3" stroke-linecap="round"/>',
    wow:'<path d="M39 61q6-9 12 0M69 61q6-9 12 0" fill="none" stroke="#2b1a22" stroke-width="4" stroke-linecap="round"/>',
    sad:'<circle cx="45" cy="61" r="4"/><circle cx="75" cy="61" r="4"/><path d="M37 51l12-4M83 51l-12-4" stroke="#2b1a22" stroke-width="3" stroke-linecap="round"/>'}[mood];
  const mouth={happy:'<path d="M50 74q10 10 20 0" fill="none" stroke="#8c2f2a" stroke-width="3.5" stroke-linecap="round"/>',
    think:'<path d="M54 77h12" stroke="#8c2f2a" stroke-width="3.5" stroke-linecap="round"/>',
    wow:'<path d="M49 72h22q-2 14-11 14t-11-14z" fill="#8c2f2a"/><path d="M54 81q6-4 12 0-2 5-6 5t-6-5z" fill="#ff8f86"/>',
    sad:'<path d="M52 79q8-6 16 0" fill="none" stroke="#8c2f2a" stroke-width="3.5" stroke-linecap="round"/>'}[mood];
  return `<svg class="ada ${cls}" viewBox="0 0 120 140" aria-hidden="true">
  <circle cx="17" cy="62" r="15" fill="#3b2430"/><circle cx="103" cy="62" r="15" fill="#2b1a22"/>
  <path d="M8 140q4-36 38-39h28q34 3 38 39z" fill="#e6261f"/><path d="M74 101q34 3 38 39H86q2-24-12-39z" fill="#b81712"/>
  <path d="M47 98h26v8q-13 12-26 0z" fill="#e9b08d"/><path d="M42 102l18 18 18-18 5 6-23 24-23-24z" fill="#fff"/>
  <path d="M26 58q0-34 34-34t34 34q0 40-34 40T26 58z" fill="#f7c6a4"/><path d="M80 32q14 9 14 26 0 40-34 40-5 0-9-1 31-7 31-41 0-14-2-24z" fill="#e9b08d"/>
  <path d="M22 60q-2-42 38-42t38 42q-6-22-38-28-32 6-38 28z" fill="#3b2430"/>
  <path d="M26 27q2-20 34-20t34 20q-34-10-68 0z" fill="#0a5cff"/><path d="M76 9q17 4 18 18-9-3-18-4z" fill="#0647cc"/>
  <path d="M23 34q37-17 74 0l3-8q-40-15-80 0z" fill="#101418"/><circle cx="60" cy="16" r="6" fill="#ffb400"/>
  <g fill="#2b1a22">${eyes}</g><ellipse cx="36" cy="72" rx="6" ry="4" fill="#f09c86" opacity=".7"/><ellipse cx="84" cy="72" rx="6" ry="4" fill="#e08a74" opacity=".7"/>${mouth}</svg>`;
}

/* The course as a metro map: all the stations on one long journey, 4 coloured lines */
function metro(cols){
  const wide=cols>3,N=MODS.length,W=wide?1200:360,x0=wide?132:62,dx=wide?234:118,y0=wide?74:62,dy=wide?122:86,r=wide?17:10,b=wide?104:40,
    rows=Math.ceil(N/cols),H=y0+dy*(rows-1)+(wide?92:56),now=nextLesson()?.m.i??-1;
  const at=i=>{const row=i/cols|0,c=i%cols;return [x0+dx*(row%2?cols-1-c:c),y0+dy*row]};
  /* path between two stations: straight, or a bend with 45-degree corners at the end of a row */
  const seg=i=>{const [x,y]=at(i),[x2,y2]=at(i+1);if(y===y2)return `M${x} ${y}H${x2}`;
    const s=x>W/2?1:-1,k=wide?30:18;return `M${x} ${y}H${x+s*(b-k)}l${s*k} ${k}V${y2-k}l${-s*k} ${k}H${x2}`};
  const river=wide?"M560-20C520 90 700 130 660 230S500 360 560 480H700C650 370 800 330 800 220S650 100 690-20z":"M120-20C90 80 200 120 170 220S70 340 130 470H200C150 350 250 320 245 210S170 90 190-20z";
  let o=`<svg class="metro" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of the course: ${N} stations"><path class="river" transform="scale(1 ${H/456})" d="${river}"/>`;
  for(let i=0;i<N-1;i++)o+=`<path class="rail ${MODS[i+1].line[1]}" d="${seg(i)}" stroke-width="${wide?20:12}"/>`;
  MODS.forEach((m,i)=>{const [x,y]=at(i),d=modDone(m),full=d===m.L.length,R=LINES.some(l=>l[2]===i)?r*1.3:r;
    o+=`<a href="#m-${m.id}" aria-label="${esc(m.t)}: ${d} of ${m.L.length} lessons done"><rect class="hit" x="${x-dx/2+2}" y="${y-(wide?46:34)}" width="${dx-4}" height="${wide?120:84}" rx="12"/>
    <circle class="stop${full?" full":""}" cx="${x}" cy="${y}" r="${R}" stroke-width="${wide?7:4.5}"/>${full?`<path class="tick" d="M${x-R*.45} ${y}l${R*.35} ${R*.38} ${R*.6} ${-R*.75}" stroke-width="${wide?6:3.6}"/>`:""}
    <text x="${x}" y="${y+(wide?52:30)}" font-size="${wide?27:14}">${esc(m.s)}</text><text class="n" x="${x}" y="${y+(wide?79:46)}" font-size="${wide?23:13}">${d} of ${m.L.length}</text></a>`;
    if(i===now)o+=`<g class="train" transform="translate(${x-(wide?44:25)} ${y-(wide?26:15)}) scale(${wide?1.1:.63})"><rect width="80" height="44" rx="12" fill="#101418" stroke="#fff" stroke-width="3"/><rect x="7" y="8" width="18" height="16" rx="3" fill="#bfe3ff"/><rect x="31" y="8" width="18" height="16" rx="3" fill="#bfe3ff"/><rect x="55" y="8" width="18" height="16" rx="3" fill="#ffb400"/><rect x="7" y="31" width="66" height="4" rx="2" fill="#fff"/></g>`});
  return o+"</svg>";
}
const ICON={today:"M4 11l8-7 8 7v9h-5v-6H9v6H4z",course:"M4 5h7v15H4zM13 5h7v15h-7z",review:"M7 3h13v13H7zM4 7v13h13",practice:"M8 5l11 7-11 7z",glossary:"M10 4a6 6 0 100 12 6 6 0 000-12zM14.500 14.500L20 20",progress:"M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z"};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
