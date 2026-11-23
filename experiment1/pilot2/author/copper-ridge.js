// Blicket's four fixed-length observations use the same ridge, cast and lighting.
function prepareBlicketTail(actor){
  const fill={value:-.04};
  actor.getObjectByName("BlicketTail").traverse(part=>{
    if(!part.isMesh)return;
    const mat=part.material.clone();part.material=mat;
    if(mat.name==="Rose tail"){
      mat.transparent=true;mat.opacity=.34;mat.depthWrite=false;mat.side=THREE.FrontSide;
      mat.roughness=.28;part.castShadow=part.receiveShadow=false;
      // The thicker wall seen edge-on keeps a pink rim around the visible core.
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",
          "float wall=smoothstep(.14,.50,1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0));\ndiffuseColor.a=mix(.19,.98,wall);\n#include <opaque_fragment>");
      };
    }else if(mat.name==="Rose tail interior"){
      // Only the enclosed core changes colour. The outer pink skin stays visible.
      mat.onBeforeCompile=shader=>{
        shader.uniforms.tailFill=fill;
        shader.uniforms.poisonColor={value:new THREE.Color(0x94e82b)};
        shader.vertexShader="varying float tailU;\n"+shader.vertexShader.replace("#include <begin_vertex>",
          "#include <begin_vertex>\ntailU=uv.x;");
        shader.fragmentShader="varying float tailU; uniform float tailFill; uniform vec3 poisonColor;\n"+shader.fragmentShader.replace("#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,poisonColor,1.0-smoothstep(tailFill-.025,tailFill+.025,tailU));");
      };
      part.receiveShadow=false;
    }
  });
  return fill;
}

