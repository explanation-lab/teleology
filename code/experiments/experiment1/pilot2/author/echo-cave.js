// The four observations share one spring and dry stone bank inside Echo Cave.
function createEchoCave(renderer,actor,environment){
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z),tau=Math.PI*2;
  const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b),lerp=T.MathUtils.lerp;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.04,55);
  scene.background=new T.Color(0x142738);scene.fog=new T.FogExp2(0x293e53,.064);scene.environment=environment;
  const shapes={ball:new T.SphereGeometry(1,28,20),rock:new T.IcosahedronGeometry(1,1),
    box:new T.BoxGeometry(1,1,1),rod:new T.CylinderGeometry(1,1,1,20)};
  const paints=new Map();
  function paint(color,roughness=.52,metalness=0){
    const k=color+"/"+roughness+"/"+metalness;
    if(!paints.has(k))paints.set(k,new T.MeshStandardMaterial({color,roughness,metalness}));
    return paints.get(k);
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function mesh(parent,geo,material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);
    o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function oval(parent,color,x,y,z,sx,sy,sz){return mesh(parent,shapes.ball,paint(color),x,y,z,sx,sy,sz);}
  function box(parent,color,x,y,z,sx,sy,sz){return mesh(parent,shapes.box,paint(color),x,y,z,sx,sy,sz);}
  function tube(parent,points,radius,material,closed=false){
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),36,radius,8,closed),material);
  }
  function join(o,a,b,r){
    const d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);
    o.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());
    o.scale.set(r,d.length()*.5+r*.54,r);
  }
  const hemi=new T.HemisphereLight(0xcbdff8,0x82799a,.90);scene.add(hemi);
  const key=new T.DirectionalLight(0xffe6d6,2.00);key.position.set(-3,5.1,4.2);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.3,bottom:-3.0,near:.1,far:15});
  key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00035;key.shadow.normalBias=.012;scene.add(key,key.target);
  const rim=new T.DirectionalLight(0x9bd5fa,1.27);rim.position.set(2.5,3.1,-3.4);scene.add(rim);
  const bounce=new T.PointLight(0x91ccea,6.5,11);bounce.position.set(-1.6,1.9,-4.0);scene.add(bounce);

  const wall=ValleyFinish.surface("stone",.64,.64).clone();wall.side=T.DoubleSide;wall.vertexColors=true;wall.normalScale.set(.17,.17);wall.roughness=.89;
  // Offset semicircular cross sections make a continuous vaulted passage behind the bank.
  const positions=[],colors=[],uv=[],indices=[];
  const slices=37,segments=30;
  for(let j=0;j<=slices;j++){
    const z=7-j*.53,deep=ramp(-z,1,11),width=4.22-2.60*deep+.21*Math.cos(z*1.17),
      roof=3.64-1.69*deep+.18*Math.sin(z*.87),cx=deep*(1.65+.48*Math.sin(z*.52));
    for(let i=0;i<=segments;i++){
      const a=Math.PI*i/segments,wave=.055*Math.cos(8*a+z*.79)+.026*Math.sin(15*a-z*1.8);
      const x=cx+Math.cos(a)*width*(1+wave),y=-.16+Math.sin(a)*roof*(1+wave);
      positions.push(x,y,z);uv.push(a*width,z);
      const tone=new T.Color(0x41556a).lerp(new T.Color(0x698293),.37+.23*Math.cos(z*2.3+a*1.7)+.14*Math.cos(a*9));
      colors.push(tone.r,tone.g,tone.b);
      const k=j*(segments+1)+i;
      if(j&&i)indices.push(k,k-1,k-segments-2,k,k-segments-2,k-segments-1);
    }
  }
  const vault=new T.BufferGeometry();
  vault.setAttribute("position",new T.Float32BufferAttribute(positions,3));vault.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  vault.setAttribute("uv",new T.Float32BufferAttribute(uv,2));vault.setIndex(indices);vault.computeVertexNormals();
  const arch=mesh(scene,vault,wall);arch.castShadow=false;

  const rockPaint=[0x465a69,0x526572,0x607783,0x3e5562].map(c=>{
    const m=ValleyFinish.surface("stone").clone();m.color.set(c);m.normalScale.set(.24,.24);return m;
  });
  function stone(x,y,z,sx,sy,sz,which,angle){
    const o=mesh(scene,shapes.rock,rockPaint[which],x,y,z,sx,sy,sz);o.rotation.y=angle;return o;
  }
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const z=2.5-i*.71,dist=3.85-.89*ramp(-z,1,6);
    const x=side*(dist+.18*Math.cos(i*1.9)),size=.69+.19*Math.cos(i);
    stone(x,.22,z,size,.41+.11*Math.cos(i*2),.78,i%4,.62*i);
    if(i%2===0)stone(x+side*.18,.59,z-.08,size*.87,.26,.74,(i+1)%4,.62*i);
  }
  for(const [x,z,h,r] of [[-2.55,-3.65,2.08,.36],[3.0,-4.06,2.32,.46],[-1.76,-6.48,1.94,.36],[2.65,-8.1,1.85,.32]]){
    stone(x,h*.40,z,r*1.42,h*.57,r*1.16,1,.26);
    stone(x+.08,h*.87,z-.05,r*1.12,h*.37,r*.93,2,.58);
    stone(x-.06,.13,z+.07,r*1.85,.23,r*1.50,3,.19);
  }
  // Tapered calcite formations sit away from the animals and the handoff.
  for(const [x,y,z,r,h] of [[-2.06,3.31,-2.65,.15,.69],[-1.84,3.34,-2.79,.093,.44],
    [2.40,3.06,-2.38,.22,.77],[2.13,3.15,-2.56,.12,.47],[1.31,2.96,-5.80,.14,.42]]){
    const o=mesh(scene,new T.ConeGeometry(r,h,12),rockPaint[2],x,y-h*.5,z);o.rotation.z=Math.PI+.06;
  }

  // A long flooded gallery with one open bank. The far shoreline disappears around the bend.
  const shore=new T.CatmullRomCurve3([[-1.86,-1.52],[-.82,-.82],[.11,-.24],[1.66,.07],[3.26,-.15],
    [4.55,-1.65],[4.45,-5.54],[3.30,-10.7],[1.28,-12.22],[-1.55,-10.65],[-2.85,-6.9],[-2.68,-3.72]]
    .map(([x,z])=>V(x,0,z)),true);
  const outline=shore.getPoints(160).slice(0,-1).map(p=>new T.Vector2(p.x,-p.z));
  const lake=new T.Shape(outline);
  const bank=new T.Shape();bank.moveTo(-7,-8);bank.lineTo(7,-8);bank.lineTo(7,14);bank.lineTo(-7,14);bank.closePath();
  bank.holes.push(new T.Path(outline));
  const floorGeo=new T.ShapeGeometry(bank);floorGeo.rotateX(-Math.PI/2);
  const floorMat=ValleyFinish.surface("stone",.74,.74).clone();floorMat.color.set(0x82909a);floorMat.normalScale.set(.18,.18);
  mesh(scene,floorGeo,floorMat).castShadow=false;
  const lakeGeo=new T.ShapeGeometry(lake);lakeGeo.rotateX(-Math.PI/2);
  const waterMat=ValleyFinish.surface("water",.64,.64).clone(),waterTime={value:0},waterLight={value:1};
  waterMat.color.set(0x187889);waterMat.roughness=.24;waterMat.envMapIntensity=.63;
  waterMat.onBeforeCompile=shader=>{
    shader.uniforms.lakeTime=waterTime;shader.uniforms.lakeLight=waterLight;
    shader.vertexShader="varying vec2 lakePoint;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nlakePoint=position.xz;");
    shader.fragmentShader="varying vec2 lakePoint; uniform float lakeTime; uniform float lakeLight;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 p=lakePoint;
      float deep=smoothstep(0.0,6.5,-p.y);
      float sheet=sin(p.y*20.0+p.x*1.4+.8*sin(p.x*2.2+lakeTime*.71)-lakeTime*1.16);
      float crest=smoothstep(.76,1.0,sheet)*smoothstep(.0,.85,sin(p.x*4.8-p.y*2.2+lakeTime*.34));
      float reflection=exp(-pow(p.x+.53+.18*sin(3.5*p.y),2.0)*1.1);
      float shore=(1.0-smoothstep(.0,1.5,abs(p.y+.28+.25*cos(p.x*1.37))));
      outgoingLight=mix(outgoingLight,vec3(.013,.18,.235),.48);
      outgoingLight=mix(outgoingLight,vec3(.011,.064,.102),.46*deep);
      outgoingLight+=vec3(.014,.085,.078)*shore;
      outgoingLight+=vec3(.13,.25,.31)*crest*(.28+.72*reflection);
      outgoingLight*=lakeLight;
      #include <opaque_fragment>`);
  };
  const water=mesh(scene,lakeGeo,waterMat,0,-.045,0);water.castShadow=false;
  for(const [x,z,sz] of [[-1.53,-1.21,.27],[-.59,-.58,.12],[1.70,.14,.15],[2.06,.12,.22],[2.46,.12,.24],[-2.19,-3.67,.48],[3.44,-4.4,.66]]){
    stone(x,.026,z,sz*1.55,sz*.46,sz,2,x);
  }
  // A real flat-topped ledge projects from the left bank over deep water.
  const ledgeShape=new T.Shape([[-2.6,-.76],[-1.84,-.65],[-.71,-.75],[-.55,-1.22],[-.74,-1.64],[-2.05,-1.79],[-2.62,-1.45]].map(([x,z])=>new T.Vector2(x,-z)));
  const ledgeGeo=new T.ExtrudeGeometry(ledgeShape,{depth:.55,bevelEnabled:true,bevelSegments:3,bevelSize:.10,bevelThickness:.064});
  ledgeGeo.rotateX(-Math.PI/2);mesh(scene,ledgeGeo,rockPaint[2],0,-.10,0);
  stone(-2.17,.14,-.76,.81,.26,.51,1,-.23);
  const shadeCanvas=document.createElement("canvas");shadeCanvas.width=shadeCanvas.height=96;
  const ctx=shadeCanvas.getContext("2d"),gradient=ctx.createRadialGradient(48,48,4,48,48,46);
  gradient.addColorStop(0,"rgba(17,24,38,.48)");gradient.addColorStop(.55,"rgba(17,24,38,.22)");gradient.addColorStop(1,"rgba(17,24,38,0)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.50,.81),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  actor.position.set(0,0,0);scene.add(actor);
  actor.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});
  const nearArm=actor.getObjectByName("FepArm1"),farArm=actor.getObjectByName("FepArm-1");
  const observations=new Map();
  function pose(x,y,z,yaw,tilt=0,squash=1){
    actor.rotation.set(tilt,yaw,0,"YXZ");actor.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash));
    actor.position.set(x,y,z);
  }
  // The animated paw and its two limb sections follow the same shoulder as the Blender arm.
  function armRig(parent,arm=nearArm){
    const upper=oval(parent,0xe76b95,0,0,0,1,1,1),lower=oval(parent,0xe76b95,0,0,0,1,1,1),
      paw=oval(parent,0xf084a7,0,0,0,.124,.099,.116);
    return hand=>{
      arm.visible=false;
      const shoulder=arm.getWorldPosition(V(0,0,0)),elbow=shoulder.clone().lerp(hand,.48);
      elbow.x+=.035;elbow.y-=.088;elbow.z+=.064;
      join(upper,shoulder,elbow,.103);join(lower,elbow,hand,.089);paw.position.copy(hand);
    };
  }
  function dive(parent){
    const rings=Array.from({length:3},()=>{const m=paint(0xc4eff0).clone();m.transparent=true;m.depthWrite=false;
      const o=mesh(parent,new T.TorusGeometry(1,.027,8,64),m);o.castShadow=false;o.rotation.x=-Math.PI/2;return o;});
    const drops=Array.from({length:7},()=>oval(parent,0x8cdce1,0,0,0,.03,.07,.03));
    const left=armRig(parent,farArm),right=armRig(parent,nearArm);
    const diveAxis=V(.18,0,-.984).normalize(),pitch=new T.Quaternion();
    return t=>{
      const launch=2.05,flight=T.MathUtils.clamp(t-launch,0,.97);
      const approach=ramp(t,.20,1.24),crouch=ramp(t,1.22,1.87)*(1-ramp(t,1.87,launch));
      const extension=ramp(t,1.87,2.13),recover=ramp(t,3.21,3.93);
      const squash=1-.24*crouch+.065*extension*(1-recover);
      const tilt=.27*crouch+1.36*ramp(t,1.89,2.37)+.84*ramp(t,2.37,2.91)-2.20*recover;
      const x=-1.70+.59*approach+2.67*flight+.09*ramp(t,3.02,3.29);
      const z=-1.21+.17*flight,bankHeight=.52;
      pose(x,bankHeight,z,.92-.55*ramp(t,1.70,2.45)-.46*ramp(t,3.31,5.31),0,squash);
      actor.quaternion.premultiply(pitch.setFromAxisAngle(diveAxis,tilt));
      if(t>=launch){
        const center=V(x,bankHeight+.79+2.37*flight-.5*9.81*flight*flight+1.31*ramp(t,3.64,5.42),z);
        actor.position.copy(center).sub(V(0,.79*squash,0).applyQuaternion(actor.quaternion));
      }
      // Both paws swing past the ears before the body tips over. The paws break the surface first.
      for(const [side,reach] of [[-1,left],[1,right]]){
        const hand=V(side*.54,.52,.18-.25*crouch)
          .lerp(V(side*.23,1.71,.40),extension*(1-recover));
        reach(actor.localToWorld(hand));
      }
      rings.forEach((r,i)=>{
        const f=T.MathUtils.clamp((t-2.72-i*.17)/1.95,0,1);r.visible=f>0&&f<1;
        r.position.set(1.64,-.017,-1.01);r.scale.set(.15+.67*f,.13+.46*f,.34);
        r.material.opacity=.90*(1-f);
      });
      drops.forEach((o,i)=>{
        const f=T.MathUtils.clamp((t-2.73-i*.016)/.72,0,1),a=i*tau/7;
        o.visible=f>0&&f<1;o.position.set(1.63+Math.cos(a)*(.12+.56*f),-.01+.54*4*f*(1-f),-1.02+Math.sin(a)*(.12+.45*f));
        o.scale.set(.031,.046+.04*(1-f),.031);
      });
    };
  }
  function growSeedlings(burrow){
    // Each blade opens from its stem. The central rib makes the two faces catch different light.
    const blade=new T.BufferGeometry(),points=[],faces=[];
    const midrib=u=>.034*Math.sin(Math.PI*u)+.028*u*u;
    for(let row=0;row<=12;row++){
      const u=row/12,belly=Math.sin(Math.PI*u);
      const width=.067*Math.pow(belly,.85)*(1.13-.28*u);
      for(const side of [-1,0,1]){
        points.push(side*width,.226*u-.009*Math.abs(side)*belly,midrib(u)-.026*Math.abs(side)*belly);
      }
      if(row)for(let side=0;side<2;side++){
        const j=3*(row-1)+side;faces.push(j,j+1,j+4,j,j+4,j+3);
      }
    }
    blade.setAttribute("position",new T.Float32BufferAttribute(points,3));blade.setIndex(faces);blade.computeVertexNormals();
    const greens=[0x4fa445,0x82c745,0xa2d85e].map(color=>{
      const m=paint(color,.54).clone();m.side=T.DoubleSide;return m;
    });
    const plants=[[-.17,.04,.66,-.22],[.01,-.06,1.12,.08],[.19,.065,.78,.23]].map(([x,z,size,lean],i)=>{
      const stem=group(burrow,x,.035,z);
      tube(stem,[V(0,0,0),V(-.017,.21,0),V(.012,.48,0)],.016,paint(0x679b47));
      const leaves=[];
      for(const [j,side] of [[0,-1],[1,1],[2,-1],[3,1]]){
        const hinge=group(stem,0,.19+.074*j,0);
        hinge.rotation.y=.20*(i-1)+(j%2?.13:-.18);
        const leaf=mesh(hinge,blade,greens[(i+j)%3]);
        leaf.scale.setScalar(j<2?1.16:.82);
        tube(leaf,[0,.32,.64,.92].map(u=>V(0,.226*u,midrib(u)+.0015)),.0028,paint(0x9bbd60));
        leaves.push({hinge,side});
      }
      stem.rotation.z=-lean;
      return {stem,leaves,size};
    });
    return t=>plants.forEach(({stem,leaves,size},i)=>{
      const start=4.23+(i===1?0:.14),rise=ramp(t,start,start+.93);
      stem.visible=rise>0;
      stem.scale.setScalar(size*rise);
      for(const [j,{hinge,side}] of leaves.entries()){
        hinge.rotation.z=-side*(.11+.91*ramp(t,start+.13+j*.06,start+.89+j*.07));
      }
    });
  }
  function cleanup(parent){
    const left=armRig(parent,farArm),right=armRig(parent);
    // A burrow in the soft bank, beside the stone shelf. The dark opening closes as soil is raked over it.
    const sand=ValleyFinish.surface("path",2,2).clone();sand.color.set(0xae8c67);sand.normalScale.set(.22,.22);
    const groundShape=new T.Shape();
    for(let i=0;i<=80;i++){
      const a=i*tau/80,rough=1+.048*Math.sin(5*a)+.028*Math.sin(9*a+.7);
      const x=2.23*rough*Math.cos(a),y=.68*rough*Math.sin(a);
      if(!i)groundShape.moveTo(x,y);else groundShape.lineTo(x,y);
    }
    const soil=mesh(parent,new T.ShapeGeometry(groundShape),sand,.03,.025,.92);
    soil.rotation.x=-Math.PI/2;soil.castShadow=false;
    const burrow=group(parent,1.10,.033,.92);
    const grow=growSeedlings(burrow);
    const hollow=mesh(burrow,shapes.ball,paint(0x44342d,.98),0,.002,0,.30,.019,.30);
    const soilLips=[];
    for(let i=0;i<11;i++){
      const a=i*tau/11;
      const clod=mesh(burrow,shapes.rock,sand,.32*Math.cos(a),.041,.30*Math.sin(a),.16+.046*Math.cos(i),.07+.025*Math.sin(i*3),.13);
      clod.rotation.y=a;soilLips.push(clod);
    }
    // The rabbit visibly leaves the pellets before Fep approaches them.
    const rabbit=group(parent,-.12,0,.66),fur=0xaf8563;
    oval(rabbit,fur,0,.42,0,.214,.248,.312);
    oval(rabbit,fur,0,.60,.223,.182,.179,.166);
    oval(rabbit,0xeee0ca,0,.407,-.285,.092,.091,.091);
    for(const side of [-1,1]){
      const ear=group(rabbit,side*.077,.742,.202);ear.rotation.x=-.22;ear.rotation.z=-side*.14;
      oval(ear,fur,0,.108,0,.052,.169,.049);oval(ear,0xdca8a0,0,.12,.035,.028,.125,.016);
      oval(rabbit,0x2e3039,side*.112,.627,.348,.031,.035,.023);
      oval(rabbit,0xfaf2dc,side*.111,.64,.366,.009,.011,.008);
      oval(rabbit,fur,side*.151,.252,-.112,.119,.184,.165);
      oval(rabbit,0xc1a185,side*.151,.077,.024,.103,.063,.155);
      oval(rabbit,fur,side*.109,.182,.20,.061,.13,.061);
    }
    oval(rabbit,0x8c6563,0,.548,.38,.041,.026,.024);
    rabbit.scale.setScalar(1.17);
    const clump=group(parent);
    const offsets=[[-.116,0,.080],[.131,.014,.041],[.015,.003,-.113],[-.034,.10,.024],[.061,.102,-.049],[-.10,.08,-.041],[.039,.076,.108],[.12,.054,-.061],[-.083,.026,.14],[.016,.175,.053]];
    const manure=[0x65472e,0x785239,0x705038].map(c=>{const m=ValleyFinish.surface("path").clone();m.color.set(c);m.normalScale.set(.36,.36);m.roughness=1;return m;});
    const pellets=offsets.map(([x,y,z],i)=>{
      const o=mesh(clump,shapes.ball,manure[i%3],x,y,z,.079,.072,.086);o.rotation.set(.3+i*.43,i,0);return o;
    });
    return t=>{
      const depart=ramp(t,.82,2.48);
      rabbit.position.set(-.12+3.85*depart,.19*Math.abs(Math.sin(3*Math.PI*depart)),.66-.12*depart);
      rabbit.rotation.set(-.07*Math.sin(6*Math.PI*depart),1.15,0);rabbit.visible=depart<1;
      const gather=ramp(t,.86,1.64),roll=ramp(t,1.64,3.14),bury=ramp(t,3.12,3.59),cover=ramp(t,3.50,4.22);
      pose(-1.31+1.55*roll,.021*Math.sin(roll*Math.PI*5)**2,.53,.77,
        .33*gather*(1-ramp(t,4.02,4.62)),1-.22*gather*(1-ramp(t,4.02,4.62)));
      const center=V(-.51+1.61*roll,.120+.031*gather-.30*bury,.93);
      clump.position.copy(center);clump.rotation.z=-1.61*roll/.222;clump.visible=bury<1;
      pellets.forEach((pellet,i)=>{
        const release=.05+i*.062,drop=T.MathUtils.clamp((t-release)/.25,0,1);
        pellet.visible=t>=release;
        const [x,y,z]=offsets[i];
        // Each pellet falls from below the rabbit's tail to the same patch of soil.
        pellet.position.set(x*(.34+.92*drop-.36*gather),y-.021+.34*(1-drop*drop),z*(.34+.92*drop-.36*gather)-.17*(1-drop));
      });
      const last=V(1.10,.21,.93);
      for(const [i,arm,reach] of [[0,farArm,left],[1,nearArm,right]]){
        const rest=arm.getWorldPosition(V(0,0,0)).add(V(.04,-.24,.08));
        const grip=center.clone().add(V(-.139+i*.095,.09+.033*Math.sin(roll*16+i),i?.12:-.119));
        const hand=rest.clone().lerp(grip,gather);
        if(t>3.12){
          const rake=.5-.5*Math.cos(cover*tau*2);
          const earth=last.clone().add(V(-.25+.21*rake,.017+.085*rake,i?.25:-.18));
          hand.lerp(earth,bury);hand.lerp(rest,ramp(t,4.02,4.40));
        }
        reach(hand);
      }
      hollow.scale.set(.30*(1-cover),.019,.30*(1-cover));
      soilLips.forEach((clod,i)=>{const a=i*tau/11,dist=.32-.24*cover;
        clod.position.set(dist*Math.cos(a),.042+.027*cover,dist*Math.sin(a));});
      grow(t);
    };
  }
  // Only the imported eye whites and catchlights emit. The pupils keep their original shape.
  const eyeMaterials=[];
  actor.traverse(node=>{
    if(!node.isMesh||!["Cream","Pearl"].includes(node.material.name))return;
    const m=node.material.clone();node.material=m;
    m.emissive.set(m.name==="Cream"?0x9df4d1:0xebfff2);m.emissiveIntensity=0;eyeMaterials.push(m);
  });
  function nightWalk(parent){
    const rock=mesh(parent,shapes.rock,rockPaint[2],.02,.18,.58,.36,.29,.27);rock.rotation.y=.48;
    mesh(parent,shapes.rock,rockPaint[1],-.18,.079,.53,.26,.13,.19);
    // Soft eyeshine follows the eyes on the moving face and falls off before the ground.
    const haloCanvas=document.createElement("canvas");haloCanvas.width=haloCanvas.height=96;
    const c=haloCanvas.getContext("2d"),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,"rgba(156,255,214,.58)");g.addColorStop(.43,"rgba(103,238,183,.26)");
    g.addColorStop(.71,"rgba(85,216,173,.08)");g.addColorStop(1,"rgba(76,199,155,0)");
    c.fillStyle=g;c.fillRect(0,0,96,96);
    const halo=new T.SpriteMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,fog:false});
    const glows=[-1,1].map(side=>{
      const sprite=new T.Sprite(halo);sprite.scale.set(.65,.61,1);parent.add(sprite);
      return {sprite,anchor:V(side*.213,1.066,.588)};
    });
    return t=>{
      const turn=ramp(t,1.26,2.12),walk=ramp(t,1.89,4.90),stride=Math.sin(walk*Math.PI*6);
      const bend=Math.sin(walk*Math.PI);
      pose(-1.03+1.98*walk,.038*stride*stride,.49+.92*bend*bend,
        .08+.59*turn-.87*ramp(t,3.32,5.34),.085*bend);
      nearArm.rotation.x=.23*stride;farArm.rotation.x=-.23*stride;
      halo.opacity=.82*ramp(t,.42,1.37);
      for(const {sprite,anchor} of glows)sprite.position.copy(actor.localToWorld(anchor.clone()));
    };
  }
  function maskVisit(parent){
    const reach=armRig(parent),visitor=group(parent,1.13,0,.36),skin=0xbb805f,shirt=0xe2ae5e,hair=0x493744;
    visitor.rotation.y=-.35;
    for(const s of [-1,1]){
      oval(visitor,0x425672,s*.154,.31,0,.12,.29,.113);
      oval(visitor,0xd2bd9c,s*.155,.086,.06,.144,.089,.177);
    }
    oval(visitor,shirt,0,.79,0,.283,.37,.19);
    oval(visitor,skin,0,1.339,.015,.262,.304,.229);
    oval(visitor,hair,0,1.537,-.034,.275,.176,.235);
    oval(visitor,hair,.146,1.67,-.063,.162,.135,.132);
    for(const s of [-1,1]){
      oval(visitor,skin,s*.247,1.35,.015,.06,.087,.052);
      oval(visitor,0x312f40,s*.103,1.38,.211,.034,.044,.025);
      oval(visitor,0xffeddb,s*.103-.009,1.395,.231,.01,.013,.007);
    }
    oval(visitor,skin,0,1.305,.242,.048,.05,.046);
    tube(visitor,[V(-.051,1.251,.218),V(0,1.239,.226),V(.051,1.251,.218)],.009,paint(0x79474b));
    oval(visitor,shirt,.229,.81,0,.105,.205,.114);oval(visitor,skin,.257,.614,.029,.083,.117,.077);
    const sleeve=oval(parent,shirt,0,0,0,1,1,1),forearm=oval(parent,skin,0,0,0,1,1,1),hand=oval(parent,skin,0,0,0,.081,.072,.069);
    const mask=group(parent);
    const cloth=new T.PlaneGeometry(1,1,14,8),clothPos=cloth.attributes.position;
    for(let i=0;i<clothPos.count;i++){
      const u=clothPos.getX(i)*2,v=clothPos.getY(i)*2,mid=1-u*u;
      clothPos.setXYZ(i,u*(.209+.019*v),v*.101+mid*(.028*v-.008),.02+.077*mid*(1-.23*v*v));
    }
    cloth.computeVertexNormals();const fabric=paint(0x62c8da,.83);fabric.side=T.DoubleSide;mesh(mask,cloth,fabric);
    tube(mask,[V(-.222,.099,.021),V(0,.119,.080),V(.222,.099,.021)],.011,paint(0xcbeceb));
    for(const y of [-.063,-.012,.039])
      tube(mask,[V(-.188,y,.051),V(0,y-.009,.103),V(.188,y,.051)],.010,paint(0xd0f2ef));
    for(const side of [-1,1]){
      tube(mask,[V(side*.19,.081,.024),V(side*.291,.077,-.066),V(side*.306,.016,-.105),
        V(side*.278,-.039,-.064),V(side*.184,-.079,.024)],.016,paint(0xe6f2eb));
    }
    const atVisitor=(x,y,z)=>visitor.localToWorld(V(x,y,z));
    return t=>{
      const offer=ramp(t,.66,2.41),take=ramp(t,2.99,4.53);
      pose(-.80+.13*offer,0,.32,.32+.20*offer,.075*offer*(1-take));
      const exchange=V(.27,.99,.77),worn=atVisitor(0,1.240,.225);
      mask.position.copy(V(-.36,.79,.86).lerp(exchange,offer).lerp(worn,take));
      mask.rotation.y=lerp(.05,-.35,take);mask.scale.setScalar(1-.10*take);
      const giver=mask.localToWorld(V(-.217,-.035,.026));
      const rest=nearArm.getWorldPosition(V(0,0,0)).add(V(.10,-.24,.09));
      reach(t<2.99?giver:V(.048,.955,.806).lerp(rest,ramp(t,2.99,3.65)));
      const receiving=mask.localToWorld(V(.218,-.012,.024));
      const relaxed=atVisitor(-.277,.605,.075);
      const palm=t<2.62?relaxed.clone().lerp(receiving,ramp(t,1.41,2.59)):receiving;
      palm.lerp(relaxed,ramp(t,4.63,5.46));hand.position.copy(palm);
      const shoulder=atVisitor(-.216,.965,.038),elbow=shoulder.clone().lerp(palm,.52).add(V(-.045,-.116,.052));
      join(sleeve,shoulder,elbow,.101);join(forearm,elbow,palm,.071);
    };
  }
  const makers={B5:dive,E5:cleanup,N5:nightWalk,H5:maskVisit};
  const dayFog=scene.fog.color.clone(),nightFog=new T.Color(0x050b19);
  const daySky=scene.background.clone(),nightSky=new T.Color(0x030711);
  function draw(id,t,aspect){
    const dark=id==="N5",diving=id==="B5",intro=id==="intro";
    nearArm.visible=farArm.visible=true;nearArm.rotation.set(0,0,0);farArm.rotation.set(0,0,0);
    pose(-.51,.011*Math.sin(t*2.7),.35,.11);
    if(!intro&&!observations.has(id)){
      const parent=group(scene);observations.set(id,{parent,animate:makers[id](parent)});
    }
    observations.forEach((o,shot)=>o.parent.visible=shot===id);
    observations.get(id)?.animate(t);
    waterTime.value=t;
    shadow.visible=!diving;shadow.position.set(actor.position.x,id==="E5"?.029:.007,actor.position.z+.04);
    // Let the cave fall into shadow before Fep starts walking. Restore every light for the next shot.
    const dusk=dark?ramp(t,.18,1.28):0,glow=dark?ramp(t,.43,1.39):0;
    for(const m of eyeMaterials)m.emissiveIntensity=1.18*glow;
    scene.environment=dark?null:environment;
    scene.fog.color.lerpColors(dayFog,nightFog,dusk);scene.background.lerpColors(daySky,nightSky,dusk);
    key.color.set(dark?0xa5c7f8:0xffe6d6);
    hemi.intensity=dark?lerp(.90,.013,dusk):.90;key.intensity=dark?lerp(2,.024,dusk):2;
    rim.intensity=lerp(1.27,.20,dusk);bounce.intensity=lerp(6.5,.024,dusk);waterLight.value=lerp(1,.008,dusk);
    const aim=V(intro?-.10:id==="E5"?-.05:.06,diving?1.10:intro?1.08:.86,diving?-1.35:dark?.60:.15);
    camera.position.set(diving?.44:.13,diving?2.91:dark?2.06:1.90,intro?6.50:5.53);camera.lookAt(aim);
    const diveWidth=aspect<.9?2.92:2.76;
    const halfHeight=intro?1.52:diving?1.76:id==="E5"?1.46:1.33,halfWidth=intro?2.83:diving?diveWidth:id==="E5"?2.39:2.09;
    camera.aspect=aspect;camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(halfHeight,halfWidth/aspect)/camera.position.distanceTo(aim)));
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  return {draw};
}
