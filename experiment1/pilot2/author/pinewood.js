// Wug places one acorn in a hollow, draws soil over it and reveals a young oak.
function makePinewoodPlanting({props,actor,obj,group,rod}){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),ramp=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
  const paw=actor.getObjectByName("WugArm1"),release=2.15,land=2.48;
  const grip=V(.095,-.35,.15);
  function pose(t){
    const bend=ramp(t,.78,release)*(1-ramp(t,3.53,4.23));
    const push=ramp(t,2.90,3.47),reach=ramp(t,2.48,2.90)*(1-ramp(t,3.47,3.85));
    actor.position.set(-.49+.13*bend+reach*(.17*push-.06),.009,.055*reach);
    actor.quaternion.setFromEuler(new T.Euler(.59*bend-.055*reach,.56,-.14*bend-.12*reach,"YXZ"));
    paw.position.copy(paw.userData.restPosition);
    paw.position.x+=.065*reach;paw.position.y-=.12*reach;paw.position.z+=.10*reach;
    paw.rotation.set(-1.32+.88*bend+.25*reach,0,.49+.21*bend+reach*(.14*push-.24));
  }
  // Use the posed paw to locate the hollow even when the studio seeks to a later frame.
  pose(release);
  const from=props.worldToLocal(paw.localToWorld(grip.clone()));
  const bed=group(props,from.x+.08,0,from.z+.035);
  const acorn=group(props);
  obj(acorn,"ball",0xd78c39,0,-.027,0,.139,.164,.138);
  obj(acorn,"ball",0x965026,0,.081,0,.157,.084,.154);
  for(let j=0;j<2;j++)for(let i=0;i<12;i++){
    const a=(i+j*.5)*Math.PI/6,r=j?.112:.141;
    const scale=obj(acorn,"ball",i%3?0xae6633:0x965729,r*Math.sin(a),.079+j*.038,r*Math.cos(a),.033,.023,.015);
    scale.rotation.y=a;
  }
  rod(acorn,V(.005,.14,0),V(.042,.207,-.008),.014,0x704224);

  const earth=ValleyFinish.surface("path").clone();earth.vertexColors=true;earth.side=T.DoubleSide;
  const pos=[],uv=[],colors=[],indices=[],steps=48;
  const rings=[[.001,.026,0x573821],[.15,.030,0x684122],[.21,.131,0x9b6439],[.28,.142,0xae7c4a],[.46,.084,0xa3774e],[.67,.009,0x926948]];
  for(const [j,[radius,y,color]] of rings.entries())for(let i=0;i<=steps;i++){
    const a=2*Math.PI*i/steps,noise=.055*Math.cos(3*a+.4)+.047*Math.sin(5*a)+.025*Math.cos(9*a);
    const x=radius*(1+noise)*Math.sin(a)*1.12,z=radius*(1+noise)*Math.cos(a)*.87;
    pos.push(x,y+noise*radius*.13,z);uv.push(x*2+.5,z*2+.5);
    const tint=new T.Color(color).multiplyScalar(1+.065*Math.cos(a*3));colors.push(tint.r,tint.g,tint.b);
    if(j&&i){const n=j*(steps+1)+i;indices.push(n-steps-2,n-1,n,n-steps-2,n,n-steps-1);}
  }
  const ground=new T.BufferGeometry();ground.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  ground.setAttribute("uv",new T.Float32BufferAttribute(uv,2));ground.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  ground.setIndex(indices);ground.computeVertexNormals();
  const hollow=new T.Mesh(ground,earth);hollow.receiveShadow=true;bed.add(hollow);
  // This low heap sits beside the opening until Wug sweeps it over the acorn.
  const heap=group(bed);const clod=obj(heap,"stone",0x986644,0,0,0,.265,.082,.214);
  clod.material=ValleyFinish.surface("path",2,2).clone();clod.material.color.set(0x9b6b46);
  for(let i=0;i<10;i++){
    const a=i*2.4,r=.15+.07*Math.sin(2*i);
    const crumb=obj(heap,"stone",i%3?0x9a6d47:0x825735,r*Math.sin(a),.035+.023*Math.cos(a),r*Math.cos(a),.056,.041,.050);
    crumb.rotation.y=a;
  }

  const seedling=group(bed,0,.14,0);
  rod(seedling,V(0,0,0),V(.022,.22,0),.022,0x749349);
  rod(seedling,V(.022,.21,0),V(-.012,.44,0),.016,0x679642);
  const leaves=[];
  for(const [side,height,size] of [[-1,.19,.31],[1,.27,.31],[-1,.39,.18]]){
    const joint=group(seedling,0,height,0);
    const mid=V(side*size*.5,size*.20,.035),tip=V(side*size,size*.59,.04);
    const xyz=[],faces=[];
    for(let i=0;i<=16;i++){
      const u=i/16,bulge=Math.sin(Math.PI*u),w=size*.36*bulge*(.82+.18*Math.cos(6*Math.PI*u));
      const x=tip.x*u,y=size*(.12*u+.47*u*u),z=.8*mid.z*bulge+tip.z*u;
      xyz.push(x,y-w*.92,z+w*.46,x,y+size*.060*bulge,z,x,y+w*.92,z-w*.46);
      if(i){const n=i*3;faces.push(n-3,n,n+1,n-3,n+1,n-2,n-2,n+1,n+2,n-2,n+2,n-1);}
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));g.setIndex(faces);g.computeVertexNormals();
    const blade=new T.Mesh(g,new T.MeshStandardMaterial({color:side<0?0x69a635:0x8abe42,side:T.DoubleSide,roughness:.58}));
    joint.add(blade);rod(joint,V(0,.006,0),mid,.008,0xb6cc72);rod(joint,mid,tip,.005,0xb6cc72);
    leaves.push({joint,side});
  }
  return t=>{
    pose(t);
    const cover=ramp(t,2.90,3.47),fall=ramp(t,release,land);
    acorn.visible=cover<1;
    if(t<release)acorn.position.copy(props.worldToLocal(paw.localToWorld(grip.clone())));
    else acorn.position.set(lerp(from.x,bed.position.x,fall),lerp(from.y,.136,fall*fall)-.22*cover,lerp(from.z,bed.position.z,fall));
    acorn.rotation.z=-.32+.45*fall;acorn.rotation.x=.20;
    heap.position.set(-.30*(1-cover),.119+.023*cover,-.10*(1-cover));
    const emerge=ramp(t,4.06,5.45);
    seedling.visible=emerge>0;seedling.scale.set(emerge,emerge,emerge);
    for(const {joint,side} of leaves)joint.rotation.z=side*.89*(1-ramp(t,4.68,5.62));
  };
}

