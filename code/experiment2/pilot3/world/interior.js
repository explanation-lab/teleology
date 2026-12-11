// A cutaway turns with the viewer so both discoveries are visible after rotation.
function makeZorpInterior(zorp,windowSize,windowDirection){
  const T=THREE,{v,group,oval,mesh,tube,ramp}=Model;
  const cavity=group(zorp);
  const lining=new T.MeshStandardMaterial({color:0x235660,roughness:.58,emissive:0x0b252a});
  oval(cavity,lining,0,0,.032,.442,.465,.19);
  const chambers=group(cavity),fan=group(cavity);
  const centers=[v(-.185,-.17,.315),v(.038,-.032,.33),v(.136,.195,.309)];
  const curve=new T.CatmullRomCurve3(centers);
  const glass=new T.MeshPhysicalMaterial({color:0x8de8da,emissive:0x185e57,transparent:true,
    opacity:.33,roughness:.23,metalness:.06,clearcoat:.65,depthWrite:false});
  const trim=new T.MeshStandardMaterial({color:0x55b9ab,roughness:.34,metalness:.13});
  tube(chambers,trim,centers.map(p=>v(p.x,p.y,p.z-.061)),.036);
  const sacs=centers.map((p,i)=>{
    const sac=group(chambers,p.x,p.y,p.z);sac.rotation.z=-.56+i*.17;
    oval(sac,glass,0,0,0,.108,.133,.082).renderOrder=2;
    const edge=mesh(sac,new T.TorusGeometry(1,.045,8,44),trim);
    edge.scale.set(.105,.128,.085);edge.position.z=-.014;
    return sac;
  });
  const amber=new T.MeshStandardMaterial({color:0xffac39,emissive:0xec621a,emissiveIntensity:.48,roughness:.26});
  const bead=oval(chambers,amber,0,0,0,.055,.055,.052);

  // Each lobe has a raised central vein and a folded membrane on either side.
  const hinge=group(fan,0,-.205,.295),leaves=[];
  for(let i=0;i<9;i++){
    const leaf=group(hinge,0,0,i*.0013);
    const length=.421+.045*Math.cos((i-4)*.38);
    const vertices=[],indices=[];
    for(let j=0;j<=16;j++){
      const t=j/16,w=.052*Math.sin(Math.PI*t)**.72+.003*t;
      const z=.033*Math.sin(t*Math.PI)-.012*t;
      vertices.push(-w,length*t,z,0,length*t,z+.024*Math.sin(t*Math.PI),w,length*t,z);
      if(j<16){const k=j*3;indices.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    mesh(leaf,geo,new T.MeshStandardMaterial({color:i%2?0xe58ca1:0xf6ae97,emissive:0x562936,
      roughness:.42,side:T.DoubleSide}));
    tube(leaf,0xffc99b,[v(0,0,.004),v(0,length*.47,.060),v(0,length,-.008)],.006,12);
    leaves.push(leaf);
  }
  oval(fan,0xfbcca1,0,-.205,.327,.05,.044,.032);
  cavity.visible=false;
  return function pose(id,u,openness,angle){
    const inside=id==="chambers"||id==="fan";
    windowSize.value=inside?openness:0;cavity.visible=windowSize.value>.005;
    if(!cavity.visible)return;
    cavity.scale.setScalar(Math.min(1,openness*1.12));
    windowDirection.value.set(Math.sin(angle),Math.cos(angle));
    cavity.rotation.y=angle;cavity.position.set(.15*Math.sin(angle),.75,.15*Math.cos(angle));
    chambers.visible=id==="chambers";fan.visible=!chambers.visible;
    const progress=ramp(u,.14,.76);
    if(chambers.visible){
      curve.getPoint(progress,bead.position);
      sacs.forEach((s,i)=>{const pulse=.12*Math.exp(-(((progress-i/2)/.19)**2));s.scale.set(1+pulse,1+pulse,1);});
    }else{
      const spread=.07+.93*ramp(u,.14,.45)*(1-ramp(u,.58,.83));
      leaves.forEach((leaf,i)=>{leaf.rotation.z=(i-4)*.272*spread;leaf.rotation.y=(i-4)*.025*(1-spread);});
    }
  };
}
