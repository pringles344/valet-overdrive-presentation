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
  const CELL=14; // keycap tile size in px
  const FONT=CELL+'px "Courier New",Monaco,monospace';

  // Build a koi fish shape: dense keycap tiles on a 14px grid.
  // Body ellipse + split tail fan + top/bottom fins.
  function makeFishBody(cx,cy,scale,undulate){
    const pts=[];
    const rx=44*scale, ry=20*scale;
    // Body — dense grid with undulation
    for(let ty=-ry; ty<=ry; ty+=CELL){
      for(let tx=-rx; tx<=rx; tx+=CELL){
        const norm=Math.sqrt((tx/rx)**2+(ty/ry)**2);
        if(norm>1) continue;
        // Undulation: stronger toward the tail (tx = -rx) than the nose (tx = +rx)
        const amp=1-Math.abs((tx+rx)/(2*rx));
        const wave=Math.sin(tx/rx*Math.PI*2+undulate)*amp*12*scale;
        pts.push({x:cx+tx+wave,y:cy+ty});
      }
    }
    // Tail — split fan at the back
    for(let ty=-ry*1.0; ty<=ry*1.0; ty+=CELL){
      for(let tx=-rx*1.55; tx<=-rx*0.95; tx+=CELL){
        const wave=Math.sin(ty/ry*Math.PI*2+undulate)*5*scale;
        pts.push({x:cx+tx+wave,y:cy+ty});
      }
    }
    // Top fin
    for(let ty=-ry*1.5; ty<=-ry*0.5; ty+=CELL){
      for(let tx=-rx*0.6; tx<=rx*0.3; tx+=CELL){
        pts.push({x:cx+tx,y:cy+ty});
      }
    }
    // Bottom fin
    for(let ty=ry*0.5; ty<=ry*1.5; ty+=CELL){
      for(let tx=-rx*0.6; tx<=rx*0.3; tx+=CELL){
        pts.push({x:cx+tx,y:cy+ty});
      }
    }
    return pts;
  }

  const fishCount=6;
  const fish=[];
  for(let k=0;k<fishCount;k++){
    fish.push({
      x:Math.random()*width,
      y:Math.random()*height,
      vx:0.25+Math.random()*0.4,
      vy:(Math.random()-0.5)*0.25,
      scale:0.7+Math.random()*0.9,
      flip:Math.random()>0.5?1:-1
    });
  }

  let time=0;
  function draw(){
    ctx.clearRect(0,0,width,height);
    time+=0.02;

    fish.forEach((f,fi)=>{
      f.x+=f.vx*f.flip;
      f.y+=f.vy;
      if(f.x>width+120) f.x=-120;
      if(f.x<-120) f.x=width+120;
      if(f.y>height+80) f.y=-80;
      if(f.y<-80) f.y=height+80;

      const undulate=time*1.8+fi*1.7;
      const pts=makeFishBody(f.x,f.y,f.scale,undulate);

      pts.forEach((p,j)=>{
        // Snap to keycap grid
        const gx=Math.round(p.x/CELL)*CELL;
        const gy=Math.round(p.y/CELL)*CELL;
        // Character cycles continuously (morphs)
        const charIdx=((j*7+fi*3+Math.floor(time*4))%CHARS.length);
        // Color: white core, fading to blue-gray at edges
        const colorIdx=((j*5+fi*2+Math.floor(time*3))%COLORS.length);
        ctx.fillStyle=COLORS[colorIdx];
        ctx.font=FONT;
        ctx.fillText(CHARS[charIdx],gx,gy);
      });
    });
    raf=requestAnimationFrame(draw);
  }
  let raf=requestAnimationFrame(draw);
})();
