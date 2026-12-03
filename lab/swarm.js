const W = 800;
const H = 440;
const CELL = 10;
const COLS = W / CELL;
const ROWS = H / CELL;
const NEST = { x: 142, y: 226 };
const TAU = Math.PI * 2;

function turnToward(angle, destination, limit) {
  const difference = Math.atan2(Math.sin(destination - angle), Math.cos(destination - angle));
  return angle + Math.max(-limit, Math.min(limit, difference));
}
function gridIndex(x, y) {
  const col = Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
  const row = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
  return row * COLS + col;
}

export class Colony {
  constructor(random = Math.random) {
    this.random = random;
    this.trail = new Float32Array(COLS * ROWS);
    this.workers = [];
    this.caches = [];
    this.delivered = 0;
    this.memory = 18;
  }
  setWorkers(total) {
    if (this.workers.length > total) {
      const retired = this.workers.splice(total);
      for (const worker of retired) {
        if (!worker.carrying) continue;
        const cache = this.caches[0];
        if (cache) cache.units++;
        else this.caches.push({x:worker.x,y:worker.y,units:1});
      }
    }
    while (this.workers.length < total) {
      const heading = this.random() * TAU;
      const distance = this.random() * 43;
      this.workers.push({ x: NEST.x + Math.cos(heading) * distance, y: NEST.y + Math.sin(heading) * distance,
        angle: heading, bend: this.random() * TAU, speed: 36 + this.random() * 23, carrying: false });
    }
  }
  reset(total) {
    this.workers = []; this.trail.fill(0); this.delivered = 0;
    this.caches = [{x:424,y:111,units:32}, {x:652,y:291,units:48}];
    this.setWorkers(total);
    // Scouts begin partway through an expedition, so the first trails are visible quickly.
    const scouts = Math.min(12,total);
    for(let i=0;i<scouts;i++) {
      const a=this.workers[i], cache=this.caches[i%2], fraction=.48+.51*this.random();
      a.x=NEST.x+(cache.x-NEST.x)*fraction; a.y=NEST.y+(cache.y-NEST.y)*fraction+(this.random()-.5)*42;
      a.angle=Math.atan2(cache.y-a.y,cache.x-a.x);
    }
  }
  addCache(x, y) {
    if(this.caches.length >= 12) return false;
    x = Math.max(32, Math.min(W-33, x)); y = Math.max(35,Math.min(H-32,y));
    if (Math.hypot(x-NEST.x,y-NEST.y)<40) x=NEST.x+49;
    const neighbor = this.caches.find(c=>Math.hypot(c.x-x,c.y-y)<24);
    if (neighbor) neighbor.units+=24;
    else this.caches.push({x,y,units:24});
    return true;
  }
  step(dt) {
    const fade = Math.exp(-dt/this.memory);
    for(let i=0;i<this.trail.length;i++) this.trail[i]*=fade;
    for(const a of this.workers) {
      const oldX=a.x, oldY=a.y;
      a.bend+=(this.random()-.5)*5.8*Math.sqrt(dt);
      if(a.carrying) {
        const home=Math.atan2(NEST.y-a.y,NEST.x-a.x);
        a.angle=turnToward(a.angle,home,dt*5.4);
        const i=gridIndex(a.x,a.y);
        this.trail[i]=Math.min(1,this.trail[i]+dt*2.5);
        if(Math.hypot(a.x-NEST.x,a.y-NEST.y)<16) { a.carrying=false;this.delivered++;a.angle+=Math.PI; }
      } else {
        let nearest=null, distance=95;
        for(const cache of this.caches) {
          const d=Math.hypot(a.x-cache.x,a.y-cache.y);
          if(cache.units>0&&d<distance){distance=d;nearest=cache;}
        }
        if(nearest) {
          a.angle=turnToward(a.angle, Math.atan2(nearest.y-a.y,nearest.x-a.x),dt*4.1);
          if(distance<12){nearest.units--;a.carrying=true;a.angle=Math.atan2(NEST.y-a.y,NEST.x-a.x);}
        } else {
          const homeDx=a.x-NEST.x, homeDy=a.y-NEST.y;
          let best=0, desired=a.angle;
          for(const offset of [-.85,-.42,0,.42,.85]){
            const theta=a.angle+offset;
            const sx=a.x+Math.cos(theta)*21, sy=a.y+Math.sin(theta)*21;
            const outward=(homeDx*Math.cos(theta)+homeDy*Math.sin(theta))/(Math.hypot(homeDx,homeDy)||1);
            const strength=this.trail[gridIndex(sx,sy)]*(.65+.35*outward);
            if(strength>best){best=strength;desired=theta;}
          }
          if(best>.055) a.angle=turnToward(a.angle,desired,dt*2.8);
          a.angle+=Math.sin(a.bend)*dt*(best>.055?.65:1.8);
        }
      }
      a.x+=Math.cos(a.angle)*a.speed*dt;a.y+=Math.sin(a.angle)*a.speed*dt;
      if(a.x<9||a.x>W-9){a.x=oldX;a.angle=Math.PI-a.angle;}
      if(a.y<9||a.y>H-9){a.y=oldY;a.angle=-a.angle;}
    }
    this.caches=this.caches.filter(c=>c.units>0);
  }
}

