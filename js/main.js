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
