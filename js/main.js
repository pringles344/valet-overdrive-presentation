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
  });
}

/* ---------- Vector car lot background (Canvas 2D) ----------
   A dark parking lot rendered in clean vector shapes: cars drive in from the
   lane, arc into their stalls nose-up, wait, then pull out and leave. */
(function(){
  const canvas=document.getElementById('lot-bg');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  window.__lotError=null;
  try{
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W,H,DPR;
  function resize(){
    DPR=Math.min(devicePixelRatio||1,2);
    W=innerWidth; H=innerHeight;
    canvas.width=W*DPR; canvas.height=H*DPR;
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  window.addEventListener('resize',resize); resize();

  // roundRect fallback
  function rr(x,y,w,h,r){
    if(ctx.roundRect){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); return; }
    r=Math.min(r,w/2,h/2); ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }

  const CAR_COLORS=['#e05555','#4a7fd4','#6abf69','#e0a030','#b06ab0','#e8ecf2','#d4843a','#5fb4c9'];
  const BG='#050b11';

  // ---- layout ----
  let stalls=[], laneY=0, stallY=0;
  function layout(){
    stallY=H*0.27; laneY=H*0.64;
    const CL=Math.min(170, W*0.17), CW=CL*0.46;
    const spacing=CL*1.34;
    const n=Math.max(3,Math.floor((W-CL)/spacing));
    const startX=(W-(n-1)*spacing)/2;
    stalls=[];
    for(let k=0;k<n;k++) stalls.push({x:startX+k*spacing, id:String.fromCharCode(65+k)});
    window.__CL=CL;
  }
  layout(); window.addEventListener('resize',()=>{resize(); layout(); cars.forEach((c,i)=>c.stall=stalls[i%stalls.length]);});

  // ---- cars ----
  let time=0, last=0;
  const DUR={drive:3.4, park:1.6, wait:5.0+Math.random()*4, pull:1.6, exit:3.6};
  const cars=[];
  function spawn(i){
    const stall=stalls[i%stalls.length];
    return {stall, state:'drive', t:0, dur:DUR, x:-200, y:laneY, ang:0,
      color:CAR_COLORS[i%CAR_COLORS.length], phase:Math.random()*Math.PI*2};
  }
  for(let i=0;i<Math.min(5,stalls.length);i++) cars.push(spawn(i));
  if(reduced){
    cars.forEach(c=>{ c.state='wait'; c.x=c.stall.x; c.y=stallY; c.ang=-Math.PI/2; });
  } else {
    [['drive',1.2],['park',0.5],['wait',2.8],['park',1.0],['drive',2.4]].forEach((s,i)=>{
      if(cars[i]){ cars[i].state=s[0]; cars[i].t=s[1]; }
    });
  }

  function lerp(a,b,t){ return a+(b-a)*t; }
  function ease(t){ return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }

  function updateCars(dt){
    for(const c of cars){
      c.t+=dt;
      const sx=c.stall.x, R=laneY-stallY;
      if(c.state==='drive'){
        const p=Math.min(1,c.t/c.dur.drive);
        c.x=lerp(-200,sx+R*0.55,ease(p)); c.y=laneY; c.ang=0;
        if(p>=1){ c.state='park'; c.t=0; }
      } else if(c.state==='park'){
        const p=Math.min(1,c.t/c.dur.park);
        // smooth quarter-turn into the stall via quadratic bezier
        const e=ease(p);
        const A={x:sx+R*0.55,y:laneY}, C={x:sx+R*1.15,y:laneY-R*0.75}, B={x:sx,y:stallY};
        const mt=1-e;
        c.x=mt*mt*A.x+2*mt*e*C.x+e*e*B.x;
        c.y=mt*mt*A.y+2*mt*e*C.y+e*e*B.y;
        c.ang=lerp(0,-Math.PI/2,e);
        if(p>=1){ c.state='wait'; c.t=0; }
      } else if(c.state==='wait'){
        const p=Math.min(1,c.t/c.dur.wait);
        c.x=sx+Math.sin(time*1.3+c.phase)*1.8;
        c.y=stallY+Math.sin(time*0.9+c.phase)*2.4;
        c.ang=-Math.PI/2;
        if(p>=1){ c.state='pull'; c.t=0; }
      } else if(c.state==='pull'){
        const p=Math.min(1,c.t/c.dur.pull);
        const e=ease(p);
        const A={x:sx,y:stallY}, C={x:sx-R*0.55,y:stallY+R*0.7}, B={x:sx+R*0.55,y:laneY};
        const mt=1-e;
        c.x=mt*mt*A.x+2*mt*e*C.x+e*e*B.x;
        c.y=mt*mt*A.y+2*mt*e*C.y+e*e*B.y;
        c.ang=lerp(-Math.PI/2,0,e);
        if(p>=1){ c.state='exit'; c.t=0; }
      } else if(c.state==='exit'){
        const p=Math.min(1,c.t/c.dur.exit);
        c.x=lerp(sx+R*0.55,W+220,ease(p)); c.y=laneY; c.ang=0;
        if(p>=1){ c.state='drive'; c.t=0; c.dur.wait=5.0+Math.random()*4; }
      }
    }
  }

  // ---- drawing ----
  function drawFloor(){
    ctx.fillStyle=BG; ctx.fillRect(0,0,W,H);
    // asphalt base
    ctx.fillStyle='#0a1622'; ctx.fillRect(0,0,W,H);
    // subtle grid texture
    ctx.strokeStyle='rgba(146,165,191,0.045)'; ctx.lineWidth=1;
    for(let x=0;x<W;x+=48){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for(let y=0;y<H;y+=48){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    // light pools (ceiling lamps)
    [[0.15,0.1],[0.5,0.06],[0.85,0.1],[0.32,0.5],[0.68,0.5],[0.15,0.75],[0.85,0.75]].forEach(([fx,fy])=>{
      const g=ctx.createRadialGradient(W*fx,H*fy,0,W*fx,H*fy,230);
      g.addColorStop(0,'rgba(255,244,214,0.055)'); g.addColorStop(1,'rgba(255,244,214,0)');
      ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    });
    // back wall / curb
    ctx.fillStyle='#101d2e'; ctx.fillRect(0,0,W,stallY-52);
    ctx.fillStyle='#16263c'; ctx.fillRect(0,stallY-52,W,6);
    // stalls + bay lines
    const CL=window.__CL||170, CW=CL*0.46;
    stalls.forEach(s=>{
      ctx.strokeStyle='rgba(146,165,191,0.5)'; ctx.lineWidth=2;
      [-CW/2-6, CW/2+6].forEach(ox=>{
        ctx.beginPath(); ctx.moveTo(s.x+ox, stallY-34); ctx.lineTo(s.x+ox, laneY-6); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(s.x-CW/2-6, laneY-6); ctx.lineTo(s.x+CW/2+6, laneY-6); ctx.stroke();
      // stall id
      ctx.fillStyle='rgba(146,165,191,0.55)';
      ctx.font='600 13px "Instrument Sans",sans-serif'; ctx.textAlign='center';
      ctx.fillText(s.id, s.x, stallY-44);
    });
    // lane dashes
    ctx.strokeStyle='rgba(224,160,48,0.5)'; ctx.lineWidth=3; ctx.setLineDash([26,20]);
    ctx.beginPath(); ctx.moveTo(0,laneY+40); ctx.lineTo(W,laneY+40); ctx.stroke();
    ctx.setLineDash([]);
    // entrance arrow
    ctx.fillStyle='rgba(224,160,48,0.65)';
    ctx.beginPath(); ctx.moveTo(10,laneY-14); ctx.lineTo(34,laneY); ctx.lineTo(10,laneY+14); ctx.closePath(); ctx.fill();
  }

  function drawCar(c){
    const CL=window.__CL||170, CW=CL*0.46;
    ctx.save();
    ctx.translate(c.x,c.y);
    ctx.rotate(c.ang);
    const L=CL, Wd=CW;
    // ground shadow
    ctx.fillStyle='rgba(0,0,0,0.4)';
    rr(-L/2+5, -Wd/2+9, L, Wd, 16); ctx.fill();
    // wheels
    ctx.fillStyle='#0a0d13';
    rr(-L*0.34, -Wd/2-5, 22, 9, 4); ctx.fill();
    rr( L*0.12, -Wd/2-5, 22, 9, 4); ctx.fill();
    rr(-L*0.34,  Wd/2-4, 22, 9, 4); ctx.fill();
    rr( L*0.12,  Wd/2-4, 22, 9, 4); ctx.fill();
    // body
    const grad=ctx.createLinearGradient(0,-Wd/2,0,Wd/2);
    grad.addColorStop(0,c.color); grad.addColorStop(1,shade(c.color,-26));
    ctx.fillStyle=grad;
    rr(-L/2, -Wd/2, L, Wd, 16); ctx.fill();
    // top highlight
    ctx.fillStyle='rgba(255,255,255,0.12)';
    rr(-L/2+7, -Wd/2+5, L-14, Wd*0.20, 10); ctx.fill();
    // cabin (roof)
    ctx.fillStyle=shade(c.color,-38);
    rr(-L*0.20, -Wd*0.38, L*0.44, Wd*0.76, 10); ctx.fill();
    // windshield
    ctx.fillStyle='rgba(146,165,191,0.6)';
    rr( L*0.24, -Wd*0.33, 16, Wd*0.66, 6); ctx.fill();
    // rear window
    ctx.fillStyle='rgba(146,165,191,0.4)';
    rr(-L*0.32, -Wd*0.30, 12, Wd*0.60, 6); ctx.fill();
    // headlights
    ctx.fillStyle='#fff6d8';
    rr( L*0.465, -Wd*0.40, 10, 15, 3); ctx.fill();
    rr( L*0.465,  Wd*0.25, 10, 15, 3); ctx.fill();
    // taillights
    ctx.fillStyle='#ff4d4d';
    rr(-L*0.49, -Wd*0.42, 7, 13, 3); ctx.fill();
    rr(-L*0.49,  Wd*0.29, 7, 13, 3); ctx.fill();
    // headlight beams while moving
    if(c.state==='drive'||c.state==='park'||c.state==='pull'){
      const beamLen=(c.state==='drive')?150:70;
      const g=ctx.createLinearGradient(L*0.5,0,L*0.5+beamLen,0);
      g.addColorStop(0,'rgba(255,246,216,0.20)'); g.addColorStop(1,'rgba(255,246,216,0)');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(L*0.5,-Wd*0.3); ctx.lineTo(L*0.5+beamLen,-Wd*0.75);
      ctx.lineTo(L*0.5+beamLen, Wd*0.75); ctx.lineTo(L*0.5, Wd*0.3); ctx.closePath(); ctx.fill();
    }
    // taillight glow on exit
    if(c.state==='exit'||c.state==='pull'){
      ctx.fillStyle='rgba(255,77,77,0.28)';
      rr(-L*0.49-12, -Wd*0.44, 12, Wd*0.88, 6); ctx.fill();
    }
    ctx.restore();
  }

  function shade(hex,amt){
    const n=parseInt(hex.slice(1),16);
    const r=Math.max(0,Math.min(255,(n>>16)+amt));
    const g=Math.max(0,Math.min(255,((n>>8)&255)+amt));
    const b=Math.max(0,Math.min(255,(n&255)+amt));
    return 'rgb('+r+','+g+','+b+')';
  }

  function frame(ts){
    const dt=Math.min(0.05,(ts-last)/1000||0.016); last=ts; time+=dt;
    drawFloor();
    if(!reduced) updateCars(dt);
    else { /* static: cars parked */ }
    cars.forEach(drawCar);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  }catch(e){ window.__lotError=e.message+' @ '+(e.stack||'').split('\\n')[1]; }
})();