// Two alternate observations on the original meadow set. All poses can be sought by time.
function makeZorpAlternates(stage) {
  const {scene,zorp,head,tail,left,right,leftArm,rightArm,upperArm,forearm,paw,meadowFlowers,
    sewing,sleeve,needle,stitches,thread,stems,segment}=stage;
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), tau=2*Math.PI;
  const {smoothstep:ramp,lerp,clamp}=T.MathUtils;
  const flowers=new T.Group(), clothes=new T.Group();scene.add(flowers,clothes);
  const ball=new T.SphereGeometry(1,32,20), palette=new Map();
  function paint(color){
    if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.54}));
    return palette.get(color);
  }
  function shape(parent,geo,material){
    const m=new T.Mesh(geo,material);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function oval(parent,color,x,y,z,w,h,d){
    const m=shape(parent,ball,paint(color));m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function line(parent,color,points,r,segments=20){
    return shape(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,8,false),paint(color));
  }
  function neutral(){
    leftArm.visible=rightArm.visible=true;
    upperArm.visible=forearm.visible=paw.visible=false;
    head.rotation.set(0,0,0);tail.rotation.set(0,0,0);
  }

  // Fly through a single row without tracking a bud with the head or reaching for it.
  const pulses=[.94,2.39,3.84], pawPoint=V(-.365,.145,.35),scale=.67,heading=1.32;
  const footOffset=pawPoint.clone().applyAxisAngle(V(0,1,0),heading).multiplyScalar(scale);
  const xs=stems.map(s=>s.position.x),zs=stems.map(s=>s.position.z);
  function flight(t){
    const j=t<pulses[1]?0:1,u=(t-pulses[j])/(pulses[j+1]-pulses[j]);
    const stride=lerp(xs[j],xs[j+1],u),depart=Math.max(0,t-3.95);
    const beat=(t-pulses[0])*tau*3/(pulses[1]-pulses[0]);
    zorp.position.set(stride-footOffset.x+.49*depart*depart,.72+.035*Math.sin(beat),lerp(zs[j],zs[j+1],u)-footOffset.z);
    zorp.rotation.set(-.035,heading,-.025,"YXZ");zorp.scale.setScalar(scale);
    const flap=-.39+.72*Math.sin(beat+.26);
    left.rotation.set(0,0,-flap);right.rotation.set(0,0,flap);
  }
  const grains=[],grainShape=new T.IcosahedronGeometry(1,0);
  for(const [i,start] of pulses.entries()){
    for(let j=0;j<36;j++){
      const release=start+.19*j/35,angle=j*2.39996+i,r=Math.sqrt((j+.5)/36);
      const local=pawPoint.clone().add(V(-.12+.027*r*r,.055*r*Math.sin(angle),.109*r*Math.cos(angle)));
      flight(release);
      const from=zorp.localToWorld(local.clone());
      const target=V(xs[i]+.103*r*Math.cos(angle),.052+[.87,1.27,1.02][i]*.27+.035,zs[i]+.086*r*Math.sin(angle));
      const dot=shape(flowers,grainShape,paint([0xffc22d,0xffdc45,0xeaa118][j%3]));
      const size=.021+.004*Math.cos(j*1.63);
      grains.push({dot,local,from,target,release,size});
    }
  }
  function flyPast(t){
    flight(t);meadowFlowers.dust.visible=false;
    for(const {dot,local,from,target,release,size} of grains){
      const age=t-release,fall=clamp(age/.40,0,1);
      dot.visible=age<.56;
      if(age<0)dot.position.copy(zorp.localToWorld(local.clone()));
      else {
        dot.position.copy(from).lerp(target,fall);
        dot.position.y=lerp(from.y,target.y,fall*fall);
      }
      dot.scale.setScalar(size*(1-ramp(age,.40,.56)));
    }
  }

  // The fork catches a loose loop on the passing animal. Only the visitor handles the shirt.
  const worker=group(clothes,.18,0,-.02),skin=0xad7254,hair=0x493239,coat=0x367777,apron=0xe5b883;
  worker.rotation.y=.14;
  const onWorker=(x,y,z)=>worker.localToWorld(V(x,y,z));
  const legs=[-1,1].map(s=>{
    const leg=group(worker,s*.133,0,0);
    oval(leg,0x41546a,0,.34,0,.105,.32,.113);
    oval(leg,0x73533e,0,.085,.065,.119,.085,.174);
    return leg;
  });
  oval(worker,coat,0,.91,0,.269,.43,.169);
  oval(worker,apron,0,.79,.093,.235,.34,.109);
  oval(worker,apron,0,1.04,.105,.141,.177,.101);
  line(worker,apron,[V(-.113,1.04,.18),V(-.135,1.20,.13),V(-.096,1.25,.016)],.025);
  line(worker,apron,[V(.113,1.04,.18),V(.135,1.20,.13),V(.096,1.25,.016)],.025);
  oval(worker,0xbc8a53,0,.795,.198,.108,.071,.008);
  oval(worker,skin,0,1.29,0,.082,.14,.077);
  const face=group(worker,0,1.53,0);
  oval(face,skin,0,0,.01,.234,.279,.208);
  oval(face,hair,0,.147,-.048,.242,.162,.209);
  oval(face,hair,-.055,.236,-.133,.146,.136,.137);
  for(const s of [-1,1]){
    oval(face,skin,s*.223,-.01,.003,.041,.058,.050);
    oval(face,0x382d35,s*.084,.02,.202,.026,.036,.016);
    oval(face,0xffe6c9,s*.084-.006,.03,.216,.006,.008,.005);
    line(face,hair,[V(s*.052,.08,.197),V(s*.089,.091,.191),V(s*.128,.084,.175)],.009);
  }
  oval(face,skin,0,-.048,.208,.041,.049,.041);
  line(face,0x805047,[V(-.049,-.107,.195),V(0,-.117,.199),V(.051,-.106,.195)],.008);
  function arm(side){
    const upper=oval(clothes,coat,0,0,0,1,1,1),fore=oval(clothes,skin,0,0,0,1,1,1);
    const hand=group(clothes),mitten=oval(hand,skin,0,0,0,.071,.083,.058);
    oval(hand,skin,-side*.049,.027,.027,.035,.049,.031);
    return (point,bend)=>{
      const shoulder=onWorker(side*.225,1.14,.016);
      const elbow=shoulder.clone().lerp(point,.52).add(V(side*.08,-bend,.075));
      segment(upper,shoulder,elbow,.10);segment(fore,elbow,point,.067);
      hand.position.copy(point);mitten.rotation.z=.3*side;
    };
  }
  const reachFiber=arm(-1),braceSleeve=arm(1);
  const yaw=-1.17;
  function pass(t){
    const beat=t*2.12*tau,advance=t*.61+.22*Math.max(0,t-1.25)**2;
    zorp.scale.setScalar(.85);
    zorp.position.set(-.79-advance,.19+.026*Math.sin(beat),-.18+.095*t);
    zorp.rotation.set(-.025,yaw,.018*Math.sin(beat),"YXZ");
    head.rotation.set(0,-.08,0);tail.rotation.y=.035*Math.sin(beat);
    const flap=-.30+.65*Math.sin(beat);
    left.rotation.set(0,0,-flap);right.rotation.set(0,0,flap);
    leftArm.rotation.x=rightArm.rotation.x=.04;
  }
  // The anchor is on the near flank, behind the wing, never in an outstretched paw.
  const snagTime=1.13,coatAnchor=V(.57,.90,-.38);
  pass(snagTime);const snag=zorp.localToWorld(coatAnchor.clone());
  const wood=0x845033;
  const stump=snag.clone().add(V(-.26,-snag.y-.03,-.12));
  function branch(points,startRadius,endRadius){
    const path=new T.CatmullRomCurve3(points),parts=14;
    for(let i=0;i<parts;i++){
      const a=path.getPoint(i/parts),b=path.getPoint((i+1)/parts),delta=b.clone().sub(a);
      const stick=shape(clothes,new T.CylinderGeometry(lerp(startRadius,endRadius,(i+1)/parts),lerp(startRadius,endRadius,i/parts),delta.length()+.006,11),paint(wood));
      stick.position.copy(a).lerp(b,.5);stick.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
    }
  }
  branch([stump,stump.clone().add(V(.04,.40,0)),snag.clone().add(V(-.11,-.22,-.025)),snag,snag.clone().add(V(.115,.16,-.05))],.071,.016);
  branch([snag.clone().add(V(-.10,-.19,-.018)),snag.clone().add(V(-.19,.06,-.08)),snag.clone().add(V(-.23,.18,-.11))],.039,.009);
  for(const [dx,dy,dz,lean] of [[-.27,.18,-.10,.98],[.14,.15,-.05,-.85],[-.22,.10,-.09,-.77]]){
    const leaf=oval(clothes,0x639447,snag.x+dx,snag.y+dy,snag.z+dz,.039,.094,.018);
    leaf.rotation.z=lean;
    line(clothes,0x87a455,[V(0,-.067,.011),V(0,0,.022),V(0,.068,.01)].map(v=>leaf.localToWorld(V(v.x/.039,v.y/.094,v.z/.018))),.004);
  }
  const gold=0xffcb3b,twist=0xffe391;
  // A continuous gold yarn with a pale twisted ply, visible on the animal, fork and garment.
  const spans=26, yarnGeo=new T.CylinderGeometry(1,1,1,10);
  const strand=Array.from({length:spans},()=>shape(clothes,yarnGeo,paint(gold)));
  const ply=Array.from({length:spans},()=>shape(clothes,yarnGeo,paint(twist)));
  const axis=V(0,1,0);
  function yarnSegment(mesh,a,b,r){
    const delta=b.clone().sub(a),length=delta.length();
    mesh.position.copy(a).lerp(b,.5);mesh.scale.set(r,Math.max(.0001,length)+.002,r);
    if(length>.0001)mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  const fray=Array.from({length:5},(_,j)=>line(clothes,j%2?twist:gold,
    [V(0,0,0),V(.026,-.014,.005),V(.063+.013*Math.cos(j),.019*Math.sin(1.6*j)-.014,.025*Math.cos(j))],.005,8));
  const needleShaft=line(clothes,0xa7bbc5,[V(0,0,0),V(.047,.054,-.006),V(.103,.112,-.017)],.012);
  const goldStitches=Array.from({length:3},(_,i)=>line(clothes,gold,[V(0,0,0),V(.046,.031,.020),V(.095,.053,0)],.019));
  function sew(t){
    pass(t);
    sewing.position.set(1.18,0,.18);sewing.scale.set(1.16,1.03,1.16);
    needle.visible=false;thread.forEach(p=>p.visible=false);stitches.forEach(p=>p.visible=false);
    const stepLeft=ramp(t,1.30,2.36),stepBack=ramp(t,2.70,3.67),fetch=stepLeft*(1-stepBack);
    worker.position.set(.15+.43*(1-stepLeft)-.64*fetch,.014*Math.abs(Math.sin((stepLeft+stepBack)*tau)),.11+.035*fetch);
    legs.forEach((leg,i)=>{
      const s=i?1:-1,wave=Math.sin((stepLeft+stepBack)*tau);
      leg.position.set(s*(.133+.065*wave),.057*Math.max(0,s*wave),.035*s*wave);
    });
    worker.rotation.y=.18-.49*fetch;
    const drawTogether=ramp(t,3.43,4.78);
    sleeve.position.set(-.365-.125*(1-drawTogether)-.46*fetch+.18*(1-stepLeft),1.31-.225*(1-drawTogether)-.15*fetch,.03);
    sleeve.rotation.z=-.29*(1-drawTogether);
    const atShirt=(x,y,z)=>sewing.localToWorld(V(x,y,z));
    const grip=onWorker(-.25,.77,.17),hook=snag.clone().add(V(.025,.002,.068));
    const pickup=ramp(t,1.78,2.48),carry=ramp(t,2.63,3.63);
    const stitch=clamp((t-3.64)/.52,0,3),row=Math.min(2,Math.floor(stitch)),f=stitch-row;
    const hole=atShirt(-.361-.013*stitch,1.15+.11*stitch,.072);
    const pull=Math.sin(Math.PI*f);
    const sewingHand=hole.clone().add(V(-.14-.12*pull,-.023+.055*pull,.08+.13*pull));
    const workingHand=grip.clone().lerp(hook,pickup).lerp(sewingHand,carry);
    workingHand.y+=.235*Math.sin(carry*Math.PI);
    const finish=ramp(t,5.25,5.75);
    workingHand.lerp(onWorker(-.29,.84,.17),finish);
    reachFiber(workingHand,.13);
    const support=sleeve.localToWorld(V(-.18,-.16,.11));
    braceSleeve(support.lerp(onWorker(.25,.75,.13),ramp(t,5.18,5.69)),.10);
    face.rotation.y=lerp(.61,-.53,ramp(t,1.18,1.72))*(1-carry)+.61*carry;face.rotation.x=.26;
    needleShaft.position.copy(workingHand);needleShaft.visible=t>3.33&&t<5.27;
    goldStitches.forEach((m,i)=>{m.position.copy(atShirt(-.395-.013*i,1.14+.113*i,.083));m.visible=stitch>=i+.66;});
    const anchored=zorp.localToWorld(coatAnchor.clone()),endPull=ramp(t,snagTime,1.62);
    const lift=ramp(t,2.46,2.83),working=ramp(t,3.59,3.91);
    const base=t<snagTime?anchored:snag.clone().lerp(workingHand,lift);
    const startTail=t<snagTime?anchored.clone().add(V(.24,-.30,.072)):
      anchored.clone().add(V(.22,-.29,.07)).lerp(snag.clone().add(V(-.12,-.34,.11)),endPull);
    const looseTip=base.clone().add(V(-.12,-.34,.11));
    const tip=startTail.lerp(looseTip,lift).lerp(hole,working);
    fray.forEach(fiber=>{fiber.visible=t<3.55;fiber.position.copy(tip);});
    function cord(u){
      const v=base.clone().lerp(tip,u);
      const loop=Math.sin(u*Math.PI),tight=1-.83*working;
      v.x+=(.13*Math.sin(tau*u)-.07*loop)*tight;
      v.y-=loop*(.12*tight+.045);v.z+=.085*loop;
      return v;
    }
    for(let i=0;i<spans;i++){
      const u=i/spans,v=(i+1)/spans, a=cord(u),b=cord(v);
      const twistAt=n=>V(.013*Math.sin(tau*5*n),.010*Math.cos(tau*5*n),.012*Math.cos(tau*5*n));
      for(const m of [strand[i],ply[i]])m.visible=t<5.28;
      yarnSegment(strand[i],a,b,.023);yarnSegment(ply[i],a.add(twistAt(u)),b.add(twistAt(v)),.008);
    }
  }
  return (id,t)=>{
    neutral();flowers.visible=id==="E1";clothes.visible=id==="H1";
    if(id==="E1")flyPast(t);
    if(id==="H1")sew(t);
  };
}
