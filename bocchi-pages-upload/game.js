const GardenWorld = {
  left: -1350, right: 2650, top: -305, bottom: 1295, viewWidth: 1280, viewHeight: 720,
  farm: [650,465],
  bounds: { left: -1260, right: 2514, top: 227, bottom: 1148 },
  creek: [
    [[1610,-305],[1750,-305],[1710,-140],[1652,35],[1602,151],[1543,282],[1485,406],[1493,502],[1547,596],
      [1328,596],[1304,506],[1312,384],[1363,273],[1415,161],[1465,50],[1519,-98]],
    [[1327,686],[1556,686],[1620,760],[1713,849],[1786,946],[1859,1030],[1935,1153],[1997,1305],
      [1665,1305],[1595,1155],[1526,1030],[1438,929],[1362,828],[1331,756]]
  ],
  // Destinations share world coordinates with the landscape, routes and overview.
  destinations: {
    yard: { name: '农田', point: [649,648], view: [650,465], icon: 'home' },
    blossoms: { name: '花林', point: [-216,429], view: [-256,385], icon: 'flower' },
    meadow: { name: '草坡', point: [1176,739], view: [1088,802], icon: 'sprout' },
    creek: { name: '溪畔', point: [1249,632], view: [1435,605], icon: 'water' }
  },
  roadPoints(from,to) {
    const start=GardenData.districtAt(...from), end=GardenData.districtAt(...to);
    if (start===end) return [];
    const inbound=GardenData.paths[start], outbound=GardenData.paths[end];
    const nearest=(road,[x,y])=>road.reduce((best,[a,b],i)=>
      Math.hypot(x-a,y-b)<Math.hypot(x-road[best][0],y-road[best][1])?i:best,0);
    if (!inbound) return outbound.slice(nearest(outbound,from),nearest(outbound,to)+1);
    if (!outbound) return inbound.slice(nearest(inbound,to),nearest(inbound,from)+1).reverse();
    return [...inbound.slice(0,nearest(inbound,from)+1).reverse(),GardenWorld.destinations.yard.point,
      ...outbound.slice(0,nearest(outbound,to)+1)];
  },
  area(x,y) {
    if (x>1280) return 'creek';
    if (x<-95) return 'blossoms';
    return y>734?'meadow':'yard';
  },
  camera(x,y) {
    const [fx,fy]=this.farm;
    const follow=easeMotion((Math.hypot(x-fx,(y-fy)*1.44)-416)/305);
    return this.frameAt(fx+(x-fx)*follow,fy+(y-76-fy)*follow);
  },
  frameAt(x,y) {
    const zoom=1.17;
    const width=this.viewWidth/zoom, height=this.viewHeight/zoom;
    return {
      x: Math.max(this.left,Math.min(this.right-width,x-width/2)),
      y: Math.max(this.top,Math.min(this.bottom-height,y-height/2)),
      zoom
    };
  }
};

const yardFeatures = {
  tea: { point:[1159,499], seat:[1200,503] },
  amp: { point:[338,434] },
  chime: { bell:[1092,319], pot:[1111,379], fallback:[1130,311], fallbackPot:[1130,372] },
  lights: [[499,292],[848,307]],
  drum: { point:[393,513] },
  jimihen: { point:[963,437], entry:[854,403], approach:[872,452] }
};
const waterway = [[1660,-270],[1600,-100],[1525,130],[1450,305],[1401,480],[1445,639],[1510,758],[1655,932],[1840,1180]];

function nearbyWater(x,y) {
  const pondDistance=Math.hypot((x-1003)*.9,(y-551)*1.08);
  let creekDistance=Infinity;
  for (let i=1;i<waterway.length;i++) {
    const [ax,ay]=waterway[i-1], [bx,by]=waterway[i];
    const dx=bx-ax, dy=by-ay;
    const p=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    creekDistance=Math.min(creekDistance,Math.hypot(x-ax-p*dx,y-ay-p*dy));
  }
  return Math.max(easeMotion((250-pondDistance)/185)*.72,easeMotion((365-creekDistance)/259));
}

// Routes use the character's foot position on the painted landscape.
const GardenPaths = (() => {
  const box=(left,top,right,bottom)=>[[left,top],[right,top],[right,bottom],[left,bottom]];
  const obstacles = [
    box(908,247,1188,384), box(881,498,1120,601), box(310,408,368,458),
    // The opening between the two creek sections is the footbridge.
    ...GardenWorld.creek,
    box(-1219,216,-653,504),box(-558,341,-516,522),box(-342,341,-306,530),
    box(1692,214,2230,511),box(2298,295,2498,477),
    box(89,818,508,1058),box(832,853,882,1042),box(1114,843,1187,1047)
  ];
  const {left,right,top,bottom}=GardenWorld.bounds;
  const insideBounds=([x,y])=>x>=left && x<=right && y>=top && y<=bottom;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const edges=obstacles.map(polygon=>polygon.map((a,i)=>{
    const b=polygon[(i+1)%polygon.length], dx=b[0]-a[0], dy=b[1]-a[1];
    const length=Math.hypot(dx,dy);
    return { a,b,dx,dy,length, nx:dy/length,ny:-dx/length };
  }));
  const onEdge=(p,a,b)=>Math.abs(cross(a,b,p))<.0001 &&
    (p[0]-a[0])*(p[0]-b[0])+(p[1]-a[1])*(p[1]-b[1])<=.0001;

  function inside(p, polygon) {
    const [x,y]=p;
    let result=false;
    for (const {a,b} of polygon) {
      if(onEdge(p,a,b)) return true;
      if((a[1]>y)!==(b[1]>y) && x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])) result=!result;
    }
    return result;
  }

  function traversable(point) {
    return insideBounds(point) && !edges.some(polygon=>inside(point,polygon));
  }

  function ground(x,y) {
    x=Math.max(left,Math.min(right,x));
    y=Math.max(top,Math.min(bottom,y));
    const point=[x,y];
    if (traversable(point)) return point;
    let nearest=GardenWorld.destinations.yard.point, distance=Infinity;
    for (const polygon of edges) {
      if (!inside(point,polygon)) continue;
      for (const {a,dx,dy,length,nx,ny} of polygon) {
        const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(length*length)));
        const candidate=[a[0]+dx*t+nx*4,a[1]+dy*t+ny*4];
        const offset=Math.hypot(candidate[0]-x,candidate[1]-y);
        if (offset>=distance || !traversable(candidate)) continue;
        nearest=candidate; distance=offset;
      }
    }
    return nearest;
  }

  function clear(a,b) {
    return !edges.some(polygon=>polygon.some(({a:p,b:q})=>
      (cross(a,b,p)*cross(a,b,q)<0 && cross(p,q,a)*cross(p,q,b)<0) ||
      onEdge(p,a,b) || onEdge(q,a,b) || onEdge(a,p,q) || onEdge(b,p,q)));
  }
  const corners=edges.flatMap(polygon=>polygon.map((edge,i)=>{
    const previous=polygon[(i+polygon.length-1)%polygon.length];
    return [edge.a[0]+(previous.nx+edge.nx)*7,edge.a[1]+(previous.ny+edge.ny)*7];
  })).filter(traversable);

  function route(start,end) {
    if (clear(start,end)) return [end];
    const nodes=[start,end,...corners];
    const dist=nodes.map(()=>Infinity), prev=[], done=new Set(); dist[0]=0;
    while (done.size<nodes.length) {
      let next=-1;
      for(let i=0;i<nodes.length;i++) if (!done.has(i) && (next<0 || dist[i]<dist[next])) next=i;
      if (next===1 || !Number.isFinite(dist[next])) break;
      done.add(next);
      nodes.forEach((point,i)=>{
        if (done.has(i) || !clear(nodes[next],point)) return;
        const cost=dist[next]+Math.hypot(point[0]-nodes[next][0],point[1]-nodes[next][1]);
        if (cost<dist[i]) { dist[i]=cost; prev[i]=next; }
      });
    }
    const path=[];
    if (Number.isFinite(dist[1])) for (let i=1;i!==0;i=prev[i]) path.unshift(nodes[i]);
    return path;
  }
  return {ground,route,traversable};
})();

function easeMotion(progress) {
  const x=Math.max(0,Math.min(1,progress));
  return x*x*(3-2*x);
}

const turnTime = .12;
const walkSettleTime = .15;
const companionActionTime = 2.15;
const mealActionTime = 1.72;
const jumpActionTime = .95;
const boxActionTime = .28;
const farmActions = {
  plant: { duration:.94, frames:[0,1,2,1,4], at:[0,.14,.31,.62,.81] },
  water: { duration:.85, frames:[0,1,2,3,2,4], at:[0,.13,.30,.57,.66,.86] },
  harvest: { duration:.85, frames:[0,1,2,4,1,0], at:[0,.14,.30,.49,.73,.91] }
};

function updateTurn(turn,target,dt,duration=turnTime) {
  if (target!==turn.target) {
    turn.from=turn.value; turn.target=target; turn.age=0;
  }
  turn.age=Math.min(duration,turn.age+dt);
  turn.value=turn.from+(turn.target-turn.from)*easeMotion(turn.age/duration);
}

const ensembleExitDuration = 1.35;

function ensembleOnStage(visual) {
  return visual.ensemble || visual.time-visual.ensembleExit<ensembleExitDuration;
}

function isResidentAway(state,visual,friendId) {
  return state.visitor?.id===friendId || ensembleOnStage(visual);
}

class GardenWalker {
  constructor(simulation) {
    this.simulation=simulation;
    this.reset();
  }
  get position() { return this.simulation.state.bocchi; }
  reset() {
    const p=this.position;
    [p.x,p.y]=GardenPaths.ground(p.x,p.y);
    this.simulation.state.map=GardenData.districtAt(p.x,p.y);
    this.queue=[]; this.path=[]; this.goal=null; this.pose='idle'; this.rest='idle'; this.age=0; this.hold=0;
    this.speed=0; this.gait=0;
    this.motion={
      turn:{ value:p.facing, from:p.facing, target:p.facing, age:turnTime }, stride:0, lean:0,
      wasWalking:false, walkAge:0, walkGait:0, stopAge:walkSettleTime, idleAge:0, boxDepth:0, boxFrom:0, boxAge:boxActionTime,
      heading:0, contacts:[], strum:0, beat:0, musicRate:1, beatRate:2.4
    };
    this.weather=this.simulation.state.weather; this.inBox=false; this.ensemble=false;
    if (this.onDeck() || !this.simulation.outing && this.weather==='rain' && Math.abs(p.x-905)<45 && Math.abs(p.y-395)<35) this.rest='guitar';
    this.pose=this.rest;
    this.syncShelter();
    this.motion.boxDepth=this.motion.boxFrom=Number(this.inBox);
    this.motion.boxAge=boxActionTime;
  }
  onDeck() { const {x,y}=this.position; return !this.simulation.outing && x>=123 && x<=384 && y>=410 && y<=504; }
  cancel() {
    this.queue.length=0; this.path.length=0; this.goal=null; this.hold=0; this.age=0;
    this.rest=this.onDeck()?'guitar':'idle'; this.pose=this.rest; this.speed=0;
  }
  syncShelter() {
    const s=this.simulation.state;
    if (this.simulation.outing) { this.weather=s.weather; return false; }
    const hidden=s.sheltered || s.shyUntil>s.time;
    if (hidden!==this.inBox) {
      this.cancel(); this.position.x=1033; this.position.y=424; this.inBox=hidden;
      this.pose=hidden?'box':'idle'; this.rest='idle';
      this.motion.boxFrom=this.motion.boxDepth;
      this.motion.boxAge=0;
      this.motion.stride=0;
      this.motion.lean=0;
      this.motion.wasWalking=false;
      this.motion.stopAge=walkSettleTime;
      this.motion.contacts.length=0;
    }
    if (s.weather!==this.weather) {
      this.weather=s.weather;
      if (s.weather==='rain' && !hidden && !this.ensemble && !this.goal && !this.queue.length) this.go(904,397,()=>this.act('guitar'));
    }
    return hidden;
  }
  syncEnsemble(active) {
    const { x, y }=GardenData.ensemble.lead;
    if (active && !this.ensemble) {
      this.cancel();
      this.inBox=false;
      this.motion.boxDepth=this.motion.boxFrom=0;
      this.motion.boxAge=boxActionTime;
    }
    this.ensemble=active;
    if (!active || this.inBox || this.goal || this.queue.length || this.hold) return;
    if (Math.hypot(this.position.x-x,this.position.y-y)>3) this.go(x,y,()=>this.act('guitar'));
    else if (this.pose!=='guitar') this.act('guitar');
  }
  go(x,y,arrive=null,{append=false,run=false}={}) {
    if (!append) {
      const moving=this.pose==='walk';
      const speed=this.speed;
      this.cancel();
      if (moving) this.speed=speed;
    }
    this.queue.push({point:GardenPaths.ground(x,y),arrive,run});
    if (!this.goal && !this.hold) this.next();
  }
  next() {
    this.goal=this.queue.shift() || null;
    if (!this.goal) return;
    let start=[this.position.x,this.position.y];
    const stops=[...GardenWorld.roadPoints(start,this.goal.point),this.goal.point];
    this.path=[];
    for (const point of stops) {
      const end=GardenPaths.ground(...point), segment=GardenPaths.route(start,end);
      if (!segment.length) { this.path=[]; break; }
      this.path.push(...segment);
      start=end;
    }
    if (!this.path.length) { this.goal=null; return; }
    this.pose='walk'; this.age=0; this.rest='idle';
  }
  act(pose,seconds=0) {
    this.age=0; this.pose=pose; this.hold=seconds; this.speed=0;
    this.rest=seconds ? (this.onDeck()?'guitar':'idle') : pose;
  }
  tick(dt,paused) {
    const hidden=this.syncShelter();
    if (paused) return;
    this.age+=dt;
    if (hidden) return;
    if (this.hold>0) {
      this.hold=Math.max(0,this.hold-dt);
      if (this.hold>0) return;
      this.pose=this.goal?'walk':this.rest; this.age=0;
    }
    if (!this.goal) this.next();
    if (!this.goal) return;
    const p=this.position;
    if (this.path.length) {
      const [x,y]=this.path[0], dx=x-p.x, dy=y-p.y, distance=Math.hypot(dx,dy);
      const limit=this.goal.run ? 460 : 295;
      const acceleration=this.goal.run ? 1600 : 1140;
      const braking=1480;
      if (Math.abs(dx)>6 && p.facing!==Math.sign(dx)) {
        p.facing=Math.sign(dx);
        this.speed=Math.min(this.speed,limit*.32);
      }
      const through=this.path.length>1?limit*.57:0;
      const target=Math.min(limit,Math.sqrt(through*through+2*braking*distance));
      const rate=target<this.speed?braking:acceleration;
      const speed=this.speed+Math.sign(target-this.speed)*Math.min(Math.abs(target-this.speed),rate*dt);
      const travel=(this.speed+speed)*.5*dt;
      const moved=Math.min(travel,distance);
      const oldGait=this.gait;
      this.gait+=moved/(this.goal.run?133:99);
      this.motion.heading=distance ? dx/distance*(Math.abs(dy)>Math.abs(dx)*1.5?.32:1) : 0;
      if (moved>0 && speed>65) {
        for (let step=Math.floor(oldGait*2)+1;step<=Math.floor(this.gait*2);step++) {
          const offset=(step/2-oldGait)/(this.gait-oldGait)*moved/distance;
          this.motion.contacts.push({x:p.x+dx*offset,y:p.y+dy*offset,step,run:this.goal.run});
        }
      }
      this.speed=speed;
      if (distance<=travel+.45) {
        p.x=x; p.y=y;
        this.path.shift();
        this.speed=Math.min(this.speed,through);
      } else {
        p.x+=dx*moved/distance;
        p.y+=dy*moved/distance;
      }
    }
    this.simulation.state.map=GardenData.districtAt(p.x,p.y);
    if (!this.path.length) {
      const done=this.goal.arrive;
      this.goal=null; this.rest=this.onDeck()?'guitar':'idle'; this.pose=this.rest; this.age=0;
      if (done) done();
      this.simulation.save();
    }
  }
}

const GardenArt = (() => {
  const {viewWidth:W,viewHeight:H}=GardenWorld;
  const ink = '#6d6250';
  const TAU = Math.PI * 2;
  const companionAtlas = new Image();
  companionAtlas.src = GardenData.companionSprite.src;
  const landscape=Object.fromEntries(['panorama','cottage','ferns','grass-detail'].map(id=>{
    const art=new Image();
    art.src=typeof GardenLandscapeSources==='object'
      ? GardenLandscapeSources[id] : `garden-${id}.webp`;
    return [id,art];
  }));
  const foregroundPlants=[
    {x:-465,y:895,w:286,flip:false},
    {x:26,y:749,w:258,flip:false},
    {x:738,y:1027,w:246,flip:true},
    {x:1225,y:741,w:212,flip:true},
    {x:1778,y:808,w:307,flip:true}
  ];
  const landscapeReady=()=>landscape.panorama.complete && landscape.panorama.naturalWidth>0;
  const theme = {
    morning:   { sky: '#c6dfdb', glow: '#f6ebc5', far: '#adc6ae', near: '#91b197', grass: '#bfd0a7', grass2: '#aabd94', light: '#fff0ae' },
    afternoon: { sky: '#b2d5d9', glow: '#efe9bd', far: '#a2c1ac', near: '#86ae92', grass: '#bed19b', grass2: '#9eb888', light: '#fff0a2' },
    dusk:      { sky: '#c6b4bc', glow: '#f5d1a8', far: '#aaada3', near: '#8a9d87', grass: '#bdbb94', grass2: '#a9ac83', light: '#ffdda1' },
    night:     { sky: '#3b4c6b', glow: '#79848b', far: '#708681', near: '#5e7e73', grass: '#8c9f88', grass2: '#778d7d', light: '#e8e7da' }
  };
  const mix = (a, b, v) => {
    if (a === b) return a;
    const n = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
    const aa = n(a), bb = n(b);
    return '#' + aa.map((c,i) => Math.round(c + (bb[i]-c)*v).toString(16).padStart(2,'0')).join('');
  };
  function noise(seed) { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453123; return v - Math.floor(v); }
  function path(c, points, fill, stroke, width = 2, closed = true) {
    c.beginPath();
    c.moveTo(...points[0]);
    points.slice(1).forEach(point => c.lineTo(...point));
    if (closed) c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, stroke, width = 2, angle = 0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function rect(c, x, y, w, h, r, fill, stroke, width = 2) {
    c.beginPath();
    const right=x+w, bottom=y+h;
    const radius=Math.min(r,w/2,h/2);
    c.moveTo(x+radius,y);
    c.arcTo(right,y,right,bottom,radius);
    c.arcTo(right,bottom,x,bottom,radius);
    c.arcTo(x,bottom,x,y,radius);
    c.arcTo(x,y,right,y,radius);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function curve(c, x, y, segments, fill, stroke, width = 2) {
    c.beginPath(); c.moveTo(x,y);
    segments.forEach(points => c.bezierCurveTo(...points));
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }

  const materialSwatches=new Map();
  const materialPalette={
    dry: ['#e5d0ae57','#5944314d'],
    wet: ['#c4b49458','#43382f54'],
    stone: ['#f8edd18c','#625c4d75'],
    wood: ['#eedab58c','#4d3e3276']
  };

  function materialSwatch(kind) {
    if (materialSwatches.has(kind)) return materialSwatches.get(kind);
    const width=176, height=128, pad=26;
    const marks=document.createElement('canvas'), tile=document.createElement('canvas');
    marks.width=width+2*pad; marks.height=height+2*pad;
    tile.width=width; tile.height=height;
    const brush=marks.getContext('2d'), repeat=tile.getContext('2d');
    const [light,dark]=materialPalette[kind];
    brush.lineCap='round';
    brush.translate(pad,pad);
    for (let i=0;i<1260;i++) {
      const x=noise(i*7+30)*width, y=noise(i*11+67)*height;
      const size=noise(i*13+92);
      oval(brush,x,y,.32+size*1.02,.27+size*.4,i%3===0?light:dark,null,1,(i%7-3)*.12);
    }
    if (kind==='wood') {
      for (let i=0;i<188;i++) {
        const x=noise(i*9+47)*width, y=noise(i*7+61)*height;
        const w=3+noise(i+76)*20, bow=noise(i*5+20)*1.6-.8;
        curve(brush,x,y,[[x+w*.3,y+bow,x+w*.7,y-bow,x+w,y]],null,i%3===0?light:dark,.45+noise(i+51)*.65);
      }
    } else {
      const stone=kind==='stone';
      for (let i=0;i<(stone?64:117);i++) {
        const x=noise(i*9+97)*width, y=noise(i*13+71)*height;
        const r=(stone?.9:.4)+noise(i+87)*(stone?3.25:1.25);
        const angle=noise(i+46)*1.4-.7;
        oval(brush,x,y,r,r*.53,dark,null,1,angle);
        oval(brush,x-.4,y-.55,r*.76,r*.34,light,null,1,angle);
      }
    }
    // Wrap the marks that extend over an edge so repeat tiles carry the same grain across it.
    for (const dy of [-height,0,height]) {
      for (const dx of [-width,0,width]) repeat.drawImage(marks,dx-pad,dy-pad);
    }
    materialSwatches.set(kind,tile);
    return tile;
  }

  function materialLayer(kind,bounds,maskShape,feather,angle=0) {
    const [x,y,w,h]=bounds;
    const layer=document.createElement('canvas'), mask=document.createElement('canvas');
    layer.width=mask.width=w; layer.height=mask.height=h;
    const brush=layer.getContext('2d'), stencil=mask.getContext('2d');
    brush.translate(-x,-y); stencil.translate(-x,-y);
    const pattern=brush.createPattern(materialSwatch(kind),'repeat');
    if (angle && typeof DOMMatrix==='function' && pattern.setTransform) {
      pattern.setTransform(new DOMMatrix().rotate(angle));
    }
    brush.fillStyle=pattern;
    brush.fillRect(x,y,w,h);
    stencil.lineCap='round'; stencil.lineJoin='round';
    stencil.filter=`blur(${feather}px)`;
    maskShape(stencil);
    brush.globalCompositeOperation='destination-in';
    brush.drawImage(mask,x,y);
    return {layer,x,y};
  }

  function surfaceMaterial(kind,points,feather,angle) {
    const xs=points.map(([x])=>x), ys=points.map(([,y])=>y);
    const pad=Math.ceil(feather*4);
    const x=Math.floor(Math.min(...xs))-pad, y=Math.floor(Math.min(...ys))-pad;
    const w=Math.ceil(Math.max(...xs))+pad-x, h=Math.ceil(Math.max(...ys))+pad-y;
    return materialLayer(kind,[x,y,w,h],mask=>path(mask,points,'#000'),feather,angle);
  }

  function drawMaterial(c,material,opacity,blend='soft-light') {
    c.save();
    c.globalCompositeOperation=blend;
    c.globalAlpha*=opacity;
    c.drawImage(material.layer,material.x,material.y);
    c.restore();
  }

  function glow(c,x,y,r,color,opacity) {
    const gradient = c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color); gradient.addColorStop(1,`${color}00`);
    c.save(); c.globalAlpha *= opacity; oval(c,x,y,r,r,gradient); c.restore();
  }
  function softShadow(c,x,y,rx,ry,opacity=.25,angle=.15) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(rx,ry);
    const gradient=c.createRadialGradient(0,0,.12,0,0,1);
    gradient.addColorStop(0,`rgba(39,48,33,${opacity})`);
    gradient.addColorStop(1,'rgba(39,48,33,0)');
    oval(c,0,0,1,1,gradient);
    c.restore();
  }
  function star(c,x,y,r,color) {
    path(c,[[x,y-r],[x+r*.26,y-r*.27],[x+r,y],[x+r*.26,y+r*.27],[x,y+r],[x-r*.26,y+r*.27],[x-r,y],[x-r*.26,y-r*.27]],color);
  }
  function leaf(c,x,y,w,h,angle,color,border = null) { oval(c,x,y,w,h,color,border,1.15,angle); }

  function flower(c, x, y, s, hue, dark = false, tilt = 0) {
    c.save(); c.translate(x,y); c.rotate(tilt); c.scale(s,s);
    curve(c,0,0,[[0,-8,1,-14,-1,-23]],null,dark ? '#4d695d' : '#6b8b61',1.6);
    leaf(c,-3,-8,5,1.9,.51,'#849c6b'); leaf(c,4,-13,5,1.8,-.44,'#90a579');
    for (let i=0; i<5; i++) oval(c,Math.cos(i*TAU/5)*3.6-1,Math.sin(i*TAU/5)*3.6-23,3.2,3,hue);
    oval(c,-1,-23,2.25,2.15,'#c39854');
    c.restore();
  }

  function grass(c,x,y,s,phase,color) {
    c.save(); c.translate(x,y); c.scale(s,s);
    curve(c,0,0,[[-1,-6,-4+phase,-9,-10+phase,-10],[ -6,-11,-2,-8,0,0]],color);
    curve(c,0,0,[[1,-9,4+phase,-13,10+phase,-14],[7,-9,4,-3,0,0]],color);
    curve(c,0,0,[[4,-5,8+phase,-6,12+phase,-5],[7,-4,3,-1,0,0]],color);
    c.restore();
  }

  function cropArt(c,x,y,s,variant,growth = 1, sway = 0, time = null) {
    c.save(); c.translate(x,y); c.scale(s,s); c.rotate(sway);
    const midnight = variant.form === 'void' && growth === 1;
    const moving = midnight && time !== null;
    const shade = variant.form === 'void' ? '#7e7995' : variant.form === 'blues' ? '#7c8f91' : '#739465';
    const shade2 = variant.form === 'void' ? '#a29ab5' : '#a8b77b';
    const fill = variant.color, bright = variant.accent, edge = mix(fill,'#463f40',.36);
    if (growth < .58) {
      c.scale(.48+growth*.65,.40+growth*.8);
      curve(c,0,0,[[3,-9,-2,-16,3,-27]],null,shade,2.5);
      leaf(c,-7,-17,9,4,.53,shade,edge); leaf(c,9,-24,10,5,-.62,shade2,shade);
      if (growth > .24) leaf(c,3,-10,7,3.3,-.34,shade2,shade);
      c.restore(); return;
    }
    c.scale(.52+growth*.48,.37+growth*.63);
    const stem = (height = 31) => curve(c,0,0,[[3,-12,-4,-height*.6,0,-height]],null,shade,2.6);
    const frond = (x,y,r,angle,color) => leaf(c,x,y,r,r*.42,angle,color,shade);
    if (variant.art === 'tomato' || variant.art === 'blueberry' || variant.art === 'strawberry') {
      stem();
      frond(-9,-30,11,.39,shade); frond(9,-35,12,-.36,shade2); frond(-4,-39,8,.9,shade2);
      frond(-13,-15,11,.2,shade2); frond(13,-18,10,-.48,shade);
      if (variant.art === 'tomato') {
        for (const [a,b,r] of [[-10,-20,8],[11,-23,8],[0,-12,10]]) {
          oval(c,a,b,r,r*.92,fill,edge,1.35); oval(c,a-r*.26,b-r*.38,r*.33,r*.16,bright,null,1,-.4);
          path(c,[[a-5,b-r+1],[a,b-r-1],[a+5,b-r+1],[a+1,b-r+3],[a,b-r+1],[a-1,b-r+4]],shade);
        }
      } else if (variant.art === 'strawberry') {
        for (const [a,b,r] of [[-10,-25,7],[11,-25,7],[1,-14,8]]) {
          curve(c,a-r,b,[[a-r,b-r,a+r,b-r,a+r,b],[a+r,b+4,a,b+r+3,a,b+r+3],[a-2,b+r,a-r,b+4,a-r,b]],fill,edge,1.2);
          frond(a,b-4,r*.8,.04,shade2);
          [[-3,1],[3,2],[0,6]].forEach(([dx,dy]) => oval(c,a+dx,b+dy,.75,.9,bright));
        }
      } else {
        for (const [a,b,r] of [[-12,-21,7],[9,-24,8],[-4,-13,7],[9,-12,6]]) {
          oval(c,a,b,r,r,fill,edge,1.25); oval(c,a-1,b-2,2,1.4,bright);
          if (midnight) {
            const phase = moving ? (time + 1.25 + (a+12)*.006) % 4.9 : 1;
            const openness = phase < .64 ? 1 - .90*Math.sin(Math.PI*phase/.64)**2 : 1;
            oval(c,a,b,4.5,2.2*openness,'#d8dbec');
            oval(c,a+.9,b,1.45,1.8*openness,'#787993');
            oval(c,a+.45,b-.45*openness,.64,.6*openness,'#f6f5f9');
          }
        }
      }
    } else if (variant.art === 'radish' || variant.art === 'mandrake' || variant.art === 'potato') {
      if (variant.art !== 'potato') {
        stem(30); frond(-8,-29,10,.60,shade); frond(6,-34,10,-.79,shade2); frond(12,-24,11,-.38,shade);
      }
      if (variant.art === 'radish') {
        curve(c,-10,-19,[[-12,-34,17,-31,13,-20],[12,-12,4,-4,-2,0],[-6,2,-1,-4,-4,-7],[-8,-12,-9,-16,-10,-19]],fill,edge,1.4);
        curve(c,-7,-21,[[-9,-28,9,-28,11,-22],[5,-16,-2,-17,-7,-21]],bright);
      } else if (variant.art === 'mandrake') {
        const swing = moving ? Math.sin(time*2.15)*1.7 : 0;
        curve(c,-12,-23,[[-16,-35,15,-35,16,-20],[22,-10,6,-8,11+swing,-1],
          [9+swing,2,3+swing*.5,0,0,-6],[-4,2,-10-swing,2,-10-swing,-2],[-6,-9,-21,-13,-12,-23]],fill,edge,1.4);
        oval(c,-3,-20,1.4,1.7,edge); oval(c,5,-20,1.4,1.7,edge);
        if (variant.form === 'void') { rect(c,1,-35,5,3,1,'#87bcca'); rect(c,7,-34,5,3,1,'#eaca78'); }
      } else {
        frond(-9,-19,13,.52,shade); frond(9,-23,13,-.49,shade2);
        oval(c,-11,-10,9,6,fill,edge,1.25,-.38);
        if (variant.form === 'rock') rect(c,-4,-23,24,20,4,fill,edge,1.6);
        else oval(c,7,-13,12,9,fill,edge,1.35,.35);
        [[5,-15],[12,-12],[-10,-10]].forEach(([a,b]) => oval(c,a,b,1.65,1.25,bright));
      }
    } else if (variant.art === 'sunflower' || variant.art === 'rose') {
      stem(36); frond(-7,-12,9,.48,shade2); frond(8,-22,10,-.54,shade);
      const sunflower = variant.art === 'sunflower';
      const r = sunflower ? 10 : 7;
      const shift = moving && (time+1.8)%6.2 < .15 ? 1.5/s : 0;
      for(let i=0;i<9;i++) {
        const a=i*TAU/9;
        oval(c,Math.cos(a)*r+(i%3===0?shift:0),Math.sin(a)*r-36,sunflower ? 7.2 : 6,sunflower ? 3.3 : 4.4,i % 2 ? bright : fill,edge,1,a);
      }
      oval(c,0,-36,sunflower ? 8 : 6,sunflower ? 7 : 5,sunflower ? '#9c704c' : fill,edge,1.3);
      curve(c,-3,-37,[[-1,-40,5,-39,3,-35],[2,-33,-2,-34,-1,-36]],null,bright,1.2);
    } else if (variant.art === 'pumpkin') {
      curve(c,3,-23,[[4,-31,12,-33,14,-29],[17,-25,20,-30,18,-34]],null,shade,2.1);
      frond(-11,-19,12,.14,shade2);
      for (const [a,r] of [[-10,9],[10,9],[0,11]]) oval(c,a,-13,r,10,fill,edge,1.25);
      oval(c,-3,-19,4,1.6,bright,null,1,-.3);
      if (midnight) {
        curve(c,-10,-14,[[-4,-8,5,-8,11,-15]],null,bright,1.5);
        glow(c,0,-15,25,'#c4a7e8',moving ? .14+.08*Math.sin(time*1.63) : .14);
      }
    } else {
      for (const [a,b,m] of [[-10,-16,.72],[6,-23,1]]) {
        c.save(); c.translate(a,b); c.scale(m,m);
        curve(c,-3,-1,[[-4,5,-8,14,-5,17],[4,22,9,16,7,12],[5,6,6,3,6,0]],'#ebe0d3',edge,1.2);
        curve(c,-14,2,[[-16,-4,-10,-17,0,-18],[11,-18,17,-6,16,1],[13,7,-10,7,-14,2]],fill,edge,1.4);
        [[-7,-5],[0,-11],[8,-5]].forEach(([xx,yy]) => oval(c,xx,yy,2,1.6,bright));
        if (midnight) glow(c,0,-5,21,'#c9adf0',moving ? .16+.08*Math.sin(time*1.53+a*.09) : .16);
        c.restore();
      }
    }
    if (growth === 1 && variant.form !== 'normal') {
      star(c,20,-35,4,bright); star(c,-19,-27,3,bright);
    }
    c.restore();
  }

  function cloud(c, x, y, s, color) {
    c.save(); c.translate(x,y); c.scale(s,s);
    curve(c,-63,5,[[-76,-1,-61,-19,-40,-16],[-39,-27,-21,-34,-4,-29],[7,-46,37,-47,50,-26],[67,-27,84,-16,83,-6],[101,-5,107,4,96,9],[54,21,-32,16,-63,5]],color);
    curve(c,-51,10,[[-16,19,48,21,86,13]],null,'#fff8de43',2);
    c.restore();
  }

  function cypress(c,x,y,s,color) {
    c.save(); c.translate(x,y); c.scale(s,s);
    path(c,[[0,-60],[-10,-36],[-7,-36],[-16,-17],[-11,-17],[-21,0],[19,0],[12,-16],[17,-16],[7,-37],[10,-37]],color);
    c.restore();
  }

  function tree(c,x,y,s,pink = false, seed = 0) {
    c.save(); c.translate(x,y); c.scale(s,s);
    const colors = pink ? ['#ad827d','#c69692','#daa8a1','#e9b8a6','#eecab2'] : ['#6e8765','#809772','#93a778','#a5b484','#b7c295'];
    oval(c,2,5,65,12,'#6e805941');
    curve(c,-8,5,[[-3,-26,-5,-53,-13,-71],[1,-68,6,-50,8,-45],[21,-53,28,-60,36,-72],[24,-49,14,-34,11,-28],[8,-17,14,-2,17,7],[9,12,-6,10,-8,5]],'#9b8063','#796b57',1.7);
    curve(c,4,-4,[[0,-24,7,-38,4,-50]],null,'#c0a383',1.4);
    const blobs = [[-43,-70,38,28],[-35,-103,35,26],[-7,-112,44,29],[35,-103,39,30],[53,-65,37,22],[5,-64,54,31],[-47,-71,33,22],[-22,-91,40,28],[31,-86,43,30],[0,-106,38,27]];
    blobs.forEach(([a,b,rx,ry],i) => oval(c,a,b,rx,ry,colors[Math.floor(i/2)], i < 6 ? `${colors[0]}af` : null,1.1,noise(seed+i)*.34-.17));
    for (let i=0; i<33; i++) {
      const a = (noise(seed+i*3)*2-1)*72, b = -104 + (noise(seed+i*3+2)*2-1)*31;
      if ((a/74)**2 + ((b+93)/50)**2 > 1) continue;
      leaf(c,a,b,2+noise(i+4)*3,1.5,noise(i)*2,colors[noise(i+seed)>.4?4:1]);
    }
    c.restore();
  }

  function hills(c,colors) {
    const sky = c.createLinearGradient(0,5,0,283);
    sky.addColorStop(0,colors.sky); sky.addColorStop(1,colors.glow);
    c.fillStyle = sky; c.fillRect(0,0,W,H);
    curve(c,0,225,[[76,193,142,160,216,170],[296,188,337,211,395,175],[504,102,580,121,690,183],[735,208,808,202,860,164],[1015,83,1140,153,1280,218],[1280,258,1280,305,1280,328],[900,328,420,327,0,328]],colors.far);
    curve(c,-2,255,[[87,213,178,210,258,230],[360,253,396,227,481,211],[572,194,637,220,699,231],[793,252,805,220,906,199],[1041,167,1180,214,1282,254],[1282,294,1282,339,1282,353],[800,353,350,353,-2,353]],colors.near);
    for (let i=0;i<91;i++) {
      const x = i*14.3 - 3 + noise(i+23)*9;
      const y = 249 + Math.cos(x*.008)*10 + Math.sin(x*.015)*6;
      c.globalAlpha = .34 + noise(i+8)*.26;
      const s = .17+noise(i+84)*.55;
      cypress(c,x,y,s,i%3 ? colors.near : mix(colors.near,'#596e64',.56));
    }
    c.globalAlpha = 1;
    const earth = c.createLinearGradient(0,240,0,720);
    earth.addColorStop(0,colors.grass); earth.addColorStop(1,colors.grass2);
    curve(c,-2,275,[[128,227,254,255,375,256],[553,258,688,226,833,241],[1025,225,1137,226,1282,261],[1282,395,1282,550,1282,722],[800,722,350,722,-2,722]],earth);
    curve(c,-1,367,[[130,298,269,294,394,323],[198,312,100,363,-1,399]],mix(colors.grass,'#f2e3b4',.19));
    curve(c,822,281,[[959,260,1091,254,1281,287],[1281,314,1282,341,1282,362],[1118,314,960,304,822,281]],mix(colors.grass,colors.near,.24));
    curve(c,-1,636,[[271,579,425,670,692,635],[940,603,1100,557,1280,577],[1280,672,1280,701,1280,721],[900,721,400,721,-1,721]],mix(colors.grass2,'#77966f',.26));
  }

  function gravel(c) {
    c.save();
    const walk = (stroke,width) => curve(c,-80,623,[[140,644,177,589,336,599],[510,613,604,655,795,624],[973,594,1074,589,1115,489],[1147,413,1213,426,1309,431]],null,stroke,width);
    walk('#889e7754',69); walk('#d1c19a',62); walk('#dfceaa',53); walk('#eadab740',39);
    curve(c,272,502,[[275,553,329,579,369,605]],null,'#d4c49e',29);
    curve(c,596,547,[[616,583,656,599,680,633]],null,'#d6c6a0',24);
    for(let i=0;i<158;i++) {
      const x = noise(i*7)*1290;
      const y = x < 790 ? 620 - 19*Math.sin((x-80)*.009)+ (noise(i+808)-.5)*34 : x < 1090 ? 620-(x-795)*.12+(noise(i+808)-.5)*33 : 429+(noise(i+808)-.5)*29;
      if (x>995 && x<1135) continue;
      oval(c,x,y,1.9+noise(i*4)*5,1+noise(i*5)*1.6,i%4 === 0 ? '#b4a18487' : '#f7e6bbab',null,1,noise(i)*.85);
    }
    if (!fallbackPathMaterial) fallbackPathMaterial=materialLayer('stone',[-135,387,1500,296],mask=>{
      curve(mask,-80,623,[[140,644,177,589,336,599],[510,613,604,655,795,624],[973,594,1074,589,1115,489],[1147,413,1213,426,1309,431]],null,'#000',49);
    },5);
    drawMaterial(c,fallbackPathMaterial,.66);
    c.restore();
  }
  let fallbackPathMaterial;

  function gardenTexture(c,t,colors,reduced) {
    for (let i=0;i<235;i++) {
      const x = noise(i*5+24)*W;
      const y = 258 + noise(i*13+614)*462;
      if (y>584 && y<655 && x<920) continue;
      const s = .3 + (y-220)*.0019*(.4+noise(i+10));
      if (i%3 === 0) grass(c,x,y,s,reduced ? 0 : Math.sin(t*1.5+i*.55)*1.8,mix(colors.grass2,colors.near,.45));
      else oval(c,x,y,1+noise(i+312)*3,.75,i%2===0?'#f2e9b76b':'#74946a48');
    }
    for (let i=0; i<118; i++) {
      const group = i%5;
      const x = [45,188,418,908,1221][group] + (noise(i*3)-.5)*[115,155,53,119,125][group];
      const y = [492,563,345,501,552][group] + (noise(i*3+1)-.5)*[380,40,174,128,293][group];
      const shade = ['#f6e6ad','#e6a9ad','#dfcfde','#fff3d7','#ecd08d'][Math.floor(noise(i*3+2)*5)];
      flower(c,x,y,.28+noise(i+126)*.65,shade,false,reduced ? 0 : Math.sin(t*1.5+i*.3)*.12);
    }
    for (let i=0;i<20;i++) {
      const x = noise(i+729)*1170+45, y = 280+noise(i+19)*416;
      if (x>206 && x<1010 && y>290 && y<661) continue;
      oval(c,x,y,9+noise(i+33)*13,4+noise(i+123)*5,'#899789','#77877a',1.25,-.11);
      oval(c,x-3,y-2,5+noise(i+13)*7,2,'#c3c7a3');
    }
  }

  function lantern(c,x,y,lit,t,s = 1) {
    if (lit) glow(c,x,y-45,72*s,'#ffd778',.48+.045*Math.sin(t*2));
    c.save(); c.translate(x,y); c.scale(s,s);
    oval(c,0,2,16,4,'#687e5c42');
    rect(c,-2,-40,5,40,1,'#8d7159','#756751',1.2);
    path(c,[[-10,-51],[0,-59],[10,-51]],'#786e59','#675d4e',1.5);
    rect(c,-7,-51,14,16,2,lit?'#fadc88':'#d3bd87','#786652',1.6);
    path(c,[[0,-50],[0,-36]],null,'#a0825d',1.1,false); rect(c,-10,-36,20,3,1,'#796952');
    if(lit) star(c,0,-44,5,'#fff5c3');
    c.restore();
  }

  function pondPlants(c,t,night) {
    const shade=mix('#516f58','#3d5558',night);
    for (const [x,y] of [[923,550],[938,573],[989,583],[1083,561],[1097,545]]) {
      for (let i=0;i<5;i++) {
        const height=5+noise(x+i)*13;
        const tip=x+(i-2)*3.4+Math.sin(t*.65+i+x)*2;
        curve(c,x,y,[[x,y-height*.53,tip-1,y-height*.74,tip,y-height]],null,shade,1+noise(y+i)*.95);
      }
    }
  }

  const pondShore = [[889,526,942,510,979,511],[1002,511,1023,499,1055,505],[1105,516,1128,547,1106,568],
    [1088,591,1030,600,994,591],[946,579,904,589,890,548]];
  const pondWater = new Path2D();
  pondWater.moveTo(890,548);
  for (const segment of pondShore) pondWater.bezierCurveTo(...segment);
  pondWater.closePath();

  const koi = [
    [956,539,25,9,.28,.5,'#cda783','#ae7f6d'],
    [1035,547,38,18,.22,2.6,'#c1b697','#a78170'],
    [1002,569,20,8,.26,4.8,'#b38b77','#dbc19e']
  ];

  function pondKoi(c,t,night,feeding,reduced,age) {
    for (const [i,[x,y,rx,ry,pace,seed,color,patch]] of koi.entries()) {
      const phase=t*pace+seed, dx=-rx*Math.sin(phase), dy=ry*Math.cos(phase);
      const px=x+rx*Math.cos(phase), py=y+ry*Math.sin(phase);
      const arrival=(age-.53-i*.28)/1.6;
      const gather=feeding ? reduced ? 1 : easeMotion(arrival)*easeMotion((6.4-age)/1.3) : 0;
      const angle=seed+Math.PI;
      const peck=reduced?0:Math.max(0,Math.sin(age*5.5+i*1.4))**4*3;
      const tx=feeding ? feeding.x+Math.cos(angle)*(17-peck) : px;
      const ty=feeding ? feeding.y+Math.sin(angle)*(10-peck*.4) : py;
      const tail=reduced?0:Math.sin(t*(3.5+gather*2)+seed)*2.3;
      c.save();
      c.translate(px+(tx-px)*gather,py+(ty-py)*gather);
      c.rotate(Math.atan2(dy*(1-gather)-Math.sin(angle)*22*gather,dx*(1-gather)-Math.cos(angle)*26*gather));
      c.scale(1+gather*.16,1+gather*.16);
      c.globalAlpha=.72-night*.24+gather*.2;
      const body=mix(color,['#dea17e','#eee0c5','#d8a081'][i],gather);
      curve(c,-5,0,[[-9,-1,-11,-4+tail,-14,-2+tail],[-12,2+tail,-10,4+tail,-5,1]],body);
      oval(c,0,0,7.4,3.1,body);
      oval(c,-2,.3,2.6,2.45,mix(patch,i===1?'#bf866b':'#f1d7b6',gather),null,1,-.19);
      oval(c,3.6,-.65,1.65,1.6,patch);
      if (gather>.45) oval(c,4.8,-.9,.66,.62,'#64534b');
      c.restore();
    }
  }

  function pondFeedRipples(c,feeding,age,reduced) {
    if (!feeding || age<.42) return;
    const {x,y}=feeding;
    c.save();
    for (let i=0;i<4;i++) {
      const p=reduced ? .19+i*.19 : (age-.42-i*.21)/2.3;
      if (p<=0 || p>=1) continue;
      c.globalAlpha=(1-p)*.64;
      const r=5+p*33;
      oval(c,x,y,r,r*.35,null,'#edf2d2',1.25,-.065);
    }
    for (let i=0;i<2;i++) {
      const p=reduced ? .35 : (age-2.05-i*.6)%1.2;
      if (age<2.05+i*.6 || p>.73) continue;
      c.globalAlpha=(1-p/.73)*.56*easeMotion((6.4-age)/1.3);
      oval(c,x+(i?10:-8),y+(i?3:-4),2+p*15,1+p*5,null,'#f1e9cd',1);
    }
    if (age<2.7) {
      c.globalAlpha=.85*easeMotion((2.7-age)/.9);
      for (let i=0;i<5;i++) oval(c,x+(i-2)*4,y+Math.sin(i*2.8)*4,1.5,1.15,'#d8b986');
    }
    c.restore();
  }

  function pond(c,t,night,reduced,feeding) {
    const drift=reduced?0:t;
    c.save();
    softShadow(c,1004,558,149,58,.48,.095);
    const water = c.createLinearGradient(0,488,0,611);
    water.addColorStop(0,mix('#526f63','#344956',night));
    water.addColorStop(.44,mix('#4a786f','#354f60',night));
    water.addColorStop(1,mix('#84977a','#627b79',night));
    c.save();
    c.filter='blur(4px)';
    curve(c,890,548,pondShore,null,'#677257',20);
    c.restore();
    curve(c,890,548,pondShore,water);
    c.save();
    c.clip();
    c.filter='blur(5px)';
    curve(c,890,548,pondShore,null,mix('#b8ba90','#7d938b',night)+'a3',25);
    c.filter='none';
    for (let i=0;i<30;i++) {
      const x=893+noise(i*5+97)*217, y=514+noise(i*7+6)*78;
      const w=2+noise(i+79)*6;
      oval(c,x,y,w,w*.44,i%3?'#cad2a51f':'#2f50552b',null,1,-.09);
    }
    pondPlants(c,drift,night);
    const feedAge=feeding?t-feeding.at:0;
    pondKoi(c,drift,night,feeding,reduced,feedAge);
    for (let i=0;i<21;i++) {
      const x=906+noise(i*3+97)*197, y=518+noise(i*5+6)*74;
      const w=3+noise(i+79)*14, yy=y+Math.sin(drift*.5+i)*1.5;
      c.globalAlpha=(.65+.35*Math.sin(drift*.33+i))*(1-night*.38);
      curve(c,x-w,yy,[[x-w*.37,yy+1.2,x+w*.42,yy-1.6,x+w,yy]],null,i%2?'#dfebcf80':'#275a555f',.86);
    }
    c.globalAlpha=1;
    if (night > .02) {
      c.globalAlpha=night;
      glow(c,1033,539,48,'#ede5c7',.31);
      for(let i=0;i<13;i++) {
        const phase=drift*.63+i*.81;
        const y=515+i*5.65+Math.sin(phase)*.9, x=1035+(noise(i+418)-.5)*13+Math.sin(phase)*3.5;
        const width=4+i*1.55+Math.sin(phase*.8)*3;
        const ripple=c.createLinearGradient(x-width,y,x+width,y);
        ripple.addColorStop(0,'#eee8cb00');
        ripple.addColorStop(.5,i<8?'#f5ebcbd5':'#e5e3cb88');
        ripple.addColorStop(1,'#eee8cb00');
        curve(c,x-width,y,[[x-width*.42,y+1.5,x+width*.44,y-1.8,x+width,y]],null,ripple,i<8?1.65:1.05);
      }
    }
    c.globalAlpha=1;
    pondFeedRipples(c,feeding,feedAge,reduced);
    c.restore();
    const stones=[[896,530,17],[913,516,16],[945,508,20],[982,503,13],[1060,503,19],[1084,512,15],[1110,527,20],[1119,551,11],[1105,575,17],[1081,587,20],[1048,594,15],[1008,598,16],[972,591,19],[945,587,14],[920,574,16],[900,562,15],[887,549,11]];
    stones.forEach(([x,y,r],i)=>{
      const shade=c.createLinearGradient(x-r*.25,y-r*.4,x+r*.2,y+r*.6);
      shade.addColorStop(0,mix(i%2?'#bfb99a':'#d0c6a9','#858b81',night));
      shade.addColorStop(.51,mix('#988f72','#6a7265',night));
      shade.addColorStop(1,mix('#5e654e','#46574d',night));
      const points=Array.from({length:8},(_,j)=>{
        const angle=j*TAU/8, variation=.84+.24*noise(i*18+j);
        return [x+Math.cos(angle)*r*variation,y+Math.sin(angle)*r*.47*variation];
      });
      path(c,points,shade,'#585e494e',1.25);
      path(c,[[x-r*.68,y-r*.08],[x-r*.42,y-r*.26],[x+r*.24,y-r*.24]],null,mix('#e3d4ae','#a5a593',night)+'75',1.15,false);
    });
    for(const [x,y] of [[955,547],[968,553],[1042,567],[1074,539]]) {
      c.beginPath(); c.ellipse(x,y,12,6,.06,.23,TAU-.22); c.lineTo(x,y); c.closePath(); c.fillStyle=mix('#799674','#5e7d76',night); c.fill(); c.strokeStyle='#63876d'; c.lineWidth=1; c.stroke();
      if(x===955 || x===1042) { oval(c,x,y-2,6,3,mix('#c7959d','#9d7e8b',night)); oval(c,x+1,y-4,3.5,3,mix('#e0b9b2','#b89c9e',night)); }
    }
    c.restore();
  }

  function woodGrain(c,x,y,w,seed,color) {
    const n = noise(seed)*3;
    curve(c,x,y,[[x+w*.23,y+n,x+w*.78,y-n,x+w,y+.5]],null,color,1.2);
  }

  function cabin(c,night,equipped,sw) {
    c.save(); c.translate(892,165);
    oval(c,137,230,178,27,'#73886a55');
    path(c,[[31,91],[244,91],[244,211],[29,211]],'#dbb991','#937a5d',2.3);
    path(c,[[244,89],[278,75],[278,192],[244,211]],'#b49678','#8a755d',2.1);
    for(let yy=101;yy<211;yy+=12) {
      path(c,[[31,yy],[244,yy],[278,yy-16]],null,'#ab8a6e',1.25,false);
      woodGrain(c,40+noise(yy)*36,yy-4,45+noise(yy+1)*89,yy,'#af927660');
    }
    path(c,[[20,209],[247,209],[282,190],[283,203],[249,222],[20,222]],'#b4a28a','#8b7c66',1.9);
    path(c,[[14,90],[126,14],[250,91]],'#e0b98e','#907058',2.2);
    for(let i=0;i<8;i++) path(c,[[43+i*10,73-i*6],[226-i*10,73-i*6]],null,'#c49b78',1,false);
    path(c,[[173,33],[175,1],[200,1],[199,54]],'#ad8e79','#806b5d',2.1);
    rect(c,171,-2,33,9,2,'#998577','#806d62',1.5);
    path(c,[[175,14],[199,14]],null,'#886f64',1,false);
    path(c,[[126,13],[158,-3],[290,71],[252,98]],'#ae7d71','#8e625d',2.7);
    path(c,[[2,86],[125,9],[258,91],[250,103],[123,27],[15,100]],'#c78e7a','#8d655c',2.8);
    const roof = [[125,10],[157,-4],[291,71],[255,93]];
    path(c,roof,'#ba887c','#92665e',2);
    c.save(); path(c,roof,null); c.clip();
    for(let i=0;i<10;i++) {
      const x=137+i*14, y=2+i*9;
      path(c,[[x-33,y+24],[x+20,y-13]],null,'#97665f',1.3,false);
      path(c,[[x-7,y+7],[x+2,y+13]],null,'#92665e',1.18,false);
      path(c,[[x+9,y-6],[x+18,y+1]],null,'#9c6b62',1.1,false);
    }
    c.restore();
    path(c,[[2,86],[123,10],[259,91]],null,'#dfae95',2.5,false);
    path(c,[[15,99],[124,30],[250,105]],null,'#8a6a59',3,false);
    const amber=night?'#efca7a':'#d4d8b4';
    if(night) glow(c,73,148,74,'#f6c765',.37);
    rect(c,44,124,86,56,5,'#9c755b','#846853',2.4);
    rect(c,53,131,68,44,3,amber,'#925e4c',1.6);
    path(c,[[87,132],[87,175]],null,'#876953',2.5,false);
    path(c,[[54,151],[120,151]],null,'#876953',2,false);
    path(c,[[59,146],[71,134],[80,134],[63,148]],'#fff0b07d');
    rect(c,39,177,96,7,2,'#b99170','#8f7058',1.6);
    for(let i=0;i<5;i++) { oval(c,57+i*13,180,5,4,'#758d66'); oval(c,57+i*13,177,3.2,3,i%3?'#dfad9d':'#f1d594'); }
    rect(c,164,119,58,91,4,'#9b8068','#816b57',2);
    rect(c,171,126,44,84,4,'#af9174','#8f735d',2);
    rect(c,181,137,24,28,4,amber,'#896f59',1.6);
    path(c,[[193,137],[193,165]],null,'#987b5f',1.6,false);
    oval(c,205,177,3.9,3.4,'#e8c485','#886f55',1.2);
    oval(c,124,71,13,12,'#986e5c','#886655',1.6);
    oval(c,124,71,9.5,8.5,amber);
    path(c,[[116,71],[132,71]],null,'#a28569',1.4,false);
    path(c,[[145,215],[226,215],[243,227],[156,228]],'#bfb498','#968970',1.6);

    const yy = equipped.includes('chime') ? 129 : 118;
    path(c,[[238,101],[238,yy]],null,'#9b785b',1.45,false);
    if(equipped.includes('chime')) {
      rect(c,228,yy-5,20,4,2,'#a98a67');
      for(let i=0;i<4;i++) { const x=230+i*5; path(c,[[x,yy],[x+sw,yy+16+i*2]],null,'#a28663',1.5,false); rect(c,x+sw-1.5,yy+10+i*2,3,8,1,'#dbc17d'); }
      oval(c,238,222,16,4.5,'#7e8e6473');
      path(c,[[229,204],[248,204],[245,220],[233,220]],'#b98b77','#896d5b',1.4);
      oval(c,238.5,204,10,3.5,'#b79b7e','#967761',1.15);
      for(let i=0;i<3;i++) flower(c,233+i*5,203,.63+i*.11,'#f8ead0',false,-.26+i*.24);
    } else oval(c,238,119,7,6,'#d1a573','#9e7c61',1.5);
    c.restore();
  }

  function box(c,x,y,decorated,wobble=0,peek=null) {
    c.save(); c.translate(x,y);
    oval(c,1,14,33,9,'#65815b44');
    c.translate(0,15); c.rotate(wobble); c.translate(0,-15);
    path(c,[[-26,-15],[18,-15],[34,-22],[-12,-23]],'#7e684d','#977a58',1.6);
    if (peek) peek(c);
    path(c,[[-27,-15],[18,-15],[26,15],[-21,17]],'#c49a69','#917758',1.6);
    path(c,[[18,-15],[34,-22],[38,8],[26,15]],'#ad875e','#8b7053',1.6);
    path(c,[[-28,-15],[-38,-21],[-1,-24],[18,-15]],'#d6b484','#9f815c',1.45);
    path(c,[[18,-15],[34,-22],[43,-22],[26,-13]],'#d4ad79','#a48561',1.3);
    if(decorated) {
      oval(c,-5,0,6,7,'#e6c277',null,1,-.43);
      leaf(c,-1,-7,4,1.7,-.5,'#7e8b5c');
      c.fillStyle='#79614f'; c.font='600 8px Georgia'; c.textAlign='center'; c.fillText('MANGO',1,10);
    }
    c.restore();
  }

  function workbench(c,x,y) {
    c.save(); c.translate(x,y);
    oval(c,0,22,40,10,'#75896349');
    path(c,[[-29,-2],[-28,21],[-24,23],[-22,0],[21,0],[25,23],[29,22],[29,-1]],'#a37e60','#806b52',1.6);
    path(c,[[-37,-6],[-24,-15],[31,-15],[39,-6],[37,1],[-37,1]],'#c5a379','#896e53',1.8);
    path(c,[[-35,-6],[38,-6]],null,'#e1be8d',1.8,false);
    path(c,[[3,-11],[18,-17],[36,-14],[22,-8]],'#e0bb8c','#a58965',1.25);
    leaf(c,19,-14,5,2,-.5,'#798e5e');
    oval(c,-13,-11,14,6,'#8d6a55');
    curve(c,-28,-23,[[-27,-11,-26,-7,-15,-7],[-3,-6,2,-13,2,-23]],'#b88768','#805c51',1.8);
    oval(c,-13,-23,15,5,'#926a57','#825d50',1.4);
    oval(c,-13,-24,14,4.2,'#d4a27b','#896452',1.3);
    oval(c,-13,-30,2.7,2.5,'#8b6a58');
    path(c,[[1,-19],[15,-23]],null,'#8e7056',3,false);
    c.restore();
  }

  const deckTop=[[111,492],[177,409],[408,410],[352,487]];
  let deckMaterial;
  function deck(c,equipped,ampGlow) {
    softShadow(c,275,507,180,39,.63,.02);
    path(c,[[119,493],[362,486],[413,443],[367,519],[125,530]],'#38452c5e');
    const skirt=c.createLinearGradient(0,480,0,520);
    skirt.addColorStop(0,'#9b7752'); skirt.addColorStop(.43,'#7f5c3d'); skirt.addColorStop(1,'#554532');
    path(c,[[112,492],[352,485],[408,420],[405,434],[355,508],[116,517]],skirt,'#69543a',2);
    woodGrain(c,118,509,231,77,'#bb936253');
    const timber=c.createLinearGradient(150,408,352,495);
    timber.addColorStop(0,'#b69669'); timber.addColorStop(.48,'#d1ac7b'); timber.addColorStop(1,'#8e6846');
    path(c,deckTop,timber,'#8c7357',2.4);
    c.save(); path(c,deckTop,null); c.clip();
    for(let i=0;i<8;i++) {
      const y=407+i*12;
      path(c,[[114,y+3],[412,y]],null,'#a58264',1.7,false);
      woodGrain(c,133+noise(i+10)*82,y+8,110+noise(i+23)*60,i,'#ab8a69');
      woodGrain(c,252+noise(i+11)*45,y+5,61+noise(i+19)*45,i+5,'#dbc19b99');
      for(let j=0;j<5;j++) {
        const x=116+noise(i*29+j)*275;
        woodGrain(c,x,y+4+noise(i+j+13)*7,9+noise(i*13+j)*36,i+j,'#7658367a');
      }
    }
    c.restore();
    if (!deckMaterial) deckMaterial=surfaceMaterial('wood',deckTop,2.5);
    drawMaterial(c,deckMaterial,.86);
    path(c,[[127,492],[350,486],[407,412]],null,'#e1c091',2.6,false);
    path(c,[[128,481],[177,423]],null,'#a88665',1.7,false);
    if (equipped.includes('rug')) {
      const rug = [[163,484],[208,431],[319,432],[279,484]];
      path(c,rug,'#c58d96','#9d6d7f',1.65);
      path(c,[[172,480],[211,436],[308,437],[276,480]],null,'#edc4ae',1.5);
      for(let i=0;i<6;i++) { const x=188+i*15; star(c,x,468,4,'#efd7b0'); }
    }
    const green = equipped.includes('amp');
    rect(c,311,411,55,46,6,green?'#627c68':'#746e66','#5e594d',2.2);
    rect(c,316,421,45,29,4,green?'#788f77':'#88877c','#5c5f54',1.4);
    for(let i=0;i<5;i++) path(c,[[320,426+i*4],[357,426+i*4]],null,'#514f4880',1,false);
    for(let i=0;i<4;i++) oval(c,321+i*7,417,1.7,1.7,i===0?'#e3bb75':'#b5a893');
    if (green && ampGlow>0) {
      glow(c,321,417,16,'#ffcf86',ampGlow*.67);
      oval(c,321,417,2.2,2.2,mix('#e3bb75','#fff4bc',ampGlow));
    }
    curve(c,323,454,[[317,467,293,458,283,472]],null,'#6b6157',2.1);
  }

  function table(c,x,y) {
    oval(c,x,y+7,50,14,'#73866362');
    for(let i of [-40,40]) {
      rect(c,x+i-9,y-25,24,31,6,'#c5a378','#8c775b',1.6);
      path(c,[[x+i-8,y-9],[x+i+12,y-9]],null,'#8d7b5c',1.4,false);
    }
    path(c,[[x-11,y-21],[x-15,y+4],[x-11,y+6],[x+12,y+6],[x+14,y+3],[x+10,y-21]],'#af8e67','#887457',1.4);
    oval(c,x,y-23,28,12,'#d8ba89','#8e7a5b',1.9);
    oval(c,x+1,y-24,22,9,'#e8cea0','#b19a76',1.1);
    oval(c,x+6,y-25,9,5,'#f2ebd6');
    rect(c,x+1,y-33,11,8,2,'#f7e7be','#ad9975',1.2);
    oval(c,x+6.5,y-33,5.5,2,'#b48b60','#97816a',1.1);
  }

  function drumPlanter(c,x,y) {
    c.save(); c.translate(x,y); c.scale(.84,.84);
    softShadow(c,0,1,55,14,.22);
    path(c,[[-34,-24],[-44,1],[-33,1]],null,'#776c5d',3,false);
    path(c,[[31,-24],[43,2],[33,2]],null,'#776c5d',3,false);
    rect(c,-35,-51,70,47,13,'#bf8f83','#796d61',2);
    oval(c,3,-28,31,25,'#eadbc1','#857769',2.5);
    oval(c,3,-28,22,17,'#f2e8cf','#c3aa96',1.4);
    path(c,[[2,-39],[2,-24],[9,-26]],null,'#b27a73',2.6,false);
    oval(c,-1,-23,4,2.8,'#b27a73',null);
    rect(c,-45,-62,21,17,4,'#c7a387','#8a7862',1.8);
    rect(c,24,-65,22,21,4,'#c7a387','#8a7862',1.8);
    path(c,[[-41,-55],[43,-55]],null,'#8c7661',3,false);
    const blooms=[[-33,-69,'#efc3a6'],[-15,-76,'#d59998'],[2,-67,'#ecce9d'],[18,-79,'#c8b3d2'],[36,-71,'#e2aca8']];
    for (const [fx,fy,color] of blooms) {
      path(c,[[fx,fy],[fx+2,-56]],null,'#728666',2,false);
      leaf(c,fx+4,fy+11,6,2.7,-.67,'#8a9a78');
      flower(c,fx,fy,.58,color);
    }
    c.restore();
  }

  function ribbon(c,x,y,color,edge) {
    curve(c,x,y,[[x-9,y-8,x-14,y-6,x-11,y+2],[x-10,y+8,x-4,y+3,x,y],
      [x+5,y-5,x+13,y-7,x+12,y],[x+11,y+8,x+5,y+6,x,y]],color,edge,1.15);
    oval(c,x,y+.3,3,3,color,edge,1.15);
  }

  // The four musicians share the same head-to-body proportions and ground scale.
  function friendBackHair(c,id,palette,lag) {
    const { hair, shadow, shine, outline }=palette;
    if (id==='nijika') {
      c.save(); c.translate(lag*4,0);
      curve(c,-25,-112,[[-50,-130,-65,-113,-66,-93],[-67,-77,-57,-66,-63,-55],
        [-47,-60,-41,-75,-42,-89],[-43,-101,-28,-100,-25,-112]],hair,outline,1.65);
      curve(c,-60,-94,[[-60,-78,-58,-69,-63,-55],[-50,-62,-43,-76,-45,-89],[-47,-93,-52,-94,-60,-94]],shadow);
      curve(c,-60,-98,[[-57,-108,-49,-114,-41,-111]],null,shine,2.5);
      oval(c,-37,-106,5.5,5,'#ac665d',outline,1.2,-.4);
      c.restore();
    } else if (id==='kita') {
      curve(c,-29,-116,[[-48,-96,-42,-67,-46,-49],[-36,-48,-24,-54,-18,-61],
        [-5,-53,19,-48,38,-57],[30,-68,45,-98,34,-115],[23,-138,-14,-140,-29,-116]],shadow,outline,1.6);
      c.save(); c.translate(lag*4,0);
      curve(c,29,-104,[[48,-119,64,-104,60,-87],[55,-76,57,-68,68,-65],
        [51,-61,41,-69,40,-80],[39,-89,27,-88,29,-104]],hair,outline,1.6);
      curve(c,53,-100,[[57,-88,49,-81,56,-72]],null,shine,1.65);
      oval(c,37,-100,5,4.6,'#f1c897',outline,1,-.25);
      c.restore();
    } else {
      curve(c,-35,-107,[[-46,-126,-24,-143,-7,-147],[18,-152,43,-132,44,-110],
        [46,-93,36,-85,41,-74],[29,-74,22,-77,15,-82],[-10,-76,-29,-75,-38,-86],[-43,-91,-41,-101,-35,-107]],shadow,outline,1.6);
    }
  }

  function friendFringe(c,id,palette) {
    const { hair, shadow, shine, outline }=palette;
    if (id==='nijika') {
      curve(c,-13,-141,[[-15,-151,-9,-162,8,-162],[4,-156,4,-151,5,-149],
        [14,-153,23,-150,28,-144],[16,-145,9,-144,5,-139]],hair,outline,1.65);
      curve(c,-39,-94,[[-48,-110,-39,-130,-24,-140],[-10,-150,14,-148,28,-137],
        [42,-126,44,-108,34,-91],[31,-105,28,-112,22,-121],[16,-111,10,-104,2,-102],
        [4,-108,3,-113,1,-117],[-7,-104,-15,-101,-24,-100],[-23,-94,-30,-90,-36,-87],[-37,-90,-38,-91,-39,-94]],hair,outline,1.75);
      curve(c,-33,-112,[[-30,-100,-35,-96,-36,-90]],null,shadow,1.15);
    } else if (id==='ryo') {
      curve(c,-40,-86,[[-50,-107,-43,-127,-29,-139],[-14,-152,13,-152,29,-139],
        [44,-127,47,-109,37,-95],[32,-103,31,-113,23,-123],[17,-113,7,-103,-4,-97],
        [-13,-89,-23,-84,-33,-81],[-36,-87,-33,-99,-32,-108],[-35,-99,-36,-90,-40,-86]],hair,outline,1.75);
      curve(c,21,-128,[[13,-116,-1,-101,-23,-91]],null,shadow,1.2);
      curve(c,-28,-113,[[-29,-102,-31,-92,-37,-87]],null,shadow,1);
    } else {
      curve(c,-39,-91,[[-47,-111,-40,-132,-22,-141],[-7,-150,15,-146,29,-137],
        [43,-127,46,-108,36,-92],[36,-105,30,-116,24,-123],[18,-115,9,-109,3,-106],
        [4,-110,5,-117,4,-119],[-2,-110,-12,-103,-25,-102],[-25,-95,-29,-88,-35,-85],[-36,-88,-38,-90,-39,-91]],hair,outline,1.75);
      curve(c,29,-124,[[34,-116,37,-108,36,-98]],null,shadow,1.25);
    }
    curve(c,-28,-130,[[-20,-137,-8,-142,4,-141]],null,shine,3.2);
    curve(c,12,-141,[[17,-140,21,-138,24,-135]],null,shine,1.9);
    oval(c,-30,-126,1.9,2.9,shine,null,1,.55);
  }

  function friendFace(c,id,palette,t,reduced) {
    const skin='#fff1e5', contour=palette.outline, cool=id==='ryo';
    for(const side of [-1,1]) {
      const x=side*35;
      oval(c,x,-101,5.7,7.6,skin,contour,1.4);
      curve(c,x-1,-103,[[x+2,-104,x+2,-100,x,-99]],null,'#dfae9e',1.1);
    }
    curve(c,-36,-110,[[-33,-133,27,-136,35,-111],[39,-98,32,-86,22,-80],
      [12,-74,-12,-74,-24,-81],[-33,-86,-39,-96,-36,-110]],skin,contour,1.65);
    curve(c,-27,-86,[[-16,-76,11,-76,23,-83]],null,'#ebbcac',1.25);
    const blink=!reduced && (t+(id==='kita'?2.1:id==='ryo'?1.3:.35))%5.6>5.46;
    const eyeTop=cool?-106:-107.5;
    for(const side of [-1,1]) {
      const x=side*13.2;
      if(blink) {
        curve(c,x-5,-101,[[x-2,-104,x+2,-104,x+5,-101]],null,contour,1.65);
      } else {
        oval(c,x,-101,7,cool?5.2:7.35,'#fffdf5');
        oval(c,x+.45,-100.1,5.7,cool?5.2:7.15,palette.iris,contour,.9);
        oval(c,x+.4,-101.3,3.45,cool?3.25:4.55,palette.eyeDeep);
        oval(c,x-.85,-98.05,2.85,cool?1.05:1.65,palette.eyeLight,null,1,.08);
        oval(c,x+2.35,-103,cool?1.15:1.7,cool?1.25:1.95,'#fff9ee');
        oval(c,x-2,-98.5,.9,.9,'#fff9ee');
        curve(c,x-7,eyeTop+2,[[x-3,eyeTop-1,x+4,eyeTop-.85,x+7,eyeTop+2]],null,contour,2);
      }
      oval(c,side*22,-89,5,2.05,cool?'#eaa09766':'#efa398a7',null,1,side*.08);
    }
    oval(c,.5,-93,.95,.65,'#d09289');
    if (cool) curve(c,-2.7,-87,[[0,-86.3,2,-86.3,4,-87]],null,contour,1.15);
    else {
      curve(c,-4.8,-88,[[-3,-82,3,-81,5,-88],[2,-87,-2,-87,-4.8,-88]],'#92535e',contour,1.05);
      curve(c,-2.5,-84,[[-1,-85.5,2,-85.3,3,-84.1],[1,-82.8,-1,-83,-2.5,-84]],'#e6a0a2');
    }
  }

  function friendBody(c,id,palette,stride,gait) {
    const { outline, outfit, bow }=palette;
    const skin='#fff1e5';
    const cool=id==='ryo';
    for(const side of [-1,1]) {
      const x=side*9.1+stride*side;
      const lift=Math.max(0,gait*side)*4;
      curve(c,x-5.5,-28,[[x-6,-22,x-6,-15,x-5.5,-8-lift],
        [x-3,-6-lift,x+4,-6-lift,x+5.5,-8-lift],[x+6,-15,x+6,-22,x+5,-28]],
        cool?'#6b7487':skin,outline,1.45);
      if(!cool) rect(c,x-5.6,-13-lift,11,6,2,'#f8ebdf',outline,.9);
      rect(c,x-7,-8-lift,15,8,2.7,cool?'#494b61':'#655050',outline,1.35);
      path(c,[[x-5,-2.2-lift],[x+5.5,-2.2-lift]],null,'#c6a99b',.8,false);
    }
    const shirt=id==='nijika'?'#fff3dc':outfit;
    c.save(); c.rotate(stride*.007);
    curve(c,-18,-68,[[-29,-65,-31,-57,-34,-43],[-33,-38,-27,-36,-22,-40],[-21,-32,-20,-27,-16,-25],
      [-6,-23,8,-23,19,-26],[22,-30,22,-36,23,-40],[29,-37,34,-39,35,-44],
      [32,-57,29,-64,18,-68],[8,-73,-9,-73,-18,-68]],shirt,outline,1.65);
    const shade=id==='nijika'?'#f2ddaf':cool?'#798da6':'#dfcbb1';
    curve(c,-25,-56,[[-28,-50,-29,-41,-26,-39],[-24,-40,-23,-44,-23,-48]],shade);
    curve(c,26,-55,[[29,-51,31,-42,28,-39],[26,-40,25,-43,25,-47]],shade);
    oval(c,-28,-38,4.5,4.1,skin,outline,1.1);
    oval(c,29,-38,4.5,4.1,skin,outline,1.1);
    if(id==='nijika') {
      curve(c,-16,-44,[[-13,-48,14,-48,16,-44],[19,-36,20,-28,25,-20],
        [17,-14,-14,-14,-25,-20],[-21,-28,-19,-39,-16,-44]],outfit,outline,1.6);
      path(c,[[-14,-67],[-10,-50]],null,'#ac8450',4,false);
      path(c,[[14,-67],[10,-50]],null,'#ac8450',4,false);
      for(const x of [-9.7,9.7]) oval(c,x,-49,1.8,1.8,'#fff2bd',outline,.65);
      path(c,[[-16,-36],[16,-36]],null,'#d4ab65',1.25,false);
      path(c,[[-9,-27],[0,-24],[9,-27]],null,'#c39d5c',1.15,false);
      ribbon(c,0,-63,bow,'#744746');
    } else if(cool) {
      curve(c,-16,-65,[[-10,-58,10,-58,16,-65],[13,-56,9,-49,9,-26],[-3,-24,-7,-24,-9,-26],[-9,-46,-12,-54,-16,-65]],'#e8edf0',outline,1.05);
      curve(c,-19,-64,[[-17,-59,-14,-55,-9,-53]],null,'#53667d',1.8);
      curve(c,19,-64,[[17,-59,14,-55,9,-53]],null,'#53667d',1.8);
      path(c,[[-11,-56],[-12,-47],[-10,-42]],null,'#e0e9eb',1.25,false);
      path(c,[[10,-55],[12,-47],[10,-41]],null,'#e0e9eb',1.25,false);
      path(c,[[-23,-41],[-17,-38],[-19,-34]],null,'#556982',1.15,false);
      path(c,[[23,-41],[17,-38],[19,-34]],null,'#556982',1.15,false);
    } else {
      path(c,[[-18,-29],[18,-29],[22,-20],[18,-17],[-18,-17],[-22,-20]],'#6e6072',outline,1.4);
      for(const x of [-10,0,10]) path(c,[[x,-27],[x*1.18,-18]],null,'#ac94a3',.95,false);
      path(c,[[-13,-67],[-5,-57],[0,-63],[5,-57],[13,-67]],'#fff6e3','#967665',1.15);
      path(c,[[0,-55],[0,-28]],null,'#b69b82',1.2,false);
      for(const y of [-46,-37,-30]) oval(c,4,y,1.5,1.5,'#c6a27f',outline,.55);
      ribbon(c,0,-57,bow,'#79454b');
    }
    c.restore();
  }

  function bandInstrument(c,id,t,skin,reduced) {
    const beat=reduced ? 0 : Math.sin(t*Math.PI/.32);
    const pen='#665b5b';
    if (id==='nijika') {
      rect(c,-15,-28,31,27,2.2,'#b68e66',pen,1.65);
      path(c,[[13,-28],[19,-25],[19,-4],[13,-1]],'#896a55',pen,1.1);
      rect(c,-13,-26,25,24,1.5,'#d5b185',null);
      oval(c,0,-10,5.1,4.1,'#8a6e56','#e9c99a',1.05);
      path(c,[[-7,-24],[-6,-19],[-7,-13]],null,'#b39672',1,false);
      path(c,[[7,-24],[6,-19],[7,-17]],null,'#b39672',1,false);
      for (const dir of [-1,1]) {
        const height=beat*dir*4;
        curve(c,dir*20,-39,[[dir*18,-33,dir*15,-29+height,dir*7,-27+height]],null,'#ecd298',6.4);
        oval(c,dir*7,-27+height,4.4,3.2,skin,'#c19179',1.15);
      }
      return;
    }
    const bass=id==='ryo', pole=bass?46:36;
    c.save();
    curve(c,12,-49,[[7,-41,-4,-34,-13,-27]],null,bass?'#536d81':'#a97b71',3.7);
    c.translate(-4,-28);
    c.rotate(-.34+beat*.045);
    const body=bass?'#526581':'#c87877';
    curve(c,-7,-7,[[-14,-18,-24,-11,-25,-2],[-32,5,-20,17,-10,13],[-4,12,2,13,5,8],
      [9,3,5,-4,4,-10],[2,-14,-2,-7,-7,-7]],body,pen,1.65);
    curve(c,-13,-4,[[-9,-7,-2,-4,1,-1],[1,3,-3,6,-9,7],[-12,4,-15,0,-13,-4]],bass?'#8b9bb0':'#f5e4c9',pen,.95);
    path(c,[[1,-3],[pole,-5],[pole,.5],[1,2]],'#b1987d',pen,1.35);
    rect(c,pole-2,-7,12,8,2,bass?'#687d94':'#a77569',pen,1.4);
    for (let i=0;i<3;i++) path(c,[[-9,-1.8+i*1.3],[pole+6,-4.5+i*1.5]],null,'#f3d8ad',.6,false);
    for (const x of [14,21,28]) path(c,[[x,-4],[x,1.5]],null,'#846c59',.7,false);
    oval(c,-12,beat*2,4,3.1,skin,'#c19179',1);
    oval(c,bass?23:18,-2+beat,4.4,3,skin,'#c19179',1);
    c.restore();
  }

  function bandFriend(c,x,y,scale,t,id,walking,playing,reduced,motion=1,direction=1) {
    const palette=GardenData.visitors[id], phase=reduced?0:t;
    const gait=walking?Math.sin(phase*10.6)*motion:0;
    const beat=playing?Math.sin(phase*Math.PI/.64):0;
    const breathing=reduced?0:Math.sin(phase*2.1)*.007;
    oval(c,x,y+1,24*scale,5.4*scale,'#4f594e56');
    c.save(); c.translate(x,y); c.scale(scale,scale);
    c.rotate((walking?direction*motion*.052:0) + beat*.022);
    c.scale(1+breathing*.5,1-breathing);
    c.translate(0,walking?-Math.abs(gait)*1.8:0);
    friendBackHair(c,id,palette,gait+beat*.55);
    friendBody(c,id,palette,gait*7,gait);
    friendFace(c,id,palette,t,reduced);
    friendFringe(c,id,palette);
    if (playing) {
      c.save(); c.translate(0,-10); bandInstrument(c,id,t,'#fff1e5',reduced); c.restore();
    } else if (id==='kita') {
      c.save(); c.translate(28,-47); c.rotate(.15+gait*.07);
      rect(c,-5,-10,12,19,2,'#88616c',palette.outline,1.15);
      rect(c,-3,-7,8,12,1,'#f8e2dc');
      oval(c,0,-8,.85,.85,'#51404d');
      oval(c,-5,5,4,3.1,'#fff1e5',palette.outline,1);
      c.restore();
    }
    c.restore();
  }

  const companionScale=.43;
  // Joints and clipping outlines in the original 288 × 424 atlas cells.
  const companionWalks={
    nijika:{
      stride:55, reach:48, lift:28, bounce:8.5, arms:16, lean:.058, hip:356,
      shoes:[121,163], split:141, legTop:354, legRight:182,
      legSeam:[[100,355],[115,360],[144,365],[174,363],[182,361]],
      hem:[[0,356],[87,356],[115,366],[150,371],[182,369],[212,360],[288,360]],
      sleeves:[
        [113,259,[[41,227],[57,223],[68,226],[72,233],[83,235],[86,253],[93,260],[119,245],
          [122,261],[116,280],[105,299],[81,306],[40,304]]],
        [165,255,[[163,246],[176,249],[188,276],[194,296],[201,324],[199,347],[174,348],
          [171,328],[166,302],[161,277]]]
      ]
    },
    ryo:{
      stride:63, reach:50, lift:18, bounce:4, arms:9, lean:.046, hip:347,
      shoes:[123,166], split:144, legTop:344, legRight:188,
      legSeam:[[100,344],[114,348],[144,349],[188,347]],
      hem:[[0,339],[93,339],[107,350],[151,354],[193,350],[202,339],[288,339]],
      sleeves:[
        [116,255,[[106,249],[118,251],[119,268],[114,292],[108,313],[106,345],[83,345],[78,307]]],
        [183,255,[[180,249],[192,251],[221,306],[219,343],[194,345],[194,325],[187,302],[183,276]]]
      ]
    },
    kita:{
      stride:52, reach:45, lift:23, bounce:6, arms:11, lean:.045, hip:358,
      shoes:[123,164], split:144, legTop:359, legRight:184,
      legSeam:[[100,361],[110,364],[144,368],[172,365],[184,361]],
      hem:[[0,355],[87,355],[109,368],[144,373],[177,368],[205,354],[288,354]],
      sleeves:[
        [118,256,[[116,245],[125,248],[118,273],[112,296],[110,326],[101,355],[69,352],
          [66,334],[83,301],[96,276],[105,260]]],
        [171,255,[[163,247],[175,247],[188,269],[207,304],[208,334],[198,346],[183,345],
          [184,324],[179,300],[173,278]]]
      ]
    }
  };

  function traceCompanionPart(path,points,offset=0) {
    path.moveTo(points[0][0]+offset,points[0][1]);
    for (let i=1;i<points.length;i++) path.lineTo(points[i][0]+offset,points[i][1]);
    path.closePath();
  }

  for (const walk of Object.values(companionWalks)) {
    walk.legs=new Path2D();
    traceCompanionPart(walk.legs,[...walk.legSeam,[walk.legRight,424],[100,424]]);
    walk.body=new Path2D();
    traceCompanionPart(walk.body,[[0,0],[288,0],...walk.hem.slice().reverse()]);
    walk.sleeves=walk.sleeves.map(([x,y,points],index)=>{
      const mask=new Path2D();
      traceCompanionPart(walk.body,points);
      traceCompanionPart(mask,points);
      // Leave fabric under the torso at the shoulder and inner sleeve seam.
      traceCompanionPart(mask,points,index===0?10:-10);
      return {x,y,mask};
    });
  }

  function companionFoot(walk,cycle,index,turn,motion) {
    const phase=(cycle+index*.5)%1;
    const swing=Math.max(0,(phase-.52)/.48);
    const lift=Math.sin(swing*Math.PI);
    const sweep=swing?easeMotion(swing)-.5:.5-phase/.52;
    return {
      x:walk.shoes[index]+sweep*walk.reach*turn*motion,
      lift:lift**1.25*walk.lift*motion,
      width:1+(.038*Math.sin(phase*TAU)-.038*lift)*motion,
      roll:Math.sin(swing*TAU)*turn*motion*.17
    };
  }

  function companionImage(c,id,wave,lift,walk,blink,gaze,nod) {
    const { columns, width, height, baseline }=GardenData.companionSprite;
    const start=columns.indexOf(id)*width;
    const draw=(x,y,w,h,top=y,bottom=y+h)=>{
      if (w>0 && h>0) c.drawImage(companionAtlas,start+x,y,w,h,x,top,w,bottom-top);
    };
    const upper=(bottom,tilt=0)=>{
      if (!blink && !gaze && !nod && !tilt) {
        draw(0,0,width,bottom);
        return;
      }
      const neck=Math.min(246,bottom);
      c.save();
      c.translate(width/2,neck);
      c.transform(1,0,-gaze*.079+tilt,1-nod*.043,0,0);
      c.translate(-width/2,-neck);
      if (blink) {
        const lid=17*blink;
        draw(0,0,width,157);
        draw(0,157,width,17,157,174+lid);
        draw(0,174,width,38,174+lid,212-lid);
        draw(0,212,width,5,212-lid,217);
        draw(0,217,width,neck-217);
      } else draw(0,0,width,neck);
      c.restore();
      // Overlap the neck row so transformed hair stays continuous at the shoulder.
      const shoulder=Math.max(217,neck-2);
      draw(0,shoulder,width,bottom-shoulder);
    };
    c.save();
    c.scale(companionScale,companionScale);
    c.translate(-width/2,-baseline);
    if (walk) {
      const { rig, cycle, motion, turn, feet }=walk;
      const weight=Math.sin(cycle*TAU)*motion;
      const landing=Math.cos(cycle*TAU*2);
      const bob=(.5-.5*landing)*rig.bounce*motion;
      const lean=turn*motion*rig.lean+weight*.018;
      const shift=weight*3+turn*motion*2;
      const delay=Math.sin((cycle-.14)*TAU)*motion;
      const step=(index)=>{
        const foot=feet[index], shoe=rig.shoes[index];
        const x=index===0?100:rig.split, right=index===0?rig.split:rig.legRight;
        const y=rig.legTop, ankle=398;
        c.save();
        c.translate(shoe+shift,y-bob);
        c.transform(1,0,(foot.x-shoe-shift)/(ankle-y),(ankle-y+bob-foot.lift)/(ankle-y),0,0);
        c.translate(-shoe,-y);
        c.clip(rig.legs);
        draw(x,y,right-x,ankle-y+2);
        c.restore();
        c.save();
        c.translate(foot.x,ankle-foot.lift);
        c.rotate(foot.roll);
        c.scale(foot.width,1);
        c.translate(-shoe,-ankle);
        draw(x,ankle-2,right-x,height-ankle+2);
        c.restore();
      };
      const raised=feet[0].lift>feet[1].lift?0:1;
      step(raised); step(1-raised);
      c.translate(width/2+shift,rig.hip-bob);
      c.rotate(lean);
      c.scale(1-Math.abs(turn)*motion*.16,1+landing*motion*.009);
      c.translate(-width/2,-rig.hip);
      for (let i=0;i<rig.sleeves.length;i++) {
        const arm=rig.sleeves[i], side=i===0?-1:1;
        const swing=Math.sin((cycle+.19)*TAU)*side*motion;
        c.save();
        c.translate(arm.x,arm.y);
        c.rotate(-swing*turn*rig.arms/94);
        c.scale(1+swing*.035,1+swing*.055);
        c.translate(-arm.x,-arm.y);
        c.clip(arm.mask);
        draw(0,218,width,141);
        c.restore();
      }
      c.clip(rig.body,'evenodd');
      upper(height,delay*.036-lean*.42);
      c.restore();
      return;
    }
    if (!wave && !lift) {
      upper(height);
      c.restore();
      return;
    }
    // The arm bends inside a small window. Everything outside it uses the original sprite.
    const [left,right,top,bottom,pivot] = id==='nijika' ? [34,107,218,292,242] : [64,130,285,369,333];
    upper(top);
    draw(0,bottom,width,height-bottom);
    draw(0,top,left,bottom-top);
    draw(right,top,width-right,bottom-top);
    for (let x=left;x<right;x+=3) {
      const w=Math.min(3,right-x);
      const amount=easeMotion((right-x-w/2)/(right-left));
      const shifted=pivot+amount*(wave-lift);
      draw(x,top,w,pivot-top,top,shifted);
      draw(x,pivot,w,bottom-pivot,shifted,bottom);
    }
    c.restore();
  }

  function companion(c,x,y,scale,t,id,options) {
    if (!companionAtlas.naturalWidth) return false;
    const { walking,playing,reduced,motion,direction,gesture,stride,together,attention }=options;
    const acting=gesture>=0 && gesture<companionActionTime;
    const age=reduced?1.1:gesture;
    const energy=acting ? easeMotion(age/.32)*easeMotion((companionActionTime-age)/.42) : 0;
    const turn=reduced?0:attention?.turn.value ?? (walking?direction:0);
    const strideMotion=reduced || !walking || acting ? 0 : easeMotion(motion/.40);
    const rig=companionWalks[id];
    const cycle=stride ?? t*1.65;
    const walk=strideMotion?{
      rig,cycle,motion:strideMotion,turn,
      feet:[companionFoot(rig,cycle,0,turn,strideMotion),companionFoot(rig,cycle,1,turn,strideMotion)]
    }:null;
    const beat=reduced||!playing?0:Math.sin(t*Math.PI/.64);
    const idle=!walking && !acting && !playing && !reduced;
    const breathRate=id==='nijika'?2.6:id==='ryo'?1.65:2.1;
    const pulse=reduced?0:Math.sin(t*breathRate)*.008;
    const idlePhase=(t+(id==='ryo'?1.8:id==='kita'?4:0))%8.8;
    const shift=idle?easeMotion((idlePhase-4.7)/.64)*easeMotion((7.3-idlePhase)/.78):0;
    const blinkPeriod=id==='ryo'?6.2:id==='kita'?4.7:5.4;
    const blinkPhase=(t+blinkPeriod*.31)%blinkPeriod;
    const greeting=attention?.greet ?? Infinity;
    const nodTime=id==='nijika'?.47:id==='kita'?.57:.79;
    const nodPhase=Math.max(0,Math.min(1,(greeting-(id==='ryo'?.18:.07))/nodTime));
    const nod=reduced||acting?0:(id==='ryo'?.57:id==='kita'?.81:1)*Math.sin(nodPhase*Math.PI)**2;
    const greetingBlink=1-easeMotion(Math.abs(nodPhase-.44)/.20);
    const blink=reduced?0:Math.max(1-easeMotion(Math.abs(blinkPhase-.09)/.09),greetingBlink*.65);
    const wave=id==='nijika' && !reduced ? (playing ? beat*8 :
      Math.sin(age*(together?10:15))*energy*14+shift*Math.sin(t*3)*2.5) : 0;
    const lift=id==='kita' && !reduced ? energy*35+shift*12 : 0;
    const pop=id==='nijika' && !reduced && acting ? 5*energy*Math.sin(age*6.3)**2 : 0;
    const gaze=acting||playing?0:turn;
    if (landscapeReady()) softShadow(c,x+14*scale,y+6*scale,37*scale,9*scale,.30,.18);
    oval(c,x,y+1,(26-pop*.65)*scale,5.4*scale,walk?'#4f594e38':'#4f594e56');
    if (walk) {
      for (const foot of walk.feet) {
        const contact=1-foot.lift/rig.lift;
        c.save();
        c.globalAlpha*=contact*.64;
        oval(c,x+(foot.x-GardenData.companionSprite.width/2)*companionScale*scale,
          y+2,
          (7+contact*2)*scale,2.5*scale,'#4f594e62');
        c.restore();
      }
    }
    c.save(); c.translate(x,y-pop*scale); c.scale(scale,scale);
    if (!walk) {
      c.rotate(beat*.026+
      (reduced?0:energy*(id==='nijika'?Math.sin(age*7)*.064:id==='kita'?-.045:.025))+
      shift*(id==='ryo'?.017:id==='kita'?-.026:.020)+gaze*.014+nod*gaze*.011);
      c.scale(1-pulse*.38,1+pulse);
    }
    companionImage(c,id,wave,lift,walk,blink,wave||lift?0:gaze,wave||lift?0:nod);
    if (playing || (acting && (id==='ryo' || together && id==='nijika'))) {
      c.save();
      if (!playing) c.globalAlpha*=energy;
      if (id==='nijika') { c.translate(1,-4); c.scale(1.25,1.25); }
      else { c.translate(4,-23); c.scale(1.17,1.17); }
      bandInstrument(c,id,playing?t:age,'#ffeddd',reduced);
      c.restore();
    }
    if (acting) {
      c.save();
      c.globalAlpha*=energy;
      if (id==='nijika') {
        c.globalAlpha*=.75;
        for (let i=0;i<3;i++) {
          const angle=-2.62+i*.36;
          const r=19+(reduced?0:Math.sin(age*13+i)*2);
          path(c,[[-37+Math.cos(angle)*r,-76+Math.sin(angle)*r],[-37+Math.cos(angle)*(r+6),-76+Math.sin(angle)*(r+6)]],null,'#f6db94',1.9,false);
        }
      } else if (id==='ryo') {
        c.fillStyle='#899fbf'; c.font='bold 20px Georgia, serif';
        c.fillText('♪',39,-69-(reduced?0:age*11));
        c.fillText('♪',55,-88-(reduced?0:age*7));
      } else {
        const flash=reduced?.4:Math.max(0,1-Math.abs(age-1.03)/.24);
        c.globalAlpha*=flash;
        const lensY=-37-lift*.24;
        glow(c,-26,lensY,21,'#ffe2ab',.48);
        star(c,-29,lensY,9,'#fff4d5');
        star(c,-43,lensY-13,4,'#edb6a6');
        star(c,-16,lensY-17,4,'#fff1d2');
      }
      c.restore();
    }
    c.restore();
    return true;
  }

  function character(c,x,y,scale,t,{id='bocchi',shy=false,walking=false,track='folk',shadow=false,playing=false,reduced=false,motion=1,direction=1,gesture=-1,stride,together=false,attention}={}) {
    if (GardenData.visitors[id]) {
      if (!companion(c,x,y,scale,t,id,{walking,playing,reduced,motion,direction,gesture,stride,together,attention})) {
        bandFriend(c,x,y,scale,t,id,walking,playing,reduced,motion,direction);
      }
      return;
    }
    const hair = '#ecadc2', deep = '#ad758b', outfit = '#df9cb0';
    const pen = '#766268', skin='#fae0ca', skinEdge='#b58a7e';
    const bob = reduced ? 0 : walking ? Math.sin(t*14)*2.1 : Math.sin(t*2.8)*1.35;
    oval(c,x+2,y+1,24*scale,6.5*scale,'#545c5360');
    if(shadow) {
      c.save(); c.translate(x+2,y+1); c.rotate(-.28); c.globalAlpha=.21;
      oval(c,-36*scale,0,43*scale,6*scale,'#413e5e');
      oval(c,-74*scale+Math.sin((t-.45)*3)*3,-1,14*scale,7*scale,'#413e5e'); c.restore();
    }
    c.save(); c.translate(x,y+bob); c.scale(scale,scale);
    curve(c,-26,-72,[[-35,-60,-42,-25,-32,-19],[-27,-18,-23,-35,-11,-33],[7,-27,34,-23,31,-28],[27,-46,36,-77,26,-83],[11,-99,-18,-96,-26,-72]],hair,deep,2.2);
    curve(c,-26,-68,[[-25,-51,-37,-28,-33,-24]],null,'#f8dae0a0',1.4);
    const leg = walking && !reduced ? Math.sin(t*14)*5 : 0;
    path(c,[[-12,-22],[-11+leg,-4],[-2+leg,-4],[0,-21],[3,-20],[6-leg,-4],[15-leg,-4],[13,-24]],'#9b7286',pen,2.2);
    rect(c,-14+leg,-8,15,8,3,'#695d65','#574c54',1.6); rect(c,4-leg,-8,16,8,3,'#695d65','#574c54',1.6);
    curve(c,-14,-47,[[-23,-45,-25,-35,-23,-26],[-21,-22,-18,-24,-15,-29],[-17,-18,-12,-15,0,-16],[16,-15,20,-20,18,-28],[23,-24,26,-31,20,-39],[17,-45,13,-49,-14,-47]],outfit,pen,2.1);
    curve(c,2,-44,[[3,-35,1,-24,1,-17]],null,'#ffe1d3b0',1.9);
    curve(c,-12,-42,[[-14,-38,-15,-33,-18,-29]],null,'#fbe4d3b0',1.6);
    oval(c,-26,-63,5.5,8,skin,skinEdge,1.8);
    oval(c,25,-63,5.5,8,skin,skinEdge,1.7);
    curve(c,-25,-70,[[-26,-88,21,-98,26,-73],[29,-60,24,-51,15,-46],[6,-40,-11,-41,-20,-48],[-25,-52,-27,-60,-25,-70]],skin,pen,1.8);
    curve(c,-29,-64,[[-34,-74,-31,-89,-20,-96],[-6,-107,16,-103,25,-92],[33,-83,30,-69,26,-58],[19,-63,19,-74,16,-81],[11,-73,7,-69,2,-67],[5,-74,4,-77,3,-81],[-4,-74,-11,-71,-18,-68],[-17,-72,-19,-77,-20,-80],[-23,-73,-24,-64,-26,-56],[-28,-60,-29,-61,-29,-64]],hair,deep,2);
    curve(c,-23,-87,[[-8,-99,8,-98,17,-94]],null,'#fff1d9a3',2.4);
    c.save(); c.translate(18,-79); c.rotate(.36);
    rect(c,-2,-3,7,7,1.3,'#7cb7cd','#6e9db3',.8); rect(c,6,-3,7,7,1.3,'#ebcb78','#c4a96b',.8); c.restore();
    const blink = t % 5.7 > 5.52;
    if(blink || shy) {
      for(let i of [-9,10]) curve(c,i-3,-61,[[i-1,-63,i+2,-63,i+4,-61]],null,pen,1.8);
    } else {
      for(let i of [-9,10]) { oval(c,i,-61,2.3,3.6,'#608fb4'); oval(c,i+.7,-62.3,.8,.85,'#fff6e2'); }
    }
    oval(c,-15,-55,4,1.7,'#eca5a080'); oval(c,16,-55,4,1.7,'#eca5a080');
    curve(c,-2,-54,[[0,-51,2,-52,3,-54]],null,'#a77778',1.1);
    if (!walking) {
      c.save(); c.translate(-4,-28); c.rotate(-.38+(track==='rock'?Math.sin(t*10)*.10:Math.sin(t*3)*.04));
      curve(c,-8,-10,[[-18,-17,-26,-10,-24,0],[-28,11,-16,15,-5,12],[3,13,9,7,8,1],[6,-5,5,-8,3,-13],[-1,-16,-3,-10,-8,-10]],'#47454d','#5e4f53',1.8);
      path(c,[[1,-3],[35,-8],[36,-3],[2,1]],'#a78762','#6c5d55',1.2);
      rect(c,34,-9,11,6,1,'#62525a','#50464c',1.2);
      curve(c,-15,-7,[[-16,-2,-11,4,-3,3]],null,'#d5b876',2.4);
      path(c,[[-9,0],[39,-5]],null,'#e0c68d',.85,false);
      oval(c,-12,-3+Math.sin(t*7)*1.3,4.1,3.2,skin,skinEdge,1); oval(c,21,-4,4,3,skin,skinEdge,1);
      c.restore();
    }
    c.restore();
  }

  const outfitNames = { pink:'粉运动服', maid:'女仆装', sailor:'水手服', school:'西式校服' };
  const fittedOutfits = new Map(['maid','sailor','school'].map(id=>{
    const layer=new Image();
    layer.src=typeof GardenFittedOutfitSources === 'object'
      ? GardenFittedOutfitSources[id] : `outfit-${id}-fitted.webp`;
    return [id,layer];
  }));
  let fittedCanvas, composedLayer;
  const poses = {
    idle: [0,[0,1,2,3,4,5,0],[1800,120,100,100,120,180,1500]],
    right: [1,[1,4,6,7,5,3,2,0,1],[45,88,89,93,90,88,89,93,45]],
    left: [2,[1,4,6,7,5,2,0,3,1],[45,88,89,93,90,88,89,93,45]],
    wave: [3,[0,1,2,1,2,1,2,3],[150,150,230,150,230,150,230,220]],
    jump: [4,[0],[950]],
    guitar: [5,[0,1,2,1],[160,140,160,140]],
    work: [6,[0,1,2,3,4,1],[100,100,140,180,130,100]],
    box: [7,[0,1,2,1,3,0],[1800,400,1100,400,400,1800]],
    shy: [8,[0,1,2,3,1],[200,230,400,240,240]]
  };
  function spriteImage(outfit) {
    const main=document.getElementById('bocchi-poses');
    if (!outfitNames[outfit] || outfit==='pink') return main;
    const item=document.getElementById('bocchi-poses-'+outfit);
    if (!item.hasAttribute('src')) item.src=item.dataset.src;
    return item.complete && item.naturalWidth ? item : main;
  }
  function fittedImage(base,layer) {
    if (!fittedCanvas) {
      fittedCanvas=document.createElement('canvas');
      fittedCanvas.width=base.naturalWidth;
      fittedCanvas.height=base.naturalHeight;
    }
    if (composedLayer!==layer) {
      const art=fittedCanvas.getContext('2d');
      art.globalCompositeOperation='copy';
      art.drawImage(base,0,0);
      // Apply the fabric patches while preserving the sprite's edge transparency.
      art.globalCompositeOperation='source-atop';
      art.drawImage(layer,0,0);
      art.globalCompositeOperation='source-over';
      composedLayer=layer;
    }
    return fittedCanvas;
  }
  function sprite(c,x,y,scale,outfit,pose,age,reduced=false,frameOverride,anchor=0,seat=0) {
    const layer=fittedOutfits.get(outfit);
    const fitted=layer?.complete && layer.naturalWidth===1536 && layer.naturalHeight===1872;
    const image=spriteImage(fitted?'pink':outfit);
    if (!image.complete || !image.naturalWidth) return false;
    const [row,frames,durations]=poses[pose];
    let time=(age*1000)%durations.reduce((sum,value)=>sum+value,0), step=0;
    while (step<frames.length-1 && time>=durations[step]) time-=durations[step++];
    if (reduced && !['left','right'].includes(pose)) step=0;
    const frame=frameOverride ?? frames[step];
    const sheet=fitted?fittedImage(image,layer):image;
    if (seat>0) {
      const split=184, top=y-(203-anchor)*scale, hip=top+split*scale;
      c.save();
      c.translate(x+3*scale*seat,hip-2*scale*seat);
      c.rotate(-.57*seat);
      c.drawImage(sheet,frame*192+73,row*208+split,46,208-split,-23*scale,0,46*scale,(208-split)*scale*(1-.29*seat));
      c.restore();
      c.drawImage(sheet,frame*192,row*208,192,split,x-96*scale,top,192*scale,split*scale);
    } else {
      c.drawImage(sheet,frame*192,row*208,192,208,x-96*scale,y-(203-anchor)*scale,192*scale,208*scale);
    }
    return true;
  }
  function mealProp(c,id,p) {
    const pen='#856b69', cream='#fdf1df';
    if (id==='pie') {
      path(c,[[-14,5],[11,5],[4,-9],[-13,-4]],'#dba86f',pen,1.3);
      path(c,[[-13,-3],[4,-9],[11,4],[-13,3]],'#e89a95',pen,1.0);
      path(c,[[-12,-2],[-7,1],[-2,-6],[3,-3],[7,-1]],null,'#f6d5a3',1.4,false);
      if (p<.42) oval(c,4,-9,3.5,3.2,'#e07d86',pen,.8);
    } else if (id==='soup') {
      curve(c,-14,-2,[[-12,13,12,13,15,-2]],'#a8c3a1',pen,1.35);
      oval(c,0,-2,14.5,3.3,'#7e9f78',pen,1.2);
      path(c,[[-4,-2],[4,-3],[8,-9]],null,'#f2d7a6',1.6,false);
    } else if (id==='jam') {
      rect(c,-10,-6,18,16,4,'#aa7ba8',pen,1.25);
      rect(c,-10,-9,18,6,2,'#e3bfd2',pen,1.1);
      rect(c,-7,0,12,5,2,cream);
      star(c,-1,2.5,2.3,'#bf8aac');
      if (p<.68) {
        path(c,[[4,-3],[12,-10]],null,'#bb947d',1.9,false);
        oval(c,12,-11,3.1,2.3,'#a26a9c',pen,.65,-.4);
      }
    } else if (id==='roast') {
      curve(c,-13,-5,[[-5,1,7,-2,12,-9],[17,3,4,12,-7,9],[-11,7,-13,3,-13,-5]],'#f2b66c',pen,1.45);
      curve(c,-10,2,[[-3,10,9,7,13,-3]],null,'#cc7953',2.2);
      path(c,[[-8,2],[-4,-.5],[0,1],[4,-1],[7,-1]],null,'#ffe0a3',1.2,false);
    } else {
      oval(c,10,1,5,4,null,pen,1.25);
      curve(c,-10,-4,[[-10,10,8,10,9,-4]],'#c1d2cb',pen,1.2);
      oval(c,-.5,-4,9.5,2.65,'#b389ad',pen,1.05);
      path(c,[[-5,3],[5,3]],null,cream,1.3,false);
    }
  }

  function eat(c,recipe,p,facing,reduced) {
    const { meal, id }=recipe, liquid=meal.verb==='喝';
    const lift=easeMotion((p-.10)/.24)*easeMotion((.91-p)/.22);
    const visible=easeMotion(p/.13)*easeMotion((1-p)/.17);
    const x=(24-lift*(id==='jam'?13:18))*facing, y=-51-lift*39;
    c.save(); c.globalAlpha*=visible;
    c.translate(x,y); c.rotate(reduced?0:facing*lift*(liquid?.17:.29));
    c.scale(1-lift*.06,1-lift*.06);
    mealProp(c,id,p);
    oval(c,facing*9,6,4.6,3.9,'#fae2d1','#af8a82',1.05);
    if (liquid) oval(c,-8,5,4,3.5,'#fae2d1','#af8a82',1.05);
    c.restore();
    for (let i=0;i<5;i++) {
      const age=(p-(liquid?.18:.43)-i*.051)/(liquid?.48:.31);
      if (age<=0 || age>=1) continue;
      const drift=(i-2)*3;
      const a=x+drift*(1+age*2), b=y-8-age*(21+i);
      c.save(); c.globalAlpha*=Math.sin(age*Math.PI)*.78;
      if (id==='tea') oval(c,a,b,3.2+age*4,1.6+age*2,null,meal.color,1.1);
      else if (id==='soup') curve(c,a,b,[[a-4,b-5,a+3,b-6,a,b-12]],null,'#fff8df',1.6);
      else if (id==='pie') oval(c,a,b+age*age*31,2.0,1.5,i%2?meal.color:'#e5b977');
      else star(c,a,b,id==='jam'?3.6:2.5,meal.color);
      c.restore();
    }
  }

  function workMotion(pose,age,reduced) {
    const action=farmActions[pose];
    const p=reduced?.43:Math.min(1,age/action.duration);
    let frame;
    for (let i=action.at.length-1;i>=0;i--) {
      if (action.at[i]<=p) {
        frame=action.frames[i];
        break;
      }
    }
    if (pose==='plant') {
      const reach=easeMotion(p/.34)*easeMotion((.88-p)/.34);
      return {p,frame,lean:.123*reach,squash:.052*reach,lift:0,reach};
    }
    if (pose==='water') {
      const reach=easeMotion(p/.32)*easeMotion((1-p)/.32);
      return {p,frame,lean:.11*reach,squash:.036*reach,lift:0,reach};
    }
    const reach=easeMotion(p/.31)*easeMotion((.64-p)/.25);
    const lift=5.2*Math.sin(Math.PI*easeMotion((p-.40)/.39));
    const settle=easeMotion((p-.73)/.09)*easeMotion((1-p)/.14);
    return {p,frame,lean:.124*reach-.011*lift,squash:.076*reach+.036*settle,lift,reach};
  }

  function workProp(c,pose,work,facing,reduced) {
    const {p,frame,reach,lift}=work;
    const [handX,handY]=[[25,-33],[24,-31],[24,-32],[25,-31],[25,-35]][frame];
    const visibility=easeMotion(p/.13)*easeMotion((1-p)/.14);
    c.save(); c.scale(facing,1);
    c.globalAlpha*=visibility;
    if (pose==='water') {
      const tip=.10+.48*reach;
      c.translate(handX+7,handY+4);
      c.save(); c.rotate(tip);
      oval(c,-9,-5,7,6,null,'#688581',2.4);
      path(c,[[6,0],[18,-4],[23,-12],[26,-10],[20,1],[6,7]],'#95b3a8','#617d77',1.45);
      rect(c,-9,-12,21,19,4,'#91b0a2','#627e70',1.65);
      c.restore();
      if (!reduced) {
        const nozzleX=25*Math.cos(tip)+10*Math.sin(tip);
        const nozzleY=25*Math.sin(tip)-10*Math.cos(tip);
        for (let i=0;i<12;i++) {
          const fall=(p-.25-i*.045)/.25;
          if (fall<0 || fall>1) continue;
          c.save();
          c.globalAlpha*=easeMotion(fall/.12)*easeMotion((1-fall)/.19);
          oval(c,nozzleX+fall*(20+i%3*2),nozzleY+fall*(4+fall*45),
            1.25,1.65+fall*.68,'#b7dde4','#86b7c1',.62,-.51+fall*.25);
          c.restore();
        }
      }
    } else if (pose==='plant') {
      const tip=.10+reach*.78;
      c.translate(handX,handY+1);
      c.save(); c.rotate(tip);
      curve(c,1,-8,[[5,-9,11,-8,12,-5],[11,0,12,9,8,12],[-3,15,-5,9,-3,4],[-2,0,1,-3,1,-8]],
        '#ddbd85','#927653',1.15);
      oval(c,7,-6,5.1,2.05,'#80674a','#c9a775',1);
      curve(c,-1,7,[[1,8,5,10,8,8]],null,'#af885c',.8);
      leaf(c,4,4,3.5,1.6,-.65,'#758b5c');
      c.restore();
      if (!reduced) for (let i=0;i<5;i++) {
        const fall=(p-.28-i*.041)/.39;
        if (fall<0 || fall>1) continue;
        const mouthX=7*Math.cos(tip)+6*Math.sin(tip), mouthY=7*Math.sin(tip)-6*Math.cos(tip);
        c.save(); c.globalAlpha*=easeMotion((1-fall)/.19);
        oval(c,mouthX+fall*(11+i*2.8),mouthY+fall*(-22+fall*65),
          1.9,1.22,i%2?'#edc88e':'#c59a67','#775d44',.62,i*.6+fall*4);
        c.restore();
      }
    } else {
      c.translate(handX,handY+1);
      c.rotate(.06-reach*.12+lift*.048);
      curve(c,-4,13,[[-7,-5,13,-6,15,13]],null,'#9e7b52',2.6);
      curve(c,-4,12,[[-5,-3,11,-5,14,12]],null,'#e3bd82',.8);
      oval(c,6,12,14,4.5,'#866a4d','#c79e69',1.2);
      for (let i=0;i<2;i++) {
        const flight=Math.max(0,Math.min(1,(p-.32-i*.055)/.21));
        if (!flight) continue;
        const x=5+i*6+(1-flight)*(16+i*3);
        const y=11+(1-flight)*24-31*Math.sin(flight*Math.PI);
        c.save(); c.globalAlpha*=easeMotion(flight/.22);
        oval(c,x,y,4.6,4.2,i?'#bd9370':'#d69779','#8d6752',.65);
        leaf(c,x+2,y-4,3.4,1.45,-.68,'#839665');
        c.restore();
      }
      curve(c,-8,13,[[-2,17,15,17,20,12],[18,18,17,24,13,25],[6,27,0,26,-3,24],
        [-6,22,-7,16,-8,13]],'#c9a171','#8c6f50',1.25);
      for (let i=0;i<3;i++) {
        const y=17+i*2.6;
        curve(c,-5+i*.65,y,[[1,y+2.5,13,y+1.8,17-i*.65,y-.7]],null,i%2?'#a48159':'#e6bf88',1);
      }
      for (let i=0;i<5;i++) {
        const x=-3+i*4.7;
        curve(c,x,15,[[x-1,18,x+1,22,x+1,24]],null,'#a17c585e',.85);
      }
    }
    c.restore();
  }

  function jumpMotion(age,reduced) {
    if (reduced) return {frame:0,anchor:0,height:0,squash:0};
    const air=(age-.14)/(jumpActionTime-.14-.16);
    if (air<=0) return {frame:0,anchor:0,height:0,squash:.105*easeMotion(age/.14)};
    if (air<1) {
      const frame=air<.24?1:air<.73?2:3;
      const squash=.105*(1-easeMotion(air/.12))-.065*Math.sin(Math.PI*air)**.65;
      // Align the feet in the airborne cells before applying the world-space jump.
      return {frame,anchor:[0,22,39,20][frame],height:57*4*air*(1-air),squash};
    }
    const land=(age-(jumpActionTime-.16))/.16;
    const squash=.11*easeMotion(land/.25)*easeMotion((.83-land)/.55)
      -.018*easeMotion((land-.47)/.28)*easeMotion((1-land)/.22);
    return {frame:4,anchor:0,height:0,squash};
  }

  const guitarTempo = {folk:[.83,2.4],blues:[.66,1.78],rock:[1.35,7.35],void:[.49,1.86]};
  function guitarSway(track,beat) {
    if (track==='rock') {
      const nod=Math.max(0,Math.cos(beat))**4;
      return {lean:.018+nod*.059,lift:2.4*Math.max(0,-Math.cos(beat))**2,bend:nod*.037};
    }
    if (track==='blues') {
      const tremor=Math.max(0,Math.sin(beat*.31+.9))**12*Math.sin(beat*12)*.006;
      return {lean:-.021+Math.sin(beat)*.011+tremor,lift:0,bend:.045+Math.sin(beat+.6)*.009};
    }
    if (track==='void') {
      const phase=beat+Math.sin(beat*.79)*.56;
      return {lean:Math.sin(phase)*.022,lift:0,bend:.012+Math.cos(phase)*.011};
    }
    return {lean:Math.sin(beat)*.023,lift:0,bend:Math.cos(beat*.68)*.012};
  }

  function playerSize(y) { return .93+Math.max(0,Math.min(1,(y-260)/420))*.30; }

  function boxPlayer(c,walker,s,t,reduced) {
    const {x,y,outfit}=walker.position;
    const {boxDepth:depth,boxAge}=walker.motion;
    const settle=boxAge/boxActionTime;
    const wobble=reduced?0:Math.sin(settle*Math.PI*2.4)*(1-settle)*.094;
    const bob=!reduced && walker.inBox ? Math.sin(t*2.1)*1.5*depth : 0;
    const scale=playerSize(y)*(1-depth*.43);
    const feet=y+(432-y)*depth;
    const offset=1-depth;
    box(c,1035,400,boxVisible(s),wobble,art=>{
      art.save();
      art.beginPath();
      // Follow the lip as the carton occludes the lower part of the sprite.
      art.rect(-290,-280,580,310-45*depth);
      art.clip();
      const px=(x-1035)*offset-7*depth;
      const py=feet-400-(reduced?0:Math.sin(Math.PI*depth)*13)+bob;
      if (!sprite(art,px,py,scale,outfit,'idle',walker.age,reduced)) {
        character(art,px,py,scale,t,{shy:walker.inBox,reduced});
      }
      art.restore();
    });
  }

  function player(c,walker,s,t,visual,reduced) {
    const {x,y,facing,outfit}=walker.position;
    const {pose:action,age,motion}=walker;
    const scale=playerSize(y);
    if (walker.goal) {
      const [tx,ty]=walker.goal.point;
      const pulse=reduced?0:Math.sin(t*5)*1.8;
      oval(c,tx,ty,13+pulse,5+pulse*.3,'#fff3c35c','#fff3c6',2);
      oval(c,tx,ty,3,1.6,'#58755a');
    }
    if (walker.inBox || motion.boxDepth>0) {
      boxPlayer(c,walker,s,t,reduced);
      return;
    }
    const work=farmActions[action] && workMotion(action,age,reduced);
    const meal=action==='meal' && GardenData.recipeById[visual.meal];
    const bite=meal ? (reduced?.53:Math.min(1,age/mealActionTime)) : 0;
    const jump=action==='jump' ? jumpMotion(age,reduced) : null;
    const guitar=action==='guitar' && !reduced ? guitarSway(s.track,motion.beat) : null;
    const stride=reduced ? easeMotion(walker.speed/170) : motion.stride;
    const turning=!reduced && motion.turn.age<turnTime;
    const walk=action==='walk' || ((action==='idle'||action==='guitar') && motion.stopAge<walkSettleTime && !reduced);
    const step=walk && !reduced ? Math.sin(motion.walkGait*TAU) : 0;
    const turnAmount=turning ? Math.sin(Math.PI*motion.turn.age/turnTime) : 0;
    const front=turning && Math.abs(motion.turn.value)<.46;
    const yardPose=['yard-tea','yard-feed','yard-pet'].includes(action);
    let pose=work||yardPose?'work':meal?'idle':action;
    if (walk) {
      pose=stride>.115 && !front ? ((reduced?facing:motion.turn.value)<0?'left':'right') : 'idle';
    }
    if (pose==='idle' && !walk && !meal && s.track==='blues') pose='shy';

    const air=(jump?.height || 0)*scale;
    const clearance=(jump?.height || 0)/57;
    const spread=1-.36*clearance;
    const contact=1-.64*clearance;
    if (landscapeReady()) softShadow(c,x+17*scale*spread,y+7*scale,
      41*scale*spread,11*scale*spread,.36*contact,.18);
    c.save();
    c.globalAlpha*=contact;
    oval(c,x,y,23*scale*spread,5*scale*spread,'#505e505e');
    const voidGuitar=pose==='guitar' && s.track==='void';
    if (voidGuitar || visual.cold>.25) {
      const delay=voidGuitar && !reduced ? guitarSway('void',motion.beat-Math.PI).lean*190 : 0;
      const drift=reduced?0:Math.sin((t-.5)*3)*2;
      oval(c,x-22+delay-drift,y+2,(46+delay*.36)*scale*spread,6*scale*spread,'#36364c4a',null,1,-.14);
    }
    c.restore();

    const idle=(pose==='idle'||pose==='shy') && !walk && !meal && !reduced;
    const weight=idle ? Math.sin(motion.idleAge*1.17)*easeMotion(motion.idleAge/.65) : 0;
    const look=idle ? motion.turn.value*.5 : 0;
    const slide=look+weight*1.5+(turning?motion.turn.value*turnAmount*1.6:0);
    const rise=air+step*step*stride*2.25+((work?.lift || guitar?.lift || 0)*scale)*(reduced?0:1);
    c.save(); c.translate(x+slide,y-rise); c.scale(scale,scale);
    const reach=yardPose ? reduced ? 1 : easeMotion(age/.27)*easeMotion(walker.hold/.25) : 0;
    if (yardPose) {
      const dip=action==='yard-pet'?.30:action==='yard-tea'?.19:.08;
      c.scale(1,1-dip*reach);
      c.rotate(facing*(action==='yard-pet'?.05:.035)*reach);
    }
    if (!reduced) {
      const nibble=meal?Math.sin(bite*Math.PI)*(.025+Math.sin(bite*34)*.009):0;
      const breath=idle ? Math.sin(motion.idleAge*2.4)*.008 : 0;
      const lean=work ? work.lean*facing : walk ? motion.lean : guitar ? guitar.lean*facing : weight*.013+look*.019;
      const bend=(work?.squash || jump?.squash || guitar?.bend || 0)+nibble*.48;
      c.rotate(lean+facing*nibble);
      c.scale(1+bend*.47-breath*.55-turnAmount*.073,1-bend+breath+turnAmount*.022);
    }
    const clock=pose==='left'||pose==='right' ? (reduced?walker.gait:motion.walkGait)*.72 :
      pose==='guitar' ? motion.strum : age;
    const looking=idle && motion.look ? (Math.abs(motion.turn.value)>.55 ? (motion.turn.value<0?1:2) : 0) : undefined;
    const yardFrame=action==='yard-tea' && (reduced || age>.85) ? 3 : 2;
    const frame=yardPose ? yardFrame : work?.frame ?? jump?.frame ?? looking;
    c.save();
    if (work || yardPose) c.scale(facing,1);
    const seat=action==='yard-tea'||action==='yard-pet' ? reach : 0;
    if (!sprite(c,0,0,1,outfit,pose,clock,reduced,frame,jump?.anchor,seat)) {
      character(c,0,0,1,t,{walking:pose==='left'||pose==='right',shy:pose==='shy',track:s.track,reduced});
    }
    if (action==='yard-pet' && reach>.45) {
      const lift=reduced?0:Math.sin(age*9)*2.8;
      const sleeve={pink:'#e8a7a1',maid:'#ede2d5',sailor:'#ece9e3',school:'#6c7687'}[outfit]||'#e8a7a1';
      curve(c,19,-38,[[29,-35,41,-39+lift,49,-44+lift]],null,'#987d75',7);
      curve(c,19,-39,[[29,-36,41,-40+lift,49,-45+lift]],null,sleeve,5.4);
      oval(c,51,-45+lift,4.6,3.2,'#f7dfcd','#ac887b',.85,-.26);
    }
    c.restore();
    if (action==='yard-tea') {
      const sip=reduced?.38:.17+Math.min(1,age/4)*.67;
      c.save(); c.translate(0,13);
      eat(c,GardenData.recipeById.tea,sip,facing,reduced);
      c.restore();
    }
    if (meal) eat(c,meal,bite,facing,reduced);
    if (work) workProp(c,action,work,facing,reduced);
    c.restore();
    if(pose==='guitar' && !visual.ensemble) {
      c.save(); c.font='600 22px Georgia'; c.fillStyle=GardenData.tracks[s.track].tint;
      for(let i=0;i<4;i++) {
        const p=reduced?.35+i*.12:(motion.strum*.62+i*.23)%1;
        c.globalAlpha=Math.sin(p*Math.PI)*.86;
        c.save(); c.translate(x+37+i*9+p*22,y-68-p*61); c.rotate(s.track==='void'?Math.PI+.17:-.18+p*.34);
        c.fillText(i%2 ? '♫' : '♪',0,0); c.restore();
      }
      c.restore();
    }
  }


  function fieldPoint(u,v) { return [499 + u*366 - v*62, 318 + v*239 + u*19]; }
  function plotAt(x,y,size) {
    const v = ((y-318) - (x-499)*19/366) / (239+62*19/366);
    const u = ((x-499) + v*62) / 366;
    return u>=0 && u<1 && v>=0 && v<1 ? Math.floor(v*size)*size+Math.floor(u*size) : -1;
  }
  function plotCenter(index,size) { return fieldPoint((index%size+.5)/size,(Math.floor(index/size)+.5)/size); }

  const fieldPaint = { x:389, y:258, width:532, height:386, resolution:1.5 };

  function paintFieldLayer(paint,{x,y,width,height,resolution}=fieldPaint) {
    const layer=document.createElement('canvas');
    layer.width=width*resolution; layer.height=height*resolution;
    const brush=layer.getContext('2d');
    brush.setTransform(resolution,0,0,resolution,-x*resolution,-y*resolution);
    brush.lineCap='round'; brush.lineJoin='round';
    paint(brush);
    return layer;
  }

  function fieldNightLayer(layer,bounds=fieldPaint,color='#263543') {
    const {x,y,width,height}=bounds;
    return paintFieldLayer(brush=>{
      brush.drawImage(layer,x,y,width,height);
      brush.globalCompositeOperation='source-in';
      brush.fillStyle=color; brush.fillRect(x,y,width,height);
    },bounds);
  }

  function drawFieldLayer(c,layer,shade,night,{x,y,width,height}=fieldPaint) {
    c.drawImage(layer,x,y,width,height);
    if (night<=.01) return;
    c.save(); c.globalAlpha*=night*.28;
    c.drawImage(shade,x,y,width,height);
    c.restore();
  }

  function paintedBoard(c,x0,y0,x1,y1,width,depth,seed,cream=false,tip='') {
    const dx=x1-x0, dy=y1-y0, length=Math.hypot(dx,dy), half=width/2;
    const wave=(noise(seed)*2-1)*Math.min(1.6,width*.17);
    const top=new Path2D();
    top.moveTo(1,-half*.48);
    const shoulder=tip==='side'?length-18:length-4;
    top.bezierCurveTo(2,-half-1,length*.61,-half+wave,shoulder,-half+.5);
    if (tip==='side') {
      top.bezierCurveTo(length-12,-half+2,length-5,-4,length-1,-.8);
      top.quadraticCurveTo(length+1,1,length-1,2.2);
      top.bezierCurveTo(length-6,5,length-13,half-1,shoulder,half-1);
    } else {
      top.bezierCurveTo(length+1,-half+.9,length+1,half*.7,length-1,half-1);
    }
    if (tip==='down') {
      top.bezierCurveTo(length*.85,half,length*.71,half-1,length*.63,half+2);
      top.quadraticCurveTo(length*.54,half+8,length*.50,half+9);
      top.quadraticCurveTo(length*.46,half+8,length*.36,half+2);
      top.bezierCurveTo(length*.25,half-1,length*.13,half+.4,3,half);
    } else {
      top.bezierCurveTo(length*.8,half+wave,length*.29,half-wave,3,half);
    }
    top.bezierCurveTo(-1,half,-.8,-half*.15,1,-half*.48);
    top.closePath();

    c.save(); c.translate(x0,y0);
    const angle=Math.atan2(dy,dx);
    if (depth) {
      c.save(); c.translate(0,depth*.45); c.rotate(angle);
      c.fillStyle=cream?'#a1957d':'#856447'; c.fill(top);
      c.translate(Math.sin(angle)*depth*.55,Math.cos(angle)*depth*.55);
      c.fillStyle=cream?'#9b8a73':'#6d533d'; c.fill(top);
      c.restore();
    }
    c.rotate(angle);
    const wash=c.createLinearGradient(0,-half,0,half+1);
    const warmth=noise(seed+32);
    wash.addColorStop(0,cream?'#f1e6cb':mix('#d8b482','#c9a575',warmth));
    wash.addColorStop(.32,cream?'#e6dbc0':mix('#caaa7f','#c09a6d',warmth));
    wash.addColorStop(.76,cream?'#dfd0b1':mix('#bb966c','#b28b62',warmth));
    wash.addColorStop(1,cream?'#b8a78c':'#a17b56');
    c.fillStyle=wash; c.fill(top); c.clip(top);
    c.globalAlpha=.30;
    c.fillStyle=c.createPattern(materialSwatch('wood'),'repeat');
    c.fillRect(0,-half-1,length,width+(tip==='down'?11:2));
    c.globalAlpha=1;
    for (let i=0;i<length*.44;i++) {
      const n=seed+i*31, x=noise(n+1)*length, y=(noise(n+7)-.5)*width;
      const run=5+noise(n+12)*31, curl=(noise(n+17)-.5)*Math.min(5,width*.43);
      curve(c,x,y,[[x+run*.27,y+curl,x+run*.67,y-curl,x+run,y+curl*.2]],null,
        i%3?cream?'#8f795535':'#67483155':cream?'#fff5dfaa':'#f7dcb179',.43+noise(n+19)*.72);
    }
    const ringX=length*(.2+noise(seed+11)*.58), ringY=wave*.45;
    for (let i=0;i<(width>=10?3:1);i++) {
      oval(c,ringX,ringY,1.9+i*2.5,.52+i*.60,null,cream?'#a48e684e':'#7653396b',.6,-.07);
    }
    for (const x of [1,length-1]) {
      oval(c,x,half*.25,4.2,half+2,cream?'#9a886a42':'#684b344a');
    }
    c.restore();
  }

  function roundPost(c,x,y,r,height,cream=false) {
    softShadow(c,x+4,y+1,r*2.2,r*.76,.52,.15);
    c.save(); c.translate(x,y);
    const wash=c.createLinearGradient(-r,0,r,1);
    wash.addColorStop(0,cream?'#aa9c81':'#8f6948');
    wash.addColorStop(.34,cream?'#e9dec3':'#cbaa7c');
    wash.addColorStop(.64,cream?'#dccdaf':'#b18b62');
    wash.addColorStop(1,cream?'#ab9778':'#876345');
    curve(c,-r,-1,[[-r-1,-height*.4,-r-1,-height+5,-r*.77,-height+3],
      [-r*.42,-height-2,r*.63,-height-2,r*.9,-height+4],
      [r+1,-height*.68,r+1,-height*.3,r*.83,-1],[r*.37,2,-r*.62,3,-r,-1]],wash);
    oval(c,0,1,r*.86,2.2,'#6d573843');
    for (let i=-1;i<=1;i++) {
      const xx=i*r*.44;
      curve(c,xx,-height+6,[[xx+1,-height*.56,xx-1,-height*.28,xx+.5,-3]],null,
        i===0?'#72573e55':'#f9e4b66b',.72);
    }
    oval(c,-.2,-height+2,r*.84,3.3,cream?'#eadebf':'#dbb78a');
    oval(c,-.2,-height+2,r*.56,1.9,null,'#89654672',.65,-.04);
    oval(c,.5,-height+2,r*.18,.72,'#9d78577a');
    c.restore();
  }

  function fieldTurf(c,x,y,scale,seed,detail=true) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    const moss=['#68783e','#7d8e49','#a2a054','#566a39'];
    for (let i=0;i<7;i++) {
      const n=seed+i*7;
      c.globalAlpha=.31+noise(n+6)*.29;
      oval(c,(noise(n)-.5)*25,(noise(n+1)-.44)*10,2.3+noise(n+2)*5,
        1.2+noise(n+3)*2,moss[i%4],null,1,(noise(n+4)-.5)*.55);
    }
    if (detail) {
      for (let i=0;i<8;i++) {
        const n=seed+i*13, ox=(noise(n+4)-.5)*18, oy=(noise(n+8)-.47)*4;
        const h=3+noise(n+9)*10, bend=(noise(n+3)-.5)*14;
        c.globalAlpha=.48+noise(n+7)*.46;
        curve(c,ox-1,oy,[[ox-1,oy-h*.45,ox+bend*.55,oy-h*.86,ox+bend,oy-h],
          [ox+bend*.35,oy-h*.50,ox+1.6,oy-2,ox+1.3,oy]],moss[i%4]);
      }
      c.globalAlpha=.82;
      if (seed%5===0) {
        const ox=(noise(seed+9)-.5)*21;
        for (let i=0;i<3;i++) {
          const a=i*TAU/3-.8;
          leaf(c,ox+Math.cos(a)*2.4,-5+Math.sin(a)*2.3,2.7,1.8,a,i%2?'#8d9a51':'#788e4d');
        }
      } else if (seed%11===0) {
        flower(c,4,1,.38,seed%2?'#e1cbb2':'#d5bd9c',false,-.28);
      } else if (seed%7===0) {
        oval(c,-6,2,4,1.65,'#665f41');
        oval(c,-6.5,1,3.6,1.85,'#a8a18a',null,1,-.19);
        oval(c,-7.4,.5,1.9,.55,'#d1c3a1');
      }
    }
    c.restore();
  }

  function fieldEdge(c,vertical,side,foreground) {
    const run=vertical?242:366, count=Math.round(run/8);
    for (let i=0;i<=count;i++) {
      const seed=14+i+side*101+Number(vertical)*211;
      const along=(i+(noise(seed)-.5)*.9)/count;
      const across=side+(side===0?-1:1)*(.043+noise(seed+6)*.037);
      const [x,y]=vertical?fieldPoint(across,along):fieldPoint(along,across);
      if (noise(seed+1)>.19) fieldTurf(c,x,y+(foreground?4:0),.55+noise(seed+3)*.62,seed,noise(seed+2)>.24);
    }
  }

  const fieldInterior=fieldBedPath(0,0,1,0);
  function fieldFrame(c) {
    for (const [vertical,edge] of [[true,0],[false,0],[true,1],[false,1]]) {
      for (let i=0;i<9;i++) {
        const p=(i+.5)/9, [x,y]=vertical?fieldPoint(edge,p):fieldPoint(p,edge);
        softShadow(c,x+2,y+8,vertical?19:36,vertical?27:14,.39,vertical?.23:.08);
      }
    }
    fieldEdge(c,false,0,false);
    fieldEdge(c,true,1,false);
    const hollow=c.createLinearGradient(512,313,654,570);
    hollow.addColorStop(0,'#80654d'); hollow.addColorStop(.38,'#866a51'); hollow.addColorStop(1,'#755b43');
    c.fillStyle=hollow; c.fill(fieldInterior);
    c.save(); c.clip(fieldInterior);
    c.globalAlpha=.48; c.fillStyle=c.createPattern(materialSwatch('wet'),'repeat');
    c.fillRect(420,310,460,280);
    for (let i=0;i<92;i++) {
      const [x,y]=fieldPoint(noise(i*17+90),noise(i*19+80));
      const radius=6+noise(i*13+8)*14;
      c.save(); c.translate(x,y); c.scale(1,.56);
      glow(c,0,0,radius,i%3?'#59432f':'#c3996d',.46);
      c.restore();
    }
    c.restore();
    for (const [vertical,side,segments] of [[false,0,6],[true,1,5],[true,0,5],[false,1,6]]) {
      let start=-.018;
      for (let i=0;i<segments;i++) {
        const seed=18+i+side*66+Number(vertical)*116;
        const end=i===segments-1?1.019:(i+1)/segments+(noise(seed)-.5)*.06;
        const edge=side+(side===0?-1:1)*(vertical?.020:.024)+(noise(seed+3)-.5)*.008;
        const a=vertical?fieldPoint(edge,start):fieldPoint(start,edge);
        const b=vertical?fieldPoint(edge,end-.003):fieldPoint(end-.003,edge);
        paintedBoard(c,...a,...b,(vertical?15:12)+noise(seed+8)*2.7,vertical?6:8,seed);
        start=end;
      }
    }
    for (const [u,v,seed] of [[-.025,-.024,21],[1.026,-.024,29],[-.024,1.029,35],[1.026,1.026,42]]) {
      const [x,y]=fieldPoint(u,v);
      roundPost(c,x,y+8,8+noise(seed)*2,21+noise(seed+4)*3);
      fieldTurf(c,x-7,y+11,.65,seed);
      fieldTurf(c,x+6,y+11,.68,seed+4);
    }
    fieldEdge(c,true,0,true);
    fieldEdge(c,false,1,true);
  }

  const signPaint={x:665,y:234,width:162,height:72,resolution:2};
  let fieldSignLayer, fieldSignShade;
  function fieldSign(c,night) {
    if (!fieldSignLayer) fieldSignLayer=paintFieldLayer(brush=>{
      softShadow(brush,760,293,42,10,.34,.14);
      softShadow(brush,745,294,15,6,.46,.12);
      paintedBoard(brush,743,261,743,293,9,1,72);
      paintedBoard(brush,681,260,807,257,23,2,81);
      for (const [x,y] of [[689,260],[799,257]]) {
        oval(brush,x,y,1.5,1.3,'#806647');
        oval(brush,x-.25,y-.55,.7,.34,'#dcc199');
      }
      brush.save(); brush.translate(744,259); brush.rotate(-.024);
      brush.fillStyle='#5d5139'; brush.font='600 13px Georgia'; brush.textAlign='center';
      brush.fillText('BOCCHI’S PATCH',0,4);
      brush.restore();
      fieldTurf(brush,741,296,.76,35);
      fieldTurf(brush,754,294,.50,49);
    },signPaint);
    if (!fieldSignShade) fieldSignShade=fieldNightLayer(fieldSignLayer,signPaint);
    drawFieldLayer(c,fieldSignLayer,fieldSignShade,night,signPaint);
  }

  const directionSignPaint={x:-64,y:-83,width:128,height:99,resolution:2};
  let directionSignLayers;
  function directionCharm(c,arrow) {
    if (arrow==='←') {
      curve(c,27,7,[[27,13,29,15,29,18]],null,'#8a765b',.9);
      curve(c,24,23,[[26,22,25,17,28,17],[32,16,32,21,34,22],[33,25,27,26,24,23]],
        '#d5b47c','#957b55',.75);
      curve(c,27,21,[[27,19,28,18,29,18]],null,'#f1d9a3',.9);
      oval(c,29.8,25.7,1.1,1.3,'#9e7950');
    } else if (arrow==='→') {
      curve(c,-27,8,[[-29,12,-28,15,-26,17]],null,'#7d7465',.95);
      oval(c,-26,19.5,4.6,4.9,'#7c9091','#5d6c70',.9,.18);
      oval(c,-26,19.5,2.6,2.8,null,'#b1babb',.6);
      oval(c,-26,19.5,1.05,1.2,'#c8b99b');
    } else {
      curve(c,33,11,[[38,12,40,6,37,1],[34,-3,37,-8,41,-11]],null,'#687f53',1.25);
      leaf(c,40.5,1.9,5.1,2.15,-.52,'#a0b07a');
      leaf(c,34.5,-3.3,4.6,2.15,.66,'#839b69');
      oval(c,42,-12.5,2.65,3.8,'#c78f90',null,1,.47);
      oval(c,42.8,-14,1.65,2.45,'#e2b3ac',null,1,.47);
    }
  }

  function paintDirectionSign({point,area,arrow},index) {
    const bounds=directionSignPaint, seed=83+index*42;
    const down=arrow==='↓', side=arrow==='←'?-1:1;
    const length=down?86:108, half=down?11.5:14;
    const angle=[-.047,.042,-.035][index], boardY=down?-55:-52;
    const lean=[.074,-.066,.052][index];
    const layer=paintFieldLayer(c=>{
      softShadow(c,5,3,31,9,.32,-.12);
      fieldTurf(c,-8,1,.81,seed+3);
      c.save(); c.rotate(lean);
      roundPost(c,0,0,6.7,74);
      c.restore();
      for (const [x,y,r] of [[-13,4,4.6],[14,7,index===1?0:3.1]]) {
        if (!r) continue;
        softShadow(c,x+1,y+1,r*1.45,r*.62,.29);
        curve(c,x-r,y,[[x-r,y-r*.48,x-r*.38,y-r*.83,x+.5,y-r*.72],
          [x+r*.56,y-r*.57,x+r*1.15,y-.65,x+r,y+.25],
          [x+r*.4,y+r*.48,x-r*.55,y+r*.39,x-r,y]],'#a6a18b');
        curve(c,x-r*.65,y-r*.23,[[x-r*.42,y-r*.62,x+r*.19,y-r*.67,x+r*.58,y-r*.31]],
          null,'#d3c4a5',.8);
      }
      fieldTurf(c,5,4,.68,seed+8);

      c.save(); c.translate(0,boardY); c.rotate(angle);
      c.save(); c.scale(side,1);
      paintedBoard(c,-length/2,0,length/2,0,half*2,2.6,seed,false,down?'down':'side');
      c.restore();
      const nails=down?[-32,31]:[-42*side,28*side];
      for (const x of nails) {
        oval(c,x,-7.7,1.75,1.45,'#705c45');
        oval(c,x-.34,-8.15,.68,.46,'#d9c09b');
      }
      const text=GardenData.outings[area].shortName, textX=down?0:-8*side, textY=down?-2:0;
      c.font=badgeFont; c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle='#eed0a282'; c.fillText(text,textX,textY+.8);
      c.fillStyle='#513a29'; c.fillText(text,textX,textY);
      const mark=down?[[ -3.6,9],[0,12.5],[3.6,9]]:
        [[36*side,-4.2],[41*side,0],[36*side,4.2]];
      path(c,mark,null,'#715239',1.4,false);
      directionCharm(c,arrow);
      c.restore();
    },bounds);
    const dusk=fieldNightLayer(layer,bounds,'#bc7547');
    const night=fieldNightLayer(layer,bounds);
    const rim=night.getContext('2d');
    rim.globalCompositeOperation='source-atop';
    rim.translate(0,boardY); rim.rotate(angle); rim.scale(side,1);
    curve(rim,-length*.43,-half+.7,[[-length*.31,-half-.4,-length*.08,-half+.1,length*.14,-half+.2]],
      null,'#b6c6c8a3',1.55);
    curve(rim,length*.19,-half+.55,[[length*.22,-half+.55,length*.27,-half+.62,length*.31,-half+.85]],
      null,'#aabcd088',.95);
    return {point,layer,dusk,night};
  }

  function drawDirectionSign(c,sign,visual) {
    const [x,y]=sign.point, bounds=directionSignPaint;
    c.save(); c.translate(x,y);
    drawFieldLayer(c,sign.layer,sign.night,visual.night,bounds);
    const dusk=visual.dusk*(1-visual.night);
    if (dusk>.01) {
      c.globalAlpha*=dusk*.22;
      c.drawImage(sign.dusk,bounds.x,bounds.y,bounds.width,bounds.height);
    }
    c.restore();
  }

  function fieldFence(c) {
    for (const [start,end,count,seed] of [
      [fieldPoint(-.039,-.058),fieldPoint(1.057,-.058),12,174],
      [fieldPoint(1.057,-.058),fieldPoint(1.057,1.04),8,215]
    ]) {
      const [x0,y0]=start, [x1,y1]=end;
      for (const offset of [12,23]) paintedBoard(c,x0,y0-offset,x1,y1-offset,5.6,1.8,seed+offset,true);
      for (let i=0;i<=count;i++) {
        const n=seed+i, x=x0+(x1-x0)*i/count, y=y0+(y1-y0)*i/count;
        roundPost(c,x,y,3.9,28+noise(n)*4,true);
        fieldTurf(c,x+1,y+1,.44+noise(n+1)*.18,n);
        if (i%3!==0) continue;
        curve(c,x-2,y,[[x+5,y-8,x-6,y-12,x+1,y-20]],null,'#7f8a52',.95);
        leaf(c,x-3,y-12,4.1,1.85,.61,'#8c985a');
        leaf(c,x+3,y-8,3.9,1.65,-.56,'#687e4d');
        leaf(c,x+1,y-19,3.2,1.65,-.75,'#899856');
      }
    }
  }

  function fieldBedPath(u,v,cell,inset,seed=0) {
    const p=new Path2D(), bow=noise(seed+40)*.024-.012;
    const point=(x,y)=>fieldPoint(u+cell*x,v+cell*y);
    const edge=1-inset;
    p.moveTo(...point(inset+.065,inset+.011));
    p.bezierCurveTo(...point(.25,inset-bow),...point(.76,inset+bow),...point(edge-.045,inset+.014));
    p.bezierCurveTo(...point(edge+.02,inset+.024),...point(edge-.011,.45),...point(edge,.55));
    p.bezierCurveTo(...point(edge+bow,.8),...point(edge+.018,edge-.037),...point(edge-.062,edge-.007));
    p.bezierCurveTo(...point(.70,edge+.006),...point(.30,edge+bow),...point(inset+.055,edge-.004));
    p.bezierCurveTo(...point(inset-.017,edge-.03),...point(inset+bow,.65),...point(inset,.45));
    p.bezierCurveTo(...point(inset-.008,.28),...point(inset-.018,inset+.03),...point(inset+.065,inset+.011));
    p.closePath();
    return p;
  }

  function paintSoil(c,u,v,cell,index,wet,shape,bounds) {
    const colorShift=noise(index+30)*.79;
    const point=(x,y)=>fieldPoint(u+x*cell,v+y*cell);
    const [x,y]=point(.5,.5), w=366*cell, h=239*cell;
    const base=c.createLinearGradient(x,y-h*.55,x,y+h*.50);
    base.addColorStop(0,mix('#9f7a55','#b18a61',colorShift));
    base.addColorStop(.48,mix('#9c7754','#ab845d',colorShift));
    base.addColorStop(1,'#88684b');
    c.save(); c.clip(shape); c.fillStyle=base;
    c.fillRect(...bounds);
    const rows=cell>.22?4:3;
    for (let j=0;j<rows;j++) {
      const seed=index*11+j+60, yy=.16+j*(.69/(rows-1))+(noise(seed)-.5)*.051;
      const edge=.079+noise(seed+5)*.071, peak=noise(seed+10)*.046;
      const a=point(edge,yy+.036), b=point(1-edge*.72,yy-.011);
      const top=point(.46,yy-.112), bottom=point(.46,yy+.13);
      const shade=c.createLinearGradient(...top,...bottom);
      shade.addColorStop(0,'#c6a07400'); shade.addColorStop(.28,'#d3aa7c77');
      shade.addColorStop(.44,'#d5aa7b6b'); shade.addColorStop(.61,'#9e78512c');
      shade.addColorStop(.86,'#63472f7b'); shade.addColorStop(1,'#65483100');
      curve(c,...a,[
        [...point(.22,yy-.085),...point(.49,yy-.103-peak),...point(.77,yy-.077)],
        [...point(.88,yy-.066),...point(.93,yy-.037),...b],
        [...point(.88,yy+.12),...point(.51,yy+.123),...point(.30,yy+.128+peak)],
        [...point(.17,yy+.129),...point(edge*.7,yy+.090),...a]
      ],shade);
    }
    if (wet) {
      c.save(); c.translate(x-2,y+3); c.scale(w*.68,h*.73);
      const wash=c.createRadialGradient(-.04,-.06,.07,0,0,1);
      wash.addColorStop(0,'#4c372dcc'); wash.addColorStop(.47,'#624639bc');
      wash.addColorStop(.72,'#68483888'); wash.addColorStop(.86,'#6a483943');
      wash.addColorStop(1,'#72513b00');
      oval(c,0,0,1,1,wash); c.restore();
    }
    c.globalAlpha=wet?.68:.77;
    c.fillStyle=c.createPattern(materialSwatch(wet?'wet':'dry'),'repeat');
    c.fillRect(...bounds);
    c.globalAlpha=1;
    for (let i=0;i<33;i++) {
      const seed=i*13+index*217;
      const [xx,yy]=point(noise(seed+41),noise(seed+19)), dim=.44+noise(seed+51)*1.43;
      oval(c,xx,yy,dim*1.65,dim*.67,wet?'#49362e77':'#684b3579',null,1,noise(seed+11)-.5);
      oval(c,xx-.2,yy-.47,dim*1.24,dim*.42,wet?'#b690746c':'#e2b88986',null,1,-.18);
    }
    c.restore();
  }

  let frameLayer, frameShade, fenceLayer, fenceShade, soilLayers;
  function farm(c,state,t,hover,effects,reduced,visual) {
    const { size, plots } = state;
    const {x:left,y:top,width,height,resolution}=fieldPaint;
    if (!frameLayer) frameLayer=paintFieldLayer(fieldFrame);
    if (!frameShade) frameShade=fieldNightLayer(frameLayer);
    drawFieldLayer(c,frameLayer,frameShade,visual.night);
    if (soilLayers?.size!==size) {
      const cell=1/size;
      const beds=plots.map((_,i)=>{
        const u=i%size*cell, v=Math.floor(i/size)*cell;
        const corners=[fieldPoint(u,v),fieldPoint(u+cell,v+cell)];
        const x=Math.floor(fieldPoint(u,v+cell)[0])-2, y=Math.floor(corners[0][1])-2;
        const w=Math.ceil(fieldPoint(u+cell,v)[0])+2-x, h=Math.ceil(corners[1][1])+2-y;
        return {u,v,bounds:[x,y,w,h],shape:fieldBedPath(u,v,cell,.046,i),hover:fieldBedPath(u,v,cell,.083,i)};
      });
      const paint=wet=>paintFieldLayer(brush=>{
        beds.forEach(({u,v,shape,bounds},i)=>paintSoil(brush,u,v,cell,i,wet,shape,bounds));
      });
      const dry=paint(false), wet=paint(true);
      const surface=paintFieldLayer(()=>{});
      soilLayers={size,beds,dry,wet,surface,shade:fieldNightLayer(dry),brush:surface.getContext('2d'),moisture:[]};
    }
    if (plots.some((p,i)=>soilLayers.moisture[i]!==p.wet)) {
      const {beds,dry,wet,brush}=soilLayers;
      brush.clearRect(left,top,width,height);
      brush.drawImage(dry,left,top,width,height);
      plots.forEach((p,i)=>{
        if (!p.wet) return;
        const {bounds:[x,y,w,h],shape}=beds[i];
        brush.save(); brush.clip(shape);
        brush.drawImage(wet,(x-left)*resolution,(y-top)*resolution,w*resolution,h*resolution,x,y,w,h);
        brush.restore();
      });
      soilLayers.moisture=plots.map(p=>p.wet);
    }
    drawFieldLayer(c,soilLayers.surface,soilLayers.shade,visual.night);
    if (visual.dusk>.01) {
      c.save();
      c.globalAlpha=visual.dusk*.13; c.fillStyle='#d8a078'; c.fill(fieldInterior);
      c.restore();
    }
    for(let i=0;i<plots.length;i++) {
      const p=plots[i];
      const [x,y]=plotCenter(i,size);
      if(p.crop) {
        const variant = GardenData.cropById[p.crop].variants[p.form || 'normal'];
        const scale = 1.48 - (size-3)*.25;
        oval(c,x,y+17*scale,19*scale,4.8*scale,'#6f5b4566');
        if(p.form) {
          const alpha=reduced?.7:(.57+Math.sin(t*2+i)*.2);
          c.save(); c.globalAlpha=alpha;
          star(c,x+26*scale,y-25*scale,5*scale,'#fff1b3');
          star(c,x-23*scale,y-11*scale,3*scale,'#fff2bc'); c.restore();
        }
        cropArt(c,x,y+18*scale,scale,variant,p.growth,reduced?0:Math.sin(t*2+i)*.038,reduced?null:t+i*.47);
        if(!p.form && hover===i) {
          rect(c,x-17,y+24*scale,34,4,2,'#eee4c893');
          if(p.growth > 0) rect(c,x-17,y+24*scale,34*p.growth,4,2,'#739666');
        }
      }
      if(hover===i) {
        c.save();
        c.strokeStyle='#f3d9a64a'; c.lineWidth=4.2;
        c.stroke(soilLayers.beds[i].hover);
        c.setLineDash([4.8,3.8,6.5,4]); c.strokeStyle='#fae4b8'; c.lineWidth=1.65;
        c.stroke(soilLayers.beds[i].hover);
        c.restore();
        if(!p.crop) { path(c,[[x-7,y],[x+7,y]],null,'#fff7d5',2.3,false); path(c,[[x,y-7],[x,y+7]],null,'#fff7d5',2.3,false); }
      }
    }
    if (state.equipped.includes('fence')) {
      if (!fenceLayer) fenceLayer=paintFieldLayer(fieldFence);
      if (!fenceShade) fenceShade=fieldNightLayer(fenceLayer);
      drawFieldLayer(c,fenceLayer,fenceShade,visual.night);
    }
    for (const effect of effects) {
      if (effect.size!==size) continue;
      const indices=effect.acrossField ? plots.keys() : effect.indices;
      for (const index of indices) {
        const delay=effect.acrossField && !reduced ? (index%size+Math.floor(index/size))*.045 : 0;
        const age=t-effect.at-delay;
        if (age<0 || age>=1) continue;
        const p=reduced?.30:age;
        const [x,y]=plotCenter(index,size);
        const fresh=!effect.acrossField || effect.indices.includes(index);
        const count=fresh?8:3;
        c.save(); c.globalAlpha=(1-age)*(fresh?.9:.42);
        for(let i=0;i<count;i++) {
          const a=(i/count)*TAU+index*.6, r=6+p*26, xx=x+Math.cos(a)*r;
          const yy=y+Math.sin(a)*r*.45-p*(effect.type==='water'?30:23);
          if(effect.type==='water') oval(c,xx,yy,2.1,3.8,'#c6e6eb','#8fbfc3',.8,-.27);
          else star(c,xx,yy,2+noise(i)*3,effect.type==='harvest'?'#fff4b0':'#e1e7ab');
        }
        c.restore();
      }
    }
  }

  function boxVisible(s) { return s.equipped.includes('box') || s.sheltered || s.shyUntil > s.time || s.event === 'echo'; }

  function visitRoute(from,to) {
    const points=GardenPaths.route(from,to);
    let start=from, distance=0;
    const legs=points.map(end=>{
      const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
      const leg={start,end,length,offset:distance};
      start=end; distance+=length;
      return leg;
    }).filter(leg=>leg.length>0);
    return {legs,distance,to:points.length?to:from};
  }

  function alongVisit(route,progress,duration,strideLength) {
    if (!route.distance) return [...route.to,false,0,1,0];
    const phase=Math.max(0,Math.min(1,progress));
    const walked=route.distance*easeMotion(phase);
    const leg=route.legs.find(step=>walked<step.offset+step.length) ?? route.legs[route.legs.length-1];
    const u=(walked-leg.offset)/leg.length;
    const dx=leg.end[0]-leg.start[0], dy=leg.end[1]-leg.start[1];
    const pace=Math.min(1,6*phase*(1-phase)*route.distance/duration/138);
    return [leg.start[0]+u*dx,leg.start[1]+u*dy,pace>.018,pace,
      Math.max(-1,Math.min(1,dx/(leg.length*.45))),walked/strideLength];
  }

  const visitorRoutes=new WeakMap();
  function visitStroll(plan,age,strideLength) {
    let point=GardenData.visit.entrance;
    for (const {start,end,route} of plan) {
      if (age<start) break;
      if (age<end) return alongVisit(route,(age-start)/(end-start),end-start,strideLength);
      point=route.to;
    }
    return [...point,false,0,1,0];
  }

  function visitorPosition(s) {
    const v = s.visitor;
    if (!v || !Object.prototype.hasOwnProperty.call(GardenData.visitors,v.id)) return null;
    const who=GardenData.visitors[v.id];
    const strideLength=companionWalks[v.id].stride;
    const timing=GardenData.visit, {age,remaining,departure}=timing.timing(v,s.time);
    let cached=visitorRoutes.get(v);
    if (!cached) {
      const points=[timing.entrance,timing.welcome,...who.stops,timing.welcome];
      const timetable=[[0,timing.arrivalSeconds],[10,14.8],[22,27.6],[34,39.4]];
      const plan=timetable.map(([start,end],i)=>({start,end,route:visitRoute(points[i],points[i+1])}));
      cached={plan};
      visitorRoutes.set(v,cached);
    }
    if (remaining>=departure) return visitStroll(cached.plan,age,strideLength);
    const exitAt=age+remaining-departure;
    if (!cached.exit || Math.abs(cached.exitAt-exitAt)>.05) {
      const [x,y]=visitStroll(cached.plan,exitAt,strideLength);
      cached.exit=visitRoute([x,y],timing.entrance);
      cached.exitAt=exitAt;
    }
    return alongVisit(cached.exit,1-remaining/departure,departure,strideLength);
  }

  function visitorBadgeY(y,id) {
    return y-playerSize(y)*(id==='nijika'?170:158);
  }

  function visitorLabel(s,visual,position) {
    if (position[0]>=1280 || visual.friendActivity?.visit===s.visitor ||
        (position[2] && visual.heldVisitor!==s.visitor)) return '';
    return visual.approachingVisitor===s.visitor?'波奇正在走来':GardenData.visitors[s.visitor.id].name;
  }

  const badgeFont='600 16px "Microsoft YaHei", sans-serif';
  function badgeBounds(c,x,y,text) {
    c.save(); c.font=badgeFont;
    const width=c.measureText(text).width+23;
    c.restore();
    return {x:x-width/2,y:y-26,width,height:25};
  }

  function badgeColors(dusk,night) {
    const paper=mix(mix('#faf3e2','#f3dfc3',dusk),'#2a3648',night);
    const lower=mix(mix('#f0e4cb','#e9cda8',dusk),'#263142',night);
    const alpha=Math.round(219-20*night).toString(16);
    return {
      paper:paper+alpha, lower:lower+alpha,
      ink:mix('#51483b','#efe6cf',night),
      rim:mix('#8a7257','#a1adbb',night)+'52',
      shadow:mix('#534b34','#141f2d',night)+'28'
    };
  }

  function visitorAt(c,s,visual,x,y,index) {
    if (ensembleOnStage(visual)) return null;
    const position=visitorPosition(s);
    if (!position) return null;
    const [vx,vy]=position, scale=playerSize(vy), dx=(x-vx)/scale, height=(vy-y)/scale;
    const labelY=visitorBadgeY(vy,s.visitor.id);
    if (y>=labelY-26 && y<=labelY+4) {
      const label=visitorLabel(s,visual,position);
      if (label) {
        c.save(); c.font=badgeFont;
        const width=c.measureText(label).width+23;
        c.restore();
        if (y<=labelY-1 ? Math.abs(x-vx)<width/2 : Math.abs(x-vx)<5) return position;
      }
    }
    const head=(dx/45)**2+((height-127)/41)**2<=1;
    const torso=(dx/28)**2+((height-78)/29)**2<=1;
    if (head || torso) return position;
    if (index>=0) {
      const [cx,cy]=plotCenter(index,s.size);
      const dv=((y-cy)-(x-cx)*19/366)/(239+62*19/366);
      const du=((x-cx)+dv*62)/366;
      if (Math.abs(du)*s.size<=.38 && Math.abs(dv)*s.size<=.38) return null;
    }
    return Math.abs(dx)<56 && height<186 && y<vy+10 ? position : null;
  }

  function badge(c,x,y,text,colors,opacity=.88,bounds=badgeBounds(c,x,y,text)) {
    const {x:left,y:top,width,height}=bounds;
    c.save(); c.globalAlpha*=opacity;
    rect(c,left-1,top+1.75,width+2,height+1,10,colors.shadow);
    const wash=c.createLinearGradient(0,top,0,top+height);
    wash.addColorStop(0,colors.paper); wash.addColorStop(1,colors.lower);
    rect(c,left,top,width,height,9,wash);
    rect(c,left+1.15,top+1.15,width-2.3,height-2.3,8,null,colors.rim,.65);
    c.font=badgeFont; c.textAlign='center'; c.fillStyle=colors.ink;
    c.fillText(text,x,y-8);
    c.restore();
  }

  function worldHit(x,y,s,visual) {
    const onMarker=(px,py,w=82)=>Math.abs(x-px)<w && y>=py-26 && y<=py+34;
    for (const {point,area} of GardenData.directionSigns) {
      if (onMarker(point[0],point[1]-43,70)) return {area,kind:'travel'};
    }
    for (const [area,place] of Object.entries(GardenData.outings)) {
      const [rx,ry]=place.resident;
      if (!isResidentAway(s,visual,place.friend) &&
          ((Math.abs(x-rx)<67 && y>ry-playerSize(ry)*182 && y<ry+22) ||
          onMarker(rx,visitorBadgeY(ry,place.friend)-9))) return {area,kind:'resident'};
      if (onMarker(...place.mark,90)) return {area,kind:'landmark'};
      if (place.feature && onMarker(...place.feature.mark,75)) return {area,kind:'feature'};
    }
    return null;
  }

  function drawResident(c,t,s,v,reduced,area,place) {
    const [rx,ry]=place.resident, id=place.friend;
    const flash=v.outingMotion?.area===area?v.outingMotion:null;
    const sceneGesture=flash?t-flash.at:-1;
    if (!isResidentAway(s,v,id)) {
      character(c,rx,ry,playerSize(ry),t,{
        id,reduced,gesture:sceneGesture,together:flash?.kind==='together',attention:v.companionMotion.get(place)
      });
      badge(c,rx,visitorBadgeY(ry,id),GardenData.visitors[id].name,v.badgeColors);
    }
    const [mx,my]=place.mark;
    const landmark=v.landmarkBadges.get(place.mark);
    badge(c,mx,my,place.label,v.badgeColors,landmark.opacity,landmark.bounds);
    if (place.feature) {
      const feature=v.landmarkBadges.get(place.feature.mark);
      badge(c,...place.feature.mark,place.feature.label,v.badgeColors,feature.opacity,feature.bounds);
    }
    if (flash?.kind==='landmark' && sceneGesture<2.4) {
      const age=reduced?.82:sceneGesture;
      c.save();
      c.globalAlpha=Math.max(0,Math.sin(Math.min(1,age/2.4)*Math.PI))*.83;
      if (area==='flowers') glow(c,mx,my+42,83,'#fff0d7',Math.max(0,1-Math.abs(age-1.04)*1.9));
      c.font='600 25px Georgia, serif'; c.fillStyle=place.color;
      for(let i=0;i<4;i++) {
        const x=mx+(i-1.5)*29, y=my+28-age*(28+i*5)+Math.sin(i+age)*12;
        if (area==='flowers') star(c,x,y,3.2+i*.73,place.color);
        else c.fillText(i%2?'♪':'♫',x,y);
      }
      c.restore();
    }
  }

  function stepDust(particles,x,y,step,strength,t,offset=5) {
    const side=step%2 ? 1 : -1;
    for (let i=0;i<(strength>.65?2:1);i++) {
      const seed=noise(step*3.1+i*17.3);
      particles.push({
        x:x+side*(offset+i*3),y:y+2,t,drift:(seed-.5)*13+side*4,
        life:.33+seed*.19,size:1.15+seed*.65,alpha:.18+strength*.19,warm:(step+i)%2===0
      });
    }
  }

  function drawStepDust(c,t,particles) {
    for (const p of particles) {
      const age=(t-p.t)/p.life;
      const grow=1+age*.65;
      c.save();
      c.globalAlpha*=p.alpha*easeMotion(age/.15)*(1-age)**1.55;
      oval(c,p.x+p.drift*age,p.y-(6+Math.abs(p.drift)*.2)*age,
        p.size*grow,p.size*.68*grow,p.warm?'#ded4af':'#c0cba9');
      c.restore();
    }
  }

  function updateActors(walker,s,t,visual,dt,reduced) {
    const {motion,pose,position:{x,y,facing}}=walker;
    const companions=visual.companionMotion;
    visual.stepDust=reduced?[]:visual.stepDust.filter(p=>t-p.t<p.life);
    const particles=visual.stepDust;
    visual.visitor=ensembleOnStage(visual)?null:visitorPosition(s);
    const actors=Object.values(GardenData.outings)
      .filter(place=>!isResidentAway(s,visual,place.friend))
      .map(place=>({key:place,at:place.resident}));
    if (visual.visitor) actors.push({key:s.visitor,at:visual.visitor});
    let nearest=240, look=0;
    for (const {key,at:[cx,cy,moving,pace,direction,stride]} of actors) {
      const walking=moving && key!==visual.heldVisitor;
      const stop=companions.get(key) || {
        turn:{value:0,from:0,target:0,age:turnTime},greet:Infinity,near:false,step:null
      };
      const dx=x-cx, distance=Math.hypot(dx,y-cy);
      const near=!walker.inBox && (distance<(stop.near?256:240));
      stop.greet=near && !walking && !reduced ? (stop.near?stop.greet+dt:0) : Infinity;
      stop.near=near && !walking && !reduced;
      const turn=walking ? direction : near && Math.abs(dx)>12 ? Math.sign(dx) : 0;
      updateTurn(stop.turn,reduced?0:turn,dt,.26);
      const step=walking?Math.floor(stride*2):null;
      if (!reduced && step!==null && stop.step!==null && step===stop.step+1 && pace>.14) {
        const rig=companionWalks[key.id];
        const foot=companionFoot(rig,step*.5,step%2,stop.turn.value,easeMotion(pace/.40));
        const scale=playerSize(cy)*companionScale;
        stepDust(particles,cx+(foot.x-GardenData.companionSprite.width/2)*scale,cy,step,.49,t,0);
      }
      stop.step=step;
      companions.set(key,stop);
      if (near && !walking && distance<nearest && Math.abs(dx)>12) {
        nearest=distance; look=-Math.sign(dx);
      }
    }
    for (const key of companions.keys()) {
      if (!actors.some(actor=>actor.key===key)) companions.delete(key);
    }

    const walking=pose==='walk';
    motion.idleAge=pose==='idle'?motion.idleAge+dt:0;
    motion.look=pose==='idle' && motion.idleAge>3.4 && (motion.idleAge-3.4)%10<2.6 ? look : 0;
    updateTurn(motion.turn,reduced?facing:motion.look || facing,dt);
    if (walking) {
      motion.walkAge=motion.wasWalking?motion.walkAge+dt:dt;
      motion.stopAge=0;
      motion.walkGait=walker.gait;
      const strength=(.23+.77*easeMotion(walker.speed/170))*easeMotion(motion.walkAge/.14);
      motion.stride+=(strength-motion.stride)*(1-Math.exp(-dt*23));
      const lean=.054*motion.heading*motion.stride;
      motion.lean+=(lean-motion.lean)*(1-Math.exp(-dt*22));
    } else if (motion.stopAge<walkSettleTime) {
      if (motion.wasWalking) {
        motion.stopStride=motion.stride; motion.stopLean=motion.lean;
        motion.stopGait=motion.walkGait;
      }
      motion.stopAge=Math.min(walkSettleTime,motion.stopAge+dt);
      const settle=easeMotion(motion.stopAge/walkSettleTime);
      motion.stride=motion.stopStride*(1-settle);
      motion.lean=motion.stopLean*(1-settle);
      const contact=Math.ceil(motion.stopGait*2)/2;
      motion.walkGait=motion.stopGait+(contact-motion.stopGait)*settle;
    }
    motion.wasWalking=walking;
    if (!reduced) for (const contact of motion.contacts) {
      const grass=turfPatches.some(patch=>turfCoverage(patch,contact.x,contact.y)>.45);
      if (grass && plotAt(contact.x,contact.y,s.size)<0 && !walker.onDeck()) {
        stepDust(particles,contact.x,contact.y,contact.step,contact.run?.76:.2,t);
      }
    }
    motion.contacts.length=0;

    motion.boxAge=reduced?boxActionTime:Math.min(boxActionTime,motion.boxAge+dt);
    const boxDepth=easeMotion(motion.boxAge/boxActionTime);
    motion.boxDepth=motion.boxFrom+(Number(walker.inBox)-motion.boxFrom)*boxDepth;
    const [strumRate,beatRate]=guitarTempo[s.track];
    if (pose==='guitar') {
      motion.musicRate+=(strumRate-motion.musicRate)*(1-Math.exp(-dt*7));
      motion.beatRate+=(beatRate-motion.beatRate)*(1-Math.exp(-dt*8));
      motion.beat+=dt*motion.beatRate;
      const hold=s.track==='void' ? .32+.68*easeMotion((Math.sin(motion.beat*.83)+.5)/1.1) : 1;
      motion.strum+=dt*motion.musicRate*hold;
    }
  }

  function ensemblePlayerPosition(artist,index,visual,reduced) {
    const ending=visual.ensemble?0:easeMotion((visual.time-visual.ensembleExit)/ensembleExitDuration);
    const arrival=visual.ensemble && !reduced?easeMotion(visual.ensembleAge/1.26):1;
    const entryDistance=38+index*8, exitDistance=58+index*12;
    return {
      x:artist.x-(1-arrival)*entryDistance+ending*exitDistance,
      y:artist.y+(1-arrival)*16+ending*32,
      arrival,ending,distance:visual.ensemble?arrival*entryDistance:ending*exitDistance
    };
  }

  function gardenEnsemble(c,walker,s,t,visual,reduced) {
    const { lead, players, title }=GardenData.ensemble;
    const playing=visual.ensemble;
    if (playing) glow(c,278,461,185,'#ffe4a7',.19);
    const cast=players.map((artist,index)=>({...artist,...ensemblePlayerPosition(artist,index,visual,reduced)}));
    cast.push({ ...walker.position, color: lead.color });
    cast.sort((a,b)=>a.y-b.y);
    for (const artist of cast) {
      if (artist.id) {
        const {arrival,ending}=artist;
        c.save(); c.globalAlpha*=(.27+arrival*.73)*(1-ending);
        character(c,artist.x,artist.y,playerSize(artist.y),playing?visual.ensembleAge:t,{
          id:artist.id,playing:playing && arrival>.90,walking:arrival<.98 || ending>.01,
          motion:Math.sin((playing?arrival:ending)*Math.PI)*.4,
          stride:artist.distance/companionWalks[artist.id].stride,reduced
        });
        c.restore();
      }
      else player(c,walker,s,t,visual,reduced);
    }
    if (!playing) return;
    badge(c,266,293,title,visual.badgeColors);
    c.save();
    c.font='bold 24px Georgia, serif';
    cast.forEach((artist,index)=>{
      for (let note=0; note<3; note++) {
        const phase=reduced ? .29+note*.22 : (visual.ensembleAge*.43+index*.16+note*.31)%1;
        const x=artist.x+28+Math.sin(phase*Math.PI)*22+note*6;
        const y=artist.y-76-phase*80;
        c.save(); c.translate(x,y); c.rotate(-.22+phase*.42);
        c.globalAlpha=Math.sin(phase*Math.PI)*.87;
        c.lineWidth=2;
        c.strokeStyle='#fff2dc81';
        c.fillStyle=artist.color;
        c.strokeText(note===1?'♫':'♪',0,0);
        c.fillText(note===1?'♫':'♪',0,0);
        c.restore();
      }
    });
    c.restore();
  }

  function gardenDrift(c,t,dust,petals,reduced) {
    if (reduced) return;
    if (dust > .02) {
      c.save();
      for (let i=0;i<16;i++) {
        const phase=(noise(i+951)*540+t*(4+noise(i+474)*3))%540;
        const x=40+noise(i+129)*1200+Math.sin(t*.32+i)*17;
        const y=42+phase;
        c.globalAlpha=dust*Math.min(1,phase/35,(540-phase)/42)*(.23+noise(i+341)*.23);
        if (i%4===0) {
          c.save(); c.translate(x,y); c.rotate(-.58+Math.sin(t*.45+i)*.28);
          path(c,[[0,5],[0,-1],[-3,-4]],null,'#fff6ce',1,false);
          path(c,[[0,-1],[0,-5]],null,'#fff9e5',1,false);
          path(c,[[0,-1],[3,-4]],null,'#fff6ce',1,false);
          oval(c,0,5.3,1.1,1.5,'#c69d66');
          c.restore();
        } else {
          const r=1.05+noise(i+927)*1.65;
          oval(c,x,y,r,r*.78,'#fff2b6');
        }
      }
      c.restore();
    }
    if (petals) {
      for (let i=0;i<6;i++) {
        const age=(t+i*1.88+2)%11.4;
        if (age>5.35) continue;
        const x=786+noise(i+388)*66+age*16+Math.sin(age*1.5+i)*8;
        const y=167+noise(i+411)*42+age*17;
        c.save(); c.translate(x,y); c.rotate(.4+age*.85+i);
        c.globalAlpha=Math.sin(age*Math.PI/5.35)*.62;
        oval(c,0,0,3.3,1.9,'#f2c3bd',null,1,.3);
        oval(c,1,-.5,1.3,.55,'#fae1d8');
        c.restore();
      }
    }
  }

  function weather(c,t,kind,reduced) {
    if(kind > 0) {
      c.save(); c.globalAlpha=kind*.75;
      c.fillStyle='#899ca530'; c.fillRect(0,0,W,H);
      for(let i=0;i<128;i++) {
        const speed=105+noise(i*5)*105;
        const xx=(noise(i*7)*W+t*(reduced?0:speed*.27))%W;
        const yy=(noise(i*4+47)*H+t*(reduced?0:speed))%H;
        path(c,[[xx,yy],[xx+4+noise(i)*4,yy+12+noise(i+4)*13]],null,i%3?'#deeff0a2':'#a4c6d28f',1.1,false);
      }
      for(let i=0;i<15;i++) {
        const p=(t*.7+noise(i))%1, x=noise(i*7+61)*W, y=396+noise(i*8+24)*315;
        oval(c,x,y,4+p*9,2+p*4,null,`rgba(234,248,243,${(1-p)*.61})`,1.1);
      }
      c.restore();
    }
  }

  function atmos(c,t,night,fog,cold,reduced,painted=false) {
    if (night > .01) {
      c.save(); c.globalAlpha=night;
      const dusk = c.createLinearGradient(0,0,0,H);
      dusk.addColorStop(0,painted?'#3a52756b':'#33456200');
      dusk.addColorStop(1,painted?'#27374f65':'#33456241');
      c.fillStyle=dusk; c.fillRect(0,0,W,H);
      for(let i=0;!painted && i<36;i++) {
        const x=255+noise(i*6)*955, y=22+noise(i*7+72)*164;
        const alpha = .55 + (reduced ? 0 : .24*Math.sin(t*1.4+i));
        c.globalAlpha=night*alpha; star(c,x,y,1.1+noise(i+7)*1.8,'#fff1cc');
      }
      for(let i=0;i<35;i++) {
        const x=noise(i*6+11)*W+(reduced?0:Math.sin(t*.6+i)*18), y=295+noise(i*5+16)*405+(reduced?0:Math.cos(t*.9+i)*6);
        c.globalAlpha=night*(.3+.4*(.5+.5*Math.sin(t*1.8+i)));
        glow(c,x,y,9,'#f4e2a0',.55); oval(c,x,y,1.5+noise(i)*.7,1.4,'#fae8a2');
      }
      c.restore();
    }
    if(fog>.01) {
      c.save(); c.globalAlpha=fog;
      for(let i=0;i<5;i++) {
        const x=105+i*230+(reduced?0:Math.sin(t*.17+i)*60), y=239+i%3*100;
        const g=c.createRadialGradient(x,y,8,x,y,225);
        g.addColorStop(0,'#e5e8df75'); g.addColorStop(1,'#e5e8df00');
        oval(c,x,y,225,39,g);
      }
      c.restore();
    }
    if(cold>.01) {
      c.save(); c.globalAlpha=cold;
      c.fillStyle='rgba(32,42,62,.28)'; c.fillRect(0,0,W,H);
      const dim = c.createRadialGradient(W/2,H/2,242,W/2,H/2,729);
      dim.addColorStop(0,'#26263e00'); dim.addColorStop(1,'#28253f91');
      c.fillStyle=dim; c.fillRect(0,0,W,H);
      const eyes=[[71,404],[125,535],[1211,447],[1161,576],[381,691],[845,262]];
      eyes.forEach(([x,y],i)=>{
        const phase=(t*.47+i*1.31)%6;
        const appear=reduced?.34:Math.max(0,Math.min(1,1-Math.abs(phase-2.35)));
        if(appear<.05) return;
        const blink = phase>2.5 && phase<2.65 ? .25 : 1;
        c.globalAlpha=cold*appear*.49;
        for(let k of [-7,7]) {
          oval(c,x+k,y,4.9,2.4*blink,'#d4ced9');
          oval(c,x+k+.5,y,.99,1.4*blink,'#4a4b63');
        }
      });
      c.globalAlpha=cold*.13;
      for(let i=0;i<200;i++) oval(c,noise(i*6+Math.floor(t*5)*19)*W,noise(i*7+17)*H,1.2,.45,i%2?'#e4dbea':'#272a40');
      c.restore();
    }
  }

  function drawAnomaly(c,area,[x,y],t,reduced,opacity) {
    const phase=reduced?0:t;
    c.save(); c.translate(x,y); c.globalAlpha=opacity;
    glow(c,0,0,67,'#b6e7fb',.41+.07*Math.sin(phase*1.5));
    oval(c,0,0,29,26,'#253b537a','#d4eef4ad',1.5);
    if (area==='practice') {
      for (let i=0;i<2;i++) {
        const beat=reduced ? .45+i*.35 : (t*.8+i*.48)%1;
        oval(c,0,9,18+beat*24,7+beat*10,null,`rgba(188,232,249,${(1-beat)*.64})`,1.4);
      }
      rect(c,-15,-8,30,17,5,'#9fbfd1a6','#d0ebf6',1.6);
      oval(c,0,-7,15,5,'#d8edf1d9','#d8edf1',1.35);
      path(c,[[-11,-3],[-6,6],[0,-1],[6,6],[11,-3]],null,'#617f9c',1.4,false);
    } else if (area==='flowers') {
      oval(c,1,10,20,5,'#a9cfde','#d4edf1',1.15);
      oval(c,13,0,7,5,null,'#dcf1f5',2.3);
      curve(c,-14,-6,[[-14,6,-9,9,0,9],[9,9,14,6,14,-6]],'#e1edf2','#a3c4d7',1.2);
      oval(c,0,-6,14,4,'#7e9bb3','#e0f2f8',1.2);
      for (let i=0;i<3;i++) {
        const lift=reduced?8+i*5:(t*11+i*9)%26;
        c.globalAlpha=opacity*.61*(1-lift/27);
        glow(c,-9+i*8+Math.sin(phase+i)*4,-9-lift,12,'#a7d6f1',.8);
        oval(c,-9+i*8+Math.sin(phase+i)*4,-9-lift,6,4,'#c0e8f2b5');
      }
    } else {
      oval(c,0,0,18,18,'#33465e','#a6cedf',1.5);
      oval(c,0,0,13,13,null,'#779baf',1.25);
      oval(c,0,0,6,6,'#a3c8db');
      c.rotate(-phase*.52);
      path(c,[[0,-14],[5,-12],[10,-8]],null,'#d8f0f7',2.6,false);
      oval(c,0,0,1.7,1.7,'#384b60');
    }
    c.restore();
  }

  function drawEncoreGlow(c,t,intensity,reduced) {
    c.save(); c.globalAlpha=intensity;
    const warmth=c.createLinearGradient(0,0,0,H);
    warmth.addColorStop(0,'#ffd9a12b'); warmth.addColorStop(1,'#ffedb831');
    c.fillStyle=warmth; c.fillRect(0,0,W,H);
    const drift=reduced?0:t;
    for (let i=0;i<64;i++) {
      const x=noise(i*5+41)*W+Math.sin(drift*.45+i)*22;
      const y=(noise(i*11+55)*H+H-drift*(5+noise(i)*8))%H;
      const light=.45+(.25+.15*Math.sin(drift*.8+i));
      const radius=1.5+noise(i*19+2)*2.7;
      c.globalAlpha=intensity*light;
      glow(c,x,y,radius*6,'#ffd88a',.56);
      oval(c,x,y,radius,radius*.87,'#fff0b4');
    }
    c.restore();
  }

  // The detail layer follows the turf in world coordinates and leaves stone, water and roofs untouched.
  const turfPatches=[
    [[-563,139],[-404,28],[-156,-18],[137,-39],[389,-54],[660,-37],[929,-42],[1137,20],
      [1216,98],[1268,189],[1232,286],[1255,395],[1227,542],[1196,604],[1010,623],
      [655,627],[294,627],[-68,614],[-274,590],[-283,391],[-381,292],[-501,263]],
    [[-1175,692],[-1018,660],[-807,664],[-598,675],[-397,696],[-181,705],[77,711],
      [29,783],[-46,868],[-71,945],[-180,983],[-319,986],[-489,1013],[-659,992],[-830,952],[-954,875],[-1083,845]],
    [[665,712],[903,714],[1111,704],[1231,717],[1226,792],[1107,762],[1015,742],
      [877,777],[791,846],[743,965],[690,1001],[665,925]],
    [[156,1111],[412,1082],[590,1107],[784,1117],[974,1102],[1165,1090],[1240,1132],
      [1127,1177],[973,1171],[841,1170],[692,1222],[532,1225],[366,1190],[225,1187]],
    [[1572,714],[1818,696],[2032,683],[2225,660],[2420,608],[2567,575],[2599,639],
      [2531,760],[2491,849],[2417,943],[2269,982],[2080,944],[1886,904],[1742,817]]
  ].map(points=>({
    points,left:Math.min(...points.map(point=>point[0])),right:Math.max(...points.map(point=>point[0])),
    top:Math.min(...points.map(point=>point[1])),bottom:Math.max(...points.map(point=>point[1]))
  }));
  const grassChunkSize=416, grassMaskStep=8, grassChunks=new Map();
  let grassSwatch;

  function makeGrassSwatch(image) {
    const swatch=document.createElement('canvas'), width=406, height=342;
    swatch.width=width*2; swatch.height=height*2;
    const brush=swatch.getContext('2d');
    // Reflection matches texels along repeat boundaries. A second angled pass breaks up the repeat.
    for (const flipY of [false,true]) for (const flipX of [false,true]) {
      brush.save();
      brush.translate(flipX?swatch.width:0,flipY?swatch.height:0);
      brush.scale(flipX?-1:1,flipY?-1:1);
      brush.drawImage(image,0,0,width,height);
      brush.restore();
    }
    // Lift the swatch to neutral gray, then increase only its local contrast.
    brush.fillStyle='rgba(255,255,255,.124)';
    brush.fillRect(0,0,swatch.width,swatch.height);
    brush.globalCompositeOperation='overlay';
    brush.globalAlpha=.8;
    brush.drawImage(swatch,0,0);
    return swatch;
  }

  function turfCoverage({points,left,right,top,bottom},x,y) {
    if (x<=left || x>=right || y<=top || y>=bottom) return 0;
    let inside=false, distance=76*76;
    for (let i=0,j=points.length-1;i<points.length;j=i++) {
      const [ax,ay]=points[j], [bx,by]=points[i], dx=bx-ax, dy=by-ay;
      if ((ay>y)!==(by>y) && x<ax+(y-ay)*dx/dy) inside=!inside;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      distance=Math.min(distance,(x-ax-dx*t)**2+(y-ay-dy*t)**2);
    }
    return inside?easeMotion(Math.sqrt(distance)/76):0;
  }

  function makeGrassChunk(left,top) {
    const size=grassChunkSize, step=grassMaskStep;
    const patches=turfPatches.filter(patch=>patch.left<left+size && patch.right>left &&
      patch.top<top+size && patch.bottom>top);
    if (!patches.length) return null;
    const mask=document.createElement('canvas');
    mask.width=mask.height=size/step+2;
    const stencil=mask.getContext('2d'), pixels=stencil.createImageData(mask.width,mask.height);
    let hasGrass=false;
    // Include a sample beyond each edge so adjacent chunks interpolate the same mask.
    for (let y=0;y<mask.height;y++) for (let x=0;x<mask.width;x++) {
      const wx=left+(x-.5)*step, wy=top+(y-.5)*step;
      let coverage=0;
      for (const patch of patches) coverage=Math.max(coverage,turfCoverage(patch,wx,wy));
      if (coverage) {
        pixels.data[(y*mask.width+x)*4+3]=Math.round(255*coverage);
        hasGrass=true;
      }
    }
    if (!hasGrass) return null;
    stencil.putImageData(pixels,0,0);
    const layer=document.createElement('canvas');
    layer.width=layer.height=size;
    const brush=layer.getContext('2d');
    brush.save();
    brush.translate(-left,-top);
    brush.fillStyle=brush.createPattern(grassSwatch,'repeat');
    brush.fillRect(left,top,size,size);
    const variation=brush.createPattern(grassSwatch,'repeat');
    if (typeof DOMMatrix==='function' && variation.setTransform) {
      variation.setTransform(new DOMMatrix().translate(213,-187).rotate(71).scale(.72,1.08));
      brush.globalAlpha=.27;
      brush.fillStyle=variation;
      brush.fillRect(left,top,size,size);
    }
    brush.restore();
    brush.globalCompositeOperation='destination-in';
    brush.drawImage(mask,-step,-step,size+step*2,size+step*2);
    return layer;
  }

  function drawGrassDetail(c,camera) {
    const image=landscape['grass-detail'];
    if (!image.naturalWidth) return;
    if (!grassSwatch) grassSwatch=makeGrassSwatch(image);
    const size=grassChunkSize;
    c.save();
    c.globalCompositeOperation='soft-light';
    if (c.globalCompositeOperation!=='soft-light') { c.restore(); return; }
    c.globalAlpha=.88;
    const right=camera.x+W/camera.zoom, bottom=camera.y+H/camera.zoom;
    for (let y=Math.floor(camera.y/size)*size;y<bottom;y+=size) {
      for (let x=Math.floor(camera.x/size)*size;x<right;x+=size) {
        const key=`${x},${y}`;
        if (!grassChunks.has(key)) {
          if (grassChunks.size>=24) grassChunks.delete(grassChunks.keys().next().value);
          grassChunks.set(key,makeGrassChunk(x,y));
        }
        const detail=grassChunks.get(key);
        if (detail) c.drawImage(detail,x,y);
      }
    }
    c.restore();
  }

  // Masks follow the stone and plank surfaces painted into garden-panorama.webp.
  const stonePaths=[
    {
      bounds:[-1400,546,2730,201],
      paint:mask=>{
        curve(mask,-1375,684,[[-1122,618,-1051,601,-840,596],[-568,585,-492,595,-290,631],
          [-54,693,146,650,536,653],[814,658,1072,654,1292,637]],null,'#000',59);
        curve(mask,-866,504,[[-827,546,-857,572,-810,599]],null,'#000',46);
        curve(mask,-444,514,[[-458,567,-479,580,-533,607]],null,'#000',41);
      }
    },
    {
      bounds:[529,601,603,538],
      paint:mask=>{
        curve(mask,578,647,[[588,745,611,883,629,1022],[639,1082,866,1073,964,1055],
          [1014,1037,1047,999,1078,967]],null,'#000',41);
      }
    },
    {
      bounds:[1546,478,1154,242],
      paint:mask=>{
        curve(mask,1572,638,[[1719,621,1927,635,2091,625],[2309,620,2518,572,2670,501]],null,'#000',57);
        curve(mask,2011,630,[[2036,596,2015,557,2019,493]],null,'#000',42);
      }
    }
  ];
  const plankSurfaces=[
    {points:[[1333,584],[1565,579],[1571,682],[1330,684]],angle:90},
    {points:[[-1134,419],[-1027,377],[-718,366],[-639,404],[-1030,452]],angle:-6},
    {points:[[-996,438],[-758,418],[-724,477],[-973,510]],angle:-7},
    {points:[[1945,417],[2114,417],[2131,492],[1945,492]],angle:0}
  ];
  const paintedMaterials=[
    ...stonePaths.map(({bounds,paint})=>({bounds,make:()=>materialLayer('stone',bounds,paint,7),opacity:.72})),
    ...plankSurfaces.map(({points,angle})=>{
      const xs=points.map(([x])=>x), ys=points.map(([,y])=>y);
      const x=Math.min(...xs)-13, y=Math.min(...ys)-13;
      const bounds=[x,y,Math.max(...xs)+13-x,Math.max(...ys)+13-y];
      return {bounds,make:()=>surfaceMaterial('wood',points,3,angle),opacity:.83};
    })
  ];

  function drawPaintedMaterials(c,camera) {
    const right=camera.x+W/camera.zoom, bottom=camera.y+H/camera.zoom;
    for (const material of paintedMaterials) {
      const [x,y,w,h]=material.bounds;
      if (x>=right || x+w<=camera.x || y>=bottom || y+h<=camera.y) continue;
      if (!material.surface) material.surface=material.make();
      drawMaterial(c,material.surface,material.opacity);
    }
  }

  function paintedGround(c,t,visual,reduced) {
    const {camera}=visual, right=camera.x+W/camera.zoom;
    const {left,top,right:edge,bottom}=GardenWorld;
    if (landscapeReady()) {
      c.drawImage(landscape.panorama,left,top,edge-left,bottom-top);
      drawGrassDetail(c,camera);
      drawPaintedMaterials(c,camera);
    }
    else {
      c.fillStyle=visual.colors.grass;
      c.fillRect(camera.x,camera.y,W/camera.zoom,H/camera.zoom);
    }
    if (visual.dusk>.01) {
      c.save();
      c.globalAlpha=visual.dusk;
      const sunset=c.createLinearGradient(left,top,edge,bottom);
      sunset.addColorStop(0,'#f7a16149');
      sunset.addColorStop(.52,'#e4a16224');
      sunset.addColorStop(1,'#56395266');
      c.fillStyle=sunset; c.fillRect(camera.x,camera.y,W/camera.zoom,H/camera.zoom);
      c.restore();
    }
    if (visual.night>.01) {
      c.fillStyle=`rgba(18,34,53,${visual.night*.38})`;
      c.fillRect(camera.x,camera.y,W/camera.zoom,H/camera.zoom);
    }
    if (visual.dust>.02 && camera.x<1400 && right>-550) {
      c.save(); c.globalAlpha=visual.dust*.23;
      for (const [x,y,w] of [[-340,339,94],[347,255,95],[907,266,71]]) {
        const beam=c.createLinearGradient(x-58,y-165,x+168,y+193);
        beam.addColorStop(0,'#fff1a600');
        beam.addColorStop(.43,'#fff5bc50');
        beam.addColorStop(1,'#fff2b900');
        path(c,[[x-w*.4,y-160],[x+w*.2,y-164],[x+245+w,y+272],[x+215-w*.6,y+260]],beam);
      }
      c.restore();
    }
    if (camera.x<1900 && right>1280) creekLight(c,t,visual.night,reduced);
    if (camera.x>0 || right<-650) return;
    c.save(); c.globalAlpha=.46;
    for (let i=0;i<11;i++) {
      const phase=reduced?.28:(t*.12+i*.083)%1;
      const x=-580+noise(i+2090)*371+phase*186;
      const y=236+noise(i+1880)*270+phase*145;
      c.save(); c.translate(x,y); c.rotate(phase*3+i);
      c.globalAlpha*=Math.sin(phase*Math.PI);
      oval(c,0,0,3.1,1.5,'#ffccd4');
      c.restore();
    }
    c.restore();
  }

  const creekRipples=GardenWorld.creek.map((bank,index)=>{
    const top=Math.max(30,Math.min(...bank.map(point=>point[1]))+15);
    const bottom=Math.max(...bank.map(point=>point[1]))-40;
    return Array.from({length:24},(_,i)=>{
      const y=top+(bottom-top)*(i+.24+noise(i+762)*.52)/24;
      const xs=bank.flatMap(([x0,y0],j)=>{
        const [x1,y1]=bank[(j+1)%bank.length];
        if ((y0>y)===(y1>y)) return [];
        return [x0+(x1-x0)*(y-y0)/(y1-y0)];
      });
      const left=Math.min(...xs), right=Math.max(...xs);
      return {x:left+(right-left)*(.23+noise(i+980)*.55),y,w:8+noise(i+118)*21,seed:noise(i+584+index*27)};
    });
  });

  function creekLight(c,t,night,reduced) {
    GardenWorld.creek.forEach((bank,index)=>{
      c.save(); path(c,bank,null); c.clip();
      for (const {x,y,w,seed} of creekRipples[index]) {
        const phase=reduced?.32:(t*.28+seed)%1;
        c.globalAlpha=Math.sin(phase*Math.PI)*(night>.4?.44:.27);
        curve(c,x-w,y,[[x-w*.55,y-2,x+w*.55,y+2,x+w,y]],null,night>.4?'#f8ddab':'#d5efe1',1.05);
      }
      c.restore();
    });
  }

  function paintedCabin(c,night,equipped,sw) {
    const roof=landscape.cottage;
    if (!roof.naturalWidth) {
      cabin(c,night>.52,equipped,sw);
      return;
    }
    softShadow(c,1061,385,186,49,.53,.15);
    c.drawImage(roof,887,149,307,242);
    if (night>.015) {
      c.save(); c.globalAlpha=night;
      glow(c,979,321,72,'#f7c878',.40);
      const pane=c.createLinearGradient(942,296,1010,348);
      pane.addColorStop(0,'#ffe5a665'); pane.addColorStop(1,'#e6a84a45');
      path(c,[[944,291],[1006,297],[1004,345],[945,337]],pane);
      c.restore();
    }
    if (!equipped.includes('chime')) return;
    path(c,[[1092,291],[1092,303]],null,'#906e4f',1.3,false);
    rect(c,1083,303,19,4,2,'#a18e67','#6e6048',.9);
    for(let i=0;i<4;i++) {
      const x=1086+i*4;
      path(c,[[x,305],[x+sw,316+i*2]],null,'#b19061',1,false);
      rect(c,x+sw-1,314+i*2,2.4,8,1,'#dbc17d','#887751',.7);
    }
    oval(c,1111,393,17,4.8,'#4f593f61');
    path(c,[[1100,375],[1120,375],[1117,391],[1104,391]],'#b28b6c','#82644e',1.18);
    for(let i=0;i<3;i++) flower(c,1104+i*6,375,.64,'#f7e5b6',false,-.36+i*.25);
  }

  function bezierPoint(a,b,c,d,p) {
    const q=1-p;
    return q*q*q*a+3*q*q*p*b+3*q*p*p*c+p*p*p*d;
  }

  function butterflies(c,s,t,camera,reduced) {
    const teaGarden=camera.y+H/camera.zoom*.5>765;
    const perches=teaGarden ? [[542,1000],[699,978],[940,1028]] : [[446,357],[796,277],[843,381]];
    if (!teaGarden) {
      const mature=[];
      s.plots.forEach((plot,i)=>{ if (plot.form) mature.push(i); });
      for (let i=0;i<Math.min(mature.length,perches.length);i++) {
        const [x,y]=plotCenter(mature[i],s.size);
        perches[i]=[x+12,y-43];
      }
    }
    for (const [i,[px,py]] of perches.entries()) {
      const phase=(t*(1+i*.075)+i*3.14)%12.4;
      const moving=!reduced && phase<10.3;
      const p=moving ? easeMotion(phase/10.3) : 0;
      const side=i===1?-1:1;
      const x=px+bezierPoint(0,side*124,-side*119,0,p);
      const y=py+bezierPoint(0,-108-i*11,-64+i*18,0,p)+(moving?Math.sin(p*TAU*3)*Math.sin(p*Math.PI)*5:0);
      if (x<camera.x-16 || y<camera.y-16 || x>camera.x+W/camera.zoom+16 || y>camera.y+H/camera.zoom+16) continue;
      const flap=moving?.36+.64*Math.abs(Math.cos(t*11.5+i*2.3)):.35;
      const ink=i===1?'#6a8790':'#938353', wash=i===1?'#b8d4d6':'#f5e2a6';
      c.save(); c.translate(x,y);
      c.rotate(moving?Math.sin(p*TAU+i)*.46:side*.24);
      c.scale(i===2?.84:1,i===2?.84:1);
      for (const facing of [-1,1]) {
        c.save(); c.scale(facing*flap,1);
        curve(c,0,1,[[3,-4,13,-9,11,-1],[10,4,6,3,3,3],[9,5,6,10,2,7],[0,5,0,3,0,1]],wash,ink,.85);
        curve(c,2,1,[[4,0,7,-2,9,-3]],null,'#fff4d9a8',.9);
        c.restore();
      }
      path(c,[[0,5],[0,-2],[-2,-5]],null,ink,1,false);
      path(c,[[0,-2],[2,-5]],null,ink,.8,false);
      c.restore();
    }
  }

  function drawJimihen(c,dog,t,reduced) {
    const {x,y,settled}=dog;
    const happy=t-dog.petted<2.9;
    const breath=reduced?0:Math.sin(t*2.25)*.55;
    const step=settled||reduced?0:Math.sin(dog.age*17)*3;
    const up=settled?0:4+Math.abs(step)*.65;
    const ink='#8d7157', cream='#f5e6ce';
    softShadow(c,x,y+2,46,10,.44,.08);
    c.save(); c.translate(x,y-up);
    if (!settled && dog.arriving) c.scale(-1,1);
    const coat=c.createLinearGradient(0,-35,0,7);
    coat.addColorStop(0,'#dca76f'); coat.addColorStop(.58,'#cc925d'); coat.addColorStop(1,'#e6b783');
    c.save(); c.translate(29,-11);
    if (!reduced) c.rotate(Math.sin(t*(happy?13:settled?2.1:7))*(happy?.48:.12));
    curve(c,0,3,[[11,1,20,-7,16,-17],[13,-25,2,-25,-2,-16],[-6,-8,2,-6,5,-11],
      [9,-15,3,-17,4,-15],[10,-18,11,-3,0,-5]],coat,ink,1.2);
    curve(c,10,-22,[[4,-24,-2,-20,-2,-15],[-1,-13,2,-15,4,-18],[6,-20,8,-20,10,-22]],cream);
    c.restore();
    oval(c,17,1-step,11,4.5,'#d2a275',ink,1);
    curve(c,-31,-7,[[-28,-20-breath,-13,-27-breath,4,-24-breath],[26,-24-breath,34,-17,34,-6],
      [34,7,16,7,-4,6],[-13,5,-26,5,-31,-7]],coat,ink,1.45);
    curve(c,-28,-11,[[-19,-16,-18,-2,-6,0],[5,2,16,0,23,3],[12,8,-20,8,-28,0]],cream);
    curve(c,0,-20-breath,[[10,-22-breath,23,-18,28,-13]],null,'#edbc858b',2);
    oval(c,-23,3+step,12,4.25,cream,ink,1);
    c.save(); c.translate(0,happy?-4:0);
    curve(c,-44,-17,[[-46,-24,-43,-27,-41,-28],[-42,-37,-42,-42,-39,-42],
      [-34,-41,-30,-36,-29,-33],[-26,-34,-23,-34,-20,-33],[-15,-36,-11,-41,-9,-39],
      [-7,-36,-8,-28,-9,-25],[-3,-20,-8,-10,-13,-7],[-23,-2,-41,-5,-44,-17]],coat,ink,1.3);
    curve(c,-38,-37,[[-35,-36,-33,-33,-34,-31],[-38,-31,-40,-33,-38,-37]],'#ebba9c');
    curve(c,-12,-34,[[-12,-30,-13,-29,-16,-29],[-18,-31,-15,-33,-12,-34]],'#ebba9c');
    curve(c,-44,-17,[[-44,-12,-38,-8,-31,-8],[-24,-5,-12,-7,-10,-14],[-17,-13,-20,-17,-23,-18],
      [-29,-14,-33,-18,-36,-19],[-39,-20,-42,-19,-44,-17]],cream);
    oval(c,-35,-24,3.3,2,'#f1daba');
    oval(c,-20,-23,3.9,2,'#f1daba');
    for (const eye of [-35,-20]) {
      if (settled) curve(c,eye-2.6,-20,[[eye-1,-18,eye+1,-18,eye+2.5,-20]],null,'#655445',1.25);
      else oval(c,eye,-20,1.45,1.75,'#655445');
    }
    oval(c,-43,-16,2.9,2.2,'#63534b');
    curve(c,-41,-13,[[-40,-10,-37,-11,-35,-13]],null,'#8c6b5b',.95);
    c.restore();
    if (settled && !happy) {
      const p=reduced?.45:(dog.age%8)/2.7;
      if (p<1) {
        c.globalAlpha=Math.sin(p*Math.PI)*.76;
        const by=-47-p*14;
        oval(c,-28,by,17,9,'#ffffed','#e2d7b8',.8);
        oval(c,-35,by+11,2,1.5,'#ffffed');
        c.font='italic 11px Georgia'; c.textAlign='center'; c.fillStyle='#7c8d78';
        c.fillText('zZz',-27,by+3);
      }
    }
    c.restore();
  }

  const yardEffectTimes={tea:4.1,chime:2,amp:1.65,'drum-rack':1.85,jimihen:2.9};

  function yardEffects(c,visual,s,t,reduced) {
    const origins={
      tea:[1165,464], chime:landscape.cottage.naturalWidth?yardFeatures.chime.bell:yardFeatures.chime.fallback,
      amp:yardFeatures.amp.point, 'drum-rack':[393,451], jimihen:[944,407]
    };
    for (const [id,effect] of Object.entries(visual.yardEffects)) {
      if (id==='jimihen' ? !visual.jimihen : !s.equipped.includes(id)) continue;
      const [x,y]=origins[id], age=t-effect;
      const p=age/yardEffectTimes[id], drift=reduced?.45:p;
      if (p>=1) continue;
      c.save(); c.globalAlpha=(1-p)*.88;
      if (id==='tea') {
        for (let i=0;i<3;i++) {
          const k=reduced?.42+i*.18:(age*.58+i*.31)%1;
          const wy=y-k*24, wx=x+(i-1)*5;
          c.globalAlpha=Math.sin(k*Math.PI)*.75*easeMotion((1-p)*3);
          curve(c,wx,wy,[[wx-8,wy-7,wx+6,wy-10,wx+1,wy-16]],null,'#fffcdf',1.5);
        }
      } else if (id==='chime') {
        for (let i=0;i<5;i++) {
          const xx=x+i*9+drift*29, yy=y-4+i*5+drift*17;
          oval(c,xx,yy,3.5,1.7,i%2?'#f4dfbc':'#f6ded3',null,1,-.6+drift);
        }
        curve(c,x+8,y+10,[[x+24,y-2,x+36,y+23,x+60,y+10]],null,'#f7efd0',1.25);
      } else if (id==='amp') {
        c.font='bold 21px Georgia'; c.fillStyle='#f4dd9a';
        c.fillText('♪',x-18+drift*6,y-26-drift*28);
        c.fillText('♪',x+5+drift*10,y-15-drift*38);
      } else {
        for (let i=0;i<4;i++) {
          const a=-2.85+i*.71, r=11+drift*19;
          star(c,x+Math.cos(a)*r,y+Math.sin(a)*r,2.9+i%2*1.4,'#ffe8af');
        }
      }
      c.restore();
    }
    const feed=visual.pondFeed;
    if (!feed || reduced || t-feed.at>.59) return;
    c.save();
    for (let i=0;i<5;i++) {
      const p=(t-feed.at-i*.042)/.41;
      if (p<0 || p>1) continue;
      const x=feed.fromX+(feed.x+(i-2)*4-feed.fromX)*p;
      const y=feed.fromY+(feed.y-feed.fromY)*p-37*4*p*(1-p);
      oval(c,x,y,1.9,1.5,'#e4c28f','#ae8c69',.65);
    }
    c.restore();
  }

  function scenePlants(c,camera,after,before) {
    const plant=landscape.ferns;
    if (!plant.naturalWidth) return;
    for (const {x,y,w,flip} of foregroundPlants) {
      if (y<=after || y>before || x+w*.54<camera.x || x-w*.54>camera.x+W/camera.zoom || y<camera.y || y-w*.55>camera.y+H/camera.zoom) continue;
      const height=w*plant.naturalHeight/plant.naturalWidth;
      softShadow(c,x+9,y-2,w*.43,height*.16,.34,.05);
      c.save(); c.translate(x,y);
      if (flip) c.scale(-1,1);
      c.drawImage(plant,-w/2,-height,w,height);
      c.restore();
    }
  }

  function makePaper() {
    directionSignLayers=GardenData.directionSigns.map(paintDirectionSign);
    const paper = document.createElement('canvas'); paper.width=W; paper.height=H;
    const c=paper.getContext('2d');
    for(let i=0;i<34800;i++) {
      const x=noise(i*7+81)*W, y=noise(i*4+228)*H;
      c.fillStyle = ['#4c4a2e13','#fff7d72c','#565a3b0f'][i%3];
      c.fillRect(x,y,1+noise(i)*1.3, .7+noise(i+12));
    }
    return paper;
  }

  function draw(c,paper,s,t,visual,hover,effects,reduced,walker) {
    c.lineJoin='round'; c.lineCap='round';
    const colors = visual.colors;
    const camera=visual.camera, painted=landscapeReady();
    const right=camera.x+W/camera.zoom, bottom=camera.y+H/camera.zoom;
    visual.badgeColors=badgeColors(visual.dusk,visual.night);
    const homeVisible=camera.x<1350 && right>80 && camera.y<785 && bottom>230;
    const districts=Object.entries(GardenData.outings).filter(([_id,{resident:[x,y]}])=>
      x>camera.x-565 && x<right+380 && y>camera.y-180 && y<bottom+315);
    const signs=directionSignLayers.filter(({point:[x,y]})=>
      x>camera.x-64 && x<right+64 && y>camera.y-16 && y<bottom+83);
    c.save();
    c.scale(camera.zoom,camera.zoom);
    c.translate(-camera.x,-camera.y);
    paintedGround(c,t,visual,reduced);
    if (homeVisible && painted) {
      if(s.equipped.includes('tree')) tree(c,794,281,1.08,true,5);
    } else if (homeVisible) {
    hills(c,colors);
    const skyBody = visual.night;
    glow(c,1038,82,105,colors.light,.49);
    oval(c,1038,82,27,26,colors.light);
    if(skyBody>.02) { c.save(); c.globalAlpha=skyBody; oval(c,1048,72,24,22,mix(colors.sky,colors.glow,.30)); c.restore(); }
    c.save(); c.globalAlpha=1-visual.night*.79;
    const slide=reduced?0:Math.sin(t*.1)*22;
    cloud(c,203+slide,127,1.19,'#fcf5dacf'); cloud(c,505+slide*.7,85,.72,'#fff6dfaa');
    cloud(c,722+slide,145,1,'#fff4d5aa'); cloud(c,1166+slide*.55,124,.72,'#fff3d5b8'); c.restore();
    tree(c,-12,335,1.85,false,32); tree(c,115,305,1.02,false,62);
    tree(c,1214,332,1.38,false,46); tree(c,1279,323,1.49,false,1);
    tree(c,794,281,s.equipped.includes('tree') ? 1.14 : .72,s.equipped.includes('tree'),5);
    gravel(c); gardenTexture(c,t,colors,reduced);
    }
    if (homeVisible) {
    const chimeAge=t-visual.yardEffects.chime;
    const rattle=chimeAge>=0 && chimeAge<1.8 ? 1-chimeAge/1.8 : 0;
    const sway=reduced?0:Math.sin(t*1.5)*2.7+(rattle?Math.sin(chimeAge*22)*6*rattle:0);
    const ampAge=t-visual.yardEffects.amp;
    const ampGlow=ampAge>=0 && ampAge<.95 ? (1-ampAge/.95)*(reduced?1:.63+.37*Math.cos(ampAge*19)) : 0;
    const feeding=visual.pondFeed && t-visual.pondFeed.at<6.4 ? visual.pondFeed : null;
    pond(c,t,visual.night,reduced,feeding); fieldSign(c,visual.night);
    paintedCabin(c,visual.night,s.equipped,sway); deck(c,s.equipped,ampGlow);
    if(s.equipped.includes('drum-rack')) drumPlanter(c,...yardFeatures.drum.point);
    if(s.equipped.includes(GardenData.midnightEncore.decor)) {
      const sway=reduced?0:Math.sin(t*1.3)*2;
      path(c,[[1038,326],[1038,342]],null,'#9d7961',1.6,false);
      rect(c,1019,341,39,5,2,'#bc946b','#694f4e',1);
      for (let i=0;i<3;i++) {
        const x=1026+i*12, y=361+(i===1?9:0);
        path(c,[[x,346],[x+sway,y-3]],null,'#dcc293',1.25,false);
        curve(c,x+sway-5,y,[[x+sway-5,y-5,x+sway+5,y-5,x+sway+5,y],
          [x+sway+5,y+3,x+sway+2,y+7,x+sway,y+8],[x+sway-2,y+7,x+sway-5,y+3,x+sway-5,y]],
          ['#ebc884','#bfadc7','#a2c7c3'][i],'#70627a',1);
      }
      glow(c,1038,366,36,'#ffda92',visual.night*.26);
    }
    farm(c,s,t,hover,effects,reduced,visual);
    workbench(c,1159,410);
    if(s.equipped.includes('tea')) table(c,...yardFeatures.tea.point);
    if (!walker.inBox && !walker.motion.boxDepth) box(c,1035,400,boxVisible(s));
    lantern(c,416,426,visual.night>.4,t,.89); lantern(c,865,570,visual.night>.4,t,1.08);
    if(s.equipped.includes('lights')) {
      const lit=s.yardLights==='on' || s.yardLights==='auto' && visual.night>.3;
      lantern(c,...yardFeatures.lights[0],lit,reduced?0:t,1.02);
      lantern(c,...yardFeatures.lights[1],lit,reduced?0:t,1.07);
      curve(c,499,242,[[595,291,752,296,848,253]],null,'#927859',1.7);
      for(let i=1;i<12;i++) {
        const x=499+i*29.1, y=243+i*.9+31*Math.sin(i*Math.PI/12);
        if(lit) glow(c,x,y,31,'#ffda80',.4);
        oval(c,x,y,4.1,5.1,lit?'#ffe2a1':'#d9ba84','#a78d68',1);
      }
    }
    }
    if (!reduced) drawStepDust(c,t,visual.stepDust);
    if (homeVisible && ensembleOnStage(visual)) {
      for (const sign of signs) drawDirectionSign(c,sign,visual);
      for (const [id,place] of districts) drawResident(c,t,s,visual,reduced,id,place);
      if (painted) scenePlants(c,camera,-Infinity,walker.position.y);
      gardenEnsemble(c,walker,s,t,visual,reduced);
      if (painted) scenePlants(c,camera,walker.position.y,Infinity);
    } else {
      const visitor=homeVisible?visual.visitor:null;
      const drawVisitor=()=>{
        const [x,y,moving,motion,direction,stride]=visitor;
        const id=s.visitor.id;
        const walking=moving && visual.heldVisitor!==s.visitor;
        const together=visual.friendActivity?.visit===s.visitor;
        const gesture=visual.gesture?.visit===s.visitor ? t-visual.gesture.at : -1;
        character(c,x,y,playerSize(y),t,{
          id,walking,motion,direction,stride,reduced,gesture,together,attention:visual.companionMotion.get(s.visitor)
        });
        const label=visitorLabel(s,visual,visitor);
        if (label) badge(c,x,visitorBadgeY(y,id),label,visual.badgeColors);
      };
      const drawPlayer=()=>player(c,walker,s,t,visual,reduced);
      const feet=walker.position.y;
      const cast=visitor?[{y:feet,draw:drawPlayer},{y:visitor[1],draw:drawVisitor}]:[{y:feet,draw:drawPlayer}];
      if (homeVisible && visual.jimihen) {
        const dog=visual.jimihen;
        cast.push({y:dog.y,draw:()=>drawJimihen(c,dog,t,reduced)});
      }
      for (const sign of signs) cast.push({y:sign.point[1],draw:()=>drawDirectionSign(c,sign,visual)});
      for (const [id,place] of districts) {
        const [x,y]=place.resident;
        if (visual.night>.01 && x>camera.x-200 && x<right+200) glow(c,x+28,y-116,130,'#ffd18b',visual.night*.22);
        cast.push({y,draw:()=>drawResident(c,t,s,visual,reduced,id,place)});
      }
      cast.sort((a,b)=>a.y-b.y);
      let depth=-Infinity;
      for (const actor of cast) {
        if (painted) scenePlants(c,camera,depth,actor.y);
        actor.draw();
        depth=actor.y;
      }
      if (painted) scenePlants(c,camera,depth,Infinity);
    }
    if(homeVisible && s.iou) {
      const [x,y]=plotCenter(s.iou.index,s.size);
      c.save(); c.translate(x,y); c.rotate(.17);
      rect(c,-13,-10,26,18,2,'#f7e8cd','#928169',1.45);
      for(let i=0;i<3;i++) path(c,[[-9,-5+i*5],[5+i,-5+i*5]],null,'#a7947a',1.1,false);
      c.restore(); star(c,x+15,y-11,4,'#f8e3a1');
    }
    if(s.event==='soil') {
      glow(c,893,362,39,'#9b79bb',.42);
      path(c,[[873,345],[913,344],[924,370],[881,371]],'#5e4e75','#82738b',1.5);
      curve(c,880,350,[[896,354,905,351,916,353]],null,'#a790b4',1.3);
    } else if(s.event==='listener') {
      c.save(); c.globalAlpha=.66;
      oval(c,1187,416,15,5,'#393e566d');
      curve(c,1171,413,[[1169,399,1172,381,1181,375],[1197,371,1209,390,1202,412],[1194,418,1182,418,1171,413]],'#56617a');
      oval(c,1186,368,12,15,'#697488'); c.restore();
    }
    if(homeVisible && s.lightUntil>s.time) glow(c,689,476,199,'#ffdb82',.17);
    if (homeVisible) yardEffects(c,visual,s,t,reduced);
    if (visual.gardenDaylight) butterflies(c,s,t,camera,reduced);
    if (homeVisible) gardenDrift(c,t,visual.dust,s.equipped.includes('tree') && s.weather!=='rain',reduced);
    for (const [id,place] of districts) {
      c.save(); c.translate(place.destination[0]-640,place.destination[1]-630);
      gardenDrift(c,t,visual.dust,id==='flowers' && s.weather!=='rain',reduced);
      c.restore();
    }
    c.restore();
    if(!painted) c.drawImage(paper,0,0);
    weather(c,t,visual.rain,reduced);
    const encore=s.map==='yard'?visual.encore:null;
    const warmth=encore ? easeMotion(encore.elapsed/3.3) * easeMotion((GardenData.midnightEncore.duration-encore.elapsed)/2) : 0;
    const cold=s.map==='yard'?visual.cold:0;
    const fog=encore ? Math.max(visual.fog,.30*easeMotion(encore.elapsed/.75))*(1-warmth) : visual.fog;
    atmos(c,t,visual.night,fog,cold*(1-warmth),reduced,painted);
    if (encore) drawEncoreGlow(c,encore.elapsed,warmth,reduced);
    if (visual.anomaly) {
      c.save(); c.scale(camera.zoom,camera.zoom); c.translate(-camera.x,-camera.y);
      drawAnomaly(c,s.map,visual.anomaly.point,t,reduced,visual.anomalyOpacity);
      c.restore();
    }
  }
  function yardHit(c,s,visual,x,y) {
    const equipped=id=>s.equipped.includes(id);
    const near=([px,py],rx,ry)=>((x-px)/rx)**2+((y-py)/ry)**2<=1;
    if (equipped('tea') && near([yardFeatures.tea.point[0],482],59,27)) return 'tea';
    if (equipped('amp') && near(yardFeatures.amp.point,33,28)) return 'amp';
    if (equipped('drum-rack') && near([yardFeatures.drum.point[0],479],39,36)) return 'drum-rack';
    if (equipped('lights') && yardFeatures.lights.some(([px,py])=>Math.abs(x-px)<16 && y>py-66 && y<py+9)) return 'lights';
    if (equipped('chime')) {
      const {bell,pot,fallback,fallbackPot}=yardFeatures.chime;
      if (landscape.cottage.naturalWidth ? near(bell,19,23) || near(pot,16,16) :
          near(fallback,20,23) || near(fallbackPot,17,19)) return 'chime';
    }
    const dog=visual.jimihen;
    if (dog?.settled && near([dog.x-3,dog.y-15],48,29)) return 'jimihen';
    if (x>=890 && x<=1118 && y>=503 && y<=599 && c.isPointInPath(pondWater,x,y)) return 'pond';
    return null;
  }

  return { W,H,theme,mix,cropArt,makePaper,draw,plotAt,plotCenter,visitorAt,visitorPosition,worldHit,yardHit,playerSize,sprite,character,outfitNames,companionAtlas,landscapeReady,updateActors,badgeBounds,ensemblePlayerPosition };
})();

(() => {
  'use strict';
  const D = GardenData;
  const $ = id => document.getElementById(id);
  const icons = {
    home: '<path d="m3 10 9-7 9 7M5 9v11h14V9m-9 11v-7h4v7"/>',
    sprout: '<path d="M12 22v-9M12 15C5 16 2 12 3 7c5-1 9 2 9 8Zm0-2c0-6 3-9 9-10 1 6-3 10-9 10Z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7c1-2 4 0 3 2 3 0 3 3 1 4 2 2-1 4-3 3-1 3-4 2-4 0-3 0-4-3-1-4-2-2 0-5 2-3z"/><circle cx="12" cy="12" r="1"/>',
    book: '<path d="M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M5 8c2 0 3 1 4 1m-4 3c2 0 3 1 4 1m6-4c1-1 3-1 4-1m-4 5c1-1 3-1 4-1"/>',
    moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/><path d="M17 3v4m-2-2h4M21 7v3m-1.5-1.5h3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m-14 0 1.5-1.5m11-11L19 5"/>',
    sunset: '<path d="M3 17h18M5 21h14M7 17a5 5 0 0 1 10 0M12 3v4M5 8l2 2m12-2-2 2"/>',
    breeze: '<path d="M2 8h12a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M2 16h12a3 3 0 1 1-3 3"/>',
    rain: '<path d="M5 15a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 0 1 2.5 9H5Zm3 2-1 3m5-3-1 4m5-4-1 3"/>',
    fog: '<path d="M4 12a3 3 0 0 1 2-5 6 6 0 0 1 11-1 4 4 0 0 1 3 6M2 15h20M5 19h14"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
    settings: '<path d="m10 2-.7 2.3-2.1 1L5 4.4 3 7l1.5 2-.2 2.4L2 13v3l2.6.4 1.4 1.8-.2 2.5 3 1 1.7-1.8h2.8l1.6 1.8 3-1 .1-2.5 1.4-1.8L22 16v-3l-2.1-1.6-.2-2.3L21 7l-2-2.6-2 .8-2.3-1L14 2z"/><circle cx="12" cy="12" r="3"/>',
    music: '<path d="M9 18V5l12-2v13M9 18c0 4-7 5-7 1 0-3 7-4 7-1Zm12-2c0 4-7 5-7 1 0-3 7-4 7-1ZM9 8l12-2"/>',
    guitar: '<path d="m14 11 5-6m-3 8 5-6c2-2 0-5-2-4l-3 2m-3 4c-1-2-4-4-6-1-1 2 1 3-2 4-5 2-3 8 0 9 4 2 8 0 9-4 0-2 3-1 3-4 0-2-2-2-3-2Z"/><circle cx="9" cy="15" r="2"/>',
    kettle: '<path d="M7 10h11l1 8c0 2-2 3-4 3H8c-3 0-5-2-4-4l3-7Zm11 1h2a2 2 0 0 1 0 4h-1M4 17l-2-6 4 2m1-5h11m-8-3c-1-1-1-2 0-3m4 3c-1-1-1-2 0-3"/>',
    lamp: '<path d="M12 22v-6M7 22h10M5 8l7-6 7 6zm2 1 1 7h8l1-7m-5 0v7"/>',
    pointer: '<path d="m4 3 15 11-7 1-3 6zM14 15l4 5M14 3v3m5 0-2 2m4 2h-3"/>',
    bag: '<path d="m8 7-2-4h12l-2 4M8 7h8l5 10c1 2-1 4-3 4H6c-2 0-4-2-3-4L8 7Zm2 5 2 2 2-2m-2 2v4"/>',
    water: '<path d="M12 2c-2 4-7 8-7 13a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/><path d="M8 15c0 2 1 3 3 4"/>',
    wheat: '<path d="M5 21 18 6m-8 9c-4 1-5-2-5-5 3 0 5 1 5 5Zm4-4c-4 0-5-3-4-6 3 1 4 3 4 6Zm-4 4c2-3 5-3 8-2-2 3-5 4-8 2Zm4-4c2-3 5-3 8-3-1 3-4 5-8 3Zm4-5c-1-3 0-5 3-6 1 3 0 5-3 6Z"/>',
    basket: '<path d="m3 11 2 9h14l2-9H3Zm4 0 5-8 5 8m-7 3v3m4-3v3M2 11h20"/>',
    shield: '<path d="m12 2 8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM8 12l3 3 5-6"/>',
    flower: '<path d="M12 8c-3-5-8-2-6 2-5 1-4 6 1 6-1 5 5 6 6 2 4 3 8-1 5-4 5-2 2-7-2-6 1-4-4-5-4 0Z"/><circle cx="12" cy="13" r="2.5"/>',
    box: '<path d="m3 8 9-4 9 4v9l-9 5-9-5zm0 0 9 5 9-5m-9 5v9m-4-16 9 5"/>',
    fence: '<path d="M3 21V6l2-3 2 3v15m3 0V6l2-3 2 3v15m3 0V6l2-3 2 3v15M1 10h22M1 16h22"/>',
    tree: '<path d="M12 22v-6M8 18c-4 1-7-3-5-6-1-4 2-6 5-6 0-3 5-5 8-1 4 0 6 3 5 7 2 3-1 7-5 6M8 12l4 4 5-4"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chat: '<path d="M21 11a8 8 0 0 1-8 8H5l1-4a7 7 0 0 1-2-4 8 8 0 0 1 8-8 8 8 0 0 1 9 8zM8 11h.01m4 0h.01m4 0h.01"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>'
  };
  const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
  const icon = (name, cls='') => `<span class="${cls}" data-icon="${name}" aria-hidden="true">${svg(name)}</span>`;
  const updateIcon = (el,name) => { if (el.dataset.icon !== name || !el.firstElementChild) { el.dataset.icon = name; el.innerHTML = svg(name); } };
  const setText = (el,value) => { if (el.textContent !== String(value)) el.textContent = value; };
  const format = n => n.toLocaleString('zh-CN');
  const button = (label, action, id = '', opts = {}) => `<button class="button ${opts.className || ''}" type="button" data-do="${action}" data-id="${id}"${opts.disabled ? ' disabled' : ''}${opts.pressed !== undefined ? ` aria-pressed="${opts.pressed}"` : ''}>${label}</button>`;
  const cropIcon = id => `<canvas class="crop-icon" data-crop-icon="${id}" width="80" height="80" aria-hidden="true"></canvas>`;
  const friendPortraitSize = {width:112,height:132};
  const outfitPortraitSize = {width:180,height:208};
  const friendIcon = id => `<canvas class="friend-icon" data-friend-icon="${id}" width="${friendPortraitSize.width}" height="${friendPortraitSize.height}" aria-hidden="true"></canvas>`;
  const escapeText = value => value.replace(/[&<>]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
  const noteDate = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'short',day:'numeric'});
  const canvas = $('field');
  const ctx = canvas.getContext('2d', { alpha: false });
  const mealReceipt=document.createElement('div');
  mealReceipt.className='meal-receipt';
  mealReceipt.hidden=true;
  $('scene').append(mealReceipt);
  const paper = GardenArt.makePaper();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = $('dialog');
  const nativeDialog = typeof dialog.showModal==='function' && typeof dialog.close==='function';
  let dialogBackdrop, dialogOpener;
  if (!nativeDialog) {
    dialogBackdrop=document.createElement('div');
    dialogBackdrop.style.cssText='display:none;position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;place-items:center;background:#25332967';
    dialog.style.cssText='display:block;position:relative;margin:0;width:calc(100% - 26px);max-width:700px;max-height:80vh;max-height:min(80vh, 790px)';
    dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-modal','true');
    dialog.tabIndex=-1;
    dialog.before(dialogBackdrop);
    dialogBackdrop.append(dialog);
  }
  const garden = $('garden');
  const journal = $('garden-journal');
  const journalToggle = $('outing-journal');
  const journalClose = $('journal-close');
  const journalBookmarks = $('toolbar').querySelectorAll('[aria-controls="garden-journal"]');
  const panelBody = $('panel-body');
  let journalOpener = null;
  const feedback = $('feedback');
  const harvestReceipt = $('harvest-receipt');
  const controlsHint = $('controls-hint');
  const defaultHint = '点击地面散步，点击田格种植、浇水或采收。';
  // Outings can supply their own camera anchor while keeping destination for walking.
  const mapAreas={
    ...GardenWorld.destinations,
    ...Object.fromEntries(Object.entries(D.outings).map(([id,place])=>[id,{
      name:place.name, label:place.shortName, icon:place.icon, point:place.destination,
      view:place.view ?? [place.destination[0],place.destination[1]-135]
    }]))
  };
  const mapBar=document.createElement('div');
  mapBar.className='landscape-map';
  mapBar.innerHTML=`
    <nav class="landscape-nav" aria-label="全景区域" aria-describedby="map-help"></nav>
    <div class="landscape-overview">
      <span class="map-help" id="map-help">单击查看 · 双击前往<span class="sr-only">。也可按 Shift+Enter 前往，按 Esc 回到波奇。</span></span>
      <button type="button" class="map-strip" title="回到波奇">
        <span class="map-track" aria-hidden="true">
          <span class="map-viewport"></span>
          ${Object.entries(D.outings).map(([id,place])=>`<span class="map-dot map-friend" data-resident="${id}" data-friend="${place.friend}"></span>`).join('')}
          ${D.ensemble.players.map(({id})=>`<span class="map-dot map-friend" data-player="${id}" data-friend="${id}" hidden></span>`).join('')}
          <span class="map-dot map-friend map-guest" hidden></span>
          <span class="map-dot map-bocchi"></span>
          <span class="map-ripe" hidden>${svg('wheat')}</span>
        </span>
      </button>
    </div>`;
  $('scene').after(mapBar);
  const areaNav=mapBar.querySelector('.landscape-nav');
  const mapStrip=mapBar.querySelector('.map-strip'), mapTrack=mapStrip.firstElementChild;
  const mapViewport=mapTrack.querySelector('.map-viewport'), mapBocchi=mapTrack.querySelector('.map-bocchi');
  const mapGuest=mapTrack.querySelector('.map-guest'), mapRipe=mapTrack.querySelector('.map-ripe');
  const residentDots=mapTrack.querySelectorAll('[data-resident]'), ensembleDots=mapTrack.querySelectorAll('[data-player]');
  const waterFieldButton = $('water-field'), harvestFieldButton = $('harvest-field');
  const journalBanner = $('journal-banner'), journalQueue = [];
  const whispers = [
    '……有人在栅栏外看这边吗？',
    '刚才那一下是不是弹错弦了……',
    '要不，再小声一点弹吧。'
  ];
  const simulation = new GardenSimulation(handleChange);
  const walker = new GardenWalker(simulation);
  const camera=GardenWorld.camera(walker.position.x,walker.position.y);
  let journey=null, locationKey='';
  let mapPreview=null, lastTouchTap=null, lastTouchWalk=null, navPointerType='';
  let rhythm=null;
  let shelfCycle=null, outingNotice='';
  const postcardKey='bocchi-tranquil-garden-postcards-v1', postcardLimit=12;
  let postcards=loadPostcards();
  const counts = bag => Object.values(bag).reduce((sum, amount) => sum + amount, 0);
  let currentPanel = 'seeds', modal = '', filter = 'all', collectionTab = 'crops', visitorText = null;
  let visitorResponse = '', visitorApproach = null;
  let journalTarget = '', journalEndsAt = 0, whisperDue = 0, whisperUntil = 0, lastWhisper = '';
  let hover = -1, keyboardPlot = 0, keyboardMode = false, pointer = null, fieldEffects = [];
  let badgePointer=null;
  let lastFrame = performance.now(), lastDraw = -Infinity, lastSave = lastFrame, hiddenAt = null;
  let visualTime = 0, lastVisitorControl = '';
  let nextMealTimer = 0, soundState = '', soundLabel = '';
  let nextNatureMix = 0, nextJimihen = simulation.between(26,42);
  let pendingImport = null, restoringSave = false;
  const visual = {
    camera, colors:{ ...GardenArt.theme[simulation.keyPeriod()] }, night:Number(simulation.keyPeriod()==='night'),
    dusk:Number(simulation.keyPeriod()==='dusk'), rain:Number(simulation.state.weather==='rain'),
    fog:Number(simulation.state.weather==='fog'), cold:coldStrength(), dust:Number(hasSunDust()), anomalyOpacity:0,
    time:0, ensembleExit:-Infinity, stepDust:[], companionMotion:new Map(), landmarkBadges:new Map(), yardEffects:{}
  };
  for (const place of Object.values(D.outings)) {
    const points=[{mark:place.mark,point:place.landmark,label:place.label}];
    if (place.feature) points.push(place.feature);
    for (const {mark,point,label} of points) {
      const bounds=GardenArt.badgeBounds(ctx,...mark,label);
      const control=document.createElement('button');
      control.type='button'; control.className='scene-label-focus'; control.hidden=true;
      control.setAttribute('aria-label',label);
      control.addEventListener('click',event=>{
        if (dialog.hasAttribute('open')) return;
        if (event.isTrusted) GardenAudio.wake();
        canvasAction(mark[0],mark[1]-13,-1,event.shiftKey);
      });
      canvas.parentNode.append(control);
      visual.landmarkBadges.set(mark,{bounds,point,control,opacity:.78,position:''});
    }
  }

  function coldStrength() {
    return simulation.isCold() ? (simulation.hasMidnightChime() ? .22 : 1) : 0;
  }

  function hasSunDust() {
    return simulation.state.weather==='clear' && ['morning','afternoon'].includes(simulation.keyPeriod());
  }

  function initials() {
    document.querySelectorAll('[data-icon]').forEach(el => updateIcon(el,el.dataset.icon));
    restoreHint();
    for (const dot of residentDots) placeMapDot(dot,...D.outings[dot.dataset.resident].resident);
    placeMapDot(mapRipe,...GardenWorld.farm);
    renderWaypoints();
    renderOverview();
    GardenArt.companionAtlas.addEventListener('load',()=>{
      document.querySelectorAll('canvas[data-friend-icon]').forEach(stamp=>drawFriendPortrait(stamp));
    });
    syncEnsemble();
    syncNature();
    GardenAudio.setMuted(simulation.state.muted);
    renderAll();
    simulation.save();
    setText($('save-status'),simulation.storageAvailable?'本地自动存档':'浏览器未开放本地存档');
    requestAnimationFrame(frame);
  }

  function message(text,error = false,harvest = false) {
    setText(feedback,text);
    feedback.classList.toggle('notice',error);
    feedback.classList.toggle('harvest-message',harvest);
    if (harvest) setText(harvestReceipt,text);
    harvestReceipt.hidden=!harvest;
    if(error) renderPanel();
  }

  function hideJournalBanner() {
    journalBanner.hidden=true;
    delete journalBanner.dataset.id;
    setText($('journal-announcement'),'');
  }

  function pauseJournalBanner() {
    if (journalBanner.hidden) return;
    journalQueue.unshift(journalBanner.dataset.id);
    hideJournalBanner();
  }

  function updateJournalBanner(now) {
    if (dialog.hasAttribute('open')) {
      pauseJournalBanner();
      return;
    }
    if (!journalBanner.hidden) {
      if (now>=journalEndsAt) hideJournalBanner();
      return;
    }
    if (!journalQueue.length) return;
    const next=journalQueue.shift();
    const entry=D.journal.find(([id])=>id===next);
    if (!entry) return;
    const [id,title]=entry;
    const text=`新手账解锁：《${title}》`;
    setText($('journal-banner-title'),text);
    journalBanner.dataset.id=id;
    journalBanner.hidden=false;
    journalEndsAt=now+3500;
    setText($('journal-announcement'),text);
  }

  function readJournal(id) {
    if (!simulation.state.journal.includes(id)) return;
    hideJournalBanner();
    collectionTab='journal';
    journalTarget=id;
    showModal('collection');
    const card=$(`journal-${id}`);
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:'nearest'});
  }

  function restoreHint() {
    whisperUntil=0;
    setText(controlsHint,simulation.outing?'点地面散步，点伙伴或路标互动。':defaultHint);
    controlsHint.classList.remove('is-whisper');
  }

  function updateWhisper(now) {
    if (simulation.outing || visual.friendActivity) return;
    const {track,mood}=simulation.state;
    const active=mood>=65 && simulation.isCold() && track!=='folk' && track!=='rock' && !dialog.hasAttribute('open');
    if (!active) {
      whisperDue=0;
      if (whisperUntil) restoreHint();
      return;
    }
    if (!whisperDue) whisperDue=now+12000+Math.random()*6000;
    if (now>=whisperDue) {
      const choices=whispers.filter(line=>line!==lastWhisper);
      lastWhisper=choices[Math.floor(Math.random()*choices.length)];
      setText(controlsHint,lastWhisper);
      controlsHint.classList.add('is-whisper');
      whisperUntil=now+1800;
      whisperDue=now+12000+Math.random()*6000;
    } else if (whisperUntil && now>=whisperUntil) restoreHint();
  }

  function handleChange(change) {
    if(change.unlockedJournals?.length) journalQueue.push(...change.unlockedJournals);
    if(change.message) message(change.message,change.error,change.flash?.type==='harvest');
    if(change.message && ['outing-practice','outing-talk','outing-records','outing-photo'].includes(modal)) outingNotice=change.message;
    if(change.cue) GardenAudio.play(change.cue);
    if(change.flash?.type === 'dialogue') {
      visitorText=change.flash;
      visitorResponse='';
      playFriendGesture(visitorText.character);
      showModal('visitor');
    } else if(change.flash?.type === 'meal') {
      const { recipe, indices }=change.flash;
      const food=D.recipeById[recipe];
      leaveBox();
      visual.meal=recipe;
      walker.act('meal',mealActionTime);
      setText(mealReceipt,`${food.meal.verb}了一份${food.name}`);
      mealReceipt.hidden=false;
      visual.mealReceiptUntil=visualTime+2.8;
      if (indices.length) fieldEffects.push({ type:'water', indices, at:visualTime, size:simulation.state.size });
    } else if(change.flash) fieldEffects.push({ ...change.flash, at: visualTime, size: simulation.state.size });
    syncEnsemble();
    syncNature();
    renderAll();
  }

  function syncEnsemble() {
    const now=simulation.now();
    const active=simulation.isEnsembleActive(now);
    const changed=active!==visual.ensemble;
    if (!active && visual.ensemble) visual.ensembleExit=reducedMotion.matches?-Infinity:visualTime;
    visual.ensemble=active;
    if (active) {
      visual.cold=0;
      visual.ensembleAge=(now-simulation.state.ensemble.startedAt)/1000;
    }
    walker.syncEnsemble(active);
    GardenAudio.setVinylTexture(simulation.state.vinylTexture);
    GardenAudio.setTrack(simulation.practiceRun?.track || simulation.soundtrackId(active));
    if (changed && currentPanel==='craft') renderPanel();
  }

  function syncNature() {
    const {natureAudio,weather}=simulation.state;
    const {x,y}=walker.position;
    const [listenerX,listenerY]=mapPreview ? [camera.x+GardenArt.W/(2*camera.zoom),camera.y+GardenArt.H/(2*camera.zoom)] : [x,y];
    GardenAudio.setNature(natureAudio,weather,simulation.keyPeriod()==='night',nearbyWater(listenerX,listenerY));
  }

  function ensembleTimers() {
    const e=simulation.state.ensemble, now=simulation.now();
    return { playing:Math.max(0,Math.ceil((e.endsAt-now)/1000)), cooldown:Math.max(0,Math.ceil((e.readyAt-now)/1000)) };
  }

  function ensembleStatus({ playing, cooldown }) {
    if (playing) return `${D.ensemble.encore} · 剩余 ${playing} 秒`;
    if (cooldown) return `下次邀请还需 ${cooldown} 秒`;
    const { duration, growthBoost, mutationRate }=D.ensemble;
    return `${duration} 秒 · 生长 +${Math.round(growthBoost*100)}% · 变异率 ${Math.round(mutationRate*100)}%`;
  }

  function updateOutingTimers() {
    const left=Math.ceil(simulation.teaRestRemaining());
    const teaTimer=$('tea-rest-timer');
    if (teaTimer) setText(teaTimer,left?`下次喝茶还需 ${left} 秒`:'喝一杯花茶，妄想值降低 35%。');
    const teaButton=panelBody.querySelector('[data-do="outing-walk"][data-id="feature"]');
    if (teaButton && simulation.state.map==='flowers') teaButton.disabled=left>0;
    const run=simulation.practiceRun;
    const practiceTimer=$('practice-order-timer');
    if (run && practiceTimer) setText(practiceTimer,`正在弹奏${D.tracks[run.track].label} · 还需 ${Math.ceil(run.remaining)} 秒`);
    if (modal==='outing-records') {
      const {cycle,remaining}=simulation.shelf();
      if (cycle!==shelfCycle) renderModal();
      const minutes=Math.floor(remaining/60), seconds=String(remaining%60).padStart(2,'0');
      const shelfTimer=$('seed-shelf-timer');
      if (shelfTimer) setText(shelfTimer,`距离换货 ${minutes}:${seconds}`);
    }
  }

  function renderStatus() {
    const s=simulation.state;
    setText($('coins'),format(s.coins));
    setText($('discovered'),`${s.discovered.length} / ${D.variants.length}`);
    const mood=Math.floor(s.mood);
    setText($('mood-number'),`${mood}%`);
    if($('mood').value!==mood) $('mood').value=mood;
    const timers=ensembleTimers();
    renderSoundControl(timers.playing);
    const invite=$('invite-ensemble');
    if (invite) {
      const unavailable=Boolean(timers.playing || timers.cooldown);
      if (invite.disabled!==unavailable) invite.disabled=unavailable;
      setText($('ensemble-status'),ensembleStatus(timers));
    }
    setText($('field-size'),simulation.outing?.name || `${s.size} × ${s.size} 农田`);
    const period=D.periods.find(item=>item.id===simulation.keyPeriod());
    const weather=D.weathers.find(item=>item.id===s.weather);
    setText($('period'),period.name); updateIcon($('time-icon'),period.icon);
    setText($('weather'),weather.name); updateIcon($('weather-icon'),weather.icon);
    if (garden.dataset.period!==period.id) {
      garden.dataset.period=period.id;
      document.body.dataset.period=period.id;
    }
    const cold=!simulation.outing && coldStrength()>.22;
    if (garden.classList.contains('is-cold')!==cold) {
      garden.classList.toggle('is-cold',cold);
      document.body.classList.toggle('is-cold',cold);
    }
    setText($('save-status'),simulation.storageAvailable?'本地自动存档':'浏览器未开放本地存档');
  }

  function renderSoundControl(encore) {
    const state=GardenAudio.status();
    const showAction={ready:'开启音乐',starting:'正在开启音乐',retry:'重试播放音乐',muted:'开启音乐',unsupported:'音乐不可用'}[state];
    const action=showAction || (state==='playing'?'静音':'开启音乐');
    const cue=simulation.practiceRun?.track || simulation.soundtrackId(encore>0);
    const title=encore?D.ensemble.title:D.soundtracks[cue]?.title || D.tracks[cue].name;
    const label=encore?`${D.ensemble.encore} · ${encore} 秒`:showAction || title;
    const scene=$('scene-sound');
    setText($('playing'),label);
    scene.classList.toggle('is-ensemble',encore>0);
    const picker=$('soundtrack-select');
    if (picker) {
      if (picker.value!==simulation.state.soundtrack) picker.value=simulation.state.soundtrack;
      setText($('soundtrack-now'),`${state==='playing'?'正在播放':'当前曲目'} · 《${title}》`);
    }
    const accessible=`${action} · ${title}`;
    if (soundState===state && soundLabel===accessible) return;
    soundState=state; soundLabel=accessible;
    const header=$('sound');
    for (const button of [header,scene]) {
      button.title=accessible;
      button.setAttribute('aria-label',accessible);
      button.dataset.audioState=state;
      button.disabled=state==='unsupported';
    }
    const silent=state==='muted'||state==='unsupported';
    updateIcon(header,silent?'mute':'volume');
    updateIcon(scene.querySelector('.playing-icon'),silent?'mute':'music');
  }

  function toggleSound() {
    const mute=GardenAudio.status()==='playing';
    if (simulation.state.muted!==mute) {
      simulation.state.muted=mute;
      GardenAudio.setMuted(mute);
      simulation.change();
    }
    if (!mute) GardenAudio.wake(true);
    renderSoundControl(ensembleTimers().playing);
  }

  function activeMeals() {
    for (const timer of panelBody.querySelectorAll('[data-meal-timer]')) {
      const remaining=simulation.mealRemaining(timer.dataset.mealTimer);
      timer.hidden=!remaining;
      if (remaining) setText(timer,`生效中 · ${remaining} 秒`);
    }
    const roast=$('roast-music-buff');
    if (roast) roast.hidden=!simulation.mealRemaining('roast') && simulation.state.rockUntil<=simulation.state.time;
    const eating=walker.pose==='meal';
    for (const button of panelBody.querySelectorAll('[data-do="craft-use"]')) {
      if (button.disabled!==eating) button.disabled=eating;
    }
  }

  function renderSceneActions() {
    const s=simulation.state;
    const away=Boolean(simulation.outing);
    const water=!away && s.plots.some(plot=>simulation.needsWater(plot)), harvest=!away && s.plots.some(plot=>plot.form);
    $('scene-workbench').hidden=away;
    const focused=document.activeElement;
    if (waterFieldButton.hidden===water) waterFieldButton.hidden=!water;
    if (harvestFieldButton.hidden===harvest) harvestFieldButton.hidden=!harvest;
    if ((focused===waterFieldButton && !water) || (focused===harvestFieldButton && !harvest)) {
      (water?waterFieldButton:harvest?harvestFieldButton:canvas).focus({preventScroll:true});
    }
    const onStage=ensembleOnStage(visual);
    const ready=!onStage && !visual.friendActivity && simulation.canTalk();
    const invite=!onStage && simulation.canInviteVisitor();
    const anomaly=simulation.activeAnomaly();
    const key=`${away}|${anomaly?.journal || ''}|${ready?s.visitor.id:''}|${invite}|${Boolean(s.iou)}|${s.equipped.includes('box')}:${s.sheltered}`;
    if(key===lastVisitorControl) return;
    lastVisitorControl=key;
    const action=(name,id,label)=>`<button class="scene-action" type="button" data-do="${id}">${icon(name)}${label}</button>`;
    $('scene-social').innerHTML = away ? (anomaly ? action('moon','investigate','调查异象') : '') :
      (s.equipped.includes('box') ? action('box','box',s.sheltered?'走出纸箱':'躲进纸箱') : '') +
      (s.iou ? action('book','iou','凉的白条') : '') +
      (ready ? action('chat','talk',`和${D.visitors[s.visitor.id].name}聊天`) : invite ? action('chat','visit-menu','约伙伴') : '');
    if(currentPanel==='craft') renderPanel();
  }

  function updateOptions() {
    const s=simulation.state;
    [['time','period',s.period,[{id:'auto',name:'自动循环'},...D.periods]],['weather','weather',s.weather,D.weathers]].forEach(([key,action,current,list]) => {
      const el=$(`${key}-options`);
      if(el.dataset.current===current) return;
      el.dataset.current=current;
      el.innerHTML=list.map(entry=>`<button type="button" data-do="${action}" data-id="${entry.id}" aria-pressed="${current===entry.id}">${entry.name}</button>`).join('');
    });
  }

  function updateInner(el,markup,keepFocus = false) {
    if(el.dataset.markup===markup) return;
    const active=document.activeElement;
    const restore = keepFocus && el.contains(active) && active.dataset.do;
    const scrollTop=el.scrollTop;
    el.innerHTML=markup;
    el.dataset.markup=markup;
    el.scrollTop=scrollTop;
    el.querySelectorAll('canvas[data-crop-icon]').forEach(stamp=>{
      const variant=D.variantById[stamp.dataset.cropIcon];
      GardenArt.cropArt(stamp.getContext('2d'),40,72,1.42,variant);
    });
    el.querySelectorAll('canvas[data-friend-icon]').forEach(stamp=>drawFriendPortrait(stamp));
    const outfit=el.querySelector('#outfit-preview');
    if (outfit) drawOutfitPortrait(outfit);
    if (restore) {
      const next = Array.from(el.querySelectorAll('button')).find(item=>!item.disabled && item.dataset.do===active.dataset.do && item.dataset.id===active.dataset.id);
      next?.focus({preventScroll:true});
    }
  }

  function scaleCanvas(surface,c,width,height,dpr) {
    const pixelWidth=Math.round(width*dpr), pixelHeight=Math.round(height*dpr);
    if (surface.width!==pixelWidth) surface.width=pixelWidth;
    if (surface.height!==pixelHeight) surface.height=pixelHeight;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.imageSmoothingEnabled=true;
    c.imageSmoothingQuality='high';
  }

  function portraitContext(stamp,{width,height}) {
    const dpr=Math.min(3,Math.max(2,window.devicePixelRatio || 2));
    const c=stamp.getContext('2d');
    scaleCanvas(stamp,c,width,height,dpr);
    c.clearRect(0,0,width,height);
    return c;
  }

  function drawFriendPortrait(stamp,animate=false) {
    const c=portraitContext(stamp,friendPortraitSize), id=stamp.dataset.friendIcon;
    const action=simulation.outing?.friend===id?visual.outingMotion:visual.gesture?.id===id?visual.gesture:null;
    const gesture=animate && action ? visualTime-action.at : -1;
    GardenArt.character(c,56,125,.67,animate?visualTime:0,{id,reduced:!animate||reducedMotion.matches,gesture});
  }

  function drawOutfitPortrait(stamp) {
    const c=portraitContext(stamp,outfitPortraitSize);
    GardenArt.sprite(c,90,196,1.24,walker.position.outfit,'idle',visualTime,reducedMotion.matches);
  }

  window.addEventListener('resize',()=>{
    document.querySelectorAll('canvas[data-friend-icon]').forEach(stamp=>drawFriendPortrait(stamp));
  });

  function playFriendGesture(id,audible=false) {
    visual.gesture={ id, at:visualTime, visit:simulation.state.visitor };
    if (audible) GardenAudio.play({ nijika:'wave', ryo:'bass', kita:'shutter' }[id]);
  }

  function showVisitorResponse(text) {
    visitorResponse=text;
    const target=$('visitor-response');
    if (target) {
      target.hidden=false;
      setText(target,text);
    }
  }

  function ensembleControl() {
    if (!simulation.state.ensemble.unlocked) {
      const { gifted, decor, decorTotal }=simulation.ensembleProgress();
      return `<div class="ensemble-control"><strong>乐队合奏解锁</strong><p>已赠礼 ${gifted}/${Object.keys(D.visitors).length} 位伙伴 或 装饰 ${decor}/${decorTotal}</p></div>`;
    }
    const timers=ensembleTimers();
    return `<div class="ensemble-control">
      <button class="button ensemble-invite" type="button" data-do="invite-ensemble" id="invite-ensemble" aria-describedby="ensemble-status"${timers.playing || timers.cooldown?' disabled':''}>${icon('guitar')}邀请结束乐队合奏</button>
      <p id="ensemble-status">${ensembleStatus(timers)}</p>
    </div>`;
  }

  function soundtrackControl() {
    const s=simulation.state;
    const available=Object.entries(D.soundtracks).filter(([id])=>
      simulation.canUseSoundtrack(id) && (!id.startsWith('trail-') || s.journal.includes('trail-records') || s.soundtrack===id));
    const options=available.map(([id,song])=>
      `<option value="${id}">${song.title} · ${song.scene}</option>`).join('');
    return `<div class="line-card soundtrack-control">
      <label for="soundtrack-select">田园配乐</label>
      <select id="soundtrack-select"><option value="auto">自动选曲</option>${options}</select>
      <p id="soundtrack-now"></p>
      ${s.vinylOwned.length?vinylTextureControl():''}
    </div>`;
  }

  function vinylTextureControl() {
    const enabled=simulation.state.vinylTexture;
    return button(`黑胶质感 · ${enabled?'开':'关'}`,'vinyl-texture','',{pressed:enabled});
  }

  function renderPanel() {
    const s=simulation.state;
    const outing=simulation.outing;
    const toolbar=$('toolbar');
    journal.classList.toggle('is-away',Boolean(outing));
    journalToggle.hidden=!outing;
    syncJournalControls();
    if (outing) {
      const who=D.visitors[outing.friend];
      const residentAway=isResidentAway(s,visual,outing.friend);
      const journalIds=[outing.journal,...(outing.feature?[outing.feature.journal]:[])];
      const found=journalIds.filter(id=>s.journal.includes(id)).length;
      updateInner($('panel-head'),`${icon(outing.icon,'panel-symbol')}<div><h2>${outing.name}</h2><p>${residentAway?residentAwayMessage(outing.friend):`${who.name}在这里等你。`}</p></div>`);
      updateInner(panelBody,`<div class="stack outing-places">
        ${residentAway?'':button(`${icon('chat')} 和${who.name}聊天`,'outing-walk','resident',{className:'outing-place'})}
        ${button(`${icon(outing.icon)} ${outing.label}`,'outing-walk','landmark',{className:'outing-place'})}
        ${outing.feature?button(`${icon(outing.feature.icon)} ${outing.feature.label}`,'outing-walk','feature',{
          className:'outing-place',disabled:outing.feature.kind==='tea' && simulation.teaRestRemaining()>0
        }):''}
        ${s.map==='flowers'?button('拍摄田园明信片','open-postcard','',{className:'outing-place'}):''}
      </div>`,true);
      const detail=outing.feature?.kind==='tea'?'<p id="tea-rest-timer"></p>' :
        outing.feature?.kind==='rhythm'?`<p>节拍最好成绩 ${s.rhythmBest}/4</p>` :
        s.soundtrack!=='auto'?`<p>随身配乐《${D.soundtracks[s.soundtrack].title}》</p>`:'';
      updateInner($('panel-foot'),`${detail}<p>此地手账 ${found}/${journalIds.length}</p>`);
      toolbar.hidden=true;
      return;
    }
    toolbar.hidden=false;
    const declarations={ seeds:['sprout','种子袋','播种时优先用掉袋里的种子。'], music:['guitar','吉他曲风','吉他曲风影响作物生长与变异。'], craft:['kettle','田园手作台','用收获做点好吃的。'], decor:['lamp','小院装扮','给田边和露台添些摆设。'] };
    const [symbol,title,sub]=declarations[currentPanel];
    updateInner($('panel-head'),`${icon(symbol,'panel-symbol')}<div><h2>${title}</h2><p>${sub}</p></div>`);
    let contents='', foot='';
    const stock=counts(s.storage);
    const bagButton=()=>button(`<span class="button-label">${icon('bag')} 作物仓库</span><span class="inventory-count${stock?' has-stock':''}">${stock} 件</span>`,'inventory','',{className:'inventory-button'});
    if(currentPanel==='seeds') {
      contents=`<div class="seed-grid">${D.crops.map(crop=>{
        const midnight=s.midnightSeeds[crop.id]||0;
        const stash=(s.seeds[crop.id]||0)+(s.mystery[crop.id]||0)+midnight;
        const locked=s.discovered.length<crop.unlock && !stash;
        const detail=stash ? `袋中 ${stash} 颗` : locked ? `图鉴 ${crop.unlock} 种解锁` : crop.cost ? `${crop.cost} 花币` : '免费';
        return `<button class="seed-card" type="button" data-do="seed" data-id="${crop.id}" aria-pressed="${s.selected===crop.id}" data-locked="${locked}" title="${crop.name} · ${crop.seconds} 秒${s.mystery[crop.id]?' · 含神秘种子':''}">${cropIcon(`${crop.id}:normal`)}<span><strong>${crop.name}</strong><small>${detail}${midnight?` · 午夜 ${midnight}`:''}</small></span></button>`;
      }).join('')}</div>`;
      foot=bagButton();
    } else if(currentPanel==='music') {
      const nature=button(`${icon('breeze')} 自然环境音 <span class="nature-state" aria-hidden="true">${s.natureAudio?'开':'关'}</span>`,
        'nature-audio','',{className:'nature-toggle',pressed:s.natureAudio});
      contents=`<div class="stack">${soundtrackControl()}${nature}${Object.entries(D.tracks).filter(([id])=>id!=='void'||simulation.canVoid()).map(([id, track])=>`<button type="button" class="line-card track ${s.track===id?'selected':''}" data-do="track" data-id="${id}" aria-pressed="${s.track===id}" style="--track-wash:${track.wash};--track-ink:${track.ink}">${icon(id==='void'?'moon':'music','track-badge')}<span><strong>${track.name}</strong><p>${track.description}</p><p>${track.boost?`生长 +${Math.round(track.boost*100)}%`:'自然生长'}</p></span></button>`).join('')}</div>`;
      foot=`<p>装扮变异加成 +${Math.round(simulation.decorMutationBonus()*100)}%${simulation.hasMidnightChime()?' · 午夜额外 +8%':''}<span id="roast-music-buff" hidden> · 烤南瓜加成生效中</span></p>${ensembleControl()}`;
    } else if(currentPanel==='craft') {
      contents=`<div class="stack">${D.recipes.map(recipe=>{
        const count=s.crafts[recipe.id]||0, stats=s.craftStats[recipe.id];
        const materials=Object.entries(recipe.cost).map(([id,amount])=>`${D.cropById[id]?.name||'午夜怪谈作物'} ${simulation.materialCount(id)}/${amount}`).join(' · ');
        const canGift=simulation.canGift(recipe);
        const gifted=recipe.gift?`<span>已赠送 ${stats.gifted} 次</span>`:'';
        return `<article class="line-card"><h3>${recipe.name}</h3><p>${materials}</p><p class="meal-benefit">${recipe.meal.text} <span data-meal-timer="${recipe.id}" hidden></span></p>
          <div class="actions">${button('制作','make',recipe.id,{className:'primary',disabled:!simulation.canMake(recipe)})}<span class="stat-label">现有 ${count} 份</span></div>
          <div class="craft-counts"><span>已制作 ${stats.made} 次</span>${gifted}</div>
          ${count?`<div class="actions">${button(`${recipe.meal.verb}一份`,'craft-use',recipe.id,{className:'meal-use'})}${button(`卖 ${recipe.worth} 币`,'craft-sell',recipe.id)}${canGift?button(`送给${D.visitors[recipe.gift].name}`,'craft-gift',recipe.id):''}</div>`:''}
        </article>`;
      }).join('')}</div>`;
      foot=bagButton();
    } else {
      const cost=s.size===3?200:600;
      const expansion=s.size<5?button(`扩建至 ${s.size+1} × ${s.size+1} · ${cost} 花币`,'expand','',{className:'primary',disabled:s.coins<cost}):'<p>农田已扩建至 5 × 5。</p>';
      contents=`<div class="stack"><article class="line-card"><h3>扩建农田</h3><p>现有 ${s.size} × ${s.size} 地块。扩建会保留作物。</p><div class="actions">${expansion}</div></article>${D.decor.map(item=>{
        const owned=s.owned.includes(item.id), equipped=s.equipped.includes(item.id);
        const label=owned?(equipped?'收起':item.reward?'免费摆放':'摆放'):item.reward?item.unlock:`购买 · ${item.price} 花币`;
        return `<article class="line-card"><h3>${icon(item.icon)} ${item.name}</h3><p>${item.place}</p><div class="actions">${button(label,'decor',item.id,{disabled:!owned&&(item.reward||s.coins<item.price)})}</div></article>`;
      }).join('')}</div>`;
      foot=`<p>已拥有 ${s.owned.length} / ${D.decor.length} 件装饰 · 变异率 +${Math.round(simulation.decorMutationBonus()*100)}%${simulation.hasMidnightChime()?' · 午夜额外 +8%':''}</p>`;
    }
    updateInner(panelBody,contents,true); updateInner($('panel-foot'),foot,true);
    activeMeals();
    if (currentPanel==='music') renderSoundControl(ensembleTimers().playing);
    toolbar.querySelectorAll('button').forEach(entry=>{
      if(entry.dataset.panel === (modal==='collection'?'collection':currentPanel)) entry.setAttribute('aria-current','true');
      else entry.removeAttribute('aria-current');
    });
  }

  function renderAll() {
    renderStatus(); updateOptions(); renderSceneActions(); renderPanel();
    if(simulation.state.event) showModal('event');
    else if(modal) renderModal();
    updateWhisper(performance.now());
  }

  function showModal(kind) {
    if (kind!=='import-confirm') pendingImport=null;
    outingNotice='';
    modal=kind;
    renderModal();
    if (!dialog.hasAttribute('open')) {
      if (nativeDialog) dialog.showModal();
      else {
        dialogOpener=document.activeElement;
        dialog.setAttribute('open','');
        dialogBackdrop.style.display='grid';
        const closeButton=dialog.querySelector('[data-dialog-close]');
        (closeButton.hidden?dialog:closeButton).focus();
      }
    }
    renderPanel();
  }

  function closeModal() {
    if (modal==='visitor') {
      visitorText=null;
      visitorResponse='';
    }
    if (modal==='outing-talk') visitorResponse='';
    if (modal==='outing-rhythm') rhythm=null;
    pendingImport=null;
    cancelPracticeOrder();
    modal='';
    journalTarget='';
    if (dialog.hasAttribute('open')) {
      if (nativeDialog) dialog.close();
      else {
        dialog.removeAttribute('open');
        dialogBackdrop.style.display='none';
        if (dialogOpener && dialogOpener.isConnected) dialogOpener.focus();
        dialogOpener=null;
      }
    }
    renderPanel();
  }

  function cancelPracticeOrder() {
    if (!simulation.practiceRun) return;
    simulation.practiceRun=null;
    walker.act('idle');
    syncEnsemble();
  }

  function guestbookPage(entries) {
    if (!entries.length) return '<p class="empty-text">给来访的伙伴送一份专属手作，她的感谢会留在这里。</p>';
    const cards=entries.slice().reverse().map(entry=>{
      const who=D.visitors[entry.visitor];
      const recipe=D.recipes.find(item=>item.id===entry.recipe);
      const date=new Date(entry.at);
      return `<article class="guest-card" style="--guest-paper:${who.paper};--guest-ink:${who.ink}">
        ${friendIcon(entry.visitor)}
        <div><header class="guest-header"><h3>${who.full}</h3><time datetime="${date.toISOString()}">${noteDate.format(date)}</time></header>
          <p class="guest-recipe">收到《${recipe.name}》</p><p class="guest-note">${escapeText(entry.text)}</p>
        </div>
      </article>`;
    }).join('');
    return `<div class="stack guestbook">${cards}</div>`;
  }

  function validPostcard(card) {
    return card && typeof card.id==='string' && /^[a-z0-9-]+$/.test(card.id) &&
      typeof card.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(card.date) &&
      typeof card.label==='string' && D.postcardLines.includes(card.line) &&
      typeof card.image==='string' && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(card.image);
  }

  function loadPostcards() {
    try {
      const saved=JSON.parse(localStorage.getItem(postcardKey));
      return Array.isArray(saved)?saved.filter(validPostcard).slice(0,postcardLimit):[];
    } catch { return []; }
  }

  function savePostcards(cards) {
    try {
      localStorage.setItem(postcardKey,JSON.stringify(cards));
      postcards=cards;
      return true;
    } catch { return false; }
  }

  function exportSaveCode() {
    const bytes=new TextEncoder().encode(JSON.stringify({...simulation.state,last:simulation.now(),postcards}));
    let binary='';
    for (let i=0;i<bytes.length;i+=0x4000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x4000));
    const code=$('save-code-out');
    code.value=btoa(binary);
    code.hidden=false;
    $('copy-save-code').hidden=false;
    code.focus(); code.select();
    setText($('save-code-status'),'存档码已生成，可以复制到另一台设备。');
  }

  async function copySaveCode() {
    const code=$('save-code-out'), status=$('save-code-status');
    try {
      await navigator.clipboard.writeText(code.value);
    } catch {
      if (!code.isConnected) return;
      code.focus(); code.select();
      let copied=false;
      try { copied=document.execCommand('copy'); } catch {}
      if (!copied) {
        setText(status,'存档码已选中，可使用设备的复制功能。');
        return;
      }
    }
    setText(status,'已复制存档码。');
  }

  function previewImport() {
    const input=$('save-code-in');
    try {
      if (input.value.length>10*1024*1024) throw new Error('Save code too large');
      const code=input.value.replace(/\s/g,'');
      if (code.length%4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(code)) throw new Error('Invalid Base64');
      const bytes=Uint8Array.from(atob(code),char=>char.charCodeAt(0));
      const decoded=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if (!GardenSimulation.isImportable(decoded)) throw new Error('Invalid garden save');
      const {postcards:album,...state}=decoded;
      if (album!==undefined && (!Array.isArray(album) || album.length>postcardLimit || !album.every(validPostcard))) {
        throw new Error('Invalid postcard album');
      }
      pendingImport={state,album};
      showModal('import-confirm');
    } catch {
      setText($('save-code-status'),'存档码格式有误，请重新粘贴游戏导出的完整存档码。');
      input.focus();
    }
  }

  function restoreImportedSave() {
    if (!pendingImport) return;
    const {state,album}=pendingImport;
    let storage, previousAlbum, albumWritten=false;
    try {
      storage=window.localStorage;
      if (album!==undefined) {
        previousAlbum=storage.getItem(postcardKey);
        storage.setItem(postcardKey,JSON.stringify(album));
        albumWritten=true;
      }
      storage.setItem(GardenSimulation.saveKey,JSON.stringify(state));
    } catch {
      if (albumWritten) {
        try {
          if (previousAlbum===null) storage.removeItem(postcardKey);
          else storage.setItem(postcardKey,previousAlbum);
        } catch {
          // Storage may have become unavailable after the album was written.
        }
      }
      setText($('save-code-status'),'浏览器无法写入导入的存档。请检查本地存储权限和剩余空间。');
      return;
    }
    restoringSave=true;
    window.location.reload();
  }

  function postcardPage() {
    const status=`<p class="album-status" role="status">${escapeText(outingNotice || `已收藏 ${postcards.length} / ${postcardLimit} 张`)}</p>`;
    if (!postcards.length) return status+'<p class="empty-text">到花坡茶庭拍摄第一张田园明信片。</p>';
    return status+`<div class="postcard-grid">${postcards.map(card=>`<article class="postcard-card">
      <img src="${card.image}" width="612" height="422" alt="花坡茶庭的田园明信片">
      <p><time datetime="${card.date}">${card.date}</time> · ${escapeText(card.label)}</p>
      <div class="actions">${button('下载 PNG','postcard-download',card.id)}${button('删除','postcard-delete',card.id)}</div>
    </article>`).join('')}</div>`;
  }

  function takePostcard() {
    if (simulation.state.map!=='flowers') return;
    const date=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format();
    const period=D.periods.find(item=>item.id===simulation.keyPeriod()).name;
    const weather=D.weathers.find(item=>item.id===simulation.state.weather).name;
    const label=`${period} · ${weather}`;
    const line=simulation.choose(D.postcardLines);
    const id=`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const photo=document.createElement('canvas');
    photo.width=612; photo.height=422;
    const art=photo.getContext('2d');
    art.fillStyle='#f3edde'; art.fillRect(0,0,612,422);
    art.strokeStyle='#d5cab4'; art.strokeRect(6.5,6.5,599,409);
    art.imageSmoothingQuality='high';
    art.drawImage(canvas,18,18,576,324);
    art.strokeRect(17.5,17.5,577,325);
    art.fillStyle='#65594d'; art.font='600 16px serif';
    art.fillText('花坡茶庭',18,368);
    art.fillStyle='#746754'; art.font='14px sans-serif'; art.textAlign='right';
    art.fillText(`${date} · ${label}`,594,368);
    art.textAlign='left'; art.font='16px serif';
    art.fillText(line,18,397);
    try {
      let image=photo.toDataURL('image/webp',.78);
      if (!image.startsWith('data:image/webp;')) image=photo.toDataURL('image/jpeg',.76);
      const replaced=postcards.length===postcardLimit;
      outingNotice=savePostcards([{id,date,label,line,image},...postcards].slice(0,postcardLimit))
        ? (replaced?'拍好了，已替换最早的一张明信片。':'拍好了，已收进明信片相册。')
        : '浏览器存储空间不足或不可用，明信片未保存。';
      GardenAudio.play('shutter');
    } catch {
      outingNotice='当前画面无法保存为明信片。';
    }
    renderModal();
  }

  async function downloadPostcard(card) {
    if (!card) return;
    try {
      const source=new Image();
      source.src=card.image;
      await source.decode();
      const photo=document.createElement('canvas');
      photo.width=source.naturalWidth; photo.height=source.naturalHeight;
      photo.getContext('2d').drawImage(source,0,0);
      const png=await new Promise(resolve=>photo.toBlob(resolve,'image/png'));
      if (!png) throw new Error('PNG encoding failed');
      const link=document.createElement('a');
      link.href=URL.createObjectURL(png);
      link.download=`田园明信片-${card.date}-${card.id}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    } catch {
      if (modal!=='collection' || collectionTab!=='postcards') return;
      outingNotice='明信片导出失败，请重试。';
      renderModal();
    }
  }

  function practiceOrderBoard() {
    const completed=simulation.state.practiceOrders.completed;
    const run=simulation.practiceRun;
    return `<section class="outing-section" aria-labelledby="practice-orders-title">
      <h3 id="practice-orders-title">排练前小委托</h3>
      <p>${completed>=3?`已完成 ${completed} 次 · 迷你架子鼓花架已解锁`:`完成 ${completed}/3 次可解锁迷你架子鼓花架`}</p>
      <p id="practice-order-timer" role="status"${run?'':' hidden'}></p>
      <div class="outing-grid">${simulation.practiceOrders.map(order=>{
        const {track,recipe,stock,amount,seconds}=order;
        const have=track?0:simulation.practiceStock(order);
        const title=track?`弹一段${D.tracks[track].label}`:D.recipeById[recipe]?.name||D.variantById[stock].name;
        const requirement=track?`在练习院弹奏 ${seconds} 秒`:`${recipe?'手作':'仓库'}存量 ${have}/${amount}`;
        return `<article class="line-card"><h4>${title}</h4>
          <p>${requirement}</p><p>奖励 ${order.coins} 花币 · ${D.cropById[order.seed].name}种子 ×1</p>
          <div class="actions">${button(track?(run?.id===order.id?'弹奏中':'开始弹奏'):'提交委托',track?'practice-start':'practice-submit',order.id,{
            disabled:Boolean(run) || (!track && have<amount)
          })}</div></article>`;
      }).join('')}</div></section>`;
  }

  function recordShop() {
    const s=simulation.state;
    const {cycle,offers}=simulation.shelf();
    shelfCycle=cycle;
    const vinyl=Object.entries(D.vinyl).map(([id,record])=>{
      const owned=s.vinylOwned.includes(id), playing=s.soundtrack===id;
      return `<article class="line-card"><h4>${record.title}</h4>
        <div class="actions">${owned
          ?button(playing?'当前配乐':'播放','vinyl-play',id,{disabled:playing})
          :button(`购买 · ${record.price} 花币`,'vinyl-buy',id,{disabled:s.coins<record.price})}</div></article>`;
    }).join('');
    const stock=offers.map(offer=>{
      const {id,seed,amount,coins,midnight,sold}=offer;
      const title=D.cropById[seed].name+(midnight?'午夜倾向神秘种子':'种子');
      return `<article class="line-card"><h4>${title} ×${amount}</h4>
        ${midnight?`<p>成熟时有 ${Math.round(D.seedShelf.midnightChance*100)}% 概率变异成午夜限定作物。</p>`:''}
        ${sold?'<p class="shelf-sold">本轮已兑换</p>':`<div class="actions">
          ${button(`${coins} 花币`,'shelf-coins',id,{disabled:s.coins<coins})}
          ${button('白条兑换','shelf-iou',id,{disabled:!s.iou})}</div>`}</article>`;
    }).join('');
    return `<section class="outing-section"><h3>二手黑胶唱片</h3><div class="outing-grid">${vinyl}</div>
      ${s.vinylOwned.length?`<div class="actions">${vinylTextureControl()}</div>`:''}</section>
      <section class="outing-section"><h3>凉的神秘货架</h3>
      <p><span id="seed-shelf-timer"></span> · 凉的手写白条 ${s.iou?'1 张':'0 张'}</p>
      <div class="outing-grid">${stock}</div></section>`;
  }

  function renderModal() {
    const s=simulation.state;
    dialog.classList.toggle('event-dialog',modal==='event' || modal==='anomaly');
    dialog.classList.toggle('encore-dialog',modal==='midnight-encore');
    dialog.querySelector('[data-dialog-close]').hidden=modal==='event' || modal==='midnight-encore';
    const head=(title,detail='')=>`<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${detail?`<p>${detail}</p>`:''}</div>`;
    const notice=outingNotice?`<p class="outing-notice" role="status">${escapeText(outingNotice)}</p>`:'';
    let html='';
    if(modal==='collection') {
      html=head('收集图鉴')+`<div class="filters" aria-label="收集册">
        ${button(`作物图鉴 ${s.discovered.length}/${D.variants.length}`,'collect-tab','crops',{pressed:collectionTab==='crops'})}
        ${button(`波奇手账 ${s.journal.length}/${D.journal.length}`,'collect-tab','journal',{pressed:collectionTab==='journal'})}
        ${button('伙伴留言','collect-tab','guestbook',{pressed:collectionTab==='guestbook'})}
        ${button('明信片相册','collect-tab','postcards',{pressed:collectionTab==='postcards'})}
      </div>`;
      if(collectionTab==='crops') {
        const filters=[['all','全部'],['folk','民谣'],['blues','蓝调'],['rock','摇滚'],['void','午夜怪谈']];
        html+=`<div class="filters" aria-label="作物筛选">${filters.map(([key,name])=>button(name,'filter',key,{pressed:filter===key})).join('')}</div>`;
        const entries=D.variants.filter(v=>filter==='all'||filter===v.form);
        html+=`<div class="collection-grid">${entries.map(v=>{
          const known=s.discovered.includes(v.id);
          return `<article class="entry ${known?'':'locked'}">${cropIcon(v.id)}<h3>${known?v.name:'未知作物'}</h3><p>${known?`${v.price} 花币 · ${D.tracks[v.form]?.label||'普通'}`:D.tracks[v.form]?.label||'普通'}</p>${known?`<p>「${v.note}」</p>`:''}</article>`;
        }).join('')}</div>`;
      } else if(collectionTab==='journal') {
        html+=`<div class="stack">${D.journal.map(([id,title,body])=>s.journal.includes(id)?`<article id="journal-${id}" class="journal-item${id===journalTarget?' is-journal-target':''}" tabindex="-1"><h3>${title}</h3><p>${body}</p></article>`:`<article class="journal-item"><h3>${icon('lock')} 未开启的一页</h3></article>`).join('')}</div>`;
      } else if (collectionTab==='postcards') html+=postcardPage();
      else html+=guestbookPage(s.guestbook);
    } else if(modal==='inventory') {
      const goods=D.variants.filter(item=>s.storage[item.id]);
      html=head('作物仓库',`已存入 ${counts(s.storage)} 件作物。可以出售，也可以留给手作台。`);
      if(goods.length) {
        const all=goods.reduce((sum,item)=>sum+item.price*s.storage[item.id],0);
        html+=`<div class="filters">${button(`全部售出 · ${format(all)} 花币`,'sell-all','',{className:'primary'})}</div><div class="stack">${goods.map(item=>`<article class="line-card inventory-row">${cropIcon(item.id)}<div class="row-info"><h3>${item.name}</h3><p>${s.storage[item.id]} 件 · 每件 ${item.price} 花币</p></div>${button('卖出 1 件','sell',item.id)}</article>`).join('')}</div>`;
      } else html+='<p class="empty-text">仓库是空的。成熟的作物收获后会放在这里。</p>';
    } else if(modal==='settings') {
      html=head('存档设置','游戏每 5 秒和每次操作后自动保存到当前浏览器。重新打开时，农田会补算离线成长。');
      html+=`<div class="actions">${button('立即保存','save','',{className:'primary'})}${button('重置存档…','reset-prompt','',{className:'danger'})}</div>
        <section class="save-transfer" aria-label="跨设备存档">
          <div class="actions">${button('导出存档码','export-save-code')}
            <button id="copy-save-code" class="button" type="button" data-do="copy-save-code" hidden>复制存档码</button>
          </div>
          <textarea class="save-code" id="save-code-out" rows="3" aria-label="导出的存档码" readonly hidden></textarea>
          <label for="save-code-in">粘贴另一台设备的存档码</label>
          <textarea class="save-code" id="save-code-in" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea>
          <div class="actions">${button('导入存档码','preview-import')}</div>
          <p class="save-code-status" id="save-code-status" role="status"></p>
        </section>`;
    } else if(modal==='import-confirm' && pendingImport) {
      const {state,album}=pendingImport;
      html=head('导入这份存档？','确认后会替换当前浏览器的游戏进度并重新打开场景。')+
        `<p>来档进度 · ${format(state.coins)} 花币 · ${state.size} × ${state.size} 农田 · ${state.journal?.length ?? 1} 页手账${album?` · ${album.length} 张明信片`:''}</p>
        <div class="event-choices">${button('确认导入并刷新','import-save','',{className:'primary'})}${button('返回存档设置','settings')}</div>
        <p class="save-code-status" id="save-code-status" role="status"></p>`;
    } else if(modal==='bocchi') {
      const outfits=Object.entries(GardenArt.outfitNames).map(([key,name])=>button(name,'outfit',key,{pressed:walker.position.outfit===key})).join('');
      html=head('波奇的动作','点地面走过去，按住 Shift 再点可小跑。拖过空田可以连续播种。')+
        `<div class="bocchi-sheet"><canvas id="outfit-preview" width="${outfitPortraitSize.width}" height="${outfitPortraitSize.height}" aria-label="当前造型"></canvas><div><h3>服装</h3><div class="filters">${outfits}</div><h3>动作</h3><div class="actions">${button('招手','pose','wave')}${button('跳一下','pose','jump')}${button('原地弹琴','pose','guitar')}${button('停下','pose','idle')}</div></div></div>`;
    } else if(modal==='reset') {
      html=head('重新开始小院？','这个浏览器里保存的作物、装扮、手账与伙伴留言等进度都将清空。');
      html+=`<div class="actions">${button('返回设置','settings')}${button('确认重置','reset','',{className:'danger'})}</div>`;
    } else if(modal==='visitor' && visitorText) {
      const who=D.visitors[visitorText.character];
      const gifts=D.recipes.filter(recipe=>recipe.gift===visitorText.character && s.crafts[recipe.id] && simulation.canGift(recipe));
      html=head(who.full)+`<div class="visitor-letter" style="--guest-paper:${who.paper}">
        <button class="visitor-portrait" type="button" data-do="friend-gesture" data-id="${visitorText.character}" aria-label="${who.gesture}">${friendIcon(visitorText.character)}</button>
        <div><p class="event-description">${escapeText(visitorText.text)}</p>
        <p class="visitor-response" id="visitor-response" role="status"${visitorResponse?'':' hidden'}>${escapeText(visitorResponse)}</p></div></div>`;
      html+=`<div class="visit-topics" aria-label="聊天话题">${who.topics.map(([label],i)=>button(label,'friend-topic',i)).join('')}</div>
        <div class="event-choices">
          ${button(who.together.label,'friend-together',visitorText.character,{className:'primary'})}
          ${gifts.map(recipe=>button(`赠送${recipe.name}`,'craft-gift',recipe.id)).join('')}
          ${button(who.gesture,'friend-gesture',visitorText.character)}${button('回到小院','close')}
        </div>`;
    } else if(modal==='visit-menu') {
      html=head('邀请伙伴来串门');
      if (!ensembleOnStage(visual) && simulation.canInviteVisitor()) {
        html+=`<div class="visit-invites">${Object.entries(D.visitors).map(([id,who])=>
          `<button class="button visit-card" type="button" data-do="visit-invite" data-id="${id}" style="--guest-paper:${who.paper}">${friendIcon(id)}<span>${who.name}</span></button>`).join('')}</div>`;
      } else html+='<p class="empty-text">等小院空下来，再邀请伙伴吧。</p>';
    } else if(modal==='outing-rhythm') {
      const active=rhythm && !rhythm.done;
      const marks=rhythm?.hits || Array(4).fill(null);
      const result=rhythm?.done?`这一轮接住了 ${marks.filter(hit=>hit===true).length}/4 拍。`:`最好成绩 ${s.rhythmBest}/4`;
      html=head('跟虹夏练四拍','方格亮起时点一下，也可以用空格跟拍。');
      html+=`<div class="rhythm-beats" aria-hidden="true">${marks.map((hit,i)=>
        `<span data-beat="${i}" data-result="${hit===null?'waiting':hit?'hit':'miss'}">${i+1}</span>`).join('')}</div>
        <p class="rhythm-result" id="rhythm-result" role="status">${active?'准备跟拍':result}</p>
        <div class="actions">${active?button('跟拍','rhythm-hit','',{className:'primary rhythm-pad'}):
          button(rhythm?.done?'再练一次':'开始练习','rhythm-start','',{className:'primary rhythm-pad'})}</div>`;
    } else if(modal==='outing-talk' && simulation.outing) {
      const place=simulation.outing, who=D.visitors[place.friend];
      html=head(who.full)+`<div class="visitor-letter" style="--guest-paper:${who.paper}">${friendIcon(place.friend)}
        <div><p class="event-description">${place.greeting}</p>
        <p class="visitor-response" id="visitor-response" role="status"${visitorResponse?'':' hidden'}>${escapeText(visitorResponse)}</p></div>
        </div><div class="visit-topics" aria-label="聊天话题">${who.topics.map(([label],i)=>button(label,'friend-topic',i)).join('')}</div>
        <div class="event-choices">${button(who.together.label,'outing-together','',{className:'primary'})}${button('继续散步','close')}</div>`;
      if (place.friend==='nijika') html+=notice+practiceOrderBoard();
      if (place.friend==='ryo') html+=`<div class="actions">${button('前往桥边唱片铺','visit-records')}</div>`;
    } else if(modal==='outing-practice' && s.map==='practice') {
      html=head('风铃练习院')+notice+`<div class="actions">
        ${button('敲响风铃','practice-chime')}
        ${button('四拍练习','visit-rhythm')}
        </div>`+practiceOrderBoard();
    } else if((modal==='outing-photo' || modal==='outing-postcard') && s.map==='flowers') {
      html=head(modal==='outing-photo'?'花架合照':'拍摄田园明信片',
        `按下快门即可把当前画面收进相册，最多保留 ${postcardLimit} 张。`)+notice+
        `<div class="actions">${modal==='outing-photo'?button('在花架合照','flower-photo'):''}
          ${button('拍摄田园明信片','postcard-take','',{className:'primary'})}
          ${button('打开相册','postcard-album')}</div>`;
    } else if(modal==='outing-records' && simulation.outing?.records) {
      html=head('桥边唱片铺')+notice+`<div class="stack">${simulation.outing.records.map(([label,,,track],i)=>
        `<article class="line-card"><h3>${icon('music')} ${label}</h3><div class="actions">
          ${button('试听片段','outing-record',i)}${button(s.soundtrack===track?'当前配乐':'设为随身配乐','outing-record-track',i,{disabled:s.soundtrack===track})}
        </div></article>`).join('')}
        ${s.soundtrack!=='auto'?button('恢复自动选曲','outing-record-auto'):''}</div>`+recordShop();
    } else if(modal==='event') {
      const event=D.events.find(entry=>entry.id===s.event);
      if(!event) return;
      html=head(event.name,'午夜手账')+`<p class="event-description">${event.description}</p><div class="event-choices">${event.choices.map((choice,i)=>button(choice,'resolve',String(i))).join('')}</div>`;
    } else if(modal==='anomaly') {
      const anomaly=simulation.activeAnomaly();
      if (!anomaly) return;
      html=head(anomaly.title,simulation.outing.name)+`<p class="event-description">${anomaly.description}</p>
        <div class="event-choices">${anomaly.choices.map((choice,i)=>button(choice,'resolve-anomaly',String(i),{className:i===0?'primary':''})).join('')}</div>`;
    } else if(modal==='midnight-encore') {
      const encore=D.midnightEncore;
      html=head(encore.title)+`<p class="event-description">${encore.description}</p>
        <div class="event-choices">${button(encore.choice,'play-midnight-encore','',{className:'primary'})}</div>`;
    }
    updateInner($('dialog-content'),html,true);
    if ($('practice-order-timer') || $('seed-shelf-timer')) updateOutingTimers();
  }

  function syncJournalControls() {
    const open=garden.classList.contains('is-journal-open');
    const away=Boolean(simulation.outing);
    journalToggle.setAttribute('aria-expanded',String(open && away));
    $('scene-workbench').setAttribute('aria-expanded',String(open && !away && currentPanel==='craft'));
    journalBookmarks.forEach(entry=>entry.setAttribute('aria-expanded',
      String(open && !away && entry.dataset.panel===currentPanel)));
  }

  function setJournalOpen(open,opener) {
    if (!open) {
      const fallback=simulation.outing ? journalToggle : $('toolbar').querySelector(`[data-panel="${currentPanel}"]`);
      (journalOpener && journalOpener.getClientRects().length ? journalOpener : fallback).focus({preventScroll:true});
    }
    garden.classList.toggle('is-journal-open',open);
    journal.setAttribute('aria-hidden',String(!open));
    syncJournalControls();
    journalOpener=open ? opener : null;
    if (open && opener) journalClose.focus({preventScroll:true});
  }

  function openPanel(panel,opener) {
    if(panel==='collection') { showModal('collection'); return; }
    if(simulation.outing) return;
    if(opener && opener.dataset.panel===currentPanel && garden.classList.contains('is-journal-open')) {
      setJournalOpen(false);
      return;
    }
    if(panel!==currentPanel) { currentPanel=panel; panelBody.scrollTop=0; renderPanel(); }
    setJournalOpen(true,opener);
  }

  function handleAction(action,id,el) {
    const recipe=D.recipeById[id];
    switch(action) {
      case 'seed': simulation.selectSeed(id); message(`已选${D.cropById[id].name}，点空地播种。`); break;
      case 'outing-walk': walkOuting(id); break;
      case 'practice-chime': {
        const place=simulation.outing;
        if (modal==='outing-practice' && !simulation.practiceRun) {
          playOutingMoment('landmark',place.pose,place.cue,place.reply,place.journal);
        }
        break;
      }
      case 'visit-rhythm':
        closeModal(); walkOuting('feature');
        break;
      case 'practice-submit': simulation.completePracticeOrder(id); break;
      case 'practice-start':
        if (simulation.startPracticeOrder(id)) {
          walker.cancel();
          walker.act('guitar');
          outingNotice='';
          syncEnsemble();
          renderModal();
        }
        break;
      case 'open-postcard':
        if (simulation.state.map==='flowers') showModal('outing-postcard');
        break;
      case 'flower-photo': {
        const place=simulation.outing;
        if (modal==='outing-photo' && simulation.state.map==='flowers') {
          playOutingMoment('landmark',place.pose,place.cue,place.reply,place.journal);
        }
        break;
      }
      case 'postcard-take': takePostcard(); break;
      case 'postcard-album':
        collectionTab='postcards'; journalTarget=''; showModal('collection');
        break;
      case 'postcard-delete':
        outingNotice=savePostcards(postcards.filter(card=>card.id!==id))
          ? `已删除 1 张 · 剩余 ${postcards.length} 张` : '浏览器无法更新相册，删除未保存。';
        renderModal();
        break;
      case 'postcard-download': downloadPostcard(postcards.find(card=>card.id===id)); break;
      case 'visit-records':
        closeModal(); walkOuting('landmark');
        break;
      case 'vinyl-buy': simulation.buyVinyl(id); break;
      case 'vinyl-play': simulation.setSoundtrack(id); break;
      case 'vinyl-texture':
        simulation.state.vinylTexture=!simulation.state.vinylTexture;
        simulation.change();
        break;
      case 'shelf-coins': case 'shelf-iou':
        if (!simulation.buyShelfOffer(id,action==='shelf-coins'?'coins':'iou')) renderModal();
        break;
      case 'rhythm-start': startRhythm(); break;
      case 'rhythm-hit': tapRhythm(); break;
      case 'outing-together': {
        const map=simulation.outing;
        if (modal!=='outing-talk' || !map) break;
        closeModal();
        const friend=D.visitors[map.friend];
        const cue={nijika:'wave',ryo:'bass',kita:'shutter'}[map.friend];
        playOutingMoment('together',friend.together.pose,cue,friend.together.line);
        break;
      }
      case 'outing-record': {
        const map=simulation.outing;
        const record=map?.records?.[Number(id)];
        if (modal!=='outing-records' || !record) break;
        closeModal();
        playOutingMoment('landmark',map.pose,record[1],record[2],map.journal);
        break;
      }
      case 'outing-record-track': {
        const map=simulation.outing;
        const record=map?.records?.[Number(id)];
        if (modal!=='outing-records' || !record) break;
        closeModal();
        playOutingMoment('landmark','idle','',`把《${record[0]}》加入随身配乐。`,map.journal);
        simulation.setSoundtrack(record[3]);
        break;
      }
      case 'outing-record-auto':
        if (modal==='outing-records') simulation.setSoundtrack('auto');
        break;
      case 'water-field':
        if (simulation.waterField()) {
          leaveBox();
          walker.act('water',.9);
        }
        break;
      case 'harvest-field': simulation.harvestAll(); break;
      case 'read-journal': readJournal(id); break;
      case 'invite-ensemble':
        if (simulation.inviteEnsemble()) {
          if (modal==='event') closeModal();
          if (window.matchMedia('(max-width: 920px)').matches) {
            $('scene').scrollIntoView({block:'start',behavior:reducedMotion.matches?'auto':'smooth'});
          }
        }
        break;
      case 'track':
        simulation.setTrack(id);
        if (!walker.inBox && !walker.goal && !walker.queue.length && !walker.hold) walker.act('guitar');
        break;
      case 'period': el.closest('details').open=false; simulation.setPeriod(id); $('time-menu').querySelector('summary').focus({preventScroll:true}); break;
      case 'weather': el.closest('details').open=false; simulation.setWeather(id); $('weather-menu').querySelector('summary').focus({preventScroll:true}); break;
      case 'inventory': showModal('inventory'); break;
      case 'settings': showModal('settings'); break;
      case 'save': simulation.save(); closeModal(); renderStatus(); message(simulation.storageAvailable?'存档已保存。':'这个浏览器目前无法写入存档。',!simulation.storageAvailable); break;
      case 'export-save-code': exportSaveCode(); break;
      case 'copy-save-code': copySaveCode(); break;
      case 'preview-import': previewImport(); break;
      case 'import-save': restoreImportedSave(); break;
      case 'reset-prompt': showModal('reset'); break;
      case 'reset':
        closeModal();
        journalQueue.length=0; hideJournalBanner(); fieldEffects=[];
        delete visual.meal; delete visual.gesture; delete visual.friendActivity; delete visual.outingMotion; delete visual.encore; mealReceipt.hidden=true;
        visual.yardEffects={}; delete visual.pondFeed; delete visual.jimihen; nextJimihen=simulation.between(26,42);
        mapPreview=null;
        savePostcards([]);
        simulation.reset(); walker.reset(); GardenAudio.setMuted(false);
        restoreHint(); renderWaypoints();
        hover=-1; keyboardPlot=0; dialog.scrollTop=0;
        break;
      case 'close': closeModal(); break;
      case 'sell': simulation.sell(id); break;
      case 'sell-all': simulation.sellAll(); break;
      case 'make': simulation.craft(recipe); break;
      case 'craft-sell': simulation.craftAction(recipe,'sell'); break;
      case 'craft-gift':
        if (!simulation.craftAction(recipe,'gift')) {
          if (modal==='visitor') {
            showVisitorResponse('这份礼物暂时送不出去了。');
            renderModal();
          } else message('这份礼物暂时送不出去了。');
        }
        break;
      case 'craft-use':
        if (walker.pose!=='meal' && simulation.craftAction(recipe,'use') && window.matchMedia('(max-width: 920px)').matches) {
          $('scene').scrollIntoView({block:'center',behavior:reducedMotion.matches?'auto':'smooth'});
        }
        break;
      case 'friend-gesture':
        if (modal==='visitor' && visitorText?.character===id) {
          playFriendGesture(id,true);
          showVisitorResponse(D.visitors[id].reaction);
        }
        break;
      case 'friend-topic': {
        const who=modal==='visitor' ? D.visitors[visitorText?.character] :
          modal==='outing-talk' ? D.visitors[simulation.outing?.friend] : null;
        const topic=who && who.topics[Number(id)];
        if (topic) showVisitorResponse(topic[1]);
        break;
      }
      case 'friend-together': beginFriendActivity(id); break;
      case 'nature-audio':
        simulation.state.natureAudio=!simulation.state.natureAudio;
        simulation.change();
        break;
      case 'visit-menu': showModal('visit-menu'); break;
      case 'visit-invite':
        if (!ensembleOnStage(visual) && simulation.inviteVisitor(id)) {
          closeModal();
          if (window.matchMedia('(max-width: 920px)').matches) $('scene').scrollIntoView({block:'nearest'});
        }
        break;
      case 'decor': simulation.toggleDecor(D.decor.find(item=>item.id===id)); break;
      case 'expand': walker.cancel(); simulation.expand(); break;
      case 'outfit':
        if (Object.prototype.hasOwnProperty.call(GardenArt.outfitNames,id)) { walker.position.outfit=id; simulation.change(); }
        break;
      case 'pose':
        closeModal(); leaveBox(); walker.cancel();
        walker.act(id,id==='wave'?1.5:id==='jump'?jumpActionTime:0);
        if(id==='guitar') GardenAudio.play('click');
        break;
      case 'box': simulation.toggleBox(); break;
      case 'talk': openVisitorDialogue(); break;
      case 'iou': simulation.redeem(); break;
      case 'resolve': closeModal(); simulation.resolve(Number(id)); break;
      case 'investigate': investigateAnomaly(); break;
      case 'resolve-anomaly': {
        if (modal!=='anomaly') break;
        const area=simulation.state.map;
        closeModal();
        if (!simulation.resolveAnomaly(Number(id))) break;
        if (area==='practice') {
          if (id==='0') walker.act('guitar',2.8);
          else walker.go(...GardenWorld.destinations.creek.point);
        }
        break;
      }
      case 'play-midnight-encore':
        if (modal==='midnight-encore' && simulation.playMidnightEncore()) {
          closeModal();
          leaveBox(); walker.cancel();
          walker.act('guitar',D.midnightEncore.duration);
          visual.encore={startedAt:performance.now(),elapsed:0};
        }
        break;
      case 'filter': filter=id; renderModal(); break;
      case 'collect-tab': collectionTab=id; journalTarget=''; outingNotice=''; renderModal(); break;
    }
  }

  document.addEventListener('click',event=>{
    const active=event.target.closest('button');
    const audioButton=active?.id==='sound' || active?.id==='scene-sound';
    if(event.isTrusted && !audioButton) GardenAudio.wake();
    const openMenus=document.querySelectorAll('.scene-menu[open]');
    openMenus.forEach(menu=>{if(!menu.contains(event.target)) menu.open=false;});
    if(!active || active.disabled) return;
    if(active.dataset.do) handleAction(active.dataset.do,active.dataset.id,active);
    else if(active.dataset.panel) openPanel(active.dataset.panel,active);
    else if(active.hasAttribute('data-dialog-close')) closeModal();
    else if(active.id==='open-collection') showModal('collection');
    else if(active.id==='settings') showModal('settings');
    else if(active.id==='bocchi-menu') showModal('bocchi');
    else if(active.id==='scene-workbench') openPanel('craft',active);
    else if(active===journalClose) setJournalOpen(false);
    else if(active===journalToggle) setJournalOpen(!garden.classList.contains('is-journal-open'),active);
    else if(audioButton && event.isTrusted) toggleSound();
  });

  panelBody.addEventListener('change',event=>{
    if (event.target.id==='soundtrack-select') simulation.setSoundtrack(event.target.value);
  });

  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(modal!=='event' && modal!=='midnight-encore') closeModal();
  });
  dialog.addEventListener('click',event=>{
    if(event.target===dialog && modal!=='event' && modal!=='midnight-encore') closeModal();
  });
  if (dialogBackdrop) dialogBackdrop.addEventListener('click',event=>{
    if (event.target===dialogBackdrop && modal!=='event' && modal!=='midnight-encore') closeModal();
  });

  function coordinates(event) {
    const bounds=canvas.getBoundingClientRect();
    return [
      camera.x+(event.clientX-bounds.left)*GardenArt.W/(bounds.width*camera.zoom),
      camera.y+(event.clientY-bounds.top)*GardenArt.H/(bounds.height*camera.zoom)
    ];
  }

  function walkToArea(id,run=false) {
    const place=mapAreas[id];
    if (!place) return;
    if (D.outings[id] && visual.ensemble) { message('合奏结束后，就能沿小径出门。'); return; }
    mapPreview=null;
    keyboardMode=false; hover=-1;
    leaveBox();
    const arrive=()=>{journey=null; message(`波奇到了${place.name}。`);};
    walker.go(place.point[0],place.point[1],arrive,{run});
    if (walker.goal?.arrive===arrive) {
      journey={id,arrive};
      message(`波奇正在走向${place.name}。`);
    }
    renderWaypoints();
  }

  function residentAwayMessage(id) {
    const name=D.visitors[id].name;
    return ensembleOnStage(visual)
      ? `${name}正在你的小院里和乐队伙伴们一起呢，快回去看看吧。`
      : `${name}正在你的小院里串门呢，快回去看看吧。`;
  }

  function walkOuting(id,run=false,area=simulation.state.map) {
    const map=D.outings[area];
    if (!map || visual.ensemble) return;
    const residentAway=()=>isResidentAway(simulation.state,visual,map.friend);
    if (id==='resident' && residentAway()) { message(residentAwayMessage(map.friend)); return; }
    const point=id==='resident' ? [map.resident[0]-97,map.resident[1]+35] :
      id==='landmark' ? map.landmark : id==='feature' ? map.feature?.point : null;
    if (!point) return;
    mapPreview=null;
    keyboardMode=false; hover=-1;
    leaveBox();
    const arrive=()=>{
      switch (id) {
        case 'resident':
          if (residentAway()) { message(residentAwayMessage(map.friend)); break; }
          visitorResponse='';
          visual.outingMotion={area,kind:'greet',at:visualTime};
          showModal('outing-talk');
          break;
        case 'landmark':
          if (map.records) showModal('outing-records');
          else showModal(area==='practice'?'outing-practice':'outing-photo');
          break;
        case 'feature':
          if (map.feature?.kind==='rhythm') showModal('outing-rhythm');
          else if (map.feature?.kind==='tea') restAtTeaGarden();
          break;
      }
    };
    walker.go(...point,arrive,{run});
    if (walker.goal?.arrive===arrive) journey={id:area,arrive};
    renderWaypoints();
  }

  function playOutingMoment(kind,pose,cue,line,journal) {
    walker.act(pose,2.4);
    visual.outingMotion={area:simulation.state.map,kind,at:visualTime};
    setText(controlsHint,line);
    if (journal) simulation.write(journal);
    simulation.change(line,cue);
  }

  function restAtTeaGarden() {
    if (!simulation.restAtTeahouse()) {
      message(`花茶的余温还在 · ${Math.ceil(simulation.teaRestRemaining())} 秒后可再喝一杯。`);
      return;
    }
    visual.meal='tea';
    visual.outingMotion={area:simulation.state.map,kind:'tea',at:visualTime};
    walker.act('meal',mealActionTime);
    setText(controlsHint,'喝过花茶，波奇安静地坐了一会儿。');
  }

  const rhythmSpacing=780, rhythmWindow=225;
  function startRhythm() {
    if (modal!=='outing-rhythm' || rhythm && !rhythm.done) return;
    rhythm={firstAt:performance.now()+930,hits:Array(4).fill(null),cued:0,done:false};
    renderModal();
    dialog.querySelector('[data-do="rhythm-hit"]').focus({preventScroll:true});
  }

  function tapRhythm() {
    if (modal!=='outing-rhythm' || !rhythm || rhythm.done) return;
    const now=performance.now();
    const step=Math.round((now-rhythm.firstAt)/rhythmSpacing);
    if (step<0 || step>=rhythm.hits.length || rhythm.hits[step]!==null ||
        Math.abs(now-rhythm.firstAt-step*rhythmSpacing)>rhythmWindow) return;
    rhythm.hits[step]=true;
    GardenAudio.play('click');
    updateRhythm(now);
  }

  function updateRhythm(now) {
    if (modal!=='outing-rhythm' || !rhythm || rhythm.done) return;
    const current=rhythm;
    const beats=dialog.querySelectorAll('[data-beat]');
    for (let i=0;i<current.hits.length;i++) {
      const elapsed=now-current.firstAt-i*rhythmSpacing;
      if (elapsed>=0 && current.cued===i) {
        current.cued++;
        if (elapsed<=rhythmWindow) GardenAudio.play('trail-metronome');
      }
      if (elapsed>rhythmWindow && current.hits[i]===null) current.hits[i]=false;
      const active=current.hits[i]===null && Math.abs(elapsed)<=rhythmWindow;
      const beat=beats[i];
      beat.dataset.result=current.hits[i]===null?'waiting':current.hits[i]?'hit':'miss';
      beat.classList.toggle('is-lit',active);
    }
    if (now<current.firstAt+rhythmSpacing*3+rhythmWindow) return;
    current.done=true;
    simulation.noteRhythm(current.hits.filter(hit=>hit===true).length);
    renderModal();
    dialog.querySelector('[data-do="rhythm-start"]').focus({preventScroll:true});
  }

  function currentArea() {
    const {x,y}=walker.position;
    return simulation.outing?simulation.state.map:GardenWorld.area(x,y);
  }

  function renderWaypoints() {
    if (journey && walker.goal?.arrive!==journey.arrive) journey=null;
    if (!areaNav.firstElementChild) {
      const areas=Object.entries(mapAreas);
      areaNav.hidden=areas.length<2;
      $('map-help').hidden=areaNav.hidden;
      areaNav.innerHTML=areas.map(([id,{name,label,icon:symbol}])=>
        `<button type="button" class="landscape-waypoint" data-area="${id}" aria-pressed="false" title="${name}">${icon(symbol)}${label ?? name}</button>`).join('');
    }
    const area=currentArea();
    const outgoing=journey?.id;
    const key=`${area}:${outgoing || ''}:${mapPreview?.id || ''}`;
    if (key===locationKey) return;
    locationKey=key;
    for (const waypoint of areaNav.querySelectorAll('button')) {
      const id=waypoint.dataset.area;
      waypoint.classList.toggle('is-walking',id===outgoing);
      waypoint.setAttribute('aria-pressed',String(id===mapPreview?.id));
      if (id===area) waypoint.setAttribute('aria-current','location');
      else waypoint.removeAttribute('aria-current');
    }
  }

  const worldWidth=GardenWorld.right-GardenWorld.left, worldHeight=GardenWorld.bottom-GardenWorld.top;
  const percent=value=>`${(value*100).toFixed(2)}%`;
  function placeMapDot(marker,x,y) {
    marker.style.left=percent((x-GardenWorld.left)/worldWidth);
    marker.style.top=percent((y-GardenWorld.top)/worldHeight);
  }

  function renderOverview() {
    const s=simulation.state, {x,y}=walker.position;
    placeMapDot(mapViewport,camera.x,camera.y);
    mapViewport.style.width=percent(GardenArt.W/camera.zoom/worldWidth);
    mapViewport.style.height=percent(GardenArt.H/camera.zoom/worldHeight);
    placeMapDot(mapBocchi,x,y);
    const onStage=ensembleOnStage(visual);
    const visitor=onStage?null:GardenArt.visitorPosition(s);
    mapGuest.hidden=!visitor;
    if (visitor) {
      mapGuest.dataset.friend=s.visitor.id;
      placeMapDot(mapGuest,visitor[0],visitor[1]);
    }
    for (const dot of residentDots) dot.hidden=isResidentAway(s,visual,dot.dataset.friend);
    ensembleDots.forEach((dot,index)=>{
      dot.hidden=!onStage;
      if (onStage) {
        const artist=D.ensemble.players[index];
        const position=GardenArt.ensemblePlayerPosition(artist,index,visual,reducedMotion.matches);
        placeMapDot(dot,position.x,position.y);
      }
    });
    const ripe=s.plots.filter(plot=>plot.crop && plot.form).length;
    mapRipe.hidden=!ripe;
    const label=`全景缩略条，镜头${mapPreview?`查看${mapAreas[mapPreview.id].name}`:'跟随波奇'}，波奇在${mapAreas[currentArea()]?.name ?? '小院'}${visitor?`，${D.visitors[s.visitor.id].name}来访`:''}，${ripe?`有 ${ripe} 格作物已成熟`:'暂无成熟作物'}。回到波奇`;
    if (mapStrip.getAttribute('aria-label')!==label) mapStrip.setAttribute('aria-label',label);
  }

  function returnToBocchi() {
    mapPreview=null;
    lastTouchTap=null;
    renderWaypoints();
  }

  areaNav.addEventListener('pointerdown',event=>{navPointerType=event.pointerType;});
  areaNav.addEventListener('click',event=>{
    const id=event.target.closest('[data-area]')?.dataset.area;
    const place=mapAreas[id];
    const touch=(event.pointerType || navPointerType)==='touch' && event.detail>0;
    navPointerType='';
    if (!place || dialog.hasAttribute('open')) return;
    const now=performance.now();
    if (touch) {
      const doubleTap=lastTouchTap?.id===id && now-lastTouchTap.at<380;
      lastTouchTap=doubleTap?null:{id,at:now};
      if (doubleTap) {
        lastTouchWalk={id,at:now};
        walkToArea(id);
        return;
      }
    } else lastTouchTap=null;
    mapPreview={id,target:GardenWorld.frameAt(...(place.view ?? place.point))};
    hover=-1;
    keyboardMode=false;
    renderWaypoints();
  });

  areaNav.addEventListener('dblclick',event=>{
    const id=event.target.closest('[data-area]')?.dataset.area;
    if (!id || dialog.hasAttribute('open') || (lastTouchWalk?.id===id && performance.now()-lastTouchWalk.at<380)) return;
    walkToArea(id,event.shiftKey);
  });

  areaNav.addEventListener('keydown',event=>{
    const id=event.target.closest('[data-area]')?.dataset.area;
    if (!id || event.key!=='Enter' || !event.shiftKey) return;
    event.preventDefault();
    if (!event.repeat) walkToArea(id);
  });

  mapStrip.addEventListener('click',returnToBocchi);
  document.addEventListener('keydown',event=>{
    if (event.key!=='Escape') return;
    if (dialog.hasAttribute('open')) {
      if (!nativeDialog) {
        event.preventDefault();
        if (modal!=='event' && modal!=='midnight-encore') closeModal();
      }
    } else if (mapPreview) returnToBocchi();
    else if (garden.classList.contains('is-journal-open')) setJournalOpen(false);
  });

  function leaveBox() {
    const s=simulation.state;
    if (!s.sheltered && s.shyUntil<=s.time) return;
    s.sheltered=false; s.shyUntil=0; walker.syncShelter(); simulation.change();
  }

  function visitPlot(index,plantOnly=false,append=false,run=false) {
    const s=simulation.state;
    const plot=s.plots[index], seed=s.selected;
    if (!plot || (plantOnly && plot.crop)) return;
    leaveBox();
    const [x,y]=GardenArt.plotCenter(index,s.size);
    const side=walker.position.x<=x?-1:1;
    walker.go(x+side*34,y+24,()=>{
      if (s.plots[index]!==plot) return;
      walker.position.facing=-side;
      if (!plot.crop) {
        if (simulation.plant(index,seed)) walker.act('plant',farmActions.plant.duration);
      } else if (!plantOnly) {
        const pose=plot.form?'harvest':!plot.wet?'water':'idle';
        simulation.touchPlot(index);
        if (pose!=='idle') walker.act(pose,farmActions[pose].duration);
      }
    },{append,run});
  }

  function openVisitorDialogue(neighbor,run=false) {
    const { visitor, time }=simulation.state;
    if (visual.friendActivity || ensembleOnStage(visual)) return;
    if (!simulation.canTalk(visitor)) {
      const arriving=visitor && D.visit.timing(visitor,time).age<D.visit.arrivalSeconds;
      message(arriving?'伙伴还在沿小径走来。':'这会儿无法和伙伴聊天。');
      return;
    }
    if (!neighbor) {
      if (visitorApproach && visitorApproach.arrive===walker.goal?.arrive) walker.cancel();
      visitorApproach=null;
      simulation.talk(visitor);
      return;
    }
    if (visitorApproach?.visit===visitor && visitorApproach.arrive===walker.goal?.arrive) return;
    approachVisitor(visitor,neighbor,()=>simulation.talk(visitor),{run});
  }

  function approachVisitor(visit,position,interact,{run=false,separation=85}={}) {
    const [x,y]=position;
    leaveBox();
    const arrive=()=>{
      visitorApproach=null;
      if (!ensembleOnStage(visual) && simulation.canTalk(visit)) interact();
      else message('伙伴已经沿小径回去了。');
    };
    const side=walker.position.x<x?-1:1;
    visitorApproach={visit,arrive};
    walker.go(x+side*separation*GardenArt.playerSize(y),y+8,arrive,{run});
    if (walker.goal?.arrive===arrive) message(`波奇正在走向${D.visitors[visit.id].name}。`);
    else visitorApproach=null;
  }

  function beginFriendActivity(id) {
    const visit=visitorText?.visit;
    if (modal!=='visitor' || visit?.id!==id || !simulation.canTalk(visit)) return;
    const position=GardenArt.visitorPosition(simulation.state);
    if (!position) return;
    const {pose,line}=D.visitors[id].together;
    closeModal();
    if (window.matchMedia('(max-width: 920px)').matches) $('scene').scrollIntoView({block:'nearest'});
    approachVisitor(visit,position,()=>{
      walker.position.facing=walker.position.x<position[0]?1:-1;
      walker.act(pose,companionActionTime);
      playFriendGesture(id,true);
      visual.friendActivity={visit,pose};
      whisperDue=0; restoreHint();
      setText(controlsHint,line);
      message(line);
    },{separation:pose==='guitar'?115:85});
  }

  function investigateAnomaly() {
    if (!simulation.activeAnomaly()) return;
    walker.cancel(); mapPreview=null;
    showModal('anomaly');
  }

  function interactWithYard(id,x,y,run) {
    const s=simulation.state;
    if (id==='lights') {
      simulation.cycleYardLights();
      return;
    }
    const cues={
      amp:['yard-amp','音箱亮了一下，吐出一小簇温暖的和弦。'],
      chime:['yard-chime','铃兰风铃轻响三声，风把花瓣捎向小径。'],
      'drum-rack':['yard-drum','哒、哒、叮。鼓架上的花也跟着摇了一下。']
    };
    if (cues[id]) {
      visual.yardEffects[id]=visualTime;
      GardenAudio.play(cues[id][0]);
      message(cues[id][1]);
      return;
    }
    leaveBox();
    if (id==='tea') {
      walker.go(...yardFeatures.tea.seat,()=>{
        if (!simulation.restInYard()) return;
        walker.position.facing=-1;
        walker.act('yard-tea',4);
        visual.yardEffects.tea=visualTime;
      },{run});
    } else if (id==='jimihen') {
      const dog=visual.jimihen;
      message('吉米亨正在打盹，波奇轻轻走到它身边。');
      walker.go(...yardFeatures.jimihen.approach,()=>{
        if (visual.jimihen!==dog || !dog.settled) return;
        dog.petted=visualTime;
        visual.yardEffects.jimihen=visualTime;
        walker.position.facing=1;
        walker.act('yard-pet',2.4);
        simulation.petJimihen();
      },{run});
    } else {
      const targetX=Math.max(924,Math.min(1080,x)), targetY=Math.max(532,Math.min(569,y));
      const shoreY=y<550 ? 489 : 614;
      const side=targetX<979 ? -1 : targetX>1027 ? 1 : walker.position.x<targetX ? -1 : 1;
      const shoreX=targetX+side*78;
      walker.go(shoreX,shoreY,()=>{
        walker.position.facing=-side;
        walker.act('yard-feed',.85);
        visual.pondFeed={x:targetX,y:targetY,fromX:walker.position.x-side*15,fromY:walker.position.y-39,at:visualTime};
        message('小锦鲤循着涟漪游来，把水面的阳光啄成了几颗小星星。');
      },{run});
    }
  }

  function canvasAction(x,y,index,run) {
    const s=simulation.state;
    const anomaly=simulation.activeAnomaly();
    if (anomaly && Math.hypot(x-anomaly.point[0],y-anomaly.point[1])<=48) {
      investigateAnomaly();
      return;
    }
    const place=GardenArt.worldHit(x,y,s,visual);
    if (place) {
      if (place.kind==='travel') walkToArea(place.area,run);
      else walkOuting(place.kind,run,place.area);
      return;
    }
    if (simulation.outing) {
      const p=walker.position, scale=GardenArt.playerSize(p.y);
      if (Math.abs(x-p.x)<35*scale && y>p.y-140*scale && y<p.y-7) showModal('bocchi');
      else walker.go(x,y,null,{run});
      return;
    }
    const neighbor=GardenArt.visitorAt(ctx,s,visual,x,y,index);
    if (neighbor) {
      openVisitorDialogue(neighbor,run);
      return;
    }
    if (s.iou) {
      const note=s.iou, [xx,yy]=GardenArt.plotCenter(note.index,s.size);
      if (Math.abs(x-xx)<24 && Math.abs(y-yy)<20) {
        leaveBox(); walker.go(xx-31,yy+20,()=>{if (s.iou===note) simulation.redeem();},{run}); return;
      }
    }
    if ((s.equipped.includes('box') || walker.inBox) && x>985 && x<1088 && y>(walker.inBox?329:365) && y<428) {
      if (walker.inBox) leaveBox();
      else walker.go(1033,424,()=>simulation.toggleBox(),{run});
      return;
    }
    const yardAction=index<0 && GardenArt.yardHit(ctx,s,visual,x,y);
    if (yardAction) {
      interactWithYard(yardAction,x,y,run);
      return;
    }
    if (x>1114 && x<1210 && y>372 && y<440) {
      leaveBox(); walker.go(1128,438,()=>openPanel('craft'),{run}); return;
    }
    const p=walker.position, scale=GardenArt.playerSize(p.y);
    const center=index>=0 ? GardenArt.plotCenter(index,s.size) : null;
    const onCrop=center && Math.hypot(center[0]-x,center[1]-y)<23;
    if (!onCrop && !walker.inBox && Math.abs(x-p.x)<40*scale && y>p.y-145*scale && y<p.y-7) {
      showModal('bocchi'); return;
    }
    if (index>=0) { visitPlot(index,false,false,run); return; }
    if (y>=251) { leaveBox(); walker.go(x,y,null,{run}); }
  }

  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0 || pointer || dialog.hasAttribute('open')) return;
    keyboardMode=false;
    if (event.pointerType==='touch') badgePointer=null;
    const [x,y]=coordinates(event);
    const state=simulation.state;
    const index=GardenArt.plotAt(x,y,state.size);
    const start=simulation.outing||GardenArt.visitorAt(ctx,state,visual,x,y,index)?-1:index;
    pointer={id:event.pointerId,x,y,lastX:x,lastY:y,start,drag:false,queued:false,seen:new Set(),run:event.shiftKey};
    if (typeof canvas.setPointerCapture==='function') {
      try { canvas.setPointerCapture(event.pointerId); }
      catch { /* Pointer capture can be unavailable in a WebView. */ }
    }
  });
  function dragPlant(index) {
    if(index<0 || pointer.seen.has(index)) return;
    pointer.seen.add(index);
    if (!simulation.state.plots[index].crop) {
      visitPlot(index,true,pointer.queued,pointer.run);
      pointer.queued=true;
    }
  }
  function plantAlongDrag(x,y) {
    const dx=x-pointer.lastX, dy=y-pointer.lastY;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/12));
    for(let i=1;i<=steps;i++) {
      dragPlant(GardenArt.plotAt(pointer.lastX+dx*i/steps,pointer.lastY+dy*i/steps,simulation.state.size));
    }
    pointer.lastX=x; pointer.lastY=y;
  }
  canvas.addEventListener('pointermove',event=>{
    const [x,y]=coordinates(event);
    if (event.pointerType!=='touch') badgePointer=[(x-camera.x)*camera.zoom,(y-camera.y)*camera.zoom];
    keyboardMode=false; hover=simulation.outing?-1:GardenArt.plotAt(x,y,simulation.state.size);
    if(!pointer || pointer.id!==event.pointerId || pointer.start<0) return;
    if(!pointer.drag && Math.hypot(x-pointer.x,y-pointer.y)>=12) { pointer.drag=true; dragPlant(pointer.start); }
    if(pointer.drag) plantAlongDrag(x,y);
  });
  window.addEventListener('pointerup',event=>{
    if(!pointer || pointer.id!==event.pointerId) return;
    if(event.isTrusted) GardenAudio.wake();
    if(!dialog.hasAttribute('open')) {
      const [x,y]=coordinates(event);
      mapPreview=null;
      if(!pointer.drag) canvasAction(x,y,GardenArt.plotAt(x,y,simulation.state.size),pointer.run);
      else plantAlongDrag(x,y);
    }
    pointer=null;
  });
  window.addEventListener('pointercancel',event=>{
    if (pointer && pointer.id===event.pointerId) { pointer=null; hover=-1; badgePointer=null; }
  });
  canvas.addEventListener('pointerleave',()=>{hover=-1; badgePointer=null;});
  canvas.addEventListener('blur',()=>{keyboardMode=false;});
  canvas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(event.key)) return;
    event.preventDefault();
    mapPreview=null;
    if(event.isTrusted) GardenAudio.wake();
    if (simulation.outing) {
      const step={ArrowLeft:[-58,0],ArrowRight:[58,0],ArrowUp:[0,-58],ArrowDown:[0,58]}[event.key];
      if (step) {
        const {x,y}=walker.position;
        walker.go(x+step[0],y+step[1]);
      } else investigateAnomaly();
      return;
    }
    keyboardMode=true;
    const s=simulation.state;
    const col=keyboardPlot%s.size,row=Math.floor(keyboardPlot/s.size);
    if(event.key==='ArrowLeft'&&col>0) keyboardPlot--;
    if(event.key==='ArrowRight'&&col<s.size-1) keyboardPlot++;
    if(event.key==='ArrowUp'&&row>0) keyboardPlot-=s.size;
    if(event.key==='ArrowDown'&&row<s.size-1) keyboardPlot+=s.size;
    if(event.key==='Enter'||event.key===' ') visitPlot(keyboardPlot);
    else {
      const plot=s.plots[keyboardPlot];
      message(`第 ${Math.floor(keyboardPlot/s.size)+1} 行第 ${keyboardPlot%s.size+1} 列 · ${plot.crop?`${D.cropById[plot.crop].name}${plot.form?'已成熟':''}`:'空地'}`);
    }
  });

  function updateVisual(dt) {
    const target = GardenArt.theme[simulation.keyPeriod()];
    const weight=reducedMotion.matches ? 1 : 1-Math.exp(-dt*3.5);
    // Interpolate from a fixed palette at the start of each transition to avoid quantization drift.
    if(visual.target!==target) { visual.from={...visual.colors}; visual.target=target; visual.progress=0; }
    visual.progress=Math.min(1,visual.progress+dt/2.2);
    const phase=reducedMotion.matches?1:visual.progress ** 2*(3-2*visual.progress);
    Object.keys(target).forEach(key=>{visual.colors[key]=GardenArt.mix(visual.from[key],target[key],phase);});
    const targets={night:simulation.keyPeriod()==='night',dusk:simulation.keyPeriod()==='dusk',rain:simulation.state.weather==='rain',fog:simulation.state.weather==='fog',cold:coldStrength(),dust:hasSunDust()};
    Object.entries(targets).forEach(([key,on])=>{visual[key]+=(Number(on)-visual[key])*weight;});
    const anomaly=simulation.activeAnomaly();
    if (visual.anomaly!==anomaly) visual.anomalyOpacity=0;
    visual.anomaly=anomaly;
    if (anomaly) visual.anomalyOpacity=reducedMotion.matches?1:Math.min(1,visual.anomalyOpacity+dt*2.8);
  }

  function updateYardEcology(dt) {
    const s=simulation.state, period=simulation.keyPeriod();
    visual.gardenDaylight=s.weather==='clear' && (period==='morning' || period==='afternoon');
    const canStay=s.weather==='clear' && period!=='night' && !visual.ensemble && !s.event;
    if (!canStay) {
      if (visual.jimihen) {
        delete visual.jimihen;
        nextJimihen=simulation.between(125,190);
      }
      return;
    }
    if (dialog.hasAttribute('open')) return;
    if (!visual.jimihen) {
      if (!visual.gardenDaylight || s.map!=='yard') return;
      nextJimihen-=dt;
      if (nextJimihen>0) return;
      visual.jimihen={age:0,petted:-Infinity,visitingFor:simulation.between(55,76)};
    }
    const dog=visual.jimihen;
    dog.age+=dt;
    if (dog.age>=dog.visitingFor+3.4) {
      delete visual.jimihen;
      nextJimihen=simulation.between(125,190);
      return;
    }
    dog.arriving=dog.age<2.7;
    dog.settled=!dog.arriving && dog.age<dog.visitingFor;
    const progress=reducedMotion.matches ? Number(dog.settled) :
      dog.arriving ? easeMotion(dog.age/2.7) : easeMotion((dog.visitingFor+3.4-dog.age)/3.4);
    const {point:[x,y],entry:[fromX,fromY]}=yardFeatures.jimihen;
    dog.x=fromX+(x-fromX)*progress;
    dog.y=fromY+(y-fromY)*progress;
  }

  function updateCamera(dt) {
    if (pointer || dialog.hasAttribute('open')) return;
    const {x,y}=walker.position;
    const target=mapPreview?.target ?? GardenWorld.camera(x,y);
    const weight=reducedMotion.matches ? 1 : 1-Math.exp(-dt*(mapPreview?5:8));
    camera.x+=Math.abs(target.x-camera.x)<.1 ? target.x-camera.x : (target.x-camera.x)*weight;
    camera.y+=Math.abs(target.y-camera.y)<.1 ? target.y-camera.y : (target.y-camera.y)*weight;
  }

  function updateLandmarkBadges(dt) {
    const {W,H}=GardenArt, {x,y}=walker.position, {zoom}=camera;
    const blocked=dialog.hasAttribute('open');
    const mouse=blocked?null:badgePointer;
    const focus=blocked?null:document.activeElement;
    const weight=reducedMotion.matches?1:1-Math.exp(-dt*9);
    for (const badge of visual.landmarkBadges.values()) {
      const {bounds,point,control}=badge;
      const left=(bounds.x-camera.x)*zoom, top=(bounds.y-camera.y)*zoom;
      const right=left+bounds.width*zoom, bottom=top+bounds.height*zoom;
      const visible=left>=0 && right<=W && top>=0 && bottom<=H;
      if (control.hidden===visible) control.hidden=!visible;
      if (visible) {
        const position=`${Math.round(left)}:${Math.round(top)}`;
        if (position!==badge.position) {
          control.style.left=`${left/W*100}%`; control.style.top=`${top/H*100}%`;
          control.style.width=`${(right-left)/W*100}%`; control.style.height=`${(bottom-top)/H*100}%`;
          badge.position=position;
        }
      }
      const hovered=mouse && mouse[0]>=left && mouse[0]<=right && mouse[1]>=top && mouse[1]<=bottom;
      const near=easeMotion((190-Math.hypot(x-point[0],y-point[1]))/72);
      const target=.78+.20*(hovered || focus===control ? 1 : near);
      badge.opacity+=(target-badge.opacity)*weight;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if(document.hidden || restoringSave || now-lastDraw<15) return;
    const dt=Math.min(.12,Math.max(0,(now-lastFrame)/1000));
    const wasOnStage=ensembleOnStage(visual);
    lastFrame=now; lastDraw=now; visualTime+=dt; visual.time=visualTime;
    if (reducedMotion.matches && !visual.ensemble) visual.ensembleExit=-Infinity;
    if (visual.outingMotion && visualTime-visual.outingMotion.at>=2.6) {
      delete visual.outingMotion;
      restoreHint();
    }
    if (visitorApproach && visitorApproach.arrive!==walker.goal?.arrive) visitorApproach=null;
    const activity=visual.friendActivity;
    if (activity && (activity.visit!==simulation.state.visitor || !walker.hold || walker.pose!==activity.pose || simulation.isEnsembleActive())) {
      delete visual.friendActivity;
      restoreHint();
    }
    visual.approachingVisitor=dialog.hasAttribute('open')?null:visitorApproach?.visit;
    visual.heldVisitor=modal==='visitor' && dialog.hasAttribute('open') ? visitorText?.visit : visual.approachingVisitor || visual.friendActivity?.visit;
    if(!simulation.state.event && modal!=='anomaly' && modal!=='midnight-encore') {
      simulation.tick(dt,visual.heldVisitor,modal!=='settings' && modal!=='import-confirm');
    }
    syncEnsemble();
    const wasEating=walker.pose==='meal';
    const previousDistrict=simulation.state.map;
    const run=simulation.practiceRun;
    const outingAnimation=['outing-photo','outing-practice'].includes(modal) && walker.hold>0 && !walker.goal && !walker.queue.length;
    walker.tick(dt,dialog.hasAttribute('open') && !run && !outingAnimation);
    if (run) {
      simulation.advancePracticeOrder(dt);
      if (!simulation.practiceRun) walker.act('idle');
    }
    if (simulation.state.map!==previousDistrict) {
      hover=-1; whisperDue=0; restoreHint(); renderPanel();
    } else if (simulation.outing && wasOnStage!==ensembleOnStage(visual)) {
      renderPanel();
    }
    updateCamera(dt);
    if (now>=nextNatureMix) {
      syncNature();
      nextNatureMix=now+200;
    }
    if (!dialog.hasAttribute('open') && !walker.goal && !walker.queue.length && !mapPreview && simulation.canPlayMidnightEncore()) {
      showModal('midnight-encore');
    }
    if (visual.encore) {
      visual.encore.elapsed=(now-visual.encore.startedAt)/1000;
      if (visual.encore.elapsed>=D.midnightEncore.duration) delete visual.encore;
    }
    updateRhythm(now);
    renderWaypoints(); renderOverview(); renderStatus(); renderSceneActions(); updateJournalBanner(now); updateWhisper(now);
    if (now>=nextMealTimer || (wasEating && walker.pose!=='meal')) {
      activeMeals(); updateOutingTimers(); nextMealTimer=now+250;
    }
    if (!mealReceipt.hidden && visualTime>=visual.mealReceiptUntil) mealReceipt.hidden=true;
    updateVisual(dt);
    updateYardEcology(dt);
    updateLandmarkBadges(dt);
    GardenArt.updateActors(walker,simulation.state,visualTime,visual,dt,reducedMotion.matches);
    if (fieldEffects.length) fieldEffects=fieldEffects.filter(effect=>visualTime-effect.at<1.4);
    const canvasDpr=Math.min(2,window.devicePixelRatio || 1);
    scaleCanvas(canvas,ctx,GardenArt.W,GardenArt.H,canvasDpr);
    GardenArt.draw(ctx,paper,simulation.state,visualTime,visual,keyboardMode?keyboardPlot:hover,fieldEffects,reducedMotion.matches,walker);
    // Hit tests use logical world coordinates between frames.
    ctx.setTransform(1,0,0,1,0,0);
    if (modal==='bocchi') {
      const stamp=$('outfit-preview');
      if (stamp) drawOutfitPortrait(stamp);
    } else if (modal==='visitor'||modal==='outing-talk') {
      const stamp=$('dialog-content').querySelector('[data-friend-icon]');
      if (stamp) drawFriendPortrait(stamp,true);
    }
    if(now-lastSave>=5000) { simulation.save(); lastSave=now; }
  }

  document.addEventListener('visibilitychange',()=>{
    if (restoringSave) return;
    if(document.hidden) {
      hiddenAt=Date.now();
      if (simulation.practiceRun) { cancelPracticeOrder(); renderModal(); }
      if (modal==='outing-rhythm' && rhythm && !rhythm.done) { rhythm=null; renderModal(); }
      pauseJournalBanner();
      whisperDue=0; restoreHint();
      simulation.save();
    }
    else if(hiddenAt!==null) {
      simulation.offline((Date.now()-hiddenAt)/1000);
      hiddenAt=null; lastFrame=performance.now(); lastSave=lastFrame;
      simulation.save(); syncEnsemble(); renderAll();
    }
  });
  dialog.addEventListener('keydown',event=>{
    if (!nativeDialog && event.key==='Tab') {
      const controls=Array.from(dialog.querySelectorAll('button, select, textarea, input, a[href]'))
        .filter(control=>!control.disabled && control.tabIndex>=0 && control.getClientRects().length);
      const index=controls.indexOf(document.activeElement);
      if (index<0 || (event.shiftKey?index===0:index===controls.length-1)) {
        event.preventDefault();
        (controls[event.shiftKey?controls.length-1:0] || dialog).focus();
      }
    }
    if (event.code!=='Space' || modal!=='outing-rhythm' || !rhythm || rhythm.done) return;
    event.preventDefault();
    if (!event.repeat) tapRhythm();
  });
  window.addEventListener('pagehide',()=>{if(hiddenAt===null && !restoringSave) simulation.save();});
  initials();
})();
