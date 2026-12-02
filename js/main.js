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
  tb.classList.open||tb.classList.add('open');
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

/* ---------- ASCII Koi Fish background (Canvas) ----------
   Replicates the keycap ASCII fish: a koi fish silhouette assembled from a dense
   field of colorful ASCII character tiles that continuously morph and rearrange,
   swimming against a dark background. */
(function(){
  const canvas=document.getElementById('fish-bg');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  let W,H,COLS,ROWS;
  const CELL=13;                             // keycap/tile grid size
  const RAMP=' .oO:-=+*xX&%$#@'.split('');  // luminance ramp: dark -> bright
  const KEYCAPS=['#4169b0','#4e9a6a','#d64545','#d4a03d','#a27598','#ffffff','#5f9fd4','#7ab85c'];
  const BG='#050b11';

  function resize(){ W=canvas.width=innerWidth; H=canvas.height=innerHeight; COLS=Math.ceil(W/CELL)+1; ROWS=Math.ceil(H/CELL)+1; }
  window.addEventListener('resize',resize); resize();

  // hash for deterministic per-cell variation
  function hash2(a,b){ const h=(a*374761393+b*668265263)|0; let x=(h^(h>>13))|0; x=Math.imul(x,1274126177)|0; return ((x^(x>>16))>>>0)/4294967295; }

  function ell(x,y,rx,ry){ const d=((x/rx)**2+(y/ry)**2); return d<=1?1-d*0.35:0; }

  // Koi fish: luminance 0..1 at local coords (x: +1 nose, -1 tail-end; y: ±)
  // Vertical gradient bright top -> shaded bottom; fins are dimmer; patches set hue.
  function fishLumAt(lx,ly){
    const x=lx, ay=Math.abs(ly);
    let lum=0, fin=false;

    // BODY — sqrt profile, tapering to narrow peduncle near tail
    const prof=(xx)=>Math.sqrt(Math.max(0,1-Math.min(1.0,xx*xx)))*(xx<-0.75?0.5:1.0);
    if(x>=-1 && x<=1){
      const hh=prof(x)*0.52;
      if(ay<=hh) lum=0.30+0.70*((1-(ly+hh)/(2*hh)));  // top bright, bottom shade
    }
    // TAIL FAN — two lobes split toward the tip
    if(x>=-1.8 && x<-0.9){
      const u=(x+0.9)/(-0.9);
      const spread=0.12+0.75*u, gap=0.08+0.36*u;
      if(ay>gap && ay<=spread){ fin=true; lum=0.18+0.34*(1-u); }
    }
    // DORSAL FIN — swept top fin
    if(x>=-0.5 && x<=0.35){
      const u=(x+0.5)/0.85, top=0.50-0.12*u, finH=0.26+0.30*Math.sin(Math.PI*u);
      if(ly<=-top && ly>=-top-finH){ fin=true; lum=Math.max(lum,0.16+0.26*((-top-ly)/finH)); }
    }
    // PECTORAL FIN — small lower fin
    if(x>=0.2 && x<=0.8){
      const u=(x-0.2)/0.6, base=0.30+0.07*Math.sin(Math.PI*u), finH=0.16+0.12*Math.sin(Math.PI*u);
      if(ly>=base && ly<=base+finH){ fin=true; lum=Math.max(lum,0.14+0.24*(1-(ly-base)/finH)); }
    }
    if(lum<=0) return {lum:0};

    // KOI PATCHES — red/white blotches on back + head
    const p=Math.max(ell(x-0.40,ly+0.24,0.30,0.15),Math.max(ell(x+0.28,ly+0.22,0.22,0.13),ell(x-0.02,ly+0.30,0.15,0.09)));
    return {lum:Math.min(1,lum), fin, patch:p};
  }

  let time=0;
  function draw(){
    ctx.fillStyle=BG; ctx.fillRect(0,0,W,H);
    time+=0.016;
    ctx.font=CELL+'px "Courier New",Monaco,monospace';
    ctx.textAlign='center'; ctx.textBaseline='middle';

    // ----- two koi: main + follower -----
    const fishes=[
      {cx:((time*46)%(W+700))-350, cy:H*0.40+Math.sin(time*0.8)*H*0.07, scale:Math.min(W,H*1.6)/760, phase:0},
      {cx:((time*46+330)%(W+700))-350, cy:H*0.52+Math.sin(time*0.8+2.1)*H*0.05, scale:Math.min(W,H*1.6)/950, phase:2.3}
    ];

    for(let ry=0; ry<ROWS; ry++){
      const py=ry*CELL+CELL/2;
      for(let rx=0; rx<COLS; rx++){
        const px=rx*CELL+CELL/2;
        let bestLum=0, bestFin=false, bestPatch=0;
        for(let fi=0; fi<fishes.length; fi++){
          const f=fishes[fi];
          const BL=150*f.scale, BH=62*f.scale;
          let lx=(px-f.cx)/BL, ly=(py-f.cy)/BH;
          // undulation: shift sampled x by wave so the body wiggles
          const tf=Math.max(0,(-lx+1)/2.6);
          lx-=Math.sin(ly*Math.PI*1.4+time*1.7+f.phase)*0.10*tf;
          const r=fishLumAt(lx,ly);
          if(r.lum>bestLum){ bestLum=r.lum; bestFin=r.fin; bestPatch=r.patch; }
        }
        const h=hash2(rx,ry);
        const morphT=Math.floor(time*3.2+h*8);
        if(bestLum>0.02){
          const idx=Math.min(RAMP.length-1,Math.floor(bestLum*RAMP.length*0.95));
          const ch=RAMP[idx];
          if(ch!==' '){
            // color: koi patches red/orange, bright core white, body keycap rainbow
            let col;
            if(bestPatch>0.35) col= bestPatch>0.6? '#e05c4a':'#d4a03d';
            else if(bestLum>0.88) col='#ffffff';
            else{
              const kOff=Math.floor(h*KEYCAPS.length+morphT*0.35);
              col=KEYCAPS[kOff%KEYCAPS.length];
            }
            ctx.fillStyle=col;
            ctx.globalAlpha=Math.min(1,bestLum*1.3);
            ctx.fillText(ch,px,py);
            ctx.globalAlpha=1;
          }
        } else {
          // background field: sparse dim tiles that drift (rearranging field)
          const fieldN=Math.sin(rx*0.31+time*0.55)*Math.cos(ry*0.27-time*0.35)+Math.sin((rx+ry)*0.17+time*0.8);
          if(fieldN>0.55){
            const dimR=' .-:'.split('');
            const dc=dimR[Math.floor(h*dimR.length+morphT)%dimR.length];
            if(dc!==' '){
              ctx.fillStyle= h>0.7? '#3a4a5e':'#232f40';
              ctx.globalAlpha=(fieldN-0.55)*1.1;
              ctx.fillText(dc,px,py);
              ctx.globalAlpha=1;
            }
          }
        }
      }
    }
    raf=requestAnimationFrame(draw);
  }
  let raf=requestAnimationFrame(draw);
})();