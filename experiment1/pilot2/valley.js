// One terrain, river and branching trail connect the five observation sites.
function createValleyScene(renderer) {
  const T=THREE, scene=new T.Scene(), V=(x,y,z)=>new T.Vector3(x,y,z);
  scene.background=new T.Color(0xabe0ef);
  scene.fog=new T.FogExp2(0xa4ccd2,.0062);
  const sky=ValleyFinish.daylight(renderer,scene);
  const camera=new T.PerspectiveCamera(42,1,.06,235);
  scene.add(new T.HemisphereLight(0xd4edff,0xc1a477,.88));
  const sun=new T.DirectionalLight(0xfff1da,2.35);
  sun.position.set(-30,56,24);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-43,right:43,top:42,bottom:-42,near:1,far:124});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.024;
  scene.add(sun,sun.target);
  function lightAt(site){
    const span=site?6.5:45;
    sun.target.position.copy(site||V(0,0,0));
    sun.position.copy(sun.target.position).add(V(-30,48,27));
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
    sun.shadow.normalBias=site?.008:.025;sun.shadow.camera.updateProjectionMatrix();
  }
  const fill=new T.DirectionalLight(0xc8e8ff,.83);fill.position.set(12,14,-25);scene.add(fill);
  let seed=49206;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const geom={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,18,12),rock:new T.IcosahedronGeometry(1,0),
    softRock:new T.IcosahedronGeometry(1,1),cone:new T.ConeGeometry(1,1,10),log:new T.CylinderGeometry(1,1,1,12)};
  const batches=new Map();
  const finish={box:ValleyFinish.surface("wood"),log:ValleyFinish.surface("wood"),rock:ValleyFinish.surface("stone"),softRock:ValleyFinish.surface("stone"),
    crown:ValleyFinish.surface("leaves",3,2),cone:ValleyFinish.surface("leaves",2,1),roof:ValleyFinish.surface("shingle"),ball:new T.MeshStandardMaterial({roughness:.42})};
  geom.crown=new T.SphereGeometry(1,22,16);
  // Irregular tiers of evergreen boughs give each silhouette a fringe of branch tips.
  const pineGeo=new T.ConeGeometry(1,1,48,5, true);
  const pp=pineGeo.attributes.position;
  for(let i=0;i<pp.count;i++){
    const x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i),a=Math.atan2(x,z),edge=.5-y;
    const bough=.5+.5*Math.cos(12*a+.3*Math.sin(3*a)+edge*.36);
    const spread=1+edge*(.18*bough+.064*Math.cos(5*a));
    pp.setXYZ(i,x*spread,y-.23*edge**4*bough,z*spread);
  }
  pineGeo.computeVertexNormals();geom.bough=pineGeo;finish.bough=ValleyFinish.surface("leaves",5,2);
  geom.sandstone=geom.rock.clone();finish.sandstone=ValleyFinish.sandstone();
  const ridgeNormals=geom.sandstone.attributes.normal;
  for(let i=0;i<ridgeNormals.count;i++){
    const face=V(0,0,0).fromBufferAttribute(ridgeNormals,i);
    const radial=V(0,0,0).fromBufferAttribute(geom.sandstone.attributes.position,i).normalize();
    face.lerp(radial,.53).normalize();ridgeNormals.setXYZ(i,face.x,face.y,face.z);
  }
  const dummy=new T.Object3D();
  function shape(type,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0) {
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
    if(!batches.has(type))batches.set(type,[]);
    batches.get(type).push([dummy.matrix.clone(),new T.Color(color)]);
  }
  function branch(a,b,r,color){
    const delta=b.clone().sub(a);
    dummy.quaternion.setFromUnitVectors(V(0,1,0),delta.clone().normalize());
    const {x,y,z}=dummy.rotation;
    shape("log",(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,delta.length(),r,color,x,y,z);
  }
  const stream=x=>1.0+2.1*Math.sin(x*.117)+.043*x;
  const streamWidth=x=>1.38+3.65*Math.exp(-(((x-18)/7.9)**2));
  const n=(x,z)=>.48*Math.sin(.37*x+.17*z)+.32*Math.sin(-.31*x+.47*z)+.20*Math.sin(.8*x-.56*z);
  const radial=(x,z,cx,cz,sx,sz)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
  function rawElevation(x,z) {
    const d=Math.abs(z-stream(x))/streamWidth(x), bank=T.MathUtils.smoothstep(d,.65,1.48);
    const hills=3.3*radial(x,z,-26,-16,11,8)+3.9*radial(x,z,27,-23,12,9)+2.2*radial(x,z,3,-30,18,7);
    return -.47+bank*(1.03+hills+.13*n(x,z));
  }
  const clearings=Object.entries(PilotMaterials.habitats).filter(([id])=>id!=="A2").map(([,s])=>({...s,y:rawElevation(s.x,s.z)}));
  function elevation(x,z){
    const natural=rawElevation(x,z);
    for(const c of clearings){
      const r=Math.hypot(x-c.x,z-c.z);
      if(r<4.2)return T.MathUtils.lerp(c.y,natural,T.MathUtils.smoothstep(r,2.4,4.2));
    }
    return natural;
  }
  const sites={};
  for(const [id,h] of Object.entries(PilotMaterials.habitats)) {
    sites[id]=V(h.x,elevation(h.x,h.z),h.z);
  }
  // A2 lives at the water's edge. The underground lake is on the far side of the cave entrance.
  sites.A2.z=stream(sites.A2.x)+streamWidth(sites.A2.x)*.88;sites.A2.y=.145;
  const terrain=new T.PlaneGeometry(143,114,256,212);terrain.rotateX(-Math.PI/2);
  const p=terrain.attributes.position,col=[];
  const sage=new T.Color(0x43985d),grass=new T.Color(0x99c54e),sand=new T.Color(0xf5c684),ridge=new T.Color(0xd28753);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=elevation(x,z);p.setY(i,y);
    const c=sage.clone().lerp(grass,.50+.33*n(x*.72,z*.72));
    c.lerp(sand,1-T.MathUtils.smoothstep(Math.abs(z-stream(x))/streamWidth(x),.96,1.40));
    c.lerp(new T.Color(0x6d864d),.80*radial(x,z,-22,-6,6,5));
    c.lerp(new T.Color(0x789071),.73*radial(x,z,16,-17,5,4));
    c.lerp(ridge,.89*radial(x,z,-17,-24,10,6));
    c.multiplyScalar(.98+.018*n(x*5,z*5));col.push(c.r,c.g,c.b);
  }
  terrain.setAttribute("color",new T.Float32BufferAttribute(col,3));terrain.computeVertexNormals();
  const land=new T.Mesh(terrain,Object.assign(ValleyFinish.surface("grass",94,76).clone(),{vertexColors:true}));land.receiveShadow=true;scene.add(land);
  function ribbon(points,width,color,water=false) {
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z))), pos=[],idx=[],uv=[];
    for(let i=0;i<=110;i++){
      const pt=curve.getPoint(i/110),tan=curve.getTangent(i/110),w=water?streamWidth(pt.x)*1.24:width*(.08+.92*T.MathUtils.smoothstep(110-i,0,10));
      for(const side of [-1,1]){
        const x=pt.x+tan.z*w*side,z=pt.z-tan.x*w*side;
        pos.push(x,water?.13:elevation(x,z)+.069,z);uv.push(x/(water?3:1.4),z/(water?2:1.4));
      }
      if(i){const j=2*i;idx.push(j-2,j-1,j,j,j-1,j+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,ValleyFinish.surface(water?"water":"path").clone());
    m.material.color.set(color);m.material.side=T.DoubleSide;m.receiveShadow=true;scene.add(m);return curve;
  }
  ribbon(Array.from({length:37},(_,i)=>{const x=-68+i*3.8;return [x,stream(x)];}),1,0x159daa,true);
  for(let i=0;i<205;i++){const x=-44+random()*89,z=stream(x)+(random()-.5)*streamWidth(x)*1.65;
    shape("ball",x,.149,z,.11+random()*.39,.009,.024+random()*.04,i%3?0x65cfc5:0x91ddd5);}
  const roads=[[[6,27],[4,18],[1,12],[-1.1,7],[-1.2,3.7]],
    [[-1.2,-1.65],[-1.8,-5],[-5,-8],[-9.7,-14.5]], [[1,12],[6,10],[11,9],[18,9]],
    [[-2,-4],[-9,-4],[-15,-5],[-23.5,-8.5]], [[-5,-8],[-10,-12],[-13,-18],[-18.7,-26]],
    [[-2,-4],[4,-6],[10,-9],[14.1,-20.2]]];
  const trails=roads.map((r,i)=>ribbon(r,i===0?.85:.56,0xedbb79));
  function pine(x,z,h){
    const y=elevation(x,z);shape("log",x,y+.24*h,z,h*.054,h*.48,h*.054,0x937358);
    const green=[0x226956,0x308257,0x428b53][Math.floor(random()*3)];
    for(let i=0;i<3;i++)shape("bough",x,y+h*(.45+.19*i),z,h*(.30-.061*i),h*(.63-.075*i),h*(.29-.06*i),green,0,i*.19);
  }
  function oak(x,z,h){
    const y=elevation(x,z);shape("log",x,y+h*.31,z,h*.077,h*.64,h*.077,0x90714e);
    for(const [dx,dy,dz,r] of [[-.21,.70,.02,.28],[.19,.75,-.08,.30],[0,.93,.04,.35],[.04,.72,.20,.29]]){
      shape("crown",x+h*dx,y+h*dy,z+h*dz,r*h,r*h*1.11,r*h,dy>.8?0x91b743:0x519348,0,random(),0);}
  }
  for(let i=0;i<290;i++){
    const x=random()*91-46,z=random()*62-39;
    if(Math.abs(z-stream(x))<streamWidth(x)*1.45 || Math.abs(x)<13 && z>-20&&z<25 ||
       Object.values(sites).some(v=>Math.hypot(x-v.x,z-v.z)<4.6))continue;
    if(z>8 && x>10 && x<25)continue;
    (i%5?pine:oak)(x,z,2.35+random()*3.9);
  }
  for(const [x,z,h] of [[-12,-13,4.1],[-4,-15,3.8],[-25,-9,4.7],[-19,-10,4.4],[-23,-11,4.8],[-6,13,3.1],[11,13,3.3],[4,-10,4.7],[-8,6.3,3.4]])oak(x,z,h);
  for(let i=0;i<65;i++){
    const x=-70+random()*140,z=-42-random()*10,h=5+random()*9;
    shape("softRock",x,h*.07,z,h*1.1,h,h*.71,i%2?0x588a99:0x729a9c,0,random()*3,0);
  }
  for(let i=0;i<18;i++){
    const x=-30+i*1.2,z=-27-random()*3,h=1.8+random()*4.4;
    shape("sandstone",x,elevation(x,z)+.29*h,z,1.0+h*.20,h,1.25+h*.14,i%2?0xaa623d:0xd48b59,.05,random()*2,.07);
  }
  for(const [x,z,r,h] of [[-18.9,-27.55,1.68,.47],[-15.5,-27.55,1.74,.66],[-16.0,-27.3,1.23,.42]]){
    const y=elevation(x,z);
    shape("sandstone",x,y+.22,z,r,h,r*.73,0xbb7950,.06,x*.13,-.07);
    shape("sandstone",x+.18,y+h*.83,z-.18,r*.82,h*.65,r*.66,0xc58b61,.025,x*.13,.04);
  }
  // Distinct stone arch at the cave mouth. The dark recess sits behind the rocks.
  const cave=sites.A5;
  shape("ball",cave.x,cave.y+1.12,cave.z-2.4,2.9,2.14,.93,0x253e4e);
  for(let i=0;i<=12;i++){const a=Math.PI*i/12;
    shape("softRock",cave.x+3.05*Math.cos(a),cave.y+.17+2.23*Math.sin(a),cave.z-1.95,
      .94,1.12,.9,i%3?0x617f84:0x48676d,-.06,.18*i,.14*Math.cos(a));}
  // Damp stone leads from the trail through the arch to the underground lake.
  for(let i=0;i<8;i++){
    const x=cave.x+.16*Math.sin(i*1.23),z=cave.z+1.1-.41*i;
    shape("softRock",x,cave.y+.007,z,.47+.09*Math.cos(i),.052,.24,0x738489,0,i*.44);
  }
  // Occupied landmarks around the crossroads.
  const roofGeo=new T.BufferGeometry();
  const rp=[-1,0,-1,1,0,-1,0,1,-1,-1,0,1,1,0,1,0,1,1];
  const rv=[],ru=[];
  for(const [a,b,c,u,v,w] of [[0,2,1,[0,0],[.5,1],[1,0]],[3,4,5,[0,0],[1,0],[.5,1]],
    [0,3,5,[0,0],[1,0],[1,1]],[0,5,2,[0,0],[1,1],[0,1]],
    [2,5,4,[0,1],[1,1],[1,0]],[2,4,1,[0,1],[1,0],[0,0]]]){
    for(const k of [a,b,c])rv.push(...rp.slice(3*k,3*k+3));ru.push(...u,...v,...w);
  }
  roofGeo.setAttribute("position",new T.Float32BufferAttribute(rv,3));roofGeo.setAttribute("uv",new T.Float32BufferAttribute(ru,2));roofGeo.computeVertexNormals();geom.roof=roofGeo;
  function cottage(x,z,w,d,h,roof,wall){
    const y=elevation(x,z);
    shape("box",x,y+h*.5,z,w,h,d,wall);
    shape("roof",x,y+h-.015,z,w*.59,h*.68,d*.60,roof);
    shape("box",x-w*.3,y+h*1.36,z-d*.23,.28,.75,.31,0xb1876d);
    shape("box",x,y+.51,z+d*.5+.02,.48,1.04,.10,0x29827f);
    for(const s of [-1,1]){
      const wx=x+s*w*.32;shape("box",wx,y+h*.58,z+d*.5+.02,.42,.46,.09,0xf5e3ae);
      shape("box",wx,y+h*.58,z+d*.5+.08,.31,.36,.04,0x348b9f);
      shape("box",wx,y+h*.58,z+d*.5+.11,.035,.37,.025,0xffeac0);
      shape("box",wx,y+h*.58,z+d*.5+.11,.31,.037,.025,0xffeac0);
      for(const side of [-1,1])shape("box",wx+side*.25,y+h*.58,z+d*.5+.065,.085,.45,.05,0x298b8c);
      shape("box",wx,y+h*.58-.29,z+d*.5+.13,.49,.092,.18,0x995232);
      for(let j=-2;j<=2;j++)shape("ball",wx+j*.085,y+h*.58-.21+.018*Math.cos(j),z+d*.5+.14,.056,.059,.055,j%2?0xf35851:0xffbd39);
    }
    for(const s of [-1,1])shape("box",x+s*(w*.5-.05),y+h*.5,z+d*.5+.035,.10,h,.11,0xb09676);
  }
  cottage(-5.5,9.1,2.1,2.25,1.66,0xc75036,0xffdfad);
  cottage(4.65,13.1,2.45,2.15,1.7,0x247d82,0xf1d6a3);
  cottage(-2.7,15.2,2.18,2.3,1.55,0xd0643d,0xf2d3a2);
  cottage(7,-3.5,1.9,1.85,1.52,0xad483b,0xf8dfb2);
  // Fence rails, stone thresholds and planted dooryards give the village human scale.
  for(const [x,z] of [[-5.5,9.1],[4.65,13.1],[-2.7,15.2],[7,-3.5]]) {
    for(const side of [-1,1]) {
      const start=x+side*1.40;
      for(let j=0;j<7;j++){
        const px=start+side*.26*j,pz=z+1.65,py=elevation(px,pz);
        shape("box",px,py+.30,pz,.115,.60,.10,0xf1deba);
        shape("cone",px,py+.64,pz,.086,.11,.082,0xf1deba,0,.78);
        if(j<6)for(const dy of [.19,.40])shape("box",px+side*.13,py+dy,pz-.045,.32,.065,.082,0xe3caa2);
      }
      for(let i=0;i<9;i++){
        const px=start+side*random()*.97,pz=z+.73+random()*.63,py=elevation(px,pz);
        shape("ball",px,py+.14,pz,.19,.20,.19,i%2?0x7b9a6a:0x91a972);
        shape("ball",px,py+.34,pz,.10,.091,.10,i%3?0xde9675:0xe9b966);
      }
    }
    for(let i=0;i<4;i++)shape("softRock",x+.10*Math.sin(i),elevation(x,z+1.42+i*.32)+.03,z+1.42+i*.32,.43,.063,.19,0xbcb5a0);
  }
  for(let i=0;i<220;i++){
    const x=-31+random()*63,z=-31+random()*52;
    if(Math.abs(z-stream(x))<streamWidth(x)*1.2||Math.hypot(x-cave.x-.68,z-cave.z-.66)<1.65)continue;
    for(let j=0;j<3;j++)shape("cone",x+j*.09,elevation(x,z)+.07,z,.05,.18+random()*.19,.042,0x599645,0,0,.2*(j-1));
  }
  const millX=7.8,millZ=6.0,base=elevation(millX,millZ);
  shape("log",millX,base+1.65,millZ,1.09,3.3,1.09,0xe4c9a6);
  shape("cone",millX,base+3.83,millZ,1.42,1.48,1.42,0x8b6758);
  shape("box",millX,base+.6,millZ+1.03,.60,1.18,.14,0x667f78);
  const wheel=new T.Group();wheel.position.set(millX,base+2.99,millZ+1.12);scene.add(wheel);
  const wood=new T.MeshStandardMaterial({color:0x80624b}),linen=new T.MeshStandardMaterial({color:0xf2dfb9});
  for(let i=0;i<4;i++){
    const spoke=new T.Group();spoke.rotation.z=i*Math.PI/2;wheel.add(spoke);
    for(const [w,h,x,y,m] of [[.10,2.08,0,1,wood],[.45,1.17,.14,1.36,linen],[.06,1.3,.38,1.36,wood]]){
      const q=new T.Mesh(geom.box,m);q.position.set(x,y,0);q.scale.set(w,h,.10);spoke.add(q);}
  }
  // Humped timber footbridge over the main river crossing.
  const bx=-1.2,bz=stream(bx);
  for(let i=-12;i<=12;i++){
    const u=i/12,z=bz+u*2.95,y=.75+.49*(1-u*u);
    shape("box",bx,y,z,1.94,.115,.25, i%3?0xb59369:0xc6a87a,-.32*u);
    if(i%4===0)for(const s of [-1,1])shape("box",bx+s*.92,y+.43,z,.106,.86,.13,0x876d50);
    if(i>-12)for(const s of [-1,1]){
      const prev=(i-1)/12;branch(V(bx+s*.92,.75+.49*(1-prev*prev)+.8,bz+prev*2.95),V(bx+s*.92,y+.8,z),.057,0xa4845d);}
  }
  for(let i=0;i<60;i++){
    const x=-34+random()*74,z=stream(x)+(random()<.5?-1:1)*streamWidth(x)*(1.05+random()*.2);
    const s=.12+random()*.34;shape("softRock",x,elevation(x,z)+s*.1,z,s,s*.57,s*.74,0xb0b4a1,0,random()*6);
  }
  // Wooden waymarkers at each turn-off spell out the same place names as the script.
  function sign(site,name) {
    const ridge=site===sites.A4,echo=site===sites.A5;
    const x=site.x-(ridge?4.68:echo?2.44:2.65),z=site.z+(ridge?.60:echo?.37:-2.25),y=elevation(x,z);
    shape("box",x,y+.67,z,.16,1.36,.17,0x8b7659);
    const c=document.createElement("canvas");c.width=512;c.height=114;
    const ctx=c.getContext("2d");ctx.fillStyle=ridge?"#1d5050":"#5c7869";ctx.fillRect(0,0,512,114);
    ctx.strokeStyle="#dcc59b";ctx.lineWidth=8;ctx.strokeRect(5,5,502,104);
    ctx.font="bold 45px Georgia";ctx.fillStyle="#fff3d3";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,256,58,475);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const board=new T.Mesh(new T.BoxGeometry(2.30,.51,.10),new T.MeshStandardMaterial({map:tex}));board.position.set(x,y+1.28,z+.16);board.rotation.y=.17;scene.add(board);
    if(ridge){
      board.castShadow=true;board.receiveShadow=true;
      shape("box",x,y+1.28,z-.014,2.42,.63,.15,0x975931,0,.17);
      for(const side of [-1,1])shape("log",x+side*.76,y+.58,z-.088,.085,1.20,.085,0x895d3e);
      for(let i=0;i<5;i++)shape("softRock",x+(i-2)*.19,y+.045,z+.10+.12*Math.cos(i),.19,.10,.13,0xad7855,0,i);
    }
  }
  Object.entries(sites).forEach(([id,site])=>sign(site,PilotMaterials.habitats[id].name));
  for(const [type,items] of batches){
    const inst=new T.InstancedMesh(geom[type],finish[type],items.length);
    items.forEach(([matrix,color],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,color);});
    inst.castShadow=inst.receiveShadow=true;scene.add(inst);
  }
  const start=V(18,22,39), center=V(-1,1.65,-5), aim=V(0,0,0);
  let width=16,height=9;
  function resize(w,h){width=w;height=h;camera.aspect=w/h;camera.updateProjectionMatrix();}
  function draw(id,t,look=0){
    const animal=id.startsWith("travel-")?id.slice(7):null;
    const a=width/height, widen=Math.max(1,Math.min(1.65,1.28/a));
    const from=start.clone().sub(center).multiplyScalar(widen).add(center);
    camera.fov=43;lightAt(null);
    if(animal){
      const end=sites[animal];
      const path=new T.CatmullRomCurve3([from,V(8,13,22),V(-.3,6.0,5.3),V((end.x-.6)*.56,5.5,end.z*.53),end.clone().add(V(.10,3.2,6.9))]);
      const u=T.MathUtils.smoothstep(t,.05,4.48);
      camera.position.copy(path.getPoint(u));
      aim.copy(center).lerp(end.clone().add(V(0,.91,0)),T.MathUtils.smoothstep(t,.1,3.80));
      if(animal==="A4"){
        const arrival=T.MathUtils.smoothstep(t,2.61,4.12);
        // Settle beside the sign with the copper outcrop visible behind it.
        camera.position.lerp(end.clone().add(V(-1.75,2.11,6.33)),arrival);
        aim.lerp(end.clone().add(V(-3.42,1.22,.18)),arrival);
      }else if(animal==="A5"){
        const arrival=T.MathUtils.smoothstep(t,2.65,4.20);
        camera.position.lerp(end.clone().add(V(-.83,2.29,6.89)),arrival);
        aim.lerp(end.clone().add(V(-.77,1.28,-1.26)),arrival);
      }
    }else{
      camera.position.copy(from);
      camera.position.x+=Math.sin(t*.16)*.6+look*5;
      camera.position.z-=look*1.8;aim.copy(center);aim.x+=look*2.3;
    }
    camera.lookAt(aim);camera.updateProjectionMatrix();wheel.rotation.z=.31+t*.39;
    renderer.render(scene,camera);
  }
  return {draw,resize,scene,camera,sites,elevation,groveTrail:trails[3],wheel,sky,lightAt};
}
