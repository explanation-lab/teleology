async function makeMeadow(valley) {
  const T=THREE,{v,group,mesh,oval,ramp,pulse}=Model;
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
  const windowSize={value:0},windowDirection={value:new T.Vector2(0,1)};
  const localFrame={value:new T.Matrix4()},skins=new Map();
  // Apply a single body-space aperture to skin and any appendage in front of it.
  // A tail or paw crossing the near side must not conceal the interior.
  zorp.traverse(m=>{
    if(!m.isMesh)return;
    const mat=m.material;
    if(!skins.has(mat)){
      const cut=mat.clone();
      cut.onBeforeCompile=shader=>{
        shader.uniforms.windowSize=windowSize;shader.uniforms.windowDirection=windowDirection;
        shader.uniforms.zorpLocal=localFrame;
        shader.vertexShader="uniform mat4 zorpLocal; varying vec3 torsoPoint;\n"+shader.vertexShader.replace(
          "#include <project_vertex>","#include <project_vertex>\n torsoPoint=(zorpLocal*modelMatrix*vec4(transformed,1.)).xyz;");
        shader.fragmentShader="uniform float windowSize; uniform vec2 windowDirection; varying vec3 torsoPoint;\n"+shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n if(windowSize>0. && dot(torsoPoint.xz,windowDirection)>.015 && length(vec2(dot(torsoPoint.xz,vec2(windowDirection.y,-windowDirection.x))/.40,(torsoPoint.y-.75)/.43))<windowSize) discard;");
      };
      skins.set(mat,cut);
    }
    m.material=skins.get(mat);
  });
  const poseInterior=makeZorpInterior(zorp,windowSize,windowDirection);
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
  function tick(id,u,time,azimuth=.12) {
    const beat=Math.sin(time*2.4),p=pulse(u),fly=id==="purpose",circle=id==="behavior";
    zorp.position.copy(home);zorp.position.y+=.012*beat;zorp.rotation.set(0,restYaw,0,"YXZ");zorp.scale.setScalar(1);
    head.rotation.set(.018*beat,.035*Math.sin(time*1.6),.016*beat);tail.rotation.set(0,.05*beat,0);
    wings.forEach((w,i)=>w.rotation.set(0,0,(i?1:-1)*.045*beat));
    if(id==="chambers"||id==="fan"){
      zorp.updateWorldMatrix(true,false);localFrame.value.copy(zorp.matrixWorld).invert();
    }
    poseInterior(id,u,p,azimuth-zorp.rotation.y);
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
  return {site,root,object:zorp,tick,setPurposeComplete(value){flowerMemory=value;},
    framing(id,u){const wide=["purpose","behavior"].includes(id)?pulse(u,0,.17,.80,1):0;
      const circle=id==="behavior";
      const zoom=(id==="chambers"||id==="fan")?pulse(u,0,.16,.81,1):0;
      if(zoom)return {look:v(-.22-.25*zoom,1.04-.47*zoom,.24+.12*zoom),
        height:4.24-2.46*zoom,width:3.82-1.58*zoom,angle:.12,lift:.20-.13*zoom};
      return {look:v(-.22+(circle?-.99:1.00)*wide,1.04+.34*wide,.24-(circle?.55:.1)*wide),
        height:4.24+.31*wide,width:3.82+(circle?.48:1.14)*wide,angle:.12,lift:.20+.16*wide};}};
}
