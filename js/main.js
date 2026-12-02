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
  window.VO&&window.VO.onSlide(i);
}
if(btnNext) btnNext.onclick=()=>{if(i<n-1){i++;update()}};
if(btnPrev) btnPrev.onclick=()=>{if(i>0){i--;update()}};
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key===' '){if(i<n-1){i++;update()}}
  if(e.key==='ArrowLeft'){if(i>0){i--;update()}}
});
update();

/* ---------- Three.js background: interactive 3D car lot (sheep→cars adaptation) ---------- */
/* Reference: floating 3D pastoral scene with raycaster selection + contextual toolbar */
(function(){
  const container=document.getElementById('three-bg');
  if(!container) return;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xf2efe4);
  scene.fog=new THREE.Fog(0xf2efe4, 12, 36);
  const camera=new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 0.1, 100);
  camera.position.set(0, 10, 18);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  container.appendChild(renderer.domElement);
  document.documentElement.classList.add('webgl-ready');

  const alight=new THREE.AmbientLight(0xffffff,0.5); scene.add(alight);
  const dlight=new THREE.DirectionalLight(0xffffff,0.9);
  dlight.position.set(5,14,8); dlight.castShadow=true;
  dlight.shadow.camera.left=-12;dlight.shadow.camera.right=12;
  dlight.shadow.camera.top=12;dlight.shadow.camera.bottom=-12;
  scene.add(dlight);

  const floor=new THREE.Mesh(new THREE.PlaneGeometry(36,36),
    new THREE.MeshStandardMaterial({color:0xeae2d5,roughness:0.85}));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true;
  scene.add(floor);
  const grid=new THREE.GridHelper(36,18,0x80a83f,0xffffff);
  grid.position.y=0.02; scene.add(grid);

  const cars=[];
  const layout=[[-8,6],[-2,6],[4,6],[10,6],[-8,0],[-2,0],[4,0],[10,0]];
  const names=['Sedan-A','Limo-B','Truck-C','Sedan-D','Limo-E','Truck-F','Sedan-G','Limo-H'];
  layout.forEach(([x,z],k)=>{
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.85,2.7),
      new THREE.MeshStandardMaterial({color:0x1a1d24,roughness:0.5}));
    body.position.y=0.55; body.castShadow=true; body.receiveShadow=true; g.add(body);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.45,1.7),
      new THREE.MeshStandardMaterial({color:0x0b0c10,roughness:0.6}));
    roof.position.set(0,1.0,0); roof.castShadow=true; g.add(roof);
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.42,0.1,0.05),
      new THREE.MeshStandardMaterial({color:0x80a83f}));
    stripe.position.set(0,0.9,1.38); g.add(stripe);
    const whMat=new THREE.MeshStandardMaterial({color:0x23282e});
    [[-1,1],[-1,-1],[1,1],[1,-1]].forEach(([sx,sz])=>{
      const w=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.45,10),whMat);
      w.position.set(sx*0.8,0.3,sz*1.0); w.rotation.z=Math.PI/2;
      w.castShadow=true; g.add(w);
    });
    g.position.set(x,0,z);
    g.userData={name:names[k],state:'PARKED',home:{x,z},stripe,body};
    scene.add(g); cars.push(g);
  });

  const raycaster=new THREE.Raycaster(); const mouse=new THREE.Vector2(-1,-1);
  let selected=null;
  const tb=document.getElementById('car-toolbar');
  const selName=document.getElementById('car-sel-name');
  const tbBtns=tb.querySelectorAll('button');

  function select(car){
    if(selected===car) return;
    if(selected){ selected.userData.stripe.material.color.set(0x80a83f);
      selected.userData.body.material.emissive.set(0x000000); }
    selected=car;
    if(!car){ tb.classList.remove('open'); if(selName) selName.textContent='Car —'; return; }
    car.userData.stripe.material.color.set(0x80a83f);
    car.userData.body.material.emissive.set(0x444444);
    tb.classList.add('open');
    if(selName) selName.textContent=car.userData.name+' · '+car.userData.state;
    tbBtns.forEach(b=>b.classList.toggle('active',b.dataset.state===car.userData.state));
  }
  window.addEventListener('click',e=>{
    if(tb&&tb.contains(e.target)) return;
    mouse.x=(e.clientX/innerWidth)*2-1; mouse.y=-(e.clientY/innerHeight)*2+1;
    raycaster.setFromCamera(mouse,camera);
    const hits=raycaster.intersectObjects(cars.map(c=>c.userData.body));
    if(hits.length){ select(hits[0].object.parent); }
    else select(null);
  });
  tbBtns.forEach(b=>{
    b.onclick=()=>{
      if(!selected) return;
      selected.userData.state=b.dataset.state;
      tbBtns.forEach(bb=>bb.classList.toggle('active',bb===b));
      if(selName) selName.textContent=selected.userData.name+' · '+selected.userData.state;
    };
  });

  let time=0;
  function animate(){
    time+=0.01;
    cars.forEach(car=>{
      const {state,home}=car.userData;
      const bob=Math.sin(time*1.5)*0.05;
      car.position.y=bob;
      if(state==='DRIVING'){
        car.position.x+=Math.sin(time*2)*0.04;
        car.position.z+=Math.cos(time*2)*0.04;
        car.rotation.y=Math.sin(time*3)*0.25;
      } else if(state==='RETRIEVING'){
        car.position.x=home.x+Math.sin(time)*0.05;
        car.position.z=home.z+Math.cos(time)*0.05;
        car.rotation.y=0;
      } else if(state==='WAITING'){
        car.rotation.z=Math.sin(time*4)*0.12;
      } else {
        car.rotation.y=0; car.rotation.z=0;
      }
      const tc=new THREE.Color(state==='PARKED'?0x1a1d24:state==='DRIVING'?0x80a83f:state==='RETRIEVING'?0xd0c498:0x4e78ae);
      car.userData.body.material.color.lerpColors(car.userData.body.material.color,tc,0.02);
    });
    renderer.render(scene,camera);
    raf=requestAnimationFrame(animate);
  }
  let raf=requestAnimationFrame(animate);

  window.addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });
  window.VO=window.VO||{};
  window.VO.onSlide=(idx)=>{
    const targets=[[0,10,18],[5,9,15],[-5,10,16],[0,12,14],[4,8,15],[-4,10,15]];
    const [x,y,z]=targets[idx]||targets[0];
    camera.position.lerp(new THREE.Vector3(x,y,z),0.04);
    camera.lookAt(0,0.6,0);
  };
})();
