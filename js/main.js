/* ---------- Navigation ---------- */
const slides=document.querySelectorAll('section.slide');let i=0;n=slides.length;
const fill=document.getElementById('fill'),counter=document.getElementById('counter');
const btnPrev=document.getElementById('btnPrev'),btnNext=document.getElementById('btnNext');
function update(){
  slides.forEach((s,k)=>s.classList.toggle('active',k===i));
  if(fill) fill.style.width=((i+1)/n*100)+'%';
  if(counter) counter.textContent=String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
  if(btnPrev) btnPrev.disabled=i===0;
  if(btnNext) btnNext.disabled=i===n-1;
}
if(btnNext) btnNext.onclick=()=>{if(i<n-1){i++;update()}};
if(btnPrev) btnPrev.onclick=()=>{if(i>0){i--;update()}};
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key===' '){if(i<n-1){i++;update()}}
  if(e.key==='ArrowLeft'){if(i>0){i--;update()}}
});
update();

/* ---------- Floating toolbar (state selection) ---------- */
const tb=document.getElementById('car-toolbar');
const selName=document.getElementById('car-sel-name');
const tbBtns=tb.querySelectorAll('button');
let selectedCard=null;

function select(cardEl,label){
  if(selectedCard===cardEl) return;
  if(selectedCard) selectedCard.classList.remove('selected');
  selectedCard=cardEl;
  if(!cardEl){ tb.classList.remove('open'); if(selName) selName.textContent='Card —'; return; }
  cardEl.classList.add('selected');
  tb.classList.add('open');
  if(selName) selName.textContent=label+' · selected';
  tbBtns.forEach(b=>b.classList.remove('active'));
  tbBtns[0].classList.add('active');
}
tbBtns.forEach(b=>{
  b.onclick=()=>{
    if(!selectedCard) return;
    tbBtns.forEach(bb=>bb.classList.remove('active'));
    b.classList.add('active');
    if(selName) selName.textContent=selectedCard.dataset.label+' · '+b.textContent;
  };
});

/* ---------- ASCII Fish background (Canvas) ---------- */
/* Replicates the keycap ASCII fish: a koi-shaped tile field of ASCII characters
   that continuously morph and swim against a dark background. */
(function(){
  const canvas=document.getElementById('fish-bg');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  let width,height;
  function resize(){ width=canvas.width=innerWidth; height=canvas.height=innerHeight; }
  window.addEventListener('resize',resize); resize();

  const CHARS='@#S%?*+;:,.-'.split('');
  const COLORS=['#ffffff','#92a5bf','#7687a0','#5f697b','#434d5e'];
  const FONT='14px "Courier New",Monaco,monospace';
  const CELL=16; // cell size in px

  // Build a koi fish shape as a set of relative (x,y) offsets.
  // Body is an elongated ellipse; tail fans out; fins on top/bottom.
  function makeFishBody(cx,cy,scale,undulate){
    const pts=[];
    const rx=42*scale, ry=20*scale;
    // Body tiles on an elliptical grid
    for(let ty=-ry; ty<=ry; ty+=CELL*0.55){
      for(let tx=-rx; tx<=rx; tx+=CELL*0.5){
        const norm=Math.sqrt((tx/rx)**2+(ty/ry)**2);
        if(norm>1) continue;
        // Undulation: shift x based on y and time
        const wave=Math.sin(ty/ry*Math.PI+undulate)*6*scale;
        const px=cx+tx+wave;
        const py=cy+ty;
        pts.push({x:px,y:py,baseX:tx,baseY:ty});
      }
    }
    // Tail (split fin at back)
    for(let ty=-ry*0.9; ty<=ry*0.9; ty+=CELL*0.5){
      for(let tx=-rx*1.1; tx<=-rx*0.85; tx+=CELL*0.45){
        const wave=Math.sin(ty/ry*Math.PI*2+undulate)*4*scale;
        pts.push({x:cx+tx+wave,y:cy+ty,baseX:tx,baseY:ty});
      }
    // Top fin
    }
    for(let ty=-ry*1.1; ty<=-ry*0.6; ty+=CELL*0.5){
      for(let tx=-rx*0.4; tx<=rx*0.4; tx+=CELL*0.5){
        pts.push({x:cx+tx,y:cy+ty,baseX:tx,baseY:ty});
      }
    }
    // Bottom fin
    for(let ty=ry*0.6; ty<=ry*1.1; ty+=CELL*0.5){
      for(let tx=-rx*0.4; tx<=rx*0.4; tx+=CELL*0.5){
        pts.push({x:cx+tx,y:cy+ty,baseX:tx,baseY:ty});
      }
    }
    return pts;
  }

  const fishCount=3;
  const fish=[];
  for(let k=0;k<fishCount;k++){
    fish.push({
      x:Math.random()*width,
      y:Math.random()*height,
      vx:0.15+Math.random()*0.25,
      vy:(Math.random()-0.5)*0.15,
      scale:0.6+Math.random()*0.6,
      phase:Math.random()*Math.PI*2,
      flip:Math.random()>0.5?1:-1
    });
  }

  let time=0;
  function draw(){
    ctx.clearRect(0,0,width,height);
    time+=0.015;

    fish.forEach((f,fi)=>{
      f.x+=f.vx*f.flip;
      f.y+=f.vy;
      if(f.x>width+80) f.x=-80;
      if(f.x<-80) f.x=width+80;
      if(f.y>height+60) f.y=-60;
      if(f.y<-60) f.y=height+60;

      const undulate=time*2+fi*2;
      const pts=makeFishBody(f.x,f.y,f.scale,undulate);

      // Assign characters based on position in fish
      pts.forEach((p,j)=>{
        const charIdx=((j*7+fi*3+Math.floor(time*3))%CHARS.length);
        const colorIdx=((j*5+fi*2+Math.floor(time*2))%COLORS.length);
        const cx=Math.round(p.x/CELL)*CELL;
        const cy=Math.round(p.y/CELL)*CELL;
        // Only draw if on cell grid (gives keycap tile look)
        if(Math.abs(p.x-cx)<CELL*0.5 && Math.abs(p.y-cy)<CELL*0.5){
          ctx.fillStyle=COLORS[colorIdx];
          ctx.font=FONT;
          ctx.fillText(CHARS[charIdx],cx,cy);
        }
      });
    });
    raf=requestAnimationFrame(draw);
  }
  let raf=requestAnimationFrame(draw);
})();
