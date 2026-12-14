import {validateState,editBuilding,applyApprovedComment,types} from './estado.mjs';

const key='cronicas.radix.cena.rascunho.v1';
export async function mountRadix(T,scene,renderer,camera,controls,options) {
 const {editor,film,originalBuildings,createResident,loader,focusNative}=options;
 const res=await fetch(new URL('./estado-inicial.json',import.meta.url));
 if(!res.ok)throw Error('Não foi possível carregar o estado de Radix.');
 const base=validateState(await res.json());
 let state=base;
 if(editor) try{const local=localStorage.getItem(key);if(local)state=validateState(JSON.parse(local));}catch(e){console.warn('Rascunho inválido, usando vila inicial.',e);}
 const npcPosition={...state.npc};
 const npc=await createResident(T,loader,scene,npcPosition);
 const houses=new T.Group();houses.name='ConstrucoesDoEstadoDeRadix';scene.add(houses);
 const mats={wood:0x8b6341,dark:0x67503f,roof:0x8a5340,stone:0xaea08a,soil:0x75563b,leaf:0x71894a,light:0xc1a179};
 const material=Object.fromEntries(Object.entries(mats).map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.9})]));
 const geo=new T.BoxGeometry(1,1,1);
 function piece(g,w,h,d,mat,x,y,z,r=0){const o=new T.Mesh(geo,material[mat]);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.z=r;o.castShadow=true;o.receiveShadow=true;g.add(o);}
 function renderState(){
  houses.clear();
  for(const b of state.buildings){
   const g=new T.Group();g.name=b.name;g.userData.worldId=b.id;g.position.set(b.x,.10,b.z);houses.add(g);
   piece(g,8,.25,8,'stone',0,.1,0);
   if(b.type==='horta'){
    for(let i=-2;i<=2;i++){
     piece(g,1,.32,7.6,'soil',i*1.4,.24,0);
     for(let j=-2;j<=2;j++)piece(g,.5,.38,.57,'leaf',i*1.4,.59,j*1.4);
    }
   }else{
    piece(g,6.3,3.1,5.6,'wood',0,1.8,0);piece(g,1.05,2.08,.12,'dark',0,1.25,2.87);
    piece(g,.85,.85,.14,'light',1.75,2.3,2.87);
    if(b.type==='oficina')piece(g,.8,1.75,.85,'stone',1.58,3.65,-.9);
    for(const s of [-1,1])piece(g,3.95,.25,6.5,b.type==='deposito'?'dark':'roof',1.66*s,3.97,0,.41*-s);
   }
  }
 }
 renderState();
 function set(s){state=validateState(s);Object.assign(npcPosition,state.npc);renderState();if(editor)localStorage.setItem(key,JSON.stringify(state));}
 function download(){
  const href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=href;a.download='radix-revisao-'+state.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 }
 if(editor && !film) {
  document.querySelector('#radix-tools').hidden=false;
  const f=document.querySelector('#radix-form'), out=document.querySelector('#radix-status'), locations=f.querySelector('[name=existing]');
  function sync(){locations.replaceChildren(new Option('Nova construção',''),...state.buildings.map(b=>new Option(b.name,b.id)));out.textContent='Rascunho local • revisão '+state.revision+' • '+state.buildings.length+' construção(ões)';}
  sync();
  locations.onchange=()=>{const b=state.buildings.find(b=>b.id===locations.value);if(!b)return;for(const k of ['type','name','x','z'])f.elements.namedItem(k).value=b[k];};
  f.onsubmit=e=>{e.preventDefault();try{
   const d=new FormData(f);set(editBuilding(state,{id:locations.value||'o-'+Date.now().toString(36),type:d.get('type'),name:d.get('name'),x:Number(d.get('x')),z:Number(d.get('z'))}));sync();
  }catch(e){out.textContent=e.message;}};
  document.querySelector('#radix-focus').onclick=()=>{focusNative();controls.minDistance=4;camera.position.set(68,5.4,-34);controls.target.set(58.5,1.6,-42);controls.update();};
  document.querySelector('#radix-export').onclick=download;
  document.querySelector('#radix-import').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{if(file.size>500000)throw Error('Arquivo muito grande.');const raw=JSON.parse(await file.text());set(raw.schema===1?validateState(raw):applyApprovedComment(state,raw));sync();}
   catch(e){out.textContent=e.message;}finally{e.target.value='';}
  };
  const ray=new T.Raycaster(),mouse=new T.Vector2(), ground=new T.Plane(new T.Vector3(0,1,0),0);
  let down;
  renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  renderer.domElement.addEventListener('pointerup',e=>{
   if(document.querySelector('#radix-tools').open&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){
    mouse.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(mouse,camera);
    const p=ray.ray.intersectPlane(ground,new T.Vector3());if(p){f.elements.namedItem('x').value=Math.round(p.x);f.elements.namedItem('z').value=Math.round(p.z);}
   }down=null;
  });
 }
 if(film){
  document.body.classList.add('radix-film');
  camera.fov=41;camera.updateProjectionMatrix();
  const pan=(a,b,k)=>a.clone().lerp(b,Math.max(0,Math.min(1,k)));
  const v=(...x)=>new T.Vector3(...x);
  const q=t=>Math.min(1,Math.max(0,t));const ease=t=>q(t)**2*(3-2*q(t));
  const fixed=options.fixed;
  function frame(t){
   let aim;
   if(t<5.7){
    const u=ease(t/5.7);
    camera.position.copy(pan(v(71,9,-27),v(67.5,5.5,-32),u));
    aim=pan(v(57.5,2.4,-43),v(57.5,2,-42.8),u);
   }else if(t<12.8){
    const u=ease((t-5.7)/7.1);
    camera.position.copy(pan(v(64.4,3.25,-34.5),v(63.25,2.38,-35.55),u));
    aim=pan(v(59.1,1.85,-41.05),v(59.4,1.91,-40.95),u);
   }else{
    const u=ease((t-12.8)/9.2);
    camera.position.copy(pan(v(70,7,-31),v(68.2,7.5,-30.5),u));
    aim=v(57.8,2.1,-42.5);
   }
   camera.lookAt(aim);
   npc.animate(t,camera.position);
   renderer.render(scene,camera);
  }
  Object.defineProperty(window,'radixPreview',{value:Object.freeze({frame,inspect:()=>({state:structuredClone(state),sceneReady:true,asset:npc.actor.userData.asset,npcUpright:npc.actor.position.y,originalBuildings,renderedBuildings:houses.children.length})})});
  if(fixed)frame(8);else {const start=performance.now();const tick=now=>{frame(Math.min(21.99,(now-start)/1000));if(now-start<22000)requestAnimationFrame(tick);};requestAnimationFrame(tick);}
 }
 return {animate:(t)=>npc.animate(t), snapshot:()=>structuredClone(state)};
}
