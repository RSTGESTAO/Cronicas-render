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
    o.castShadow=true; o.receiveShadow=true; if(o.isSkinnedMesh)o.frustumCulled=false;
    const n=Number(o.name.split('_').at(-1));
    o.material=o.material.clone();
    if(n===3 || n===12) o.visible=false; // Remove the original ornaments.
    if(n===1) {
      o.material=off;
      o.userData.qaRole='hair';
      o.geometry=o.geometry.clone();
      const p=o.geometry.getAttribute('position'), idx=o.geometry.getIndex();
      const groups=[], byPosition=new Map(), lookup=[];
      const cl=(v)=>Math.max(0,Math.min(1,v));
      const mix=(v)=>v*v*(3-2*v);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const key=[x,y,z].map(v=>Math.round(v*100000)).join(',');
        let g=byPosition.get(key);
        if(g===undefined){
          const excess=Math.max(0,Math.abs(x)-.11), crest=Math.max(0,y-.819);
          // Broad, smooth hairline deformation leaves both eye sockets clear.
          const sweep=mix(cl((z-.078)/.064))*mix(cl((.135-Math.abs(x))/.051))*mix(cl((y-.585)/.082));
          const lift=sweep*Math.max(0,.772-y)*.96;
          g=groups.length;byPosition.set(key,g);
          groups.push({v:new T.Vector3(x-Math.sign(x)*excess*.37-sweep*lift*.09,y-crest*.32+lift,z-sweep*.022),w:sweep,adj:new Set()});
        }
        lookup[i]=g;
      }
      const n=idx?idx.count:p.count;
      for(let i=0;i<n;i+=3){
        const e=[0,1,2].map(k=>lookup[idx?idx.getX(i+k):i+k]);
        for(let k=0;k<3;k++)for(const l of e)if(l!==e[k])groups[e[k]].adj.add(l);
      }
      // Split normals/UV seams keep the same positions as their welded neighbours.
      for(let pass=0;pass<5;pass++){
        const newPos=groups.map(g=>{
          if(!g.adj.size||g.w<.035)return g.v;
          const avg=new T.Vector3();for(const k of g.adj)avg.add(groups[k].v);
          return g.v.clone().lerp(avg.multiplyScalar(1/g.adj.size),.48*g.w);
        });
        for(let k=0;k<groups.length;k++)groups[k].v=newPos[k];
      }
      for(let i=0;i<p.count;i++){const {v}=groups[lookup[i]];p.setXYZ(i,v.x,v.y,v.z);}
      p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    } else if(n===2) {
      // Tuck original broken forehead edges behind the reconstruction, not the eyebrows or eyelids.
      o.geometry=o.geometry.clone();
      const a=o.geometry.getAttribute('position');
      for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
        const w=Math.min(1,Math.max(0,(y-.729)/.016))*Math.min(1,Math.max(0,(.094-Math.abs(x))/.022));
        const middle=Math.min(1,Math.max(0,(.047-Math.abs(x-.006))/.022))*Math.min(1,Math.max(0,(y-.705)/.016));
        if(z>.109&&Math.max(w,middle)>0)a.setZ(i,z-.053*Math.max(w,middle));
      }
      a.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    } else if(tints[n]) { o.material.color.lerp(tints[n],.78); o.material.roughness=.95; }
  });
  function ell(parent,mat,x,y,z,sx,sy,sz,roll=0,pitch=0) {
    const o=new T.Mesh(new T.SphereGeometry(1,12,8),mat);
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(pitch,0,roll);
    o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  const facial = new T.Group(); facial.name='BarbaSobrancelhasCabelosBrancos';model.add(facial);
  // Attach in rest/world axes so the beard stays on the face when the head moves.
  // The original mesh is open under its old fringe. Patch only the forehead,
  // behind the original face and above the pupils, using the same head bone.
  const foreheadMat=new T.MeshStandardMaterial({color:0xc58e61,roughness:.97,side:T.DoubleSide});
  const scalp=ell(facial,foreheadMat,.003,.710,.055,.105,.109,.087);
  scalp.name='CranioFechadoSobCabelo';scalp.userData.qaRole='head';
  const nape=ell(facial,shade,.002,.731,.027,.108,.094,.076);
  nape.name='NucaCabeloBranco';nape.userData.qaRole='hair';
  const foreheadGeo=new T.BufferGeometry(), fp=[], fi=[];
  for(let row=0;row<=8;row++){
    const v=row/8, baseY=.727+v*.100;
    const halfWidth=.097-.025*v*v;
    for(let col=0;col<=12;col++){
      const u=col/6-1;
      const bridge=.023*Math.exp(-Math.pow(u/.30,2))*Math.pow(1-v,3);
      const z=.164-.041*u*u-.042*v*v-(.013-.015*Math.exp(-Math.pow(u/.30,2)))*(Math.max(0,.22-v)/.22)**2;
      fp.push(.003+halfWidth*u,baseY-bridge,z);
      if(row>0&&col>0){const j=row*13+col;fi.push(j-14,j-13,j,j-14,j,j-1);}
    }
  }
  foreheadGeo.setAttribute('position',new T.Float32BufferAttribute(fp,3));
  foreheadGeo.setIndex(fi);foreheadGeo.computeVertexNormals();
  const forehead=new T.Mesh(foreheadGeo,foreheadMat);
  forehead.name='TestaReconstruidaSobAFranja';forehead.userData.qaRole='head';forehead.castShadow=true;forehead.receiveShadow=true;facial.add(forehead);
  const crease=new T.MeshStandardMaterial({color:0x9c6749,roughness:1});

  for(const s of [-1,1]){

    const brow=ell(facial,off,.055*s,.735,.146,.024,.0047,.008,.17*s);
    brow.rotation.y=s*.51;brow.userData.qaRole='brow';
    const line=ell(facial,crease,.066*s,.750,.141,.021,.0017,.003,.08*s);line.rotation.y=s*.53;
    ell(facial,shade,.080*s,.620,.146,.018,.042,.022,.25*s).userData.qaRole='beard';
    ell(facial,off,.049*s,.603,.173,.030,.049,.023,.35*s).userData.qaRole='beard';
    ell(facial,off,.033*s,.645,.187,.031,.0085,.013,-.28*s).userData.qaRole='beard';
    ell(facial,off,.028*s,.578,.166,.024,.061,.024,.27*s).userData.qaRole='beard';
  }
  ell(facial,shade,0,.604,.166,.053,.058,.037,-.03);
  ell(facial,off,.005,.569,.176,.033,.064,.027,-.08).userData.qaRole='beard';
  for (const [name,x,y] of [['QA_Eye_Left',.046,.705],['QA_Eye_Right',-.044,.701]]) {
    const marker=new T.Object3D();marker.name=name;marker.position.set(x,y,.1675);facial.add(marker);
  }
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
