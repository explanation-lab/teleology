function makeWorkshop(valley){
  const T=THREE,{v,group,mesh,oval,box,beam,setBeam,tube,casting,wood,ramp,pulse}=Model;
  const site=v(4.4,valley.elevation(4.4,17.4),17.4),root=group(valley.scene,site.x,site.y,site.z);
  const height=1.31,bench=group(root,0,height,0),timber=wood(0xc89461),legwood=wood(0x986441);
  for(let i=0;i<6;i++)box(bench,i%2?timber:wood(0xd5a371),0,-.073,-.70+i*.28,5.18,.145,.268);
  for(const x of [-2.25,2.25])for(const z of [-.57,.57]){
    box(bench,legwood,x,-.72,z,.18,1.32,.18);
    oval(bench,0x6b5641,x,.004,z,.032,.011,.032);
  }
  for(const z of [-.59,.59]){
    box(bench,legwood,0,-.22,z,4.69,.20,.12);box(bench,legwood,0,-.96,z,4.6,.12,.10);
  }
  for(const x of [-2.25,2.25])box(bench,legwood,x,-.91,0,.13,.12,1.27);
  const device=group(bench,-.38,0,0);
  function finish(color,metalness,roughness,clearcoat){
    return new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat,clearcoatRoughness:.16,envMapIntensity:1.22});
  }
  const green=finish(0x167b77,.23,.27,.78),cream=finish(0xffe6ac,.12,.31,.46);
  const brass=finish(0xc68b41,.70,.26,.34),dark=finish(0x283e46,.38,.34,.30);
  const panel=finish(0x168984,.26,.25,.88);
  casting(device,dark,0,.19,0,1.67,.20,.87,.08);
  const feet=group(device);
  for(const x of [-.60,.60])for(const z of [-.31,.31]){
    casting(feet,0x765b43,x,.083,z,.28,.15,.22,.04);
    casting(feet,brass,x,.123,z,.27,.045,.235,.014);
  }
  const chassis=group(device),band=group(chassis);
  const bandPaint=finish(0x194747,.20,.33,.50);
  casting(band,bandPaint,0,.335,0,1.73,.235,.94,.085);
  for(const y of [.235,.432])casting(band,brass,0,y,0,1.73,.03,.945,.014);
  const contour=new T.Shape();
  contour.moveTo(-.59,-.395);contour.lineTo(.59,-.395);contour.quadraticCurveTo(.735,-.395,.735,-.25);
  contour.lineTo(.735,.25);contour.quadraticCurveTo(.735,.395,.59,.395);
  contour.lineTo(-.59,.395);contour.quadraticCurveTo(-.735,.395,-.735,.25);
  contour.lineTo(-.735,-.25);contour.quadraticCurveTo(-.735,-.395,-.59,-.395);
  const enamel=new T.ExtrudeGeometry(contour,{depth:.60,steps:20,bevelEnabled:true,bevelSegments:5,
    bevelThickness:.05,bevelSize:.018,curveSegments:8});
  enamel.translate(0,0,-.30);enamel.rotateX(-Math.PI/2);
  // A rolled shoulder and a gently swelling waist catch the sky at every angle.
  const shellPos=enamel.attributes.position;
  for(let i=0;i<shellPos.count;i++){
    const y=shellPos.getY(i),round=Math.max(0,1-(y/.36)**2);
    shellPos.setX(i,shellPos.getX(i)*(1+.047*round));
    shellPos.setZ(i,shellPos.getZ(i)*(1+.12*round));
  }
  enamel.computeVertexNormals();
  const shell=mesh(chassis,enamel,panel,0,.67,0);
  const faceplates=[];
  for(const side of [-1,1]){
    const plate=group(chassis,0,.67,side*.437);plate.rotation.y=side<0?Math.PI:0;
    faceplates.push(plate);
    casting(plate,brass,0,0,0,.97,.385,.063,.11);
    casting(plate,cream,0,0,.025,.89,.326,.055,.093);
    for(let i=-2;i<=2;i++)casting(plate,dark,i*.125,.002,.056,.044,.11+.046*(2-Math.abs(i)),.033,.017);
    for(const x of [-.593,.593])for(const y of [-.15,.15]){
      oval(plate,brass,x,y,-.005,.032,.032,.013);
      const slot=box(plate,0x514137,x,y,.009,.032,.006,.004);slot.rotation.z=.57;
    }
  }
  const lid=group(chassis,0,.965,-.28);
  casting(lid,cream,0,.047,.29,1.37,.14,.72,.065);
  casting(lid,brass,0,.113,.29,1.32,.041,.685,.019);
  casting(lid,green,0,.145,.29,1.25,.079,.64,.034);
  oval(lid,panel,0,.17,.29,.58,.065,.28);
  for(const x of [-.42,.42])beam(chassis,brass,v(x-.095,.99,-.30),v(x+.095,.99,-.30),.05);
  casting(lid,brass,-.27,.347,.236,.11,.33,.09,.040);
  beam(lid,dark,v(-.27,.503,.22),v(-.27,.503,.38),.056);
  const ring=group(lid,-.27,.505,.33);
  mesh(ring,new T.TorusGeometry(.21,.047,18,64),brass);
  for(let i=0;i<3;i++){const a=i*2*Math.PI/3;beam(ring,brass,v(),v(.185*Math.cos(a),.185*Math.sin(a),0),.019);}
  oval(ring,cream,0,0,.02,.063,.063,.038);
  oval(ring,0xb7563e,.183,0,.035,.042,.042,.045);
  const end=group(chassis,.67,.64,0);
  for(let i=0;i<3;i++)casting(end,i%2?cream:brass,i*.067,.0,0,.105,.45-i*.055,.67-i*.042,.055);
  casting(end,dark,.186,-.10,.018,.086,.13,.40,.035);
  const tray=group(device,-.78,.59,.01);
  casting(tray,brass,-.36,-.019,0,.81,.084,.62,.05);
  for(const z of [-.29,.29])casting(tray,cream,-.37,.039,z,.81,.13,.075,.032);
  casting(tray,brass,-.755,.045,0,.095,.14,.66,.04);
  for(const z of [-.26,.26])beam(tray,brass,v(-.73,.108,z),v(-.02,.108,z),.018);
  // Two mechanisms share the same housing. The rear bay holds the rollers and
  // the front bay has a rail-mounted shuttle. Only the selected mechanism moves.
  casting(chassis,dark,0,.715,0,1.29,.095,.72,.05);
  const rollers=group(chassis,0,.89,-.155);
  for(const z of [-.16,.16]){
    casting(rollers,brass,0,-.031,z,.82,.13,.06,.033);
    for(const x of [-.23,.23])oval(rollers,cream,x,.002,z,.068,.063,.031);
  }
  const drums=[-.23,.23].map(x=>{
    const drum=group(rollers,x,0,0);
    beam(drum,dark,v(0,0,-.143),v(0,0,.143),.119);
    for(const z of [-.121,.121])beam(drum,brass,v(0,0,z-.016),v(0,0,z+.016),.128);
    const helix=[];
    for(let i=0;i<=56;i++){
      const t=i/56,a=t*4*Math.PI;
      helix.push(v(.121*Math.cos(a),.121*Math.sin(a),-.115+.23*t));
    }
    tube(drum,cream,helix,.014,56);
    return drum;
  });
  const guides=group(chassis,0,.82,.20);
  for(const z of [-.069,.069])beam(guides,brass,v(-.59,0,z),v(.59,0,z),.021);
  for(const x of [-.58,.58]){
    casting(guides,dark,x,-.008,0,.085,.11,.229,.018);
    for(const z of [-.069,.069])oval(guides,cream,x,.013,z,.030,.034,.031);
  }
  const shuttle=group(guides),coral=finish(0xcc5c41,.20,.28,.52);
  for(const z of [-.069,.069])beam(shuttle,cream,v(-.094,0,z),v(.094,0,z),.035);
  casting(shuttle,coral,0,.054,0,.23,.09,.204,.028);
  casting(shuttle,brass,0,.100,0,.11,.023,.13,.014);
  for(const x of [-.075,.075])oval(shuttle,cream,x,.103,0,.016,.011,.018);
  // The inner sliding cover exposes one bay at a time.
  const slideCover=group(chassis,0,1.044,0);
  casting(slideCover,dark,0,0,0,1.25,.045,.36,.028);
  casting(slideCover,green,0,.025,0,1.18,.035,.32,.026);
  for(const z of [-.095,0,.095])casting(slideCover,brass,0,.046,z,.48,.012,.014,.004);
  const reedColors=[0xd8a94b,0xc7943e,0xe8bd67];
  const reeds=group(bench,-.38,0,0);
  for(let i=0;i<8;i++){
    const z=-.205+i*.058,y=.68+.011*(i%3),x=-1.63-.06*(i%4);
    const stalk=beam(reeds,reedColors[i%3],v(x,y,z),v(-.65,y+.007,z+.025*Math.sin(i)),.021);
    stalk.userData.startX=stalk.position.x;
  }
  const bundle=group(bench,1.45,.16,-.065);
  for(let i=0;i<8;i++){
    const a=i*2.4,r=.04+.079*Math.sqrt(i/7),x=r*Math.cos(a),y=r*Math.sin(a);
    beam(bundle,i%2?0x986741:0xae7b4f,v(x,y,-.40-i*.014),v(x+.013,y,.40-i*.011),.040);
  }
  // Use the village visitor's original apron, face palette and proportions.
  const person=group(bench,1.62,-height,-.86);person.scale.setScalar(1.55);person.rotation.y=-.30;
  const skin=0xad7254,hair=0x493239,coat=0x367777,apron=0xe5b883;
  for(const s of [-1,1]){
    oval(person,0x41546a,s*.133,.34,0,.105,.32,.113);oval(person,0x73533e,s*.133,.085,.065,.119,.085,.174);
  }
  oval(person,coat,0,.91,0,.269,.43,.169);
  oval(person,apron,0,.79,.093,.235,.34,.109);oval(person,apron,0,1.04,.105,.141,.177,.101);
  for(const s of [-1,1])tube(person,apron,[v(s*.113,1.04,.18),v(s*.135,1.20,.13),v(s*.096,1.25,.016)],.025);
  oval(person,skin,0,1.29,0,.082,.14,.077);
  const face=group(person,0,1.53,0);
  oval(face,skin,0,0,.01,.234,.279,.208);oval(face,hair,0,.147,-.048,.242,.162,.209);
  oval(face,hair,-.055,.236,-.133,.146,.136,.137);
  for(const s of [-1,1]){
    oval(face,skin,s*.223,-.01,.003,.041,.058,.050);oval(face,0x382d35,s*.084,.02,.202,.026,.036,.016);
    oval(face,0xffe6c9,s*.084-.006,.03,.216,.006,.008,.005);
    tube(face,hair,[v(s*.052,.08,.197),v(s*.089,.091,.191),v(s*.128,.084,.175)],.009,9);
  }
  oval(face,skin,0,-.048,.208,.041,.049,.041);tube(face,0x805047,[v(-.049,-.107,.195),v(0,-.117,.199),v(.051,-.106,.195)],.008,10);
  const arms=[-1,1].map(s=>{
    const sleeve=beam(bench,coat,v(),v(0,1,0),.12),arm=beam(bench,skin,v(),v(0,1,0),.08);
    const hand=oval(bench,skin,0,0,0,.088,.083,.070);
    const pose=target=>{
      const shoulder=bench.worldToLocal(person.localToWorld(v(s*.225,1.14,.016)));
      const elbow=shoulder.clone().lerp(target,.53).add(v(s*.09,-.13,.075));
      setBeam(sleeve,shoulder,elbow,.122);setBeam(arm,elbow,target,.080);hand.position.copy(target);
    };
    pose.visible=value=>{sleeve.visible=arm.visible=hand.visible=value;};return pose;
  });
  // Pull foreground figures out of the sightline during free inspection.
  function clearView(eye){
    const center=device.localToWorld(v(0,.65,0)),viewer=eye.clone().sub(center),d=viewer.length();
    viewer.normalize();const relative=person.localToWorld(v(0,1.2,0)).sub(center),along=relative.dot(viewer);
    const clear=along<=0||along>=d||relative.addScaledVector(viewer,-along).length()>.99;
    person.visible=clear;for(const rig of arms)rig.visible(clear);
  }
  // Each strand travels from loose reed to braid to the binding on the bundle.
  const paths=Array.from({length:3},(_,i)=>{
    const pos=new Float32Array(65*7*3),g=new T.BufferGeometry(),idx=[];
    for(let j=0;j<64;j++)for(let k=0;k<7;k++){
      const a=j*7+k,b=j*7+(k+1)%7;idx.push(a,b,a+7,b,b+7,a+7);
    }
    g.setAttribute("position",new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setIndex(idx);
    const m=mesh(bench,g,reedColors[i]);m.frustumCulled=false;return m;
  });
  let bound=false;
  function cordPoint(q,wrap,ply){
    const twist=q*Math.PI*22+ply*2*Math.PI/3,a=q*Math.PI*3.8-.55;
    const free=v(.48+q*1.28,.53-.46*Math.sin(q*Math.PI/2)+.016*Math.sin(twist),.02+.020*Math.cos(twist));
    const wrapped=v(1.45+(.155+.014*Math.cos(twist))*Math.cos(a),.18+(.145+.014*Math.cos(twist))*Math.sin(a),-.135+.17*q+.010*Math.sin(twist));
    const point=free.lerp(wrapped,wrap);point.y+=.27*Math.sin(Math.PI*wrap)*q;return point;
  }
  function drawCord(length,wrap){
    paths.forEach((m,i)=>{
      m.visible=length>.005;if(!m.visible)return;
      const g=m.geometry,p=g.attributes.position;
      for(let j=0;j<=64;j++){
        const q=j/64,center=cordPoint(q,wrap,i),dir=cordPoint(q+.001,wrap,i).sub(center).normalize();
        const normal=v(0,0,1).cross(dir).normalize(),side=dir.clone().cross(normal);
        for(let k=0;k<7;k++){
          const a=k*2*Math.PI/7,offset=normal.clone().multiplyScalar(.019*Math.cos(a)).addScaledVector(side,.019*Math.sin(a));
          p.setXYZ(j*7+k,center.x+offset.x,center.y+offset.y,center.z+offset.z);
        }
      }
      p.needsUpdate=true;g.computeVertexNormals();g.setDrawRange(0,Math.round(64*length)*42);
    });
  }
  let lastCord="";
  function tick(id,u,time,azimuth=.26){
    const making=id==="purpose",inspect=(id==="rollers"||id==="shuttle")?pulse(u,0,.19,.80,1):0;
    ring.rotation.z=id==="behavior"?Math.PI*8*ramp(u,.05,.88):0;
    // Lift the cover clear of the opening on the far side of the current view.
    // The rollers stay visible from either end as well as the front and rear.
    lid.quaternion.setFromAxisAngle(v(Math.cos(azimuth),0,-Math.sin(azimuth)),-1.30*inspect);
    lid.position.set(-.69*Math.sin(azimuth)*inspect,.965+.54*inspect,-.28-.65*Math.cos(azimuth)*inspect);
    shell.scale.y=1-.52*inspect;shell.position.y=.67-.15*inspect;
    faceplates.forEach(plate=>plate.position.y=.67-.18*inspect);
    slideCover.visible=inspect>.002;
    slideCover.position.z=(id==="rollers"?.207:-.166)*inspect;
    const spin=id==="rollers"?ramp(u,.12,.83):making?ramp(u,.03,.57):0;
    drums.forEach((drum,i)=>drum.rotation.z=spin*Math.PI*(i?6:-6));
    const slide=id==="shuttle"?ramp(u,.14,.84):0;
    shuttle.position.x=-.42*Math.cos(slide*Math.PI*4);
    const feed=making?ramp(u,.04,.48):0;
    reeds.children.forEach((r,i)=>{r.position.x=r.userData.startX+feed*.98;r.visible=feed<.93-i*.004;});
    const wrap=making?ramp(u,.53,.84):Number(bound),length=making?ramp(u,.16,.52):Number(bound);
    const cordKey=length.toFixed(3)+"/"+wrap.toFixed(3);
    if(lastCord!==cordKey){drawCord(length,wrap);lastCord=cordKey;}
    const reach=making?pulse(u,.35,.55,.82,.97):0;
    const tip=cordPoint(1,wrap,0);tip.y+=.065;const brace=v(1.45,.22,.21);
    arms[0](v(1.14,.22,-.45).lerp(tip,reach));arms[1](v(1.95,.18,-.40).lerp(brace,reach));
    face.rotation.y=-.23*reach;face.rotation.x=.045+.23*reach+.016*Math.sin(time*1.7);
  }
  return {site,root,object:device,tick,clearView,setPurposeComplete(value){
      bound=value;person.visible=true;for(const rig of arms)rig.visible(true);
    },
    framing(id,u){
      const inside=id==="rollers"||id==="shuttle";
      const close=inside?pulse(u,0,.19,.80,1):0,ringView=id==="behavior"?pulse(u,0,.19,.8,1):0;
      const wide=id==="purpose"?pulse(u,0,.20,.87,1):0;
      const targetZ=id==="rollers"?-.15:.20;
      return {look:v(-.63+.78*wide+.25*close,height+.47+.40*close+.91*ringView,.06+(targetZ-.06)*close),
        height:2.58+.26*wide-1.02*close-.74*ringView,width:4.04+1.45*wide-1.94*close-1.36*ringView,
        foreground:.12*close,angle:.26,lift:.33+.075*wide+2.30*close};
    }};
}
