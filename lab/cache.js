import {portraits} from './portraits.js?v=80';

export function dayKey(date=new Date()){return date.toISOString().slice(0,10);}
export function validDay(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T12:00:00Z');return Number.isFinite(date.getTime())&&dayKey(date)===value;
}
function shuffled(items,random){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
export function dailyCards(day){
  let state=2166136261;
  for(const ch of 'colony-cache-v1/'+day)state=Math.imul(state^ch.charCodeAt(0),16777619)>>>0;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const choices=shuffled(portraits.map((_,i)=>i),random).slice(0,8);
  return shuffled([...choices,...choices],random);
}
function stored(key){
  try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}
}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* The board also works without storage. */}}
const id=name=>document.getElementById(name);
export function createCache({shareText,routeUrl}){
  const board=id('game-board'), message=id('game-message');
  let day='',cards=[],matched=new Set(),open=[],turns=0,best=0,timer=0,active=false,explicitDay=false;
  let matchedSkin=null,midnightTimer=0;
  const storageKey=()=>'ants-memory-v1-'+day;
  function persist(){save(storageKey(),{found:[...matched],open,turns,best,matchedSkin});}
  function recordBest(){if(matched.size===8&&(best===0||turns<best))best=turns;}
  function render(){
    const complete=matched.size===8;
    id('turns').textContent=turns;id('pairs').textContent=matched.size+' / 8';id('share-board').textContent=complete?'Share result':'Share board';
    id('game-best').textContent=best?'Your best on this board: '+best+(best===1?' turn.':' turns.'):'';
    const last=id('matched-portrait');last.hidden=matchedSkin===null;
    if(matchedSkin!==null){last.href='../pfps/#pfp/'+portraits[matchedSkin][0];last.textContent='Open '+portraits[matchedSkin][1]+' PFP';}
    for(const [index,tile] of [...board.children].entries()){
      const skin=cards[index],fixed=matched.has(skin),face=fixed||open.includes(index);
      tile.dataset.face=String(face);tile.dataset.match=String(fixed);tile.disabled=fixed;
      tile.setAttribute('aria-label','Card '+(index+1)+', '+(face?portraits[skin][1]+(fixed?', matched':', revealed'):'face down'));
      const icon=tile.querySelector('svg'),art=tile.querySelector('span');icon.hidden=face;icon.style.display=face?'none':'';art.hidden=!face;
    }
  }
  function closeMismatch(){
    clearTimeout(timer);timer=0;open=[];persist();render();
  }
  function scheduleMismatch(){clearTimeout(timer);timer=setTimeout(closeMismatch,1050);}
  function flip(index){
    if(!active||open.length>=2||open.includes(index)||matched.has(cards[index]))return;
    open.push(index);
    if(open.length===1){message.textContent='Find the other '+portraits[cards[index]][1]+' card.';}
    else{
      turns++;
      if(cards[open[0]]===cards[open[1]]){
        matchedSkin=cards[index];matched.add(matchedSkin);open=[];recordBest();
        message.textContent=matched.size===8?'Cache restored in '+turns+' turns.':portraits[matchedSkin][1]+' matched.';
      }else{message.textContent='Different ants. Try another pair.';scheduleMismatch();}
    }
    persist();render();
  }
  function buildBoard(){
    board.replaceChildren();
    cards.forEach((skin,index)=>{
      const tile=document.createElement('button');tile.type='button';tile.className='memory-card';
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('aria-hidden','true');
      const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#ant');icon.append(use);
      const portrait=document.createElement('span');portrait.className='avatar-tile';portrait.setAttribute('aria-hidden','true');
      portrait.style.setProperty('--x',(skin%5*25)+'%');portrait.style.setProperty('--y',(Math.floor(skin/5)*25)+'%');
      tile.append(icon,portrait);tile.addEventListener('click',()=>flip(index));board.append(tile);
    });
  }
  function start(date){
    clearTimeout(timer);day=date;cards=dailyCards(day);const saved=stored(storageKey())||{};
    const found=Array.isArray(saved.found)?saved.found.filter(n=>cards.includes(n)):[];
    matched=new Set(found);turns=Number.isInteger(saved.turns)&&saved.turns>=matched.size?saved.turns:matched.size;
    best=Number.isInteger(saved.best)&&saved.best>=8?saved.best:0;
    matchedSkin=matched.has(saved.matchedSkin)?saved.matchedSkin:null;
    open=Array.isArray(saved.open)?[...new Set(saved.open.filter(n=>Number.isInteger(n)&&n>=0&&n<cards.length&&!matched.has(cards[n])))].slice(0,2):[];
    if(open.length===2)open=[];
    id('game-date').textContent=new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))+' · UTC';
    message.textContent=matched.size===8?'Cache restored in '+turns+' turns.':open.length?'Find the other '+portraits[cards[open[0]]][1]+' card.':matched.size?'Your board is ready to resume.':'Pick your first card.';
    buildBoard();render();recordBest();persist();
  }
  id('replay').addEventListener('click',()=>{
    clearTimeout(timer);open=[];matched.clear();matchedSkin=null;turns=0;message.textContent='Board reset. Pick your first card.';persist();render();
  });
  id('share-board').addEventListener('click',()=>{
    const link=routeUrl('cache',new URLSearchParams({day}));
    const text=matched.size===8?'ANTS Memory Cache · '+day+' · 8 pairs in '+turns+' turns\n'+link:link;
    shareText(text,matched.size===8?'Result and board link copied.':'Daily board link copied.');
  });
  function watchMidnight(){
    clearTimeout(midnightTimer);
    if(!active||explicitDay)return;
    const next=new Date();next.setUTCHours(24,0,0,0);
    midnightTimer=setTimeout(()=>{if(active&&!explicitDay&&day!==dayKey())start(dayKey());watchMidnight();},Math.max(250,next.getTime()-Date.now()+75));
  }
  document.addEventListener('visibilitychange',()=>{
    if(active&&!document.hidden&&!explicitDay&&day!==dayKey())start(dayKey());
  });
  return {enter(query){
    active=true;explicitDay=validDay(query.get('day'));
    const requested=explicitDay?query.get('day'):dayKey();
    if(day!==requested)start(requested);
    watchMidnight();
  },leave(){active=false;clearTimeout(midnightTimer);if(open.length===2)closeMismatch();}};
}
