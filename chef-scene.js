import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

/*
 * Oga Polat — Tiny Kitchen
 * Original procedural character models and animation choreography.
 * Rendering engine: Three.js (MIT). No third-party character model assets.
 */
const canvas = document.querySelector("#chef-scene");
if (canvas) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(canvas.clientWidth || 600, canvas.clientHeight || 600, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  camera.position.set(0, 5.3, 10.8);
  camera.lookAt(0, 1.15, 0);

  scene.add(new THREE.HemisphereLight(0xffe7c8, 0x25243b, 2.1));
  const key = new THREE.DirectionalLight(0xffe2bd, 3.2);
  key.position.set(-4, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.00025; scene.add(key);
  const rim = new THREE.PointLight(0xa58cff, 18, 18); rim.position.set(4, 4, -3); scene.add(rim);
  const warm = new THREE.PointLight(0xffa65e, 12, 12); warm.position.set(-4, 2, 3); scene.add(warm);

  const mat = (color, roughness=.62, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const cream=mat("#f6dfc0"), white=mat("#fff8e9"), jacket=mat("#f5f0e5"), dark=mat("#272333"),
    skin=mat("#d99a70"), skinLight=mat("#efbd91"), moustache=mat("#38251f"), gold=mat("#d99b4b",.32,.45),
    red=mat("#c84e3b"), green=mat("#78915c"), wood=mat("#a76c3d"), black=mat("#241f27",.35);
  const sphereGeo=new THREE.SphereGeometry(1,24,18);
  function ball(parent, material, pos, scale, seg=20) {
    const mesh=new THREE.Mesh(seg===20?sphereGeo:new THREE.SphereGeometry(1,seg,Math.max(10,Math.floor(seg*.75))),material);
    mesh.position.set(...pos); mesh.scale.set(...scale); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function cylinder(parent, material, radiusTop, radiusBottom, height, pos, radial=24) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,radial),material);
    mesh.position.set(...pos); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function capsule(parent, material, a, b, radius) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b), direction=end.clone().sub(start);
    const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,Math.max(.01,direction.length()-radius*2),5,12),material);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    mesh.castShadow=true; parent.add(mesh); return mesh;
  }

  // A warm, layered wooden worktop and a raised pizza board.
  const floor=new THREE.Mesh(new THREE.CircleGeometry(5.8,64),mat("#171923"));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.16; floor.receiveShadow=true; scene.add(floor);
  const board=cylinder(scene,wood,2.55,2.65,.2,[0,.05,0],64); board.castShadow=true;
  const boardRim=new THREE.Mesh(new THREE.TorusGeometry(2.48,.055,10,80),gold);
  boardRim.rotation.x=Math.PI/2; boardRim.position.y=.17; boardRim.castShadow=true; scene.add(boardRim);
  const dough=cylinder(scene,cream,2.18,2.22,.16,[0,.22,0],64);
  const crust=new THREE.Mesh(new THREE.TorusGeometry(2.08,.13,16,80),mat("#c78b50"));
  crust.rotation.x=Math.PI/2; crust.position.y=.34; crust.castShadow=true; scene.add(crust);
  const sauce=cylinder(scene,red,1.99,2,.025,[0,.315,0],64);
  const cheese=cylinder(scene,mat("#f3c96c"),1.88,1.9,.025,[0,.337,0],64);
  const pepperoni=[];
  for(let i=0;i<13;i++){
    const a=i*Math.PI*2/13, r=1.25+(i%3)*.18;
    const p=cylinder(scene,mat(i%3?"#a93c32":"#c84b39"),.19,.19,.035,[Math.cos(a)*r,.37,Math.sin(a)*r],24);
    pepperoni.push(p);
  }
  for(let i=0;i<18;i++){
    const a=i*2.4, r=.35+(i%5)*.29;
    ball(scene,green,[Math.cos(a)*r,.39,Math.sin(a)*r],[.075,.025,.11]);
  }

  function makeChef(x,z,scale,shirtColor,hatColor,role) {
    const root=new THREE.Group(); root.position.set(x,0,z); root.scale.setScalar(scale); scene.add(root);
    const body=new THREE.Group(); root.add(body);
    // Shoes and articulated legs.
    for(const side of [-1,1]){
      const leg=new THREE.Group(); leg.position.set(side*.19,.56,0); body.add(leg);
      capsule(leg,dark,[0,0,0],[0,-.42,.02],.095);
      ball(leg,black,[0,-.47,.12],[.14,.085,.22]);
      leg.userData.side=side; root.userData.legs??=[]; root.userData.legs.push(leg);
    }
    cylinder(body,mat(shirtColor),.34,.43,.66,[0,1.02,0],32);
    // apron with stitched-looking trim and buttons.
    const apron= new THREE.Mesh(new THREE.BoxGeometry(.49,.55,.045),mat("#d7d0c4"));
    apron.position.set(0,1.03,.34); apron.castShadow=true; body.add(apron);
    for(const yy of [.92,1.08,1.24]) ball(body,gold,[0,yy,.38],[.025,.025,.018],12);
    // Neck, face and ears.
    cylinder(body,skin,.105,.12,.17,[0,1.43,0],16);
    ball(body,skin,[0,1.77,.02],[.34,.39,.31],28);
    for(const side of [-1,1]){
      ball(body,skinLight,[side*.34,1.78,0],[.085,.12,.08],16);
      ball(body,white,[side*.13,1.81,.286],[.07,.085,.035],16);
      ball(body,black,[side*.13,1.81,.317],[.028,.043,.018],12);
      capsule(body,moustache,[side*.045,1.66,.31],[side*.19,1.68,.3],.035);
    }
    ball(body,skinLight,[0,1.72,.33],[.065,.075,.065],16);
    // Smile and eyebrows.
    const smile=new THREE.Mesh(new THREE.TorusGeometry(.09,.012,8,20,Math.PI),moustache);
    smile.position.set(0,1.59,.302); smile.rotation.z=Math.PI; body.add(smile);
    for(const side of [-1,1]) capsule(body,moustache,[side*.07,1.94,.29],[side*.19,1.96,.28],.018);
    // Puffy chef hat with band.
    cylinder(body,white,.24,.24,.09,[0,2.12,0],24);
    ball(body,mat(hatColor),[0,2.28,0],[.29,.25,.27],24);
    for(let i=0;i<5;i++){const a=(i/5)*Math.PI*2;ball(body,white,[Math.cos(a)*.18,2.34,Math.sin(a)*.16],[.14,.16,.14],16);}
    // Articulated arms: shoulder pivots animate independently.
    const arms=[];
    for(const side of [-1,1]){
      const pivot=new THREE.Group(); pivot.position.set(side*.39,1.28,0); body.add(pivot);
      capsule(pivot,mat(shirtColor),[0,0,0],[side*.04,-.35,.03],.105);
      ball(pivot,skinLight,[side*.04,-.37,.04],[.12,.12,.12]);
      capsule(pivot,skinLight,[side*.04,-.37,.04],[side*.08,-.57,.17],.075);
      ball(pivot,white,[side*.08,-.58,.18],[.105,.085,.11]);
      for(let f=0;f<3;f++) capsule(pivot,skinLight,[side*(.08+(f-1)*.035),-.58,.19],[side*(.08+(f-1)*.045),-.68,.21],.022);
      arms.push(pivot);
    }
    // A small scarf detail.
    const scarf=cylinder(body,mat("#b84b42"),.19,.19,.08,[0,1.45,.01],24);
    root.userData={body,arms,legs:root.userData.legs||[],role,phase:Math.random()*6};
    root.userData.hat=body.children.find(o=>o.position?.y===2.28);
    return root;
  }

  const chefs=[
    makeChef(-2.35,.05,.78,"#e7e1d6","#fff8ed","knead"),
    makeChef(2.28,.05,.78,"#e7e1d6","#fff8ed","toss"),
    makeChef(0,-2.25,.72,"#c8d8e5","#f4f0e8","cheer")
  ];
  chefs[0].rotation.y=.35; chefs[1].rotation.y=-.35; chefs[2].rotation.y=Math.PI;
  // Rolling pin laid across the work surface.
  const pinGroup=new THREE.Group(); pinGroup.position.set(-.1,.58,.95); pinGroup.rotation.z=Math.PI/2; scene.add(pinGroup);
  cylinder(pinGroup,wood,.09,.09,1.45,[0,0,0],24);
  for(const x of [-.82,.82]) cylinder(pinGroup,mat("#d7b18a"),.055,.055,.28,[0,0,x],16);

  const dust=[];
  for(let i=0;i<26;i++){
    const d=ball(scene,mat("#f4dfc0",.9),[(Math.random()-.5)*5,1+Math.random()*2,(Math.random()-.5)*4],[.025,.025,.025],10);
    d.userData={phase:Math.random()*6,speed:.3+Math.random()*.6}; dust.push(d);
  }

  const clock=new THREE.Clock();
  let width=1,height=1,raf=0,paused=false,mode=0;
  const modes=["KNEADING THE DOUGH","PIZZA IN PROGRESS","THE TEAM CELEBRATES"];
  const hint=document.querySelector("#chef-scene-hint");
  if(hint) hint.addEventListener("click",e=>{e.stopPropagation();mode=(mode+1)%3;hint.textContent=modes[mode]+" ↗";});
  const pointer={x:0,y:0};
  canvas.addEventListener("pointermove",e=>{
    const r=canvas.getBoundingClientRect(); pointer.x=(e.clientX-r.left)/r.width-.5; pointer.y=(e.clientY-r.top)/r.height-.5;
  },{passive:true});
  canvas.addEventListener("click",()=>{mode=(mode+1)%3;if(hint)hint.textContent=modes[mode]+" ↗";});
  function resize(){
    const r=canvas.getBoundingClientRect(); width=Math.max(1,r.width);height=Math.max(1,r.height);
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize); observer.observe(canvas); resize();
  const visibility=new IntersectionObserver(entries=>{paused=!entries[0].isIntersecting;});
  visibility.observe(canvas);
  function animate(){
    raf=requestAnimationFrame(animate);
    if(paused)return;
    const dt=Math.min(clock.getDelta(),.04);
    const t=clock.elapsedTime;
    chefs.forEach((chef,i)=>{
      const {body,arms,legs,role,phase}=chef.userData;
      const wave=Math.sin(t*(role==="toss"?2.4:1.8)+phase);
      body.position.y=Math.sin(t*2+phase)*.035;
      body.rotation.z=Math.sin(t*1.1+phase)*.035;
      arms[0].rotation.z=(role==="knead"?-.7:role==="toss"?-.25:-.9)+wave*.22;
      arms[1].rotation.z=(role==="knead"?.7:role==="toss"?.25:.9)-wave*.22;
      arms[0].rotation.x=.18+Math.sin(t*2.2+phase)*.28;
      arms[1].rotation.x=.18-Math.sin(t*2.2+phase)*.28;
      legs.forEach((leg,j)=>{leg.rotation.x=Math.sin(t*3+phase+j*Math.PI)*.13;});
      if(mode===2){arms[0].rotation.z=-1.9+Math.sin(t*3+phase)*.18;arms[1].rotation.z=1.9-Math.sin(t*3+phase)*.18;}
      if(role==="toss"&&mode===1)body.rotation.x=Math.sin(t*2.5)*.07;
    });
    pinGroup.rotation.x=Math.sin(t*1.7)*.12;
    board.rotation.y=Math.sin(t*.22)*.035;
    dust.forEach(d=>{d.position.y=1+((t*d.userData.speed+d.userData.phase)%2.2);d.position.x+=Math.sin(t+d.userData.phase)*dt*.05;});
    camera.position.x+=(pointer.x*.55-camera.position.x*.025)*.025;
    camera.position.y+=(5.3-pointer.y*.25-camera.position.y)*.018;
    camera.lookAt(0,1.15,0);
    renderer.render(scene,camera);
  }
  if(!reducedMotion) animate();
  else { renderer.render(scene,camera); }
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);}else if(!reducedMotion)animate();});
}