// The two stops use the same trail geometry participants pass on their way into the grove.
function makePinewoodRide({props,actor,obj,group,rod,valley}){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),ramp=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
  const trail=valley.groveTrail,site=valley.sites.A3,start=.963,end=.774;
  function placeOnPath(frame,u){
    const point=trail.getPoint(u),direction=trail.getTangent(u);
    frame.position.set(point.x-site.x,valley.elevation(point.x,point.z)-site.y+.07,point.z-site.z);
    frame.rotation.y=Math.atan2(-direction.x,-direction.z);
  }
  const platform=group(props);placeOnPath(platform,start);
  // A short stump gives the traveler a foothold beside the grove sign.
  const stump=obj(platform,"drum",0xa67c50,-.70,.125,-.56,.20,.26,.21);
  obj(platform,"drum",0xd19a5d,stump.position.x,.264,stump.position.z,.193,.018,.201);
  for(const r of [.10,.15]){
    const ring=new T.Mesh(new T.TorusGeometry(r,.006,6,32),new T.MeshStandardMaterial({color:0x9d713f}));
    ring.rotation.x=-Math.PI/2;ring.position.set(-.71,.275,-.56);platform.add(ring);
  }
  // An open-sided rest shelter and a bench mark the other end of the ride.
  const destination=group(props);placeOnPath(destination,end);
  const shelter=group(destination,1.80,-.065,1.15);shelter.rotation.y=-Math.PI/2;
  for(const x of [-.84,.84])for(const z of [-.40,.40]){
    obj(shelter,"box",0xa67c50,x,.84,z,.105,1.68,.105);
    obj(shelter,"stone",0x999488,x,.065,z,.14,.15,.13);
  }
  for(const side of [-1,1]){
    const roof=obj(shelter,"box",0x397978,0,1.83,side*.28,2.12,.10,.69);
    roof.rotation.x=side*.39;
    obj(shelter,"box",0xc3945b,0,1.64,side*.55,2.13,.092,.08);
  }
  obj(shelter,"box",0x256867,0,1.971,0,2.16,.065,.09);
  for(const x of [-.58,.58])for(const z of [-.15,.12])obj(shelter,"box",0x79533b,x,.23,z,.095,.46,.09);
  for(const z of [-.14,.04,.22])obj(shelter,"box",0xc3945b,0,.46,z,1.52,.08,.148);
  for(const x of [-.60,.60])obj(shelter,"box",0xa67c50,x,.69,-.22,.07,.48,.08);
  for(const y of [.68,.85])obj(shelter,"box",0xbf8450,0,y,-.22,1.52,.13,.07);

  const frame=group(props),tack=group(frame);
  obj(tack,"ball",0x376c75,0,1.409,-.32,.475,.105,.305);
  obj(tack,"ball",0xb77640,0,1.465,-.326,.337,.080,.252);
  for(const side of [-1,1]){
    const flap=obj(tack,"ball",0x376c75,side*.465,1.22,-.25,.050,.235,.166);
    flap.rotation.z=side*.52;
    rod(tack,V(side*.37,1.44,-.25),V(side*.68,.87,-.17),.033,0x77513a);
    rod(tack,V(side*.68,.86,-.30),V(side*.68,.86,-.05),.028,0xcba46b);
  }
  const body=group(frame);
  const skin=0xac6c4f,jacket=0xe48a38,cuff=0xe9b25b,denim=0x385879,boots=0x67432f;
  obj(body,"ball",denim,0,.003,0,.172,.118,.132);
  obj(body,"ball",jacket,0,.228,.012,.211,.265,.156);
  obj(body,"ball",0x298783,0,.409,.025,.147,.067,.14);
  obj(body,"ball",skin,0,.623,.018,.202,.223,.184);
  obj(body,"ball",0x51372d,0,.745,-.019,.205,.116,.177);
  obj(body,"ball",0xf1b85b,0,.802,0,.21,.092,.19);
  obj(body,"ball",0xcb8139,0,.784,.145,.174,.024,.115);
  for(const side of [-1,1]){
    obj(body,"ball",skin,side*.185,.624,.013,.045,.059,.039);
    obj(body,"ball",0x322e32,side*.080,.652,.180,.022,.031,.015);
    obj(body,"ball",0xffedca,side*.080-.004,.663,.194,.006,.007,.004);
    obj(body,"ball",0x326e7a,side*.118,.25,.145,.023,.177,.019);
  }
  obj(body,"ball",skin,0,.60,.196,.040,.035,.041);
  obj(body,"ball",0x276879,0,.23,-.17,.180,.206,.109);
  obj(body,"ball",0x439298,0,.18,-.248,.134,.083,.049);

  const limbs=[-1,1].map(side=>({side,
    thigh:obj(frame,"ball",denim,0,0,0,1,1,1),shin:obj(frame,"ball",denim,0,0,0,1,1,1),
    shoe:obj(frame,"ball",boots,0,0,0,.082,.065,.136),
    sleeve:obj(frame,"ball",jacket,0,0,0,1,1,1),forearm:obj(frame,"ball",cuff,0,0,0,1,1,1),
    hand:obj(frame,"ball",skin,0,0,0,.060,.066,.061)}));
  const up=V(0,1,0);
  function segment(mesh,a,b,r){
    const d=b.clone().sub(a);mesh.position.copy(a).lerp(b,.5);
    mesh.scale.set(r,d.length()*.5+r*.46,r);mesh.quaternion.setFromUnitVectors(up,d.normalize());
  }
  // Pelvis and boot targets go from standing beside Wug, through the near stirrup,
  // to sitting astride. The free leg swings over the back before the ride begins.
  const poses=[
    [0,[-1.08,.64,-.80],[-1.20,.073,-.79],[-.94,.073,-.67]],
    [.26,[-.88,.72,-.65],[-.70,.337,-.56],[-.99,.073,-.69]],
    [.52,[-.61,1.16,-.54],[-.52,.83,-.29],[-.88,.66,-.81]],
    [.77,[-.26,1.57,-.47],[-.66,.96,-.20],[.04,1.55,-.78]],
    [1,[0,1.54,-.42],[-.69,.925,-.18],[.69,.925,-.18]]
  ];
  function bodyTarget(seat,column,crouch){
    let i=1;while(i<poses.length-1&&seat>poses[i][0])i++;
    const a=poses[i-1],b=poses[i],v=V(...a[column]).lerp(V(...b[column]),ramp(seat,a[0],b[0]));
    v.y*=lerp(1,crouch,ramp(v.y,.28,1));return v;
  }
  const legs=[-1,1].map(side=>actor.getObjectByName("WugLeg"+side));
  const wings=["WugWingL","WugWingR"].map(name=>actor.getObjectByName(name));
  return t=>{
    const mount=ramp(t,.32,1.55),dismount=ramp(t,4.24,5.34),seat=mount*(1-dismount);
    const distance=ramp(t,1.59,4.18),u=lerp(start,end,distance);
    const stride=distance*5.5*Math.PI*2,moving=ramp(distance,0,.045)*(1-ramp(distance,.955,1));
    const crouch=1-.18*(ramp(t,.16,.54)*(1-ramp(t,1.42,1.71))+ramp(t,4.08,4.43)*(1-ramp(t,5.30,5.68)));
    placeOnPath(frame,u);
    const bounce=.064*moving*Math.sin(stride)**2;
    frame.position.y+=bounce;actor.position.copy(frame.position);actor.rotation.y=frame.rotation.y;actor.scale.y=crouch;tack.scale.y=crouch;
    legs.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*.72*Math.cos(stride)*moving;});
    wings.forEach((wing,i)=>{wing.rotation.set(-.95,(i?1:-1)*.42,(i?1:-1)*.13);});
    const walk=ramp(t,5.20,5.91),walkPhase=walk*Math.PI*4;
    const exitDistance=.88*dismount+1.37*walk,sideStep=.56*walk;
    const hip=bodyTarget(seat,1,crouch);hip.z+=exitDistance;hip.x+=sideStep;hip.y+=.022*Math.sin(walkPhase)**2;
    body.position.copy(hip);body.rotation.set(.10*Math.sin(Math.PI*seat)+.045*seat,-.65+.65*seat+.92*walk,0);
    for(const [i,limb] of limbs.entries()){
      const side=limb.side,ankle=bodyTarget(seat,2+i,crouch);
      ankle.z+=exitDistance+side*.14*Math.sin(walkPhase);ankle.x+=sideStep;
      ankle.y+=.12*Math.max(0,side*Math.sin(walkPhase));
      const startHip=hip.clone().add(V(side*.119,0,.01)),axis=ankle.clone().sub(startHip);
      const forward=V(side*seat*.65,0,1),length=axis.length();axis.normalize();
      const bend=forward.addScaledVector(axis,-forward.dot(axis)).normalize();
      const knee=startHip.clone().lerp(ankle,.51).addScaledVector(bend,Math.sqrt(Math.max(.006,.305**2-(length*.5)**2)));
      knee.lerp(V(side*.68,1.265*crouch,-.04+exitDistance),ramp(seat,.76,1));
      segment(limb.thigh,startHip,knee,.087);segment(limb.shin,knee,ankle,.067);
      limb.shoe.position.copy(ankle);limb.shoe.position.z+=.035;
      limb.shoe.rotation.x=-.18*Math.sin(Math.PI*seat);
      const shoulder=V(side*.177,.354,.014).applyQuaternion(body.quaternion).add(hip);
      const hand=V(side*.222,-.045,.095).applyQuaternion(body.quaternion).add(hip);
      const hold=ramp(seat,0,.60);
      hand.lerp(V(side*.22,1.61*crouch,-.03),hold);
      const elbow=shoulder.clone().lerp(hand,.50).add(V(side*.055,-.05,-.055-.05*hold));
      segment(limb.sleeve,shoulder,elbow,.073);segment(limb.forearm,elbow,hand,.058);
      limb.hand.position.copy(hand);
    }
  };
}