function makeRidgeObservation(id,{props,actor,obj,group,cart,tailFill}){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),tau=2*Math.PI;
  const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
  const body=actor.getObjectByName("BlicketTorso"),feet=["L","R"].map(side=>actor.getObjectByName("BlicketFoot"+side));
  const arms=[-1,1].map(side=>actor.getObjectByName("BlicketArm"+side));
  const thing=(...params)=>obj(props,...params);
  function reset(){
    body.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.set(1,1,1);
    feet.forEach((f,i)=>{f.position.set(i?.4:-.4,.18,.14);f.rotation.set(0,0,0);});
    arms.forEach(a=>{a.visible=true;a.rotation.set(0,0,0);});
  }
  function mesh(parent,geometry,material){
    const m=new T.Mesh(geometry,material);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function stride(distance,weight=1){
    // During stance the foot moves back at the animal's forward speed.
    feet.forEach((foot,i)=>{
      const step=.43, phase=(distance/step+i*.5)%1;
      const along=phase<.5?.22-phase*.86:-.21+.43*ramp(phase,.5,1);
      foot.position.z+=along*.52*weight;
      foot.position.y+=phase>.5?.12*Math.sin((phase-.5)*tau)*weight:0;
      foot.rotation.x=phase>.5?-.21*Math.sin((phase-.5)*tau)*weight:0;
    });
  }
  function link(part,a,b,radius){
    const axis=b.clone().sub(a);part.position.copy(a).lerp(b,.5);
    part.quaternion.setFromUnitVectors(V(0,1,0),axis.clone().normalize());
    part.scale.set(radius,axis.length()*.54+radius*.28,radius);
  }
  function localPoint(node,p){return props.worldToLocal(node.localToWorld(p));}

  if(id==="B4"){
    const rocks=[[-.04,.02,.43,.39,.32],[.30,-.15,.23,.20,.24],[-.28,-.11,.15,.14,.17]];
    for(const [x,z,w,h,d] of rocks){
      const stone=thing("stone",0x975b42,x,h*.55,z,w,h*.77,d);stone.rotation.y=.38+x;
    }
    return t=>{
      reset();
      // One scene unit is a metre. Horizontal speed stays constant in flight.
      const takeoff=2.30,duration=.80,impact=takeoff+duration;
      const flight=T.MathUtils.clamp(t-takeoff,0,duration),u=flight/duration;
      const height=.5*9.81*flight*(duration-flight),tuck=4*u*(1-u);
      const approach=.69*ramp(t,.20,1.86),walkOut=.38*ramp(t,3.68,4.97);
      actor.position.set(-1.66+approach+1.96*u+walkOut,height,.12);
      actor.rotation.y=1.03;
      const crouch=ramp(t,1.82,2.16)*(1-ramp(t,2.16,takeoff));
      const extension=ramp(t,2.16,takeoff)*(1-ramp(t,takeoff,takeoff+.15));
      const compression=ramp(t,impact,impact+.115)*(1-ramp(t,impact+.13,impact+.47));
      const recover=.042*ramp(t,impact+.22,impact+.48)*(1-ramp(t,impact+.48,impact+.70));
      body.scale.set(1+.11*crouch+.10*compression,1-.24*crouch+.064*extension-.25*compression+recover,1+.09*compression);
      body.rotation.x=.16*crouch+.17*extension+.21*compression+.055*tuck;
      if(t<takeoff)stride(approach,ramp(t,.20,.47)*(1-ramp(t,1.53,1.85)));
      if(t>impact)stride(walkOut,ramp(t,3.67,3.95)*(1-ramp(t,4.65,4.99)));
      feet.forEach((foot,i)=>{foot.position.y+=tuck*(i?.19:.10);foot.position.z+=tuck*(i?-.14:.17);foot.rotation.x=-.26*tuck;});
      arms.forEach((arm,i)=>{arm.rotation.x=.43*crouch-(i?.59:.44)*tuck+.21*compression;});
    };
  }
  if(id==="H4"){
    const wagon=cart(props);
    const leather=new T.MeshStandardMaterial({color:0xaa5d29,roughness:.53});
    const brass=new T.MeshStandardMaterial({color:0xe3a136,metalness:.45,roughness:.30});
    const collar=group(props);
    // The harness arcs across the breast, with a separate trace to each shaft.
    const bandPoints=[V(-.63,.71,-.03),V(-.60,.73,.20),V(-.41,.80,.38),V(0,.87,.49),V(.41,.80,.38),V(.60,.73,.20),V(.63,.71,-.03)];
    mesh(collar,new T.TubeGeometry(new T.CatmullRomCurve3(bandPoints),28,.054,9,false),leather);
    for(const side of [-1,1]){
      const buckle=mesh(collar,new T.TorusGeometry(.067,.014,8,20),brass);
      buckle.position.set(side*.62,.735,.13);buckle.rotation.y=side*1.22;
    }
    const traces=[-1,1].map(()=>Array.from({length:4},()=>mesh(props,new T.SphereGeometry(1,12,8),leather)));
    return t=>{
      reset();
      const tension=ramp(t,.30,1.46),travel=1.62*ramp(t,1.52,5.49),moving=ramp(t,1.52,1.99)*(1-ramp(t,5.12,5.74));
      const lean=.25*tension*(1-.62*ramp(t,4.93,5.84));
      actor.position.set(-.08+travel,0,.06);actor.rotation.y=.93;
      body.rotation.x=lean;body.scale.y=1-.07*tension+.02*moving*Math.sin(travel*13);
      feet[0].position.z-=.11*tension;feet[1].position.z+=.11*tension;
      if(travel>0)stride(travel);
      arms.forEach(a=>a.rotation.x=.35*tension);
      collar.position.copy(actor.position);collar.rotation.copy(actor.rotation);
      collar.rotateX(body.rotation.x);collar.scale.copy(body.scale);
      wagon.g.position.set(-1.75+travel,0,.07);
      wagon.wheels.forEach(w=>w.rotation.z=-travel/.226);
      for(const [i,side] of [-1,1].entries()){
        const a=localPoint(wagon.g,V(.88,.52,side*.30));
        const b=localPoint(collar,V(-side*.63,.71,-.03));
        const point=u=>a.clone().lerp(b,u).add(V(0,-Math.sin(u*Math.PI)*(.13-.112*tension),0));
        traces[i].forEach((p,j)=>link(p,point(j/4),point((j+1)/4),.025));
      }
    };
  }
  if(id==="E4"){
    const cx=.03,cz=.77,rx=1.57,rz=.67,rings=19,segments=72;
    const positions=[],indices=[],colors=[],uv=[];
    for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
      const a=i*tau/segments,r=j/rings*(1+.028*Math.sin(5*a+.3)+.013*Math.sin(9*a));
      const x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
      positions.push(x,.070,z);uv.push(x*1.5,z*1.5);colors.push(1,1,1);
      const k=j*(segments+1)+i;
      if(j&&i)indices.push(k-1,k,k-segments-2,k,k-segments-1,k-segments-2);
    }
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const clock={value:0};
    const wet=ValleyFinish.surface("water",1).clone();
    wet.vertexColors=true;wet.side=T.DoubleSide;wet.roughness=.15;wet.envMapIntensity=1.15;
    // Subtle wind ripples break up the sky reflection before the animal touches the pool.
    wet.onBeforeCompile=shader=>{
      shader.uniforms.pondTime=clock;
      shader.vertexShader="varying vec2 pondPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\npondPoint=position.xz;");
      shader.fragmentShader="uniform float pondTime; varying vec2 pondPoint;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 p=pondPoint;
        float wave=sin(p.y*31.0+p.x*1.7+1.7*sin(p.x*3.9-pondTime*.85)-pondTime*2.1);
        float streak=smoothstep(.68,.995,wave)*smoothstep(.03,.86,sin(p.x*6.1+p.y*3.2+pondTime*.63));
        float sky=.10+.055*cos(p.y*11.0+.8*sin(p.x*2.2+pondTime*.70));
        outgoingLight=mix(outgoingLight,vec3(.47,.64,.70),sky);
        outgoingLight+=vec3(.16,.23,.23)*streak;
        #include <opaque_fragment>`);
    };
    mesh(props,geo,wet);
    for(let i=0;i<29;i++){
      const a=i*tau/29,r=.096+.040*Math.sin(i*4);
      const stone=thing("stone",i%3?0xad795a:0xb98666,cx+rx*Math.cos(a),.052,cz+rz*Math.sin(a),r*1.55,r*.61,r);stone.rotation.y=i;
    }
    const grains=[];
    for(let i=0;i<13;i++){
      const a=i*2.39996,r=Math.sqrt((i+.42)/13)*.88;
      grains.push(thing("stone",i%2?0x74543c:0x826649,cx+rx*r*Math.cos(a),.08,cz+rz*r*Math.sin(a),.036,.009,.025));
    }
    const upper=thing("ball",0x8053ac,0,0,0,1,1,1),lower=thing("ball",0x8053ac,0,0,0,1,1,1);
    const paw=thing("ball",0xa675dc,0,0,0,.13,.087,.13);
    // Broken, expanding wave crests mark a liquid surface at thumbnail scale.
    function wavelet(x,z,radius,phase){
      const crest=new T.Mesh(new T.TorusGeometry(1,.019,6,56,Math.PI*1.62),
        new T.MeshBasicMaterial({color:0xf1f4df,transparent:true,depthWrite:false}));
      crest.rotation.x=-Math.PI/2;crest.position.set(x,.087,z);props.add(crest);
      return t=>{const u=(phase+t*.55)%1;crest.scale.setScalar(radius*(.18+.82*u));
        crest.rotation.z=phase*6;crest.material.opacity=.62*Math.sin(Math.PI*u);};
    }
    const ambientWaves=[wavelet(-.52,.76,.38,.26),wavelet(-.52,.76,.38,.60),wavelet(.71,.90,.30,.12)];
    const ripple=thing("ring",0xb2e3e2,0,0,0,.15,.11,.04);ripple.rotation.x=-Math.PI/2;
    const mud=new T.Color(0x836749),clear=new T.Color(0x209fb5),c=new T.Color(),col=geo.attributes.color;
    const startX=-1.12,sweep=2.51;
    const pathZ=u=>.68+.16*Math.sin(tau*u);
    return t=>{
      reset();
      const touch=ramp(t,.77,1.52)*(1-ramp(t,5.02,5.72)),clean=ramp(t,1.55,5.04);
      clock.value=t;ambientWaves.forEach(draw=>draw(t));
      actor.position.set(startX-.24+sweep*clean,0,-.13);actor.rotation.y=-.17;
      body.scale.y=1-.24*touch;body.rotation.x=.35*touch;arms[1].visible=false;
      const shoulder=localPoint(arms[1],V(0,0,0)), hand=shoulder.clone().add(V(.07,-.22,.05));
      hand.lerp(V(actor.position.x+.24,.11,pathZ(clean)),touch);
      const elbow=shoulder.clone().lerp(hand,.52).add(V(.12,-.04,.07));
      link(upper,shoulder,elbow,.102);link(lower,elbow,hand,.086);paw.position.copy(hand);
      // The patch first opens around the paw. Behind it, clear water spreads to the bank.
      function clarity(x,z){
        const u=T.MathUtils.clamp((x-startX)/sweep,0,clean);
        const d=Math.hypot(x-(startX+sweep*u),.90*(z-pathZ(u)));
        const spread=.13+.86*ramp(clean-u,0,.31)+.81*ramp(t,5.00,5.86);
        return ramp(t,1.49,1.71)*(1-ramp(d,spread-.10,spread+.08));
      }
      for(let i=0;i<col.count;i++){
        c.copy(mud).lerp(clear,clarity(positions[3*i],positions[3*i+2]));col.setXYZ(i,c.r,c.g,c.b);
      }
      col.needsUpdate=true;
      grains.forEach(o=>{o.visible=clarity(o.position.x,o.position.z)<.69;});
      ripple.visible=t>1.48&&t<5.20;ripple.position.set(hand.x,.095,hand.z);
      const spread=.13+.16*((t*1.4)%1);ripple.scale.set(spread,spread*.84,.10);
    };
  }
  if(id==="N4"){
    return t=>{
      reset();actor.position.set(0,0,0);
      actor.rotation.y=-.13+.86*ramp(t,.22,1.48);
      tailFill.value=-.04+1.08*ramp(t,1.56,3.45);
    };
  }
  throw Error("Unknown Copper Ridge observation "+id);
}
