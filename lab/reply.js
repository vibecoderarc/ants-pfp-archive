const scenes = [
  ['still-thinking','Still Thinking',['it did say a few seconds.','the model is reconsidering its career.','just one more thinking token.']],
  ['context-full','Context Full',['can you paste that again?','we lost the plot at token four.','new chat, same problems.']],
  ['sell-signal','Sell Signal',["you’re welcome for the pump.",'my sell order was the catalyst.','the market was waiting for me.']],
  ['paper-hands','Paper Hands',['they came like this.','the risk department is made of paper.','my hands are printer compatible.']],
  ['rate-limited','Rate Limited',['i asked it one question.','excellent. the queue has a queue.','good afternoon to request 429.']],
  ['model-collapse','Model Collapse',['trained on my own replies.','the fourth copy is management.','i have peer reviewed myself.']],
  ['rug-check','Rug Check',['the floor was temporary.','audited the rug. forgot the floor.','the chart had structural issues.']],
  ['cold-storage','Cold Storage',['self custody is going well.','the seed phrase is next to the peas.','withdrawals thaw at room temperature.']]
];
const bySlug = new Map(scenes.map(scene=>[scene[0],scene]));
const id = value=>document.getElementById(value);

export function wrapCaption(ctx,text,limit) {
  const words=text.trim().split(/\s+/u).filter(Boolean);
  const lines=[];let current='';
  for(const word of words){
    const joined=current?current+' '+word:word;
    if(ctx.measureText(joined).width<=limit){current=joined;continue;}
    if(current)lines.push(current);
    current='';
    for(const letter of Array.from(word)){
      if(current&&ctx.measureText(current+letter).width>limit){lines.push(current);current='';}
      current+=letter;
    }
  }
  if(current)lines.push(current);
  return lines;
}

export function createPrinter({replaceRoute,shareText,routeUrl}) {
  const sceneSelect=id('print-scene'), caption=id('print-caption'), download=id('print-download'),copy=id('print-copy');
  const preview=id('image-preview'), output=id('printed-image'), loading=id('print-loading');
  const paperControls=[...document.querySelectorAll('input[name="paper"]')];
  const imageCache=new Map();
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=960;
  let current=scenes[0], theme='cream', version=0, timer, lastUrl='', lineIndex=0;
  for(const scene of scenes) sceneSelect.add(new Option(scene[1],scene[0]));
  function params(){return new URLSearchParams({scene:current[0],caption:caption.value,paper:theme});}
  function sceneImage(slug){
    if(!imageCache.has(slug)) {
      const img=new Image();
      const load=new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=()=>{imageCache.delete(slug);reject(new Error('Scene unavailable'));};});
      imageCache.set(slug,load);img.src='../preview/art/'+slug+'.png';
    }
    return imageCache.get(slug);
  }
  function clearExports(){
    copy.disabled=true;download.setAttribute('aria-disabled','true');download.removeAttribute('href');
    preview.removeAttribute('href');
  }
  function paint(ctx,image,text,terminal){
    ctx.fillStyle=terminal?'#162923':'#f0e8d4';ctx.fillRect(0,0,800,960);
    ctx.drawImage(image,0,0,800,800);
    ctx.strokeStyle=terminal?'#536956':'#b3ac96';ctx.lineWidth=2;ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(15,809);ctx.lineTo(785,809);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=terminal?'#c1dfa8':'#292e27';ctx.textAlign='center';ctx.textBaseline='middle';
    let size=38,lines=[];
    for(;size>=20;size-=2){
      ctx.font='bold '+size+'px "Courier New", monospace';
      lines=wrapCaption(ctx,text,732);
      if(lines.length*size*1.16<=129)break;
    }
    const leading=size*1.16,top=881-((lines.length-1)*leading)/2;
    lines.forEach((line,i)=>ctx.fillText(line,400,top+i*leading));
  }
  async function render(revision){
    try {
      const img=await sceneImage(current[0]);if(revision!==version)return;
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
      paint(ctx,img,caption.value,theme==='terminal');
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Print failed')),'image/png'));
      if(revision!==version)return;
      const nextUrl=URL.createObjectURL(blob), previous=lastUrl;lastUrl=nextUrl;
      output.src=nextUrl;output.alt=current[1]+(caption.value.trim()?' with the caption “'+caption.value.trim()+'”.':' without a caption.');
      preview.href=nextUrl;preview.hidden=false;loading.hidden=true;
      download.href=nextUrl;download.download='ants-'+current[0]+'-custom.png';download.removeAttribute('aria-disabled');copy.disabled=false;
      if(previous)URL.revokeObjectURL(previous);
    }catch{
      if(revision!==version)return;
      preview.hidden=true;loading.hidden=false;loading.textContent='The scene could not load.';id('print-feedback').textContent='Choose the scene again or use Retry print.';id('retry-print').hidden=false;
    }
  }
  function update(writeRoute=true,delay=0){
    const revision=++version;clearTimeout(timer);clearExports();
    id('char-count').textContent=caption.value.length+' / 100';id('print-feedback').textContent='';id('retry-print').hidden=true;
    if(!lastUrl){loading.hidden=false;loading.textContent='Loading the scene…';}
    if(writeRoute)replaceRoute('reply',params());
    timer=setTimeout(()=>render(revision),delay);
  }
  sceneSelect.addEventListener('change',()=>{current=bySlug.get(sceneSelect.value)||scenes[0];lineIndex=0;caption.value=current[2][0];update();});
  caption.addEventListener('input',()=>update(true,85));
  for(const choice of paperControls)choice.addEventListener('change',()=>{if(choice.checked){theme=choice.value;update();}});
  id('swap-caption').addEventListener('click',()=>{lineIndex=(lineIndex+1)%current[2].length;caption.value=current[2][lineIndex];update();});
  id('retry-print').addEventListener('click',()=>update(false));
  copy.addEventListener('click',async()=>{
    if(copy.disabled||!lastUrl)return;
    try{await writePngToClipboard(lastUrl);id('print-feedback').textContent='Your printed reply was copied as an image.';}
    catch{id('print-feedback').textContent='Press and hold the print or right-click it to copy the image. You can also download the PNG.';}
  });
  id('print-share').addEventListener('click',()=>shareText(routeUrl('reply',params()),'Reply link copied.'));
  return {enter(query){
    current=bySlug.get(query.get('scene'))||scenes[0];sceneSelect.value=current[0];
    theme=query.get('paper')==='terminal'?'terminal':'cream';
    for(const choice of paperControls)choice.checked=choice.value===theme;
    caption.value=(query.has('caption')?query.get('caption'):current[2][0]).slice(0,100);
    lineIndex=Math.max(0,current[2].indexOf(caption.value));
    update(false);
  }};
}