// Wug holds one spot above the grove floor throughout the buzzing observation.
function makePinewoodHover({actor,props,valley}){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
  const site=valley.sites.A3,hover=V(1.49,.98,-2.40);
  hover.y+=valley.elevation(site.x+hover.x,site.z+hover.z)-site.y;
  const wings=["WugWingL","WugWingR"].map(name=>actor.getObjectByName(name));
  const detail=new T.Group();props.add(detail);
  const veinPaint=new T.MeshStandardMaterial({color:0x82bba8,roughness:.55});
  const membranes=wings.map((wing,i)=>{
    const side=i?1:-1,pivot=new T.Group();detail.add(pivot);pivot.position.copy(wing.position);
    // Trace the exposed surface of the two unfolded lobes. Both use the
    // orientation of the original ellipsoids in the Blender wing.
    const rotation=wing.children[0].quaternion;
    for(let j=0;j<2;j++){
      const center=V(side*(.17+j*.09),.14+j*.09,-.12-j*.10);
      for(const [x0,y0,x1,y1,radius] of [[0,-.84,.08,.83,.005],[.03,-.25,-.57,.38,.0035],[.05,.07,.51,.58,.0035]]){
        const points=[];
        for(let k=0;k<=8;k++){
          const u=k/8,x=T.MathUtils.lerp(x0,x1,u),y=T.MathUtils.lerp(y0,y1,u);
          points.push(V(side*x*.12,y*.34,.065*Math.sqrt(1-x*x-y*y)+.003).applyQuaternion(rotation).add(center));
        }
        pivot.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,radius,5,false),veinPaint));
      }
    }
    return pivot;
  });
  const feet=[-1,1].map(side=>actor.getObjectByName("WugLeg"+side));
  return t=>{
    actor.position.copy(hover);actor.rotation.set(0,.13,0);
    for(const foot of feet)foot.rotation.x=.52;
    detail.position.copy(actor.position);detail.quaternion.copy(actor.quaternion);
    // At 24 fps each of the 33 wingbeats spans more than four distinct frames.
    const beat=t*Math.PI*2*5.5+.35;
    wings.forEach((wing,i)=>{
      const side=i?1:-1;
      wing.scale.set(1.72,1.70,1.35);
      wing.rotation.set(.14*Math.cos(beat),side*(.21+.28*Math.cos(beat)),side*(-.29+.96*Math.sin(beat)));
      membranes[i].quaternion.copy(wing.quaternion);membranes[i].scale.copy(wing.scale);
    });
  };
}

