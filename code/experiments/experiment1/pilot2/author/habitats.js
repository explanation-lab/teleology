// Animated field observations share the same terrain that the participant crosses.
async function createHabitatScenes(renderer,valley,url) {
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), tau=Math.PI*2;
  const {scene,camera,sites}=valley;
  const {scene:library}=await new SchoolGLTFLoader().loadAsync(url);
  ValleyFinish.dress(library);
  let cave;
  const shapes={ball:new T.SphereGeometry(1,20,14),box:new T.BoxGeometry(1,1,1),
    rock:new T.IcosahedronGeometry(1,0),stone:new T.IcosahedronGeometry(1,1),
    drum:new T.CylinderGeometry(1,1,1,20),cone:new T.ConeGeometry(1,1,16),
    ring:new T.TorusGeometry(1,.067,8,48)};
  const materials=new Map();
  function mat(color,type){
    const kind=type==="rock"||type==="stone"?"stone":color===wood||[0xc3945b,0xbf8450,0xb78151].includes(color)?"wood":color===aqua?"water":null;
    const key=color+"/"+kind;
    if(!materials.has(key)){
      const m=kind?ValleyFinish.surface(kind).clone():new T.MeshStandardMaterial({roughness:.42});
      m.color.set(color);materials.set(key,m);
    }
    return materials.get(key);
  }
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function obj(parent,type,color,x,y,z,sx,sy,sz) {
    const o=new T.Mesh(shapes[type],mat(color,type));o.position.set(x,y,z);o.scale.set(sx,sy,sz);
    o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function rod(parent,a,b,r,color){
    const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const o=obj(parent,"drum",color,mid.x,mid.y,mid.z,r,delta.length(),r);
    o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o;
  }
  const wood=0xa67c50, aqua=0x62bac4, amber=0xe8ab58;
  const smooth=T.MathUtils.smoothstep;
  const ramp=(t,a,b)=>smooth(t,a,b);
  const point=(o,x,y,z)=>o.position.set(x,y,z);
  // Each fern is a set of arched fronds with paired, tapered leaflets.
  const fernGeo=(()=>{
    const pos=[],colors=[];
    const put=(a,b,c,tone)=>{pos.push(...a,...b,...c);for(const v of [1,.85,1.14])colors.push(.14*v,tone*v,.075*v);};
    for(let j=0;j<8;j++){
      const angle=j*2.39996, reach=.38+.13*Math.sin(j*4);
      const pt=(t,w)=>[Math.sin(angle)*reach*t+Math.cos(angle)*w,.46*Math.sin(t*2.1)+.045,Math.cos(angle)*reach*t-Math.sin(angle)*w];
      put(pt(0,-.009),pt(1,0),pt(0,.009),.31);
      for(let i=1;i<11;i++)for(const k of [-1,1]){
        const t=i/12,w=k*.096*(1-t**1.75),a=pt(t,0),b=pt(t+.11,w),c=pt(t+.065,w*.44),d=pt(t+.055,0);
        c[1]+=.014;put(a,b,c,.30+.036*Math.sin(j));put(c,b,d,.24+.03*Math.sin(i));
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
  })();
  const fernPaint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64});
  function fern(parent,x,z,size,angle){
    const f=new T.Mesh(fernGeo,fernPaint);f.scale.setScalar(size);f.position.set(x,.01,z);f.rotation.y=angle;
    f.castShadow=f.receiveShadow=true;parent.add(f);
  }
  function cart(parent){
    const g=group(parent);
    obj(g,"box",0xc3945b,0,.46,0,.94,.14,.68);
    for(const s of [-1,1]){
      obj(g,"box",0x397976,0,.62,s*.32,.97,.29,.07);
      for(const y of [.49,.76])obj(g,"box",0xa66837,0,y,s*.35,1.01,.045,.065);
      for(const dx of [-.40,.40]){obj(g,"box",0xc39259,dx,.62,s*.36,.075,.31,.048);
        obj(g,"ball",0xe8b367,dx,.71,s*.389,.018,.018,.014);}
      obj(g,"box",0xb78151,s*.44,.62,0,.07,.27,.66);}
    for(const [x,z] of [[-.19,-.12],[.15,.07]]) {
      obj(g,"box",0xe3bc77,x,.83,z,.32,.26,.30);obj(g,"box",wood,x,.85,z,.06,.33,.31);}
    const wheels=[];
    for(const z of [-.39,.39])for(const x of [-.30,.30]){
      const wheel=group(g,x,.258,z);
      const tire=new T.Mesh(new T.TorusGeometry(.215,.028,10,40),mat(0x44382f));wheel.add(tire);tire.castShadow=true;
      const rim=new T.Mesh(new T.TorusGeometry(.179,.013,8,36),mat(0xc29249));wheel.add(rim);
      for(let i=0;i<5;i++)obj(wheel,"box",wood,0,0,0,.37,.038,.045).rotation.z=i*Math.PI/5;
      obj(wheel,"ball",0x9a5c28,0,0,.028,.066,.066,.066);obj(wheel,"ball",amber,0,0,.077,.032,.032,.026);wheels.push(wheel);}
    for(const z of [-.30,.30])rod(g,V(.44,.47,z),V(.88,.52,z),.042,wood);
    return {g,wheels};
  }
  const observations=new T.Group();scene.add(observations);
  const sets=new Map(), views=new Map();let current=null,aspect=16/9;
  function setFor(animal){
    if(sets.has(animal.id))return sets.get(animal.id);
    const base=group(observations);base.position.copy(sites[animal.id]);
    const actor=library.getObjectByName(animal.name).clone(true);base.add(actor);
    actor.position.set(0,0,0);actor.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});

    let sandbars,groveProps,fleece,tailFill;
    if(animal.id==="A2"){
      for(const name of ["DaxFin0L","DaxFin0R","DaxFin1L","DaxFin1R"]){
        const fin=actor.getObjectByName(name);fin.userData.restPosition=fin.position.clone();
      }
      const island=obj(base,"ball",0xd7bd8a,0,-.105,.35,1.49,.18,.67);
      const shore=obj(base,"ball",0xc6a87b,-.41,-.148,.24,2.04,.213,1.03);
      shore.material=ValleyFinish.surface("path",3,2).clone();shore.material.color.set(0xc6ae84);shore.material.normalScale.set(.16,.16);
      const reeds=group(base);sandbars={island,shore,reeds};
      for(let i=0;i<22;i++){
        const x=(i%2?1:-1)*(1.9+.06*(i%6)),z=-.88+.12*(i%7),h=.40+.07*(i%5);
        rod(reeds,V(x,-.19,z),V(x+.05,h,z+.04),.021,0x779765);
        if(i%3===0)obj(reeds,"ball",0xa78358,x+.05,h,z+.04,.039,.117,.04);}
    }else if(animal.id==="A3"){
      groveProps=group(base);
      actor.getObjectByName("WugCoat").traverse(node=>{if(node.isMesh)fleece=node;});
      const paw=actor.getObjectByName("WugArm1");paw.userData.restPosition=paw.position.clone();
      for(let i=0;i<7;i++){
        fern(groveProps,(i%2?1:-1)*(1.55+.27*(i%3)),-1.28+.29*i,1+i%3*.22,i);}
      const log=obj(groveProps,"drum",wood,2.13,.20,-1,.24,1.35,.24);log.rotation.z=1.39;log.rotation.x=.34;
      for(let i=0;i<5;i++){
        const x=-2.03+.17*Math.sin(i*2),z=.25+.13*i,h=.12+.045*(i%3);
        rod(groveProps,V(x,0,z),V(x,h,z),.025,0xf1d2a3);
        obj(groveProps,"ball",i%2?0xcf6b35:0xbf5033,x,h,z,.092,.048,.092);
      }
    }else if(animal.id==="A4"){
      tailFill=prepareBlicketTail(actor);
      for(let i=0;i<15;i++){
        const side=i%2?1:-1,s=.18+.077*(i%6);
        const stone=obj(base,"stone",i%3?0xae734d:0x936247,side*(1.94+.23*(i%5)),
          s*.24,-1.57+.17*(i%8),s*1.18,s*.68,s);stone.rotation.y=i*.54;
        if(i%3===0)fern(base,side*(2.44+.16*(i%4)),-1.33+.11*i,.49+i%3*.06,i);
      }

    }
    const set={base,actor,sandbars,groveProps,fleece,tailFill};sets.set(animal.id,set);return set;
  }
  function build(id,animal,set){
    const {base,actor}=set, props=group(base), animate=[];
    const add=fn=>animate.push(fn);
    if(id==="B2"){
      add(makeReedwaterSwim({props,actor}));
    }else if(id==="E2"||id==="H2"){
      add(makeReedwaterObservation(id,{props,actor,obj,group}));
    }else if(id==="B3"){
      add(makePinewoodHover({actor,props,valley}));
    }else if(id==="E3"){
      add(makePinewoodPlanting({props,actor,obj,group,rod}));
    }else if(id==="N3"){
      add(makePinewoodFur({props,actor,fleece:set.fleece}));
    }else if(id==="H3"){
      add(makePinewoodRide({props,actor,obj,group,rod,valley}));
    }else if(animal.id==="A4"&&id!=="intro"){
      add(makeRidgeObservation(id,{props,actor,obj,group,cart,tailFill:set.tailFill}));
    }else if(id==="N2"){
      // Dax slows into a side view as the camera approaches the shell.
      add(t=>actor.rotation.y=-.15+tau*ramp(t,.26,5.80)-1.50*ramp(t,2.92,5.80));
    }else if(id!=="intro")throw Error("Unimplemented observation: "+id);
    return {props,animate};
  }
  function prepare(id,animal){
    observations.visible=true;
    const set=setFor(animal),key=animal.id+"/"+id;
    sets.forEach(entry=>{entry.base.visible=entry===set;});
    if(animal.id==="A3")set.actor.scale.y=1;
    if(!views.has(key))views.set(key,build(id,animal,set));
    const view=views.get(key);
    if(current!==view){if(current)current.props.visible=false;view.props.visible=true;current=view;}
    return {set,view};
  }
  function draw(id,t,animal){
    if(animal.id==="A5"){
      cave??=createEchoCave(renderer,library.getObjectByName("Fep").clone(true),scene.environment);
      cave.draw(id,t,aspect);return;
    }
    const {set,view}=prepare(id,animal),actor=set.actor;
    const shore=id==="E2"||id==="H2";
    point(actor,0,(animal.id==="A2"?-.14:0)+.012*Math.sin(t*2.7),0);actor.rotation.set(0,-.16,0);
    if(animal.id==="A3"){
      set.groveProps.visible=id!=="H3";
      set.fleece.morphTargetInfluences.fill(0);
      // At this magnification the shadow-map texels are wider than the hairs.
      set.fleece.castShadow=set.fleece.receiveShadow=id!=="N3";
      for(const side of [-1,1])actor.getObjectByName("WugLeg"+side).rotation.x=0;
      for(const [i,key] of ["WugWingL","WugWingR"].entries()){
        const wing=actor.getObjectByName(key);wing.scale.setScalar(1);
        wing.rotation.set(0,0,(i?1:-1)*.075*Math.sin(t*3.1));}
      actor.getObjectByName("WugArm-1").rotation.x=0;
      const paw=actor.getObjectByName("WugArm1");
      paw.position.copy(paw.userData.restPosition);paw.rotation.set(0,0,0);
    }else if(animal.id==="A2"){
      set.sandbars.shore.visible=shore;set.sandbars.island.visible=!shore&&id!=="B2";
      set.sandbars.reeds.position.set(id==="B2"?-4.25:0,0,id==="B2"?.92:0);
      actor.getObjectByName("DaxHead").rotation.x=0;
      const swimming=id==="B2",stroke=t*tau/.70;
      for(const name of ["DaxFin0L","DaxFin0R","DaxFin1L","DaxFin1R"]){
        const fin=actor.getObjectByName(name),side=name.endsWith("L")?1:-1;
        fin.position.copy(fin.userData.restPosition);
        if(swimming)fin.position.y+=.06+.135*Math.cos(stroke+.80);
        fin.rotation.y=side*(swimming?.59*Math.sin(stroke):.03*Math.sin(t*6));
        fin.rotation.z=swimming?side*.23*Math.cos(stroke+.80):0;
      }
    }
    if(animal.id==="A4"){
      if(id!=="N4")set.tailFill.value=-.04;
      // Curl the tail beside the rump at the pond and clear the cart traces.
      const tail=actor.getObjectByName("BlicketTail");
      tail.rotation.set(0,id==="E4"?.76:id==="H4"?.30:0,id==="E4"?.23:id==="H4"?-.34:0);
    }
    if(animal.id==="A4"&&id==="intro"){
      const torso=actor.getObjectByName("BlicketTorso");torso.rotation.set(0,0,0);torso.scale.set(1,1,1);
      for(const [i,side] of ["L","R"].entries()){
        const foot=actor.getObjectByName("BlicketFoot"+side);foot.position.set(i?.4:-.4,.18,.14);foot.rotation.set(0,0,0);
        const arm=actor.getObjectByName("BlicketArm"+(i?1:-1));arm.visible=true;arm.rotation.set(0,0,0);
      }
    }
    view.animate.forEach(fn=>fn(t));
    const base=set.base.position.copy(sites[animal.id]);
    if(shore)base.add(V(2.30,0,-.48));
    if(id==="B2")base.add(V(2.25,0,-.92));
    if(id==="N3")base.x+=.72;
    const center=base.clone().add(V(0,1.055,0));
    camera.position.copy(base).add(V(.10,1.82,5.73));camera.lookAt(center);
    camera.aspect=aspect;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.281,.388/aspect)));
    if(id==="N2"){
      // The card is taken at 2.85 s, while the camera still shows the full lake view.
      const close=ramp(t,2.92,4.65);
      center.add(V(.10*close,-.27*close,0));
      camera.position.y+=.55*close;
      camera.lookAt(center);
      const halfTan=T.MathUtils.lerp(Math.max(.281,.388/aspect),Math.max(.139,.21/aspect),close);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(halfTan));
    }
    if(id==="B3"){
      const aim=base.clone().add(actor.position).add(V(0,.99,0));
      camera.position.copy(aim).add(V(.85,.45,6.3));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(1.48,1.82/aspect)/camera.position.distanceTo(aim)));
    }
    if(id==="N3"){
      const detail=ramp(t,.06,.78)*(1-ramp(t,5.46,5.96));
      const aim=base.clone().add(V(.035+.17*detail,1.01+.08*detail,.08));
      camera.position.copy(aim).add(V(.94,.26,4.12));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(1.15-.55*detail,(1.11-.33*detail)/aspect)/camera.position.distanceTo(aim)));
    }
    if(id==="H3"){
      const aim=base.clone().add(actor.position);
      aim.y=valley.elevation(aim.x,aim.z)+.07;
      const arrival=ramp(t,4.65,5.88);
      aim.add(V(-.33+1.12*arrival,1.16-.17*arrival,.09+.32*arrival));
      camera.position.copy(aim).add(V(.05,1.06,5.95));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(1.53,2.08/aspect)/camera.position.distanceTo(aim)));
    }
    if(id==="E3"){
      const aim=base.clone().add(V(.08,.91,.30));
      camera.position.copy(aim).add(V(.76,1.03,4.92));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(1.21,1.64/aspect)/camera.position.distanceTo(aim)));
    }
    if(id==="B2"){
      const aim=base.clone().add(V(0,.12,-1.41));
      camera.position.copy(aim).add(V(-.18,3.55,5.22));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(1.70,2.81/aspect)/camera.position.distanceTo(aim)));
    }
    if(shore){
      const air=id==="E2",aim=base.clone().add(V(air?.38:-.23,air?1.08:.90,air?-.24:.10));
      camera.position.copy(base).add(V(air?-1.48:-1.23,air?1.43:1.87,5.75));camera.lookAt(aim);
      const halfHeight=air?1.62:1.23,halfWidth=air?2.62:1.73;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(halfHeight,halfWidth/aspect)/camera.position.distanceTo(aim)));
    }
    if(id==="N4"){
      // Keep Blicket’s face and the full length of its tail in the same shot.
      const detail=ramp(t,.23,1.42);
      const aim=base.clone().add(V(-.13-.18*detail,.95-.025*detail,-.12));
      camera.position.copy(aim).add(V(-.07,.51,4.70));camera.lookAt(aim);
      const halfHeight=1.18-.12*detail,halfWidth=1.38-.19*detail;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(halfHeight,halfWidth/aspect)/camera.position.distanceTo(aim)));
    }else if(animal.id==="A4"){
      // Arrival holds the trail marker. The four observation shots move into the clearing.
      const intro=id==="intro",water=id==="E4",jump=id==="B4",cart=id==="H4";
      const follow=cart?-.59+.73*ramp(t,1.52,5.49):0;
      const aim=base.clone().add(V(intro?-2.07:follow, intro?1.38:jump?1.29:water?.76:.96,water?.52:0));
      camera.position.copy(base).add(V(intro?-1.89:follow+.025,intro?2.15:water?3.23:jump?2.11:1.77,intro?7.30:jump?6.36:4.90));
      camera.lookAt(aim);
      const jumpWidth=aspect<.9?2.72:2.54;
      const halfHeight=intro?1.57:jump?1.86:water?1.44:1.24,halfWidth=intro?4.48:cart?2.17:water?1.88:jump?jumpWidth:1.66;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(halfHeight,halfWidth/aspect)/camera.position.distanceTo(aim)));
    }
    camera.updateProjectionMatrix();valley.wheel.rotation.z=.3+t*.36;
    valley.lightAt(base);
    renderer.render(scene,camera);
  }
  return {draw,resize(w,h){aspect=w/h;},hide(){observations.visible=false;}};
}
