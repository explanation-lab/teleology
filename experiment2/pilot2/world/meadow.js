async function makeMeadow(valley) {
  const T=THREE,{v,group,mesh,oval,marker,ramp,pulse}=Model;
  const site=valley.sites.A1.clone().add(v(1.65,0,-.55));
  site.y=valley.elevation(site.x,site.z);
  const root=group(valley.scene,site.x,site.y+.02,site.z);
  const {scene:source}=await new SchoolGLTFLoader().loadAsync(valleyAsset("assets/meadow.glb"));
  ValleyFinish.dress(source);
  const get=n=>source.getObjectByName(n);
  const zorp=get("Zorp"), flowers=get("Flowers"), head=get("Head"), tail=get("Tail");
  const wings=[get("WingL"),get("WingR")],stems=[0,1,2].map(i=>get("Stem"+i)),blooms=[0,1,2].map(i=>get("Bloom"+i));
  for(const o of [zorp,flowers]){root.add(o);o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});}
  const rockMat=ValleyFinish.surface("stone",2,1).clone();rockMat.color.set(0x939988);
  const rock=mesh(root,new T.DodecahedronGeometry(1,1),rockMat,-1.25,.19,-.34);
  rock.scale.set(.48,.38,.42);rock.rotation.y=.61;
  const ground=oval(root,0x92754d,1.45,-.015,-.12,1.17,.095,.47);
  ground.receiveShadow=true;
  flowers.position.set(0,0,0);
  stems.forEach((s,i)=>{s.position.set(.68+i*.77,.025,-.11+.10*Math.cos(i*2));});
  const buds=stems.map((stem,i)=>{
    const bud=group(stem);bud.position.copy(blooms[i].position);
    oval(bud,0x6d9752,0,-.018,0,.086,.22,.085);
    oval(bud,i===1?0xf5ae45:0xe5816a,0,.090,.01,.071,.23,.072);
    return bud;
  });
  const skinColors=new Map(),windowSize={value:0},windowDirection={value:new T.Vector2(0,1)},waistMeshes=[];
  const arms=[zorp.getObjectByName("ArmL"),zorp.getObjectByName("ArmR")];
  let highestSpine=v(0,1.80,0);
  function classify(m){
    // The export combines several body parts into primitives named Back_spine.
    // The rig identifies appendages reliably; materials separate the bib and spikes.
    for(let node=m;node&&node!==zorp;node=node.parent){
      if(node===head)return "behavior";
      if(node===tail)return "shape";
      if(wings.includes(node))return "purpose";
    }
    if(m.material.name==="Belly")return "inside";
    return "color";
  }
  zorp.traverse(m=>{
    if(!m.isMesh)return;
    m.userData.part=classify(m);
    const mat=m.material;
    if(mat.name==="Amber"){
      m.userData.part="protection";
      const pos=m.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const point=zorp.worldToLocal(m.localToWorld(v().fromBufferAttribute(pos,i)));
        if(point.y>highestSpine.y)highestSpine=point;
      }
    }
    // The exported body merges feet, torso and bib into material primitives.
    // Cut an oval window only in front of the chest and preserve the silhouette.
    if(m.parent.name.startsWith("Zorp") && ["Lake blue","Belly"].includes(mat.name)){
      const cut=mat.clone();m.material=cut;
      cut.onBeforeCompile=shader=>{
        shader.uniforms.windowSize=windowSize;shader.uniforms.windowDirection=windowDirection;
        shader.vertexShader="varying vec3 torsoPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n torsoPoint = position;");
        shader.fragmentShader="uniform float windowSize; uniform vec2 windowDirection; varying vec3 torsoPoint;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n if(dot(torsoPoint.xz,windowDirection) > .025 && length(vec2(dot(torsoPoint.xz,vec2(windowDirection.y,-windowDirection.x))/.40,(torsoPoint.y-.74)/.44)) < windowSize) discard;");
      };
      m.userData.body=true;
      // The torso and its pale bib must share the same waist or they pull apart.
      // The narrow band sits above the feet and below the shoulders.
      Model.waistMorph(m,y=>1-.64*Math.exp(-(((y-.60)/.195)**2))*ramp(y,.28,.40),.62);
      waistMeshes.push(m);
    }
    if(/Lake blue|Wing blue/i.test(mat.name))skinColors.set(m.material,m.material.color.clone());
  });
  const anchors={
    behavior:marker(head,-.46,.55,.06),protection:marker(zorp,highestSpine.x,highestSpine.y-.055,highestSpine.z+.028),
    purpose:marker(zorp,.78,1.38,-.24),color:marker(zorp,.54,.92,.25),
    size:marker(zorp,.34,.16,.33),shape:marker(zorp,.0,.80,-1.13),
    inside:marker(zorp,-.12,.69,.53)
  };
  // The inspection opens an anatomical window in the flank, framed by the pale belly.
  const anatomy=group(zorp,0,.75,.15);
  oval(anatomy,0x773f50,0,0,.08,.40,.45,.21);
  const sacs=[-1,1].map(side=>oval(anatomy,0xe99b83,side*.15,.04,.245,.13,.26,.09));
  Model.tube(anatomy,0xf9c799,[v(0,.36,.19),v(0,.20,.31),v(-.13,.10,.33)],.028);
  Model.tube(anatomy,0xf9c799,[v(0,.22,.29),v(.09,.16,.31),v(.14,.10,.33)],.023);
  anatomy.visible=false;
  const pollenGeo=new T.IcosahedronGeometry(1,0);
  const pollen=Array.from({length:48},(_,i)=>mesh(root,pollenGeo,i%3?0xffc92e:0xffe988));
  const tau=2*Math.PI,home=v(-.47,0,.36),restYaw=-.69;
  let flowerMemory=false;
  const times=[.34,.46,.58];
  function flight(u) {
    const out=ramp(u,.06,.24),ret=ramp(u,.71,.94);
    const sweep=ramp(u,.20,.69),angle=ret*Math.PI;
    return v(T.MathUtils.lerp(home.x,-.26+3.07*sweep,out)*(1-ret)+home.x*ret,
      .89*out*(1-ret)+.05*Math.sin(tau*u*13)*out*(1-ret),
      home.z-.69*out*(1-ret)-.40*Math.sin(angle));
  }
  // Find the release point from the posed near wing for every grain, then animate
  // the falling grains in meadow coordinates. Flowers open only after contact.
  const dropData=[];
  function pollinatePose(u) {
    const active=pulse(u,.02,.20,.78,.96);
    zorp.position.copy(flight(u));zorp.rotation.y=restYaw+(1.54-restYaw)*active;
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*active*(-.20+.72*Math.sin(u*tau*15)));
  }
  pollen.forEach((m,i)=>{
    const plant=Math.floor(i/16),j=i%16,release=times[plant]+j*.0019;
    pollinatePose(release);root.updateWorldMatrix(true,true);
    const wingPoint=v(-.24-.018*(j%5),.15+.035*(j%4),-.11-.026*(j%3));
    const from=root.worldToLocal(wings[0].localToWorld(wingPoint.clone()));
    const to=stems[plant].position.clone().add(v(.075*Math.sin(j*2),.29+.04*Math.cos(j),.07*Math.cos(j)));
    dropData.push({plant,j,release,wingPoint,from,to});m.visible=false;
  });
  const lilac=new T.Color(0xb17cde);
  function tick(id,u,time,azimuth=.12) {
    const beat=Math.sin(time*2.4),p=pulse(u),fly=id==="purpose",circle=id==="behavior";
    zorp.position.copy(home);zorp.position.y+=.012*beat;zorp.rotation.set(0,restYaw,0,"YXZ");zorp.scale.setScalar(1);
    head.rotation.set(.018*beat,.035*Math.sin(time*1.6),.016*beat);tail.rotation.set(0,.05*beat,0);
    wings.forEach((w,i)=>w.rotation.set(0,0,(i?1:-1)*.045*beat));
    windowSize.value=id==="inside"?p:0;
    anatomy.visible=windowSize.value>.02;
    sacs.forEach((s,i)=>s.scale.set(.13+.035*Math.sin(time*3+i*.24),.26+.026*Math.sin(time*3),.10));
    for(const [mat,base] of skinColors)mat.color.copy(base).lerp(lilac,id==="color"?p:0);
    if(id==="size")zorp.scale.setScalar(1+.43*p);
    const pinch=id==="shape"?p:0;
    for(const m of waistMeshes)m.morphTargetInfluences[0]=pinch;
    arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*.72*pinch);
    zorp.rotation.y+=.48*pinch;
    if(id==="protection"){zorp.rotation.y-=1.48*p;head.rotation.y=-.12*p;wings.forEach((w,i)=>w.rotation.z+=(i?1:-1)*.48*p);}
    if(id==="inside"){
      const a=azimuth-zorp.rotation.y;
      windowDirection.value.set(Math.sin(a),Math.cos(a));
      anatomy.rotation.y=a;anatomy.position.set(.15*Math.sin(a),.75,.15*Math.cos(a));
    }
    if(circle){
      const travel=ramp(u,.07,.90),a=travel*tau*2,air=pulse(u,.02,.14,.84,.98);
      zorp.position.set(-1.25+.78*Math.cos(a)-.70*Math.sin(a),.76*air,.70*Math.cos(a)+.78*Math.sin(a)-.34);
      zorp.rotation.y=restYaw-a;zorp.rotation.z=.17*air;
      wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*air*(-.18+.73*Math.sin(u*tau*14)));
    }
    if(fly)pollinatePose(u);
    stems.forEach((s,i)=>{
      const opening=fly?Math.max(flowerMemory?1-ramp(u,0,.12):0,ramp(u,times[i]+.105,times[i]+.245)):Number(flowerMemory);
      s.scale.set(1,.30+.65*opening,1);
      buds[i].scale.setScalar(1-opening);blooms[i].scale.setScalar(.001+1.08*opening);
      blooms[i].rotation.z=.05*Math.sin(time*1.8+i)*opening;
    });
    if(fly)root.updateWorldMatrix(true,true);
    pollen.forEach((m,i)=>{
      const d=dropData[i],fall=(u-d.release)/.12;
      m.visible=fly&&u>.16&&fall<1;
      if(!m.visible)return;
      m.scale.setScalar(.024+.005*(d.j%3));
      if(fall<0)m.position.copy(root.worldToLocal(wings[0].localToWorld(d.wingPoint.clone())));
      else {m.position.copy(d.from).lerp(d.to,Math.pow(fall,1.12));m.position.x+=.06*Math.sin(Math.PI*fall+d.j)*Math.sin(Math.PI*fall);}
    });
  }
  return {site,root,anchors,object:zorp,tick,setPurposeComplete(value){flowerMemory=value;},
    framing(id,u){const wide=["purpose","behavior"].includes(id)?pulse(u,0,.17,.80,1):0;
      const circle=id==="behavior";
      return {look:v(-.22+(circle?-.99:1.00)*wide,1.38+.30*wide,.24-(circle?.55:.1)*wide),
        height:4.24+.31*wide,width:3.82+(circle?.48:1.14)*wide,angle:.12,lift:.20+.16*wide};}};
}
