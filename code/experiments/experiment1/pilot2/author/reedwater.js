// A tapered, translucent highlight follows a wave crest or a current of air.
function reedwaterRibbon(parent,bands,position){
  const T=THREE,segments=44,positions=[],colors=[],indices=[];
  for(let i=0;i<=segments;i++){
    const u=i/segments,taper=Math.sin(Math.PI*u)**.55;
    for(const [j,[offset,tint,alpha]] of bands.entries()){
      positions.push(...position(u,offset,taper));
      const c=new T.Color(tint);colors.push(c.r,c.g,c.b,alpha*taper);
      if(i&&j){const n=i*bands.length+j;indices.push(n-bands.length-1,n-1,n,n-bands.length-1,n,n-bands.length);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,4));geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});
  const mesh=new T.Mesh(geometry,material);parent.add(mesh);return mesh;
}

// Each paddle stroke leaves two spreading crests at its contact point on the lake.
function makeReedwaterSwim({props,actor}){
  const T=THREE,turn=Math.PI*2/4.45,beat=.70,lifetime=1.92;
  function pose(t){
    const a=t*turn-.40;
    return {x:1.31*Math.sin(a),z:-1.40+1.14*Math.cos(a),yaw:Math.atan2(1.31*Math.cos(a),-1.14*Math.sin(a))};
  }
  const bands=[[-1,0x137c89,0],[-.48,0x287d89,.62],[-.12,0x7ad7dd,.88],[.14,0xe0ffff,.96],[.45,0xa4e7e9,.72],[1,0x75cbd1,0]];
  const waves=[];
  for(let stroke=0;stroke*beat<6;stroke++)for(const side of [-1,1]){
    const born=stroke*beat+.10,origin=pose(born),a=origin.yaw;
    const contactX=origin.x+side*.56*Math.cos(a)+.11*Math.sin(a);
    const contactZ=origin.z-side*.56*Math.sin(a)+.11*Math.cos(a);
    for(const [delay,weight] of [[0,1],[.19,.67]]){
      const wave=reedwaterRibbon(props,bands,(u,offset,taper)=>{
        const angle=-.99+2.43*u,r=1+offset*.097*taper+.015*Math.sin(6*u+stroke);
        return [side*r*Math.cos(angle),0,-r*Math.sin(angle)];
      });
      wave.position.set(contactX,.004,contactZ);wave.rotation.y=a;
      waves.push({wave,born:born+delay,weight});
    }
  }
  return t=>{
    const p=pose(t);actor.position.set(p.x,-.49+.022*Math.cos(t*Math.PI*2/beat),p.z);actor.rotation.y=p.yaw;
    for(const {wave,born,weight} of waves){
      const age=(t-born)/lifetime;wave.visible=age>0&&age<1;
      if(!wave.visible)continue;
      const radius=.13+1.29*age;
      wave.scale.set(radius,1,radius*1.12);
      wave.material.opacity=weight*T.MathUtils.smoothstep(age,0,.10)*(1-T.MathUtils.smoothstep(age,.39,1));
    }
  };
}