function makePinewoodFur({actor,props,fleece}){
  const T=THREE,ramp=T.MathUtils.smoothstep;
  const keys=["RuffLift","FlankLift","BackLift"].map(name=>fleece.morphTargetDictionary[name]);
  const wings=[-1,1].map(side=>({
    pivot:actor.getObjectByName(side<0?"WugWingL":"WugWingR"),
    fold:new T.Quaternion().setFromUnitVectors(new T.Vector3(side*.58,.55,-.55).normalize(),new T.Vector3(-side*.14,-.82,-.54).normalize())
  }));
  const rim=new T.DirectionalLight(0xffe5b6,.92);
  rim.position.set(2.1,2.3,-1.8);props.add(rim,rim.target);
  return t=>{
    // Keep the body, paws and wings still while the outer coat opens in a wave.
    actor.position.set(0,.012,0);actor.rotation.y=-.94;
    for(const {pivot,fold} of wings)pivot.quaternion.copy(fold);
    keys.forEach((key,i)=>{
      const local=t-i*.32;
      const swell=(on,peak,release,end)=>ramp(local,on,peak)*(1-ramp(local,release,end));
      fleece.morphTargetInfluences[key]=swell(.78,1.46,1.79,2.67)+.93*swell(3.12,3.76,4.04,4.94);
    });
  };
}
