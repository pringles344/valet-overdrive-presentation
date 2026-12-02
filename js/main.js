/* ---------- reveal.js init ---------- */
if(window.Reveal){
  Reveal.initialize({
    width:1280, height:720,
    margin:0.06,
    center:true,
    transition:'fade', transitionSpeed:'fast',
    controls:true, progress:true, slideNumber:'c/t',
    hash:true, fragments:true,
    keyboard:true, overview:true, touch:true
  }).then(()=>{});
}
window.addEventListener('load',()=>{});

/* ---------- ASCII Car Lot background (Canvas) ----------
   A parking lot drawn in keycap-style ASCII character tiles: cars made of
   colorful character tiles drive in from the lane, park nose-in, then leave. */
(function(){
  const canvas=document.getElementById('fish-bg');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  let W,H,COLS,ROWS;
  const CELL=10;
  const RAMP=' .oO:-=+*xX&%$#@'.split('');     // luminance ramp dark -> bright
  const KEYCAPS=['#4a7fd4','#6abf69','#e05555','#e0a030','#b06ab0','#ffffff','#5f9fd4','#d4a03d'];
  const BG='#050b11';
  const BL=82, BH=40;                            // car body half-length/half-height (px)
  const CAR_RAD=BL*1.15;                         // rotation-safe cull radius (BL is the long axis)

  function resize(){ W=canvas.width=innerWidth; H=canvas.height=innerHeight;
    COLS=Math.ceil(W/CELL)+1; ROWS=Math.ceil(H/CELL)+1; }
  window.addEventListener('resize',resize); resize();

  function hash2(a,b){ const h=(a*374761393+b*668265263)|0; let x=(h^(h>>13))|0;
    x=Math.imul(x,1274126177)|0; return ((x^(x>>16))>>>0)/4294967295; }

  // ---- Car shape (top-down, nose to local +x) ----
  // Returns {lum, kind}: kind ∈ body|cabin|glass|wheel|head|tail
  function carLumAt(x,y){
    const ay=Math.abs(y);
    let lum=0, kind='body';
    // BODY — flat body with tapered nose
    const hh=(xx)=>xx>0.82 ? 0.5*(1-(xx-0.82)/0.18*0.72) : 0.5;
    if(x>=-1 && x<=1){
      const h=hh(x);
      if(ay<=h){ lum=0.62+0.38*(1-(y+h)/(2*h)); kind='body'; }
    }
    // CABIN / roof — slightly inset central box
    if(x>=-0.58 && x<=0.30 && ay<=0.40){ lum=0.46; kind='cabin'; }
    // WINDSHIELD + rear glass — darker bands
    if(x>0.30 && x<=0.55 && ay<=0.37){ lum=0.30; kind='glass'; }
    if(x>=-0.80 && x<-0.58 && ay<=0.37){ lum=0.30; kind='glass'; }
    // WHEELS — four dark blocks
    const wheel=(wx,wy)=>Math.abs(x-wx)<0.15 && Math.abs(y-wy)<0.12;
    if(wheel(0.62,0.5)||wheel(0.62,-0.5)||wheel(-0.62,0.5)||wheel(-0.62,-0.5)) return {lum:0.10,kind:'wheel'};
    // HEADLIGHTS — bright at the nose
    if(x>0.96 && ay>0.18 && ay<=0.34) return {lum:1.3,kind:'head'};
    // TAILLIGHTS — red at the rear
    if(x<-0.96 && ay>0.20 && ay<=0.34) return {lum:1.0,kind:'tail'};
    return {lum, kind};
  }

  // ---- Stall layout ----
  let stalls=[], laneY=0, stallY=0;
  function layout(){
    laneY=H*0.74; stallY=H*0.26;
    const spacing=BL*2.7;
    const n=Math.max(3,Math.floor((W-120)/spacing));
    const startX=(W-(n-1)*spacing)/2;
    stalls=[];
    for(let k=0;k<n;k++) stalls.push({x:startX+k*spacing, occupied:false});
  }
  layout(); window.addEventListener('resize',layout);

  // ---- Cars: state machine driveIn -> turnIn -> parked -> turnOut -> driveOut ----
  const DUR={driveIn:2.2, turnIn:1.2, parked:4.5+Math.random()*3, turnOut:1.2, driveOut:3.0};
  const cars=[];
  function spawnCar(i){
    const stall=stalls[i%stalls.length];
    cars[i]={
      stall, state:'driveIn', t:0, dur:DUR, x:-140, y:laneY, angle:0,
      cx:-140, cy:laneY, phase:i*1.7, bob:Math.random()*6.28, hue:Math.floor(Math.random()*KEYCAPS.length)
    };
  }
  for(let i=0;i<5;i++) spawnCar(i);
  // stagger initial states so the lot looks alive immediately
  [['turnIn',0.6],['parked',3.1],['driveOut',0.5],['parked',1.6],['turnIn',0.2]].forEach((s,i)=>{
    if(cars[i]){ cars[i].state=s[0]; cars[i].t=s[1]; }
  });

  function lerp(a,b,t){ return a+(b-a)*t; }
  function ease(t){ return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2; }

  let time=0;
  let glyphCount=0;
  function draw(){
    ctx.fillStyle=BG; ctx.fillRect(0,0,W,H);
    glyphCount=0;
    time+=0.016;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const FONTPX=CELL;
    ctx.font='bold '+FONTPX+'px "Courier New",Monaco,monospace';
    if(window.__lotDebug!==true){ window.__lotDebug=true;
      window.__lot={W,H,COLS,ROWS,CELL,BL,BH,stalls:stalls.length,stallX:stalls.map(s=>Math.round(s.x)),laneY:Math.round(laneY),stallY:Math.round(stallY),cars:cars.map(c=>({s:c.state,x:Math.round(c.cx),y:Math.round(c.cy)}))};
    }

    // ---- static lot markings (drawn as dim ASCII tiles) ----
    const markings=[]; // {x,y,ch,color,alpha}
    // stall bay lines + back curb
    stalls.forEach((s,k)=>{
      for(let yy=stallY-BH*1.5; yy<=laneY-BH*0.9; yy+=CELL){
        markings.push({x:s.x-BL*1.25, y:yy, ch:'|', color:'#46587a', alpha:0.7});
        markings.push({x:s.x+BL*1.25, y:yy, ch:'|', color:'#46587a', alpha:0.7});
      }
      // stall number tag
      markings.push({x:s.x, y:laneY-BH*1.15, ch:String.fromCharCode(65+k), color:'#8da6bd', alpha:0.8});
    });
    // back curb line
    for(let xx=0; xx<=W; xx+=CELL) markings.push({x:xx, y:stallY-BH*1.75, ch:'_', color:'#54668a', alpha:0.6});
    // lane dashes
    for(let xx=CELL; xx<=W; xx+=CELL*3){ markings.push({x:xx, y:laneY, ch:'-', color:'#5a6e8e', alpha:0.7}); }
    // entrance marker left
    for(let yy=laneY-3*CELL; yy<=laneY+3*CELL; yy+=CELL) markings.push({x:6, y:yy, ch:':', color:'#7a8ba8', alpha:0.7});

    markings.forEach(m=>{
      const gx=Math.round(m.x/CELL)*CELL, gy=Math.round(m.y/CELL)*CELL;
      ctx.fillStyle=m.color; ctx.globalAlpha=m.alpha;
      ctx.fillText(m.ch,gx,gy); ctx.globalAlpha=1;
      glyphCount++;
    });

    // ---- cars ----
    for(let i=0;i<cars.length;i++){
      const c=cars[i];
      c.t+=0.016;
      const stallX=c.stall.x;
      // state transitions
      if(c.state==='driveIn'){
        const p=Math.min(1,c.t/c.dur.driveIn);
        c.x=lerp(-140,stallX-BL*0.4,ease(p)); c.y=laneY; c.angle=0;
        if(p>=1){ c.state='turnIn'; c.t=0; }
      } else if(c.state==='turnIn'){
        const p=Math.min(1,c.t/c.dur.turnIn);
        c.x=stallX; c.y=lerp(laneY,stallY,ease(p)); c.angle=lerp(0,-Math.PI/2,ease(p));
        if(p>=1){ c.state='parked'; c.t=0; }
      } else if(c.state==='parked'){
        const p=Math.min(1,c.t/c.dur.parked);
        c.x=stallX+Math.sin(time*1.4+c.bob)*1.6;
        c.y=stallY+Math.sin(time*1.1+c.bob)*2.2; c.angle=-Math.PI/2;
        if(p>=1){ c.state='turnOut'; c.t=0; }
      } else if(c.state==='turnOut'){
        const p=Math.min(1,c.t/c.dur.turnOut);
        c.y=lerp(stallY,laneY,ease(p)); c.x=stallX; c.angle=lerp(-Math.PI/2,0,ease(p));
        if(p>=1){ c.state='driveOut'; c.t=0; }
      } else if(c.state==='driveOut'){
        const p=Math.min(1,c.t/c.dur.driveOut);
        c.x=lerp(stallX,W+160,ease(p)); c.y=laneY; c.angle=0;
        if(p>=1){ c.state='driveIn'; c.t=0; c.dur.parked=4.5+Math.random()*3; }
      }
      c.cx=c.x; c.cy=c.y;
    }

    // ---- draw the tile field ----
    for(let ry=0; ry<ROWS; ry++){
      const py=ry*CELL+CELL/2;
      for(let rx=0; rx<COLS; rx++){
        const px=rx*CELL+CELL/2;
        let hit=null, bestLum=0;
        for(let i=0;i<cars.length;i++){
          const c=cars[i];
          // Rotation-safe cull: the long axis is BL, so cull on a BL-based square
          if(px<c.cx-CAR_RAD||px>c.cx+CAR_RAD||py<c.cy-CAR_RAD||py>c.cy+CAR_RAD) continue;
          const dx=px-c.cx, dy=py-c.cy;
          const cos=Math.cos(c.angle), sin=Math.sin(c.angle);
          const lx=( dx*cos+dy*sin)/BL;
          const ly=(-dx*sin+dy*cos)/BH;
          if(lx<-1.05||lx>1.05) continue;
          const r=carLumAt(lx,ly);
          if(r.lum>bestLum){ bestLum=r.lum; hit=r; }
        }
        const h=hash2(rx,ry);
        const morphT=Math.floor(time*3.0+h*7);
        if(hit && bestLum>0.03){
          const idx=Math.min(RAMP.length-1,Math.floor(bestLum*RAMP.length*0.98));
          const ch=RAMP[idx];
          if(ch!==' '){
            let col;
            switch(hit.kind){
              case 'head': col='#ffffff'; break;
              case 'tail': col='#e05555'; break;
              case 'wheel': col='#3a4a5e'; break;
              case 'cabin': col='#e8ecf2'; break;
              case 'glass': col='#7687a0'; break;
              default: col=KEYCAPS[Math.floor(h*KEYCAPS.length+morphT*0.4)%KEYCAPS.length];
            }
            ctx.fillStyle=col;
            ctx.globalAlpha=Math.min(1,Math.max(0.62,bestLum*1.2));
            ctx.fillText(ch,px,py);
            ctx.globalAlpha=1;
            glyphCount++;
          }
        } else {
          // background field: sparse dim drifting tiles
          const fieldN=Math.sin(rx*0.31+time*0.55)*Math.cos(ry*0.27-time*0.35)+Math.sin((rx+ry)*0.17+time*0.8);
          if(fieldN>0.62){
            const dimR=' .-:'.split('');
            const dc=dimR[Math.floor(h*dimR.length+morphT)%dimR.length];
            if(dc!==' '){
              ctx.fillStyle=h>0.7?'#3a4a5e':'#232f40';
              ctx.globalAlpha=(fieldN-0.62)*1.2;
              ctx.fillText(dc,px,py); ctx.globalAlpha=1;
              glyphCount++;
            }
          }
        }
      }
    }
    raf=requestAnimationFrame(draw);
    if(window.__lot) window.__lot.glyphs=glyphCount;
  }
  let raf=requestAnimationFrame(draw);
})();