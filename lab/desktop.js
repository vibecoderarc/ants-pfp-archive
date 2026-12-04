import {createSwarm,drawSwarmThumbnail} from './swarm.js';
import {createPrinter} from './reply.js';
import {createCache} from './cache.js?v=80';

const id=name=>document.getElementById(name);
const programs={
  swarm:['Swarm Simulator','Put compute in the field. Returning workers mark a trail that other ants can follow.'],
  reply:['Reply Printer','Pick a colony scene, write the punchline and print a PNG for your replies.'],
  stickers:['Sticker Drawer','Pick a reaction to copy or download with a transparent background.'],
  cache:['Memory Cache','Turn over the cards and find the eight matching pairs. A new board arrives every day.']
};
const reactions=[
  ['gm','GM','The ant waves while holding a steaming teal mug.'],
  ['thinking','Thinking','The ant looks upward with one hand under its chin.'],
  ['cooked','Cooked','Smoke curls above a slightly singed ant.'],
  ['ship-it','Ship It','The ant holds a taped parcel and gives a thumbs up.'],
  ['context-full','Context Full','Two eyes peek out of a pile of perforated printer paper.'],
  ['lurking','Lurking','The ant peeks around the side of a beige CRT monitor.']
];
let active='desktop',lastNotice,swarm,printer,cache,sticker;
const root=new URL('./',location.href);
function routeUrl(view,params=new URLSearchParams()){
  const url=new URL(root);
  if(view!=='desktop'){const query=params.toString();url.hash=view+(query?'?'+query:'');}
  return url.href;
}
function replaceRoute(view,params){history.replaceState(history.state,'',routeUrl(view,params));}
function notice(message){
  clearTimeout(lastNotice);id('global-status').textContent=message;
  lastNotice=setTimeout(()=>{id('global-status').textContent='';},3500);
}
async function shareText(text,message){
  try{await navigator.clipboard.writeText(text);notice(message);}
  catch{
    const box=id('share-value');box.value=text;
    const dialog=id('share-dialog');if(!dialog.open)dialog.showModal();
    box.focus();box.select();
  }
}
function createDrawer(){
  const list=id('sticker-list'), download=id('sticker-download'), image=id('sticker-image'),feedback=id('sticker-feedback');
  let selected=reactions[0];
  function choose(slug,write=true){
    selected=reactions.find(r=>r[0]===slug)||reactions[0];
    const [key,name,description]=selected;
    const url='./art/stickers/'+key+'.png';
    id('sticker-name').textContent=name;image.src=url;image.alt=description;download.href=url;download.download='ants-sticker-'+key+'.png';feedback.textContent='';
    for(const tile of list.children)tile.setAttribute('aria-pressed',String(tile.dataset.key===key));
    if(write)replaceRoute('stickers',new URLSearchParams({pick:key}));
  }
  for(const [key,name] of reactions){
    const btn=document.createElement('button');btn.type='button';btn.className='sticker-file';btn.dataset.key=key;
    const art=document.createElement('img');art.alt='';art.width=480;art.height=480;art.src='./art/stickers/'+key+'.png';
    const text=document.createElement('span');text.textContent=name;btn.append(art,text);btn.addEventListener('click',()=>choose(key));list.append(btn);
  }
  id('sticker-copy').addEventListener('click',async()=>{
    const [slug,name]=selected;
    try{await writePngToClipboard(download.href);if(selected[0]===slug)feedback.textContent=name+' copied as an image.';}
    catch{if(selected[0]===slug)feedback.textContent='Press and hold the sticker or right-click it to copy the image. You can also download the PNG.';}
  });
  return {enter(query){choose(query.get('pick'),false);}};
}
function readRoute(){
  const fragment=location.hash.slice(1),split=fragment.indexOf('?');
  const raw=split<0?fragment:fragment.slice(0,split);
  return {view:Object.hasOwn(programs,raw)?raw:'desktop',query:new URLSearchParams(split<0?'':fragment.slice(split+1))};
}
function showRoute(moveFocus=false){
  const {view,query}=readRoute();
  if(active==='swarm'&&view!=='swarm')swarm?.leave();
  if(active==='cache'&&view!=='cache')cache?.leave();
  const changed=active!==view;active=view;
  id('desktop-home').hidden=view!=='desktop';id('program-window').hidden=view==='desktop';
  for(const key of Object.keys(programs))id('panel-'+key).hidden=key!==view;
  for(const link of document.querySelectorAll('[data-tab]')){
    if(link.dataset.tab===view)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  const label=view==='desktop'?'The Inference Lab':programs[view][0];
  document.title=label+' · ANTS Colony OS';
  id('share-page').querySelector('span').textContent=view==='desktop'?'Share desktop':view==='stickers'?'Share sticker':view==='reply'?'Share reply':'Share program';
  if(view!=='desktop'){
    id('window-name').textContent=label;id('app-heading').textContent=label;id('app-lead').textContent=programs[view][1];
    const actions={shareText,replaceRoute,routeUrl};
    if(view==='swarm'){swarm??=createSwarm();swarm.enter();}
    if(view==='reply'){printer??=createPrinter(actions);printer.enter(query);}
    if(view==='cache'){cache??=createCache(actions);cache.enter(query);}
    if(view==='stickers'){sticker??=createDrawer();sticker.enter(query);}
  }
  if(changed&&moveFocus){
    (view==='desktop'?id('main'):id('app-heading')).focus({preventScroll:true});window.scrollTo(0,0);
  }
}
id('share-page').addEventListener('click',()=>{
  const {view,query}=readRoute();shareText(routeUrl(view,query),view==='desktop'?'Desktop link copied.':'Link copied.');
});
for(const button of document.querySelectorAll('[data-manual]'))button.addEventListener('click',()=>id('manual').showModal());
for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>id(button.dataset.close).close());
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const bounds=dialog.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();
});
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();id('main').focus();});
window.addEventListener('hashchange',()=>showRoute(true));
drawSwarmThumbnail(id('swarm-thumb'));
showRoute();
