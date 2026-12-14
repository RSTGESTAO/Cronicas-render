// The same skinned pioneer GLB used by the existing tour. Accessories remain separate.
export async function createResident(T, loader, scene, state) {
  const source = new URL('../tripo_convert_16d597ae-88d9-4998-903d-45cfb918c602.glb', import.meta.url);
  const {scene:model} = await loader.loadAsync(source.href);
  const head = model.getObjectByName('Head');
  if (!head || !model.getObjectByName('Spine02') || !model.getObjectByProperty('isSkinnedMesh',true)) throw Error('O molde animável não foi encontrado.');
  const actor = new T.Group();
  actor.name = 'UltimoMoradorDeRadix';
  actor.userData.asset = 'molde-rigado-pioneiros';
  actor.add(model);
  model.updateWorldMatrix(true,true);
  const skin = new T.Color('#ca936a'), wool = new T.Color('#936347'), leather = new T.Color('#543327');
  const off = new T.MeshStandardMaterial({color:0xeadfd1,roughness:.88});
  const shade = new T.MeshStandardMaterial({color:0xbeb2a6,roughness:.94});
  const thread = new T.MeshStandardMaterial({color:0xceab7c,roughness:1});
  const cloth = new T.MeshStandardMaterial({color:0x8d5c39,roughness:1,side:T.DoubleSide});
  const darkCloth = new T.MeshStandardMaterial({color:0x684229,roughness:1,side:T.DoubleSide});
  // Preserve the original face and its texture; update hair and clothes only.
  const tints = {0:wool,1:new T.Color('#f1e6d6'),4:leather,5:leather,6:leather,7:skin,8:skin,9:leather,10:leather,11:leather};
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow=true; o.receiveShadow=true;
    const n=Number(o.name.split('_').at(-1));
    o.material=o.material.clone();
    if(n===3 || n===12) o.visible=false; // Remove the original ornaments.
    if(n===1) {
      o.material=off;
      o.geometry=o.geometry.clone();
      const p=o.geometry.getAttribute('position');
      for(let i=0;i<p.count;i++){
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const excess=Math.max(0,Math.abs(x)-.11);
        const crest=Math.max(0,y-.82);
        p.setXYZ(i,x-Math.sign(x)*excess*.43,y-crest*.30,z);
      }
      p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    } else if(tints[n]) { o.material.color.lerp(tints[n],.78); o.material.roughness=.95; }
  });
  function ell(parent,mat,x,y,z,sx,sy,sz,roll=0,pitch=0) {
    const o=new T.Mesh(new T.SphereGeometry(1,12,8),mat);
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(pitch,0,roll);
    o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  const facial = new T.Group(); facial.name='BarbaSobrancelhasCabelosBrancos';model.add(facial);
  // Attach in rest/world axes so the beard stays on the face when the head moves.
  const crease=new T.MeshStandardMaterial({color:0x9c6749,roughness:1});

  for(const s of [-1,1]){

    ell(facial,off,.062*s,.724,.174,.034,.007,.012,.15*s);
    ell(facial,crease,.060*s,.752,.158,.029,.0026,.006,.08*s);
    ell(facial,shade,.081*s,.634,.155,.021,.053,.025,.25*s);
    ell(facial,off,.052*s,.609,.178,.035,.053,.024,.43*s);
    ell(facial,off,.040*s,.649,.197,.035,.011,.017,-.29*s);
    ell(facial,off,.029*s,.586,.169,.026,.061,.027,.26*s);
  }
  ell(facial,shade,0,.604,.166,.053,.058,.037,-.03);
  ell(facial,off,.005,.570,.186,.037,.072,.033,-.08);
  model.updateWorldMatrix(true,true);head.attach(facial);
  function panel(positions,mat,name) {
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions.flat(),3));g.computeVertexNormals();
    const o=new T.Mesh(g,mat);o.name=name;o.castShadow=true;o.receiveShadow=true;model.add(o);return o;
  }
  const cloak = new T.Group(); cloak.name='MantoBronze';
  for(let i=0;i<14;i++){
    // Leave a slit at chest height; use irregular hems and muted cloth tones.
    const a=.39+i*(Math.PI*2-.78)/14,b=.39+(i+1)*(Math.PI*2-.78)/14;
    const row=(t,y,w,z)=>[Math.sin(t)*w,y,.037+Math.cos(t)*z];
    const aa=row(a,.541,.076,.085),bb=row(b,.541,.076,.085);
    const cc=row(b,.487,.146,.110),dd=row(a,.487,.146,.110);
    const ee=row(b,.369+.020*Math.sin(i*1.7),.122,.122),ff=row(a,.369+.019*Math.sin((i-1)*1.7),.122,.122);
    const strip=panel([aa,bb,cc,aa,cc,dd,dd,cc,ee,dd,ee,ff],i%5===1?darkCloth:cloth,'Prega'+i);
    cloak.add(strip);
  }
  ell(cloak,thread,0,.486,.150,.024,.012,.010);
  model.add(cloak);
  model.updateWorldMatrix(true,true);model.getObjectByName('Spine02').attach(cloak);
  actor.position.set(state.x,.15,state.z);
  model.scale.setScalar(2.9/.9801);
  const hip = model.getObjectByName('Spine02'), hipRest=hip.quaternion.clone(), headRest=head.quaternion.clone();
  model.updateWorldMatrix(true,true);
  const armAxes=['L_Upperarm','R_Upperarm'].map(n=>{
    const o=model.getObjectByName(n);
    return {o,rest:o.quaternion.clone(),axis:new T.Vector3(0,0,1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion()).invert())};
  });
  scene.add(actor);
  function animate(time,look) {
    actor.position.x=state.x;actor.position.z=state.z;
    actor.rotation.y=look?Math.atan2(look.x-actor.position.x,look.z-actor.position.z):state.rotation;
    for(const [i,{o,rest,axis}] of armAxes.entries())o.quaternion.copy(rest).multiply(new T.Quaternion().setFromAxisAngle(axis,(i===0?-1:1)*(.29+Math.sin(time*1.25)*.028)));
    const nod = Math.exp(-Math.pow((time-9.5)/.45,2));
    hip.quaternion.copy(hipRest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.045+.013*Math.sin(time*1.9)));
    head.quaternion.copy(headRest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.08*nod+.025*Math.sin(time*1.1)));
  }
  return {actor,animate,head};
}
