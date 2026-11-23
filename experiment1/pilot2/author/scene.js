// The observation and its exported movie share a deterministic pose for each time.
window.createMeadowScene = async function(renderer, modelURL) {
  const T = THREE, tau = 2 * Math.PI;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x9dcbd3, .015);
  const camera = new T.PerspectiveCamera(28, 16 / 9, .03, 215);
  camera.position.set(0, 2.12, 7.22);
  camera.lookAt(0, 1.21, 0);

  function canvasMap(width, height, paint) {
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    paint(c.getContext("2d"), width, height);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  ValleyFinish.daylight(renderer,scene);
  scene.add(new T.HemisphereLight(0xd4edff,0xc1a477,.88));
  const sun = new T.DirectionalLight(0xfff1da, 2.35);
  sun.position.set(-4.4, 8.2, 4.2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-6.8,right:6.8,top:5.8,bottom:-5.8,near:.3,far:24});
  sun.shadow.mapSize.set(2048,2048); sun.shadow.radius=4; sun.shadow.blurSamples=8; sun.shadow.normalBias=.014; sun.shadow.bias=-.00012;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xd5edff, .88);
  rim.position.set(3.8,5,-4); scene.add(rim);

  let seed = 418;
  function rand() {seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;}
  function mesh(geo, color, x, y, z) {
    const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.95}));
    obj.position.set(x,y,z); scene.add(obj); return obj;
  }
  const ball = new T.SphereGeometry(1,32,18);
  function hill(x,y,z,sx,sy,sz,color) {
    const obj=mesh(ball,color,x,y,z); obj.scale.set(sx,sy,sz); return obj;
  }
  hill(-9,-2,-21,16,4.2,7,0x598c95); hill(10,-2.2,-25,18,5.2,9,0x739baa);
  hill(2,-1.5,-17,10,2.75,6,0x65955f); hill(-10,-1.1,-12,10,2.7,4,0x8bae5b);
  const cloudColor=0xfff5d9;
  for(const [x,y,z,s] of [[-5.1,4.22,-14,.72],[4.1,4.05,-14,.60],[1.3,4.54,-18,.54]]) {
    for(const [dx,dy,r] of [[-.80,-.1,.7],[-.22,.18,.88],[.44,.05,.83],[1,-.16,.62]]) {
      hill(x+dx*s,y+dy*s,z,r*s,.52*r*s,.48*r*s,cloudColor);
    }
  }
  const pine = new T.ConeGeometry(1,1,9);
  for(let i=0;i<52;i++) {
    const x=-16+i*.64+rand()*.5, z=-10-rand()*4.5;
    const h=.52+rand()*.98, y=.45+.28*Math.sin(x*.6);
    const tree=mesh(pine,i%2?0x367854:0x48885c,x,y+h/2,z);
    tree.scale.set(h*.28,h*.70,h*.27);
    const tip=mesh(pine,tree.material.color,x,y+h*.78,z);
    tip.scale.set(h*.20,h*.62,h*.20);
  }
  const groundGeo = new T.PlaneGeometry(68,60,200,155);
  groundGeo.rotateX(-Math.PI/2);
  const pos=groundGeo.attributes.position, colors=[], dark=new T.Color(0x459354), pale=new T.Color(0xa5c961);
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    const distance = ((x+.13)/3.7)**2+((z+.16)/2.25)**2;
    const patch = .13*Math.sin(x*1.3+z*1.2)+.07*Math.sin(z*2.2-x*.72);
    const c=dark.clone().lerp(pale, T.MathUtils.clamp(.91-distance*.42+patch+rand()*.049,0,1));
    pos.setY(i,-.032+.019*Math.sin(x*2+z)*Math.min(1,distance));
    colors.push(c.r,c.g,c.b);
  }
  groundGeo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  groundGeo.computeVertexNormals();
  const floor=new T.Mesh(groundGeo,Object.assign(ValleyFinish.surface("grass",45,40).clone(),{vertexColors:true}));
  floor.receiveShadow=true; scene.add(floor);

  // Feathered contact shading anchors the character as it lifts off.
  const ao = canvasMap(128,128, (ctx,w,h) => {
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,"rgba(72,74,47,.5)"); g.addColorStop(.55,"rgba(72,74,47,.23)"); g.addColorStop(1,"rgba(72,74,47,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
  });
  const shadow = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2; scene.add(shadow);

  const {scene: model} = await new SchoolGLTFLoader().loadAsync(modelURL);
  model.traverse(obj=>{if (obj.isMesh) {obj.castShadow=true; obj.receiveShadow=true;}});
  ValleyFinish.dress(model);scene.add(model);
  const node = name => {
    const obj = model.getObjectByName(name);
    if (!obj) throw Error("Missing Blender pivot: "+name);
    return obj;
  };
  const zorp=node("Zorp"), head=node("Head"), tail=node("Tail"), left=node("WingL"), right=node("WingR"),
        sleeve=node("Sleeve"), leftArm=node("ArmL"), rightArm=node("ArmR"), flowers=node("Flowers"), sewing=node("Sewing"), needle=node("Needle");
  const stems=[0,1,2].map(i=>node("Stem"+i)), blooms=[0,1,2].map(i=>node("Bloom"+i));
  const stitches=[0,1,2,3,4,5].map(i=>node("Stitch"+i));
  const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
  const V=(x,y,z)=>new T.Vector3(x,y,z), up=V(0,1,0);
  const upperArm=mesh(ball,0x369fdc,0,0,0), forearm=mesh(ball,0x369fdc,0,0,0), paw=mesh(ball,0x42a4d6,0,0,0);
  for(const part of [upperArm,forearm,paw])part.castShadow=part.receiveShadow=true;
  function segment(part,a,b,r){
    const axis=b.clone().sub(a);part.position.copy(a).lerp(b,.5);
    part.scale.set(r,axis.length()*.5+r*.48,r*.97);part.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function reach(arm,hand){
    const shoulder=arm.getWorldPosition(new T.Vector3()), elbow=shoulder.clone().lerp(hand,.49);
    elbow.y-=.14;elbow.z+=.035;
    segment(upperArm,shoulder,elbow,.125);segment(forearm,elbow,hand,.102);
    paw.position.copy(hand);paw.scale.set(.14,.098,.115);
  }

  const rock=mesh(new T.IcosahedronGeometry(1,1),0xaaa995,0,.16,0);
  rock.scale.set(.53,.35,.42);rock.rotation.set(.13,.51,-.09);
  rock.material=ValleyFinish.surface("stone",2).clone();rock.material.color.setHex(0xa7ad94);
  rock.castShadow=rock.receiveShadow=true;

  function createPowderSweep(){
    const yawStops=[-1.19,-.42,.37],starts=[.94,2.39,3.84],releaseSpan=.47,fallTime=.40;
    const openHand=V(.39,1.06,.88), home=V(.50,.66,.32), originZ=-.28;
    const bed=mesh(ball,0x765338,0,-.037,.54);
    bed.scale.set(1.19,.10,.60);bed.material=ValleyFinish.surface("path",2,1).clone();bed.material.color.setHex(0xad8053);
    bed.receiveShadow=true;
    flowers.position.set(0,.052,0);
    const patch=(p,yaw)=>p.clone().applyAxisAngle(up,yaw).add(V(0,0,originZ));
    const handStops=yawStops.map(yaw=>patch(openHand,yaw));
    const petals=[],hearts=[];
    const petalPaint=[0xf47060,0xffb13f,0xed7966].map(color=>new T.MeshStandardMaterial({color,roughness:.43}));
    const heartPaint=new T.MeshStandardMaterial({color:0xf5b334,roughness:.57});
    for(let i=0;i<3;i++){
      const stem=stems[i],bloom=blooms[i];
      stem.position.x=handStops[i].x;stem.position.z=handStops[i].z+.16;
      // Use hinged petals on the authored stem so a shut bud actually unfolds.
      for(const child of bloom.children)child.visible=false;
      const hinges=[];
      for(let j=0;j<8;j++){
        const angle=tau*j/8, socket=new T.Group(),hinge=new T.Group();
        socket.rotation.z=-angle;socket.add(hinge);bloom.add(socket);hinge.position.y=.047;
        const petal=new T.Mesh(ball,petalPaint[i]);petal.scale.set(.089,.144,.042);
        petal.position.y=.109;petal.castShadow=true;hinge.add(petal);hinges.push(hinge);
      }
      const heart=new T.Mesh(ball,heartPaint);heart.position.z=.032;bloom.add(heart);
      petals.push(hinges);hearts.push(heart);
    }

    const dust=new T.Group();scene.add(dust);
    const grainShape=new T.IcosahedronGeometry(1,0);
    const grainPaint=[0xf2a326,0xffcb45,0xffdf75].map(color=>new T.MeshStandardMaterial({color,roughness:.8}));
    const showers=starts.map((start,i)=>Array.from({length:40},(_,j)=>{
      const grain=new T.Mesh(grainShape,grainPaint[j%3]);dust.add(grain);
      const a=j*2.39996,r=Math.sqrt((j+.5)/40);
      // Powder forms on the exposed surface of the blue paw before it comes free.
      const offset=V(.095*r*Math.cos(a),-.005+.055*r*Math.sin(a),.111-.043*r*r);
      const from=handStops[i].clone().add(offset);
      const land=V(stems[i].position.x+.14*r*Math.cos(a+.34),.052+.012*(1-r*r),stems[i].position.z+.12*r*Math.sin(a+.34));
      return {grain,offset,from,land,size:.020+.006*Math.sin(j*1.4),release:start+releaseSpan*j/39};
    }));
    return {
      show(visible){bed.visible=dust.visible=visible;},
      draw(t){
        const yaw=yawStops[0]+(yawStops[1]-yawStops[0])*smooth(1.43,2.16,t)+(yawStops[2]-yawStops[1])*smooth(2.88,3.61,t);
        zorp.position.set(0,0,originZ);zorp.rotation.y=yaw;
        head.rotation.set(.20,.035,.012);
        const lift=smooth(.05,.66,t)*(1-smooth(4.54,5.28,t));
        const hand=patch(home.clone().lerp(openHand,lift),yaw);
        reach(rightArm,hand);
        for(let i=0;i<3;i++){
          for(const {grain,offset,from,land,size,release} of showers[i]){
            const appear=smooth(starts[i]-.52,starts[i]-.09,t);
            grain.visible=appear>0;
            if(t<release)grain.position.copy(hand).add(offset);
            else{
              const f=T.MathUtils.clamp((t-release)/fallTime,0,1);
              grain.position.copy(from).lerp(land,f);grain.position.y=T.MathUtils.lerp(from.y,land.y,f*f);
            }
            grain.scale.setScalar(size*appear);
          }
          const contact=starts[i]+fallTime, rise=smooth(contact,contact+.73,t),open=smooth(contact+.24,contact+1.22,t);
          const stem=stems[i],bloom=blooms[i];
          const height=i===1?.71:.96;
          stem.scale.set(.76+.24*rise,.27+(height-.27)*rise,.76+.24*rise);
          bloom.scale.setScalar(.38+.61*rise);
          // Counter the stem's squash so the unopened flower keeps its shape.
          bloom.scale.y/=stem.scale.y;
          bloom.rotation.x=-1.24+.87*open;
          for(const hinge of petals[i])hinge.rotation.x=1.45*(1-open)+.09;
          hearts[i].scale.set(.095*open,.095*open,.061*open);hearts[i].visible=open>.001;
        }
      }
    };
  }
  const meadowFlowers=createPowderSweep();

  // Three high-contrast stitches span the seam where the loose sleeve meets the shirt.
  stitches.forEach((stitch,j)=>{
    stitch.visible=false;
    stitch.position.set(-.391-.012*j,1.16+.115*j,.060);
    stitch.rotation.z=-.96;stitch.scale.set(1.0,2.95,1.15);
  });
  const thread=Array.from({length:10},()=>mesh(ball,0xffe4ad,0,0,0));
  function dressShirt(t){
    const lift=smooth(.44,1.82,t),release=smooth(4.67,5.49,t);
    const lean=lift*(1-release);
    zorp.position.set(-.75+.09*lean,0,.02);zorp.rotation.y=.88;zorp.rotation.z=-.10*lean;
    head.rotation.set(.18,.12,.015);
    sewing.position.set(.77,0,.18);sewing.scale.set(1.16,1.03,1.16);
    sleeve.position.set(-.365-.19*(1-lift),1.31-.81*(1-lift),.15*(1-lift));
    sleeve.rotation.z=-.56*(1-lift);
    const stitch=T.MathUtils.clamp((t-2.00)/.88,0,3);
    const row=Math.min(2,Math.floor(stitch)),phase=stitch-row,pull=Math.sin(Math.PI*phase);
    const height=1.17+.115*row+.115*smooth(.80,1,phase);
    const hole=sewing.localToWorld(V(-.343-.012*row,height,.065));
    const grip=hole.clone().add(V(-.08-.19*pull,.005+.07*pull,.08+.16*pull));
    const hand=sleeve.localToWorld(V(-.09,-.09,.09)).lerp(grip,smooth(1.76,2.12,t));
    needle.position.copy(hand);needle.rotation.z=.25-.50*pull;needle.scale.setScalar(1.32);
    needle.visible=t>=1.94&&t<4.82;
    stitches.forEach((s,j)=>s.visible=j<3&&stitch>=j+.74);
    // The loose thread runs back to the current hole as the paw draws it taut.
    const cord=u=>hole.clone().lerp(hand,u).add(V(0,-(.064-.045*pull)*Math.sin(Math.PI*u),.05*Math.sin(Math.PI*u)));
    thread.forEach((part,i)=>{
      part.visible=needle.visible;
      if(part.visible)segment(part,cord(i/thread.length),cord((i+1)/thread.length),.010);
    });
    hand.x-=.059;hand.z+=.026;hand.lerp(leftArm.localToWorld(V(.015,-.33,.17)),release);
    reach(leftArm,hand);
  }

  const folded=[-1,1].map(side=>new T.Quaternion().setFromUnitVectors(V(side*.48,.52,-.35).normalize(),V(side*.12,-.65,-.26).normalize()));
  function frame(x,y,z,dx,dy,dz,h,w){
    const aim=V(x,y,z);camera.position.copy(aim).add(V(dx,dy,dz));camera.lookAt(aim);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(h,w/camera.aspect)/camera.position.distanceTo(aim)));
    camera.updateProjectionMatrix();
  }
  function drawPose(id,t){
    const flying=id==="B1",growing=id==="E1",shirt=id==="H1",spikes=id==="N1";
    rock.visible=flying;flowers.visible=growing;meadowFlowers.show(growing);sewing.visible=needle.visible=shirt;
    leftArm.visible=!shirt;rightArm.visible=!growing;
    if(!shirt)for(const part of thread)part.visible=false;
    upperArm.visible=forearm.visible=paw.visible=shirt||growing;
    const breathe=Math.sin(t*3.1);
    zorp.position.set(0,.013*breathe,0);zorp.rotation.set(0,-.22,0,"YXZ");zorp.scale.setScalar(1);
    head.rotation.set(.018*breathe,.047*Math.sin(t*1.95),.034*breathe);
    tail.rotation.set(.028*breathe,.10*Math.sin(t*2.9),0);
    const flap=flying?-.37+.72*Math.sin(t*tau*3.2):.085*Math.sin(t*2.9);
    left.rotation.set(0,0,-flap);right.rotation.set(0,0,flap);
    if(flying){
      // A fixed, elevated camera sees the same rock at the center of both laps.
      const angle=t*tau/3-.92;
      zorp.position.set(1.53*Math.sin(angle),.74+.043*Math.sin(t*tau*1.5),1.53*Math.cos(angle));
      zorp.rotation.set(-.08,angle+Math.PI/2,.25,"YXZ");zorp.scale.setScalar(.76);
      frame(0,1.23,0,0,4.08,6.45,2.02,2.53);
    }else if(growing){
      meadowFlowers.draw(t);frame(0,1.075,.38,.04,1.52,6.42,1.31,1.53);
    }else if(spikes){
      const turn=smooth(.42,2.67,t);
      zorp.position.set(0,0,0);zorp.rotation.y=.21+1.49*turn;
      head.rotation.set(0,0,0);tail.rotation.set(-.06,.035,0);
      left.quaternion.copy(folded[0]);right.quaternion.copy(folded[1]);
      frame(-.12,1.08,0,.06,.69,6.0,1.29,1.48);
    }else if(shirt){
      dressShirt(t);frame(.07,1.06,.22,.02,.56,6.28,1.32,1.96);
    }else{
      camera.position.set(0,2.12,7.22);camera.lookAt(0,1.21,0);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(Math.tan(T.MathUtils.degToRad(14)),.31/camera.aspect)));
      camera.updateProjectionMatrix();
    }
    shadow.position.set(zorp.position.x,-.006,zorp.position.z);
    shadow.scale.set(1.8+zorp.position.y,1.24+zorp.position.y*.5,1);
    shadow.material.opacity=.8-zorp.position.y*.48;
    renderer.render(scene,camera);
  }
  return {draw:drawPose,resize(width,height){camera.aspect=width/height;}};
};