function paintGrid(ctx,w,h,spacing) {
  ctx.fillStyle='#162c2c';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#28413d';ctx.lineWidth=1;ctx.beginPath();
  for(let x=.5;x<w;x+=spacing){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=.5;y<h;y+=spacing){ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
}
function diamond(ctx,x,y,size) {
  ctx.beginPath();ctx.moveTo(x,y-size);ctx.lineTo(x+size,y);ctx.lineTo(x,y+size);ctx.lineTo(x-size,y);ctx.closePath();
}
function drawColony(ctx,sim) {
  paintGrid(ctx,W,H,28);
  for(let i=0;i<sim.trail.length;i++){
    const strength=sim.trail[i];
    if(strength<.033)continue;
    ctx.fillStyle='rgba(111,209,141,'+Math.min(.8,strength*.79)+')';
    const x=(i%COLS)*CELL,y=Math.floor(i/COLS)*CELL;
    ctx.fillRect(x+1,y+3,CELL-2,4);
  }
  ctx.strokeStyle='#86a895';ctx.lineWidth=1.3;
  for(const r of [14,20,27]){ctx.beginPath();ctx.arc(NEST.x,NEST.y,r,0,TAU);ctx.stroke();}
  ctx.fillStyle='#d9dfb6';ctx.beginPath();ctx.arc(NEST.x,NEST.y,4,0,TAU);ctx.fill();
  ctx.font='13px monospace';ctx.fillText('NEST',NEST.x-16,NEST.y+43);
  for(const c of sim.caches) {
    const r=8+Math.min(c.units,48)*.11;
    ctx.strokeStyle='#cb9560';ctx.fillStyle='#efb06d';diamond(ctx,c.x,c.y,r+5);ctx.stroke();diamond(ctx,c.x,c.y,r);ctx.fill();
    ctx.fillStyle='#18322e';ctx.fillRect(c.x-2,c.y-2,4,4);
  }
  for(const a of sim.workers) {
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.fillStyle=a.carrying?'#ffbc75':'#bdd8b4';
    ctx.beginPath();ctx.ellipse(-2.3,0,2.6,1.55,0,0,TAU);ctx.ellipse(1.6,0,1.5,1.25,0,0,TAU);ctx.fill();
    ctx.strokeStyle=a.carrying?'#f5bc84':'#b5cbaa';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(4.4,-2.2);ctx.moveTo(2,0);ctx.lineTo(4.4,1.9);ctx.stroke();ctx.restore();
  }
}

export function drawSwarmThumbnail(canvas) {
  const ctx=canvas.getContext('2d');if(!ctx)return;
  paintGrid(ctx,440,172,20);
  const start={x:66,y:112}, nodes=[{x:298,y:35},{x:382,y:117}];
  for(let k=0;k<2;k++){
    const end=nodes[k];
    for(let t=0;t<1;t+=.019){
      const x=start.x+(end.x-start.x)*t; const y=start.y+(end.y-start.y)*t+Math.sin(t*6.6+k)*15*Math.sin(t*Math.PI);
      ctx.fillStyle=k?'#739f70':'#87b889';ctx.fillRect(x,y,4,2);
      if(Math.round(t*100)%5<2){ctx.fillStyle='#d5dfbd';ctx.fillRect(x+2,y-3,3,2);}
    }
    ctx.fillStyle='#e3a96b';diamond(ctx,end.x,end.y,7);ctx.fill();
    ctx.strokeStyle='#d5a06a';diamond(ctx,end.x,end.y,11);ctx.stroke();
  }
  ctx.strokeStyle='#9eb696';
  for(const radius of [10,15,20]){ctx.beginPath();ctx.arc(start.x,start.y,radius,0,TAU);ctx.stroke();}
}

export function createSwarm() {
  const id=name=>document.getElementById(name);
  const canvas=id('swarm-field'),ctx=canvas.getContext('2d');
  const sim=new Colony();let active=false,frame=0,last=0,lastReport=0;
  let paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const workers=id('workers'),memory=id('trail-memory');
  function readout() {id('sim-delivered').textContent=sim.delivered;id('sim-caches').textContent=sim.caches.length;}
  function draw(){if(ctx)drawColony(ctx,sim);readout();}
  function updateButton(){id('pause-sim').textContent=paused?'Resume':'Pause';}
  function tick(time){
    const dt=last?Math.min((time-last)/1000,.05):0;last=time;
    sim.step(dt);if(ctx)drawColony(ctx,sim);
    if(time-lastReport>180){readout();lastReport=time;}
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);last=0;
    if(active&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function reset(){workers.value=40;memory.value=18;sim.memory=18;sim.reset(40);id('workers-value').textContent=40;id('memory-value').textContent='18 s';draw();}
  function add(x,y){
    id('sim-feedback').textContent=sim.addCache(x,y)?'Compute cache added.':'All twelve cache slots are in use.';
    draw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const b=canvas.getBoundingClientRect();add((e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height);
  });
  id('add-cache').addEventListener('click',()=>add(75+Math.random()*(W-130),45+Math.random()*(H-90)));
  workers.addEventListener('input',()=>{sim.setWorkers(Number(workers.value));id('workers-value').textContent=workers.value;draw();});
  memory.addEventListener('input',()=>{sim.memory=Number(memory.value);id('memory-value').textContent=memory.value+' s';});
  id('pause-sim').addEventListener('click',()=>{paused=!paused;updateButton();schedule();});
  id('reset-sim').addEventListener('click',()=>{reset();id('sim-feedback').textContent='Colony reset.';});
  document.addEventListener('visibilitychange',schedule);
  reset();updateButton();
  return {enter(){active=true;draw();schedule();},leave(){active=false;schedule();}};
}