function makeReedwaterObservation(id,{props,actor,obj,group}){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
  const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b),lerp=T.MathUtils.lerp;
  const head=actor.getObjectByName("DaxHead");
  const localPoint=(node,point)=>props.worldToLocal(node.localToWorld(point.clone()));

  if(id==="E2"){
    // Soft, uneven smoke silhouettes overlap to veil the reeds and far shore above the waterline.
    const smoke=document.createElement("canvas");smoke.width=smoke.height=128;
    const context=smoke.getContext("2d"),pixels=context.createImageData(128,128);
    function grain(x,y){
      const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
      const i=Math.floor(x),j=Math.floor(y),u=ramp(x-i,0,1),v=ramp(y-j,0,1);
      return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v);
    }
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const u=(x-63.5)/64,v=(y-63.5)/64,edge=Math.hypot(u,v);
      const noise=.55*grain(x/27,y/27)+.30*grain(17+x/12,9+y/12)+.15*grain(x/5,29+y/5);
      const density=1-ramp(edge+.64*(.49-noise),.19,.98);
      const shade=77+noise*79-v*16,idx=4*(128*y+x);
      pixels.data.set([shade+11,shade+4,shade-5,Math.round(245*density*(.60+.40*noise))],idx);
    }
    context.putImageData(pixels,0,0);
    const texture=new T.CanvasTexture(smoke);texture.colorSpace=T.SRGBColorSpace;
    const puffs=Array.from({length:42},(_,i)=>{
      const u=(i%14)/13,layer=Math.floor(i/14);
      const material=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,rotation:.46*Math.sin(i*3.4)});
      const sprite=new T.Sprite(material);props.add(sprite);
      return {sprite,u,x:-.18+3.51*u+.14*Math.sin(i*1.8),y:1.08+.34*layer+.13*Math.sin(i*1.7)+.16*u,z:-1.15-.58*layer+.34*Math.cos(i*2.1),
        width:1.32+.24*Math.cos(i*1.4),height:.92+.17*Math.sin(i*2.2)};
    });
    const wisps=Array.from({length:8},(_,i)=>{
      const material=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,rotation:.42+.1*Math.sin(i)});
      const sprite=new T.Sprite(material);props.add(sprite);return sprite;
    });
    const particles=Array.from({length:42},(_,i)=>{
      const dust=obj(props,"ball",i%3?0x66584b:0x9a8061,0,0,0,1,1,1);
      dust.castShadow=dust.receiveShadow=false;
      return {dust,u:(i%14)/13,x:.10+(i%14)*.22,y:1.25+.54*((i*7%17)/17),z:-.91+.68*((i*13%19)/19)};
    });
    // Two transparent gusts travel out from the muzzle, with the far shore visible through them.
    const gusts=[];
    const airBands=[[-1,0xa0dfe7,0],[-.48,0x99dedf,.32],[-.05,0xbaf6fa,.76],[.20,0xf2ffff,.98],[.40,0xc8f5f4,.72],[1,0xb2ebeb,0]];
    for(const start of [1.68,4.17])for(const [i,spread] of [-.22,.025,.27].entries()){
      const streak=reedwaterRibbon(props,airBands,(u,offset,taper)=>{
        const bend=.115*Math.sin(u*Math.PI*2-.53+i*.35)*u;
        return [u*(1.94+.16*i),u*(.78+spread)+bend+offset*(.033+.039*u)*taper,
          u*(.19+.035*i)+.055*Math.sin(u*Math.PI)];
      });
      streak.renderOrder=2;gusts.push({streak,start:start+.067*i,spread});
    }
    const mouth=obj(props,"ball",0x693d32,0,0,0,1,1,1);
    mouth.castShadow=mouth.receiveShadow=false;
    function inhale(t,u,jitter=0){
      const far=u>=.53,part=far?(u-.53)/.47:u/.53,start=far?2.95:.36;
      return ramp(t,start+.43*part+jitter,start+.91+.33*part+jitter);
    }
    return t=>{
      const lift=start=>ramp(t,start,start+.48)*(1-ramp(t,start+1.17,start+1.58));
      const breathe=lift(.21)+lift(2.77);
      const exhale=start=>ramp(t,start,start+.23)*(1-ramp(t,start+.72,start+1.16));
      const blow=exhale(1.68)+exhale(4.17);
      actor.position.set(-.81+.11*breathe-.035*blow,-.182+.023*breathe,.17);
      actor.rotation.y=.82+.14*blow;head.rotation.x=-.38*breathe-.14*blow;
      const nose=localPoint(head,V(0,.025,.546));
      mouth.visible=blow>0;mouth.position.copy(nose);
      mouth.rotation.set(head.rotation.x,actor.rotation.y,0,"YXZ");
      mouth.scale.set(.050*blow,.033*blow,.014*blow);
      for(const {streak,start,spread} of gusts){
        const age=t-start,reach=ramp(age,0,.72),drift=ramp(age,.54,1.12);
        streak.visible=age>0&&age<1.18;
        if(!streak.visible)continue;
        streak.position.copy(nose);streak.position.x+=1.18*drift;
        streak.position.y+=.011+(.43+spread*.70)*drift;streak.position.z+=.016+.12*drift;
        streak.scale.set(Math.max(.001,reach-.46*drift),Math.max(.001,reach),reach);
        streak.material.opacity=ramp(age,0,.14)*(1-ramp(age,.73,1.18));
      }
      for(const [i,p] of puffs.entries()){
        const f=inhale(t,p.u);
        p.sprite.visible=f<1;
        p.sprite.position.set(lerp(p.x+.046*Math.sin(t*1.33+i),nose.x,f),
          lerp(p.y+.047*Math.sin(t*1.47+i*2),nose.y,f)+.08*Math.sin(f*Math.PI),lerp(p.z,nose.z,f));
        p.sprite.scale.set(p.width*(1-.92*f),p.height*(1-.94*f),1);
        p.sprite.material.opacity=.78*(1-ramp(f,.74,1));
      }
      // Short strands move consistently from the haze to the raised muzzle.
      wisps.forEach((sprite,i)=>{
        const f=inhale(t,i/7,.065),distance=1-f;
        sprite.visible=f>0&&f<1;
        sprite.position.set(nose.x+1.34*distance,nose.y+(.58+.13*Math.sin(i))*distance+.10*Math.sin(Math.PI*f),
          nose.z-.72*distance);
        sprite.scale.set(.19+.48*distance,.080+.12*distance,1);
        sprite.material.opacity=.78*Math.sin(Math.PI*f);
      });
      for(const [i,p] of particles.entries()){
        const f=inhale(t,p.u,.04*(i%3));
        p.dust.visible=f<.996;
        const curl=.092*Math.sin(Math.PI*f*2+i)*(1-f);
        p.dust.position.set(lerp(p.x+.048*Math.cos(t+i),nose.x,f),lerp(p.y,nose.y,f)+curl,lerp(p.z,nose.z,f));
        const r=(.010+.0038*(i%4))*(1-.68*f);
        p.dust.scale.set(r*(1+.95*f),r*.65,r*.75);p.dust.rotation.z=.23*Math.sin(i);
      }
    };
  }

  // A Dax rests on a sandstone shelf. The near lip of its shell projects beyond the stone.
  const rock=ValleyFinish.surface("stone").clone();rock.color.set(0xbca174);rock.roughness=.87;
  const boulder=new T.SphereGeometry(1,36,16),points=boulder.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i),a=Math.atan2(z,x);
    const edge=1+.048*Math.sin(3*a+.45)+.033*Math.cos(5*a-.38)+.026*Math.sin(7*a);
    points.setXYZ(i,x*edge,Math.sign(y)*(1-Math.pow(1-Math.abs(y),2.8))+.028*x,z*edge);
  }
  boulder.computeVertexNormals();
  for(const [x,y,z,rx,ry,rz,turn] of [
    [-.97,.10,.03,1.18,.22,.83,-.11],[-.83,.37,-.12,1.07,.28,.75,.15],[-.76,.55,-.07,.98,.17,.76,-.21],
    [-1.54,.10,.49,.42,.19,.37,.12],[-1.34,.060,.77,.27,.095,.22,.31]
  ]){
    const stone=new T.Mesh(boulder,rock);stone.position.set(x,y,z);stone.scale.set(rx,ry,rz);stone.rotation.y=turn;
    stone.castShadow=stone.receiveShadow=true;props.add(stone);
  }

  const source=V(.743,.666,-.318),hindFin=actor.getObjectByName("DaxFin1R");
  const skin=obj(props,"ball",0xd19952,0,0,0,.080,.034,.067);
  const pore=obj(props,"ball",0x85562e,0,0,0,.038,.018,.035);
  // The flask is stationary. Drops form against the shell, detach, then fall into its open neck.
  actor.position.set(-.48,.51,.025);actor.rotation.set(0,-.86,-.055);
  const outlet=localPoint(actor,source),flask=group(props,outlet.x,.060,outlet.z);
  flask.scale.setScalar(1.13);
  function lathe(parent,profile,material){
    const m=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64),material);parent.add(m);return m;
  }
  const glass=new T.MeshPhysicalMaterial({color:0xc9eaf1,transparent:true,opacity:.41,roughness:.16,metalness:.08,depthWrite:false});
  const vessel=lathe(flask,[[.001,.016],[.155,.016],[.207,.038],[.219,.082],[.219,.355],[.209,.382],
    [.136,.441],[.116,.465],[.116,.536],[.132,.546],[.132,.568],[.104,.568],[.099,.539]],glass);
  vessel.renderOrder=4;
  const glassEdge=new T.MeshStandardMaterial({color:0xceedeb,roughness:.18,metalness:.20});
  function glassRing(radius,thickness,y){
    const ring=new T.Mesh(new T.TorusGeometry(radius,thickness,10,56),glassEdge);ring.rotation.x=Math.PI/2;
    ring.position.y=y;flask.add(ring);
  }
  glassRing(.118,.013,.559);glassRing(.115,.009,.529);glassRing(.200,.010,.052);
  // The shoulder and side highlights keep the transparent bottle legible against the blue lake.
  const glint=new T.MeshStandardMaterial({color:0xe1f6ee,roughness:.24});
  for(const [angle,thickness] of [[-1.41,.008],[.80,.006]]){
    const line=[[.206,.091],[.219,.14],[.219,.33],[.206,.38],[.139,.43],[.115,.463],[.115,.509]]
      .map(([r,y])=>V(r*Math.sin(angle),y,r*Math.cos(angle)));
    flask.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),20,thickness,8,false),glint));
  }
  const liquid=new T.MeshStandardMaterial({color:0x9548bc,roughness:.22,metalness:.035});
  const fill=lathe(flask,[[.001,0],[.187,0],[.202,.065],[.204,.96],[.201,1],[.001,.99]],liquid);
  fill.position.y=.043;
  const label=group(flask);label.rotation.y=-.30;
  const paper=new T.Mesh(new T.CylinderGeometry(.222,.222,.168,32,1,true,-.74,1.48),new T.MeshStandardMaterial({color:0xfff4d5,roughness:.73}));
  paper.position.y=.190;label.add(paper);
  obj(label,"box",0x147b70,0,.190,.224,.123,.038,.012);obj(label,"box",0x147b70,0,.190,.225,.038,.117,.012);
  const droplet=[[0,-1.68],[.40,-1.59],[.65,-1.35],[.68,-1.12],[.58,-.87],[.36,-.55],[.17,-.25],[.034,-.04],[0,0]];
  const drops=Array.from({length:5},(_,i)=>({start:.39+.89*i,drop:lathe(props,droplet,liquid)}));
  return t=>{
    const settle=ramp(t,.06,.78);
    actor.position.set(lerp(-.59,-.48,settle),.51,.025);actor.rotation.set(0,lerp(-.65,-.86,settle),-.055);
    hindFin.position.x=hindFin.userData.restPosition.x-.36;hindFin.position.z=hindFin.userData.restPosition.z+.45;
    head.rotation.x=.10*ramp(t,.35,1.01)-.10*ramp(t,4.92,5.67);
    const from=localPoint(actor,source);skin.position.copy(from);skin.position.y+=.034;pore.position.copy(from);
    let contents=0;
    for(const [i,{start,drop}] of drops.entries()){
      const release=start+.84,impact=release+.41;
      const grow=ramp(t,start,release),fall=T.MathUtils.clamp((t-release)/.41,0,1);
      drop.visible=t>start&&t<impact;
      const scale=.124*Math.cbrt(grow);
      drop.scale.set(scale,scale*(1+.15*Math.sin(Math.PI*fall)),scale);
      const surface=flask.position.y+flask.scale.y*(fill.position.y+i*.055);
      drop.position.set(from.x,lerp(from.y,surface+.08,fall*fall),from.z);
      contents+=ramp(t,impact-.05,impact+.09);
    }
    fill.visible=contents>0;fill.scale.y=Math.max(.001,contents*.055);
  };
}
