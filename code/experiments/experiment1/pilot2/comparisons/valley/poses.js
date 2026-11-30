// Alternative performances for the collaborator review only. All animation is seekable.
const ReviewPoses=(()=>{
  const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const {smoothstep:ramp,lerp,clamp}=T.MathUtils, tau=2*Math.PI;
  function pollen({zorp,head,tail,left,right,leftArm,rightArm,upperArm,forearm,paw,scene,meadowFlowers,stems}){
    const times=[.69,2.14,3.59],heading=1.33;
    function flight(t){
      const j=t<times[1]?0:1,f=(t-times[j])/1.45;
      const x=lerp(stems[j].position.x,stems[j+1].position.x,f);
      const z=lerp(stems[j].position.z,stems[j+1].position.z,f);
      const beat=(t-times[0])*tau*3/1.45;
      zorp.scale.setScalar(.68);
      zorp.position.set(x+.72+.42*Math.max(0,t-4.15)**2,.65+.030*Math.sin(beat),z-.52);
      zorp.rotation.set(-.045,heading,-.03,'YXZ');
      const flap=-.23+.76*Math.sin(beat-.10);
      left.rotation.set(0,0,-flap);right.rotation.set(0,0,flap);
      head.rotation.set(0,0,0);tail.rotation.set(0,.035*Math.sin(beat*.5),0);
    }
    // Raycast the upper, camera-facing vanes so the first frame shows grains sitting on feathers.
    flight(0);
    const caster=new T.Raycaster(),grain=new T.IcosahedronGeometry(1,0);
    const paints=[0xffdb4c,0xfcb829,0xffe887].map(color=>new T.MeshStandardMaterial({color,roughness:.61}));
    const flecks=[];
    for(const [i,start] of times.entries())for(let k=0;k<36;k++){
      const n=(k*11+i*7)%36,u=n/35,angle=k*2.39996+i,edge=Math.sin(angle);
      const y=.13+.26*u+.026*edge,z=-.14-.26*u+.044*Math.cos(angle);
      const a=left.localToWorld(V(-1.8,y,z)),b=left.localToWorld(V(1,y,z));
      caster.set(a,b.sub(a).normalize());
      const hit=caster.intersectObject(left,true)[0];
      const local=hit?left.worldToLocal(hit.point).add(V(-.014,0,0)):V(-.36-u*.18,y,z);
      const release=start+.14*u;flight(release);
      const from=left.localToWorld(local.clone());
      const end=V(stems[i].position.x+.082*edge,.052+[.87,1.27,1.02][i]*.27+.045,stems[i].position.z+.08*Math.cos(angle));
      const dot=new T.Mesh(grain,paints[k%3]);scene.add(dot);
      flecks.push({dot,local,from,end,release,edge,size:.013+.004*(k%3)});
    }
    return t=>{
      flight(t);leftArm.visible=rightArm.visible=true;
      upperArm.visible=forearm.visible=paw.visible=meadowFlowers.dust.visible=false;
      for(const {dot,local,from,end,release,edge,size} of flecks){
        const age=t-release,u=clamp(age/.61,0,1);
        dot.visible=age<.71;
        if(age<0)dot.position.copy(left.localToWorld(local.clone()));
        else{
          dot.position.copy(from).lerp(end,u);
          const arc=Math.sin(u*Math.PI);
          dot.position.x-=(.27+.10*edge)*arc;dot.position.z+=(.17+.07*edge)*arc;
          dot.position.y=lerp(from.y,end.y,u*u)+(.12+.07*edge)*arc;
        }
        dot.scale.setScalar(size*(1-ramp(age,.59,.71)));
      }
    };
  }

  // A visitor rig with independently placed hands. Targets use the habitat's coordinates.
  function visitor(parent,obj,group,shirt){
    const root=group(parent),skin=0xac7153,hair=0x47323a,denim=0x38566b;
    const oval=(g,color,x,y,z,w,h,d)=>obj(g,'ball',color,x,y,z,w,h,d);
    const legs=[-1,1].map(side=>{
      const leg=group(root,side*.126,.61,0);
      oval(leg,denim,0,-.255,0,.098,.28,.11);oval(leg,0x714d38,0,-.533,.056,.115,.080,.158);return leg;
    });
    oval(root,shirt,0,.905,0,.238,.35,.153);
    oval(root,skin,0,1.255,0,.085,.142,.082);
    oval(root,skin,0,1.46,.014,.215,.254,.196);
    oval(root,hair,0,1.598,-.045,.222,.145,.197);
    oval(root,hair,.094,1.69,-.111,.117,.108,.111);
    for(const s of [-1,1]){
      oval(root,skin,s*.20,1.443,.010,.044,.06,.042);
      oval(root,0x392d33,s*.080,1.482,.19,.025,.033,.017);
      oval(root,0xffeacb,s*.081-.004,1.493,.204,.007,.008,.004);
    }
    oval(root,skin,0,1.422,.20,.039,.045,.037);
    const at=(x,y,z)=>parent.worldToLocal(root.localToWorld(V(x,y,z)));
    const arms=[-1,1].map(side=>{
      const upper=oval(parent,shirt,0,0,0,1,1,1),fore=oval(parent,skin,0,0,0,1,1,1);
      const hand=oval(parent,skin,0,0,0,.064,.072,.059),thumb=oval(parent,skin,0,0,0,.034,.042,.033);
      return target=>{
        const shoulder=at(side*.193,1.119,.02),d=target.clone().sub(shoulder);
        const bend=V(side*.18,-.82,.29);bend.addScaledVector(d,-bend.dot(d)/Math.max(.001,d.lengthSq())).normalize();
        const elbow=shoulder.clone().lerp(target,.50).addScaledVector(bend,Math.sqrt(Math.max(.007,.315**2-d.lengthSq()/4)));
        segment(upper,shoulder,elbow,.083);segment(fore,elbow,target,.058);
        hand.position.copy(target);thumb.position.copy(target).add(V(-side*.036,.031,.023));
      };
    });
    return {root,at,arms,walk:phase=>legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*.35*Math.sin(phase))};
  }
  function segment(mesh,a,b,r){
    const d=b.clone().sub(a);
    mesh.position.copy(a).lerp(b,.5);mesh.scale.set(r,d.length()*.5+r*.44,r);
    if(d.lengthSq()>1e-9)mesh.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  }
  function seed({props,actor,bed,heap,acorn,seedling,leaves}){
    const legs=[-1,1].map(side=>actor.getObjectByName('WugLeg'+side));
    function gait(t){
      actor.position.set(-1.52+.55*t+.33*Math.max(0,t-2.80),.019+.022*Math.sin(t*5.4)**2,-.27-.19*ramp(t,2.70,4.36));
      actor.rotation.set(0,1.24,.013*Math.sin(t*5.4));
      legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*.43*Math.sin(t*5.4));
      for(const [i,key] of ['WugWingL','WugWingR'].entries())actor.getObjectByName(key).rotation.set(-.46,0,(i?1:-1)*.13);
    }
    // The same three acorns are visible on the near side of the coat, in flight, and in the hollows.
    const placements=[
      {anchor:V(-.46,1.13,.40),x:-.42,z:.82,release:1.25,land:2.33,turn:-.28},
      {anchor:V(-.52,1.43,-.025),x:.56,z:.51,release:1.61,land:2.85,turn:.26},
      {anchor:V(-.60,.94,-.30),x:1.54,z:.80,release:1.98,land:3.39,turn:-.44}
    ];
    const heapIndex=bed.children.indexOf(heap),plantIndex=bed.children.indexOf(seedling);
    const leafIndices=leaves.map(({joint,side})=>({i:seedling.children.indexOf(joint),side}));
    const seeds=placements.map((spot,i)=>{
      const patch=i?bed.clone(true):bed,seed=i?acorn.clone(true):acorn;
      if(i)props.add(patch,seed);
      patch.position.set(spot.x,0,spot.z);patch.rotation.y=i*.39;patch.scale.setScalar(.67);
      patch.children[heapIndex].visible=false;
      const plant=patch.children[plantIndex];plant.visible=false;
      seed.scale.setScalar(.75);
      gait(spot.release);
      const from=props.worldToLocal(actor.localToWorld(spot.anchor.clone()));
      return {...spot,seed,plant,from};
    });

    // Air and windblown leaves travel in from offscreen before the coat releases the first acorn.
    const bands=[[-1,0xe5f6f0,0],[-.48,0xeaf9f1,.72],[.20,0xfffff4,.90],[1,0xd6f4ed,0]];
    const wisps=[[-.30,.96,.03],[.06,1.15,.17],[-.49,1.32,.29]].map(([offset,h,lag],i)=>{
      const ribbon=reedwaterRibbon(props,bands,(u,w,taper)=>{
        const ripple=.072*Math.sin(tau*u+i*.4)+.034*Math.sin(tau*2*u);
        return [1.24*u,ripple+w*.027*taper,.11*Math.sin(Math.PI*u)];
      });
      return {ribbon,offset,h,lag};
    });
    const leafMaterial=new T.MeshStandardMaterial({color:0xb0bc52,side:T.DoubleSide,roughness:.78});
    const leafShape=new T.Shape();leafShape.moveTo(-.102,0);leafShape.quadraticCurveTo(-.015,.079,.107,.012);
    leafShape.quadraticCurveTo(.020,-.069,-.102,0);
    const leafGeo=new T.ShapeGeometry(leafShape);
    const gustLeaves=Array.from({length:5},(_,i)=>{
      const leaf=new T.Mesh(leafGeo,leafMaterial);leaf.scale.setScalar(.73+.16*(i%3));props.add(leaf);return leaf;
    });
    return t=>{
      gait(t);
      wisps.forEach(({ribbon,offset,h,lag})=>{
        const age=t-.27-lag;
        ribbon.visible=age>0&&age<2.53;
        ribbon.position.set(-3.53+2.24*age+offset,h+.18*Math.sin(age*2.5),.49+.07*Math.sin(age*3));
        ribbon.material.opacity=ramp(age,0,.24)*(1-ramp(age,1.91,2.53));
      });
      gustLeaves.forEach((leaf,i)=>{
        const age=t-.22-i*.10;
        leaf.visible=age>0&&age<2.91;
        leaf.position.set(-2.79+age*(1.92+i*.09),.90+i*.09+.19*Math.sin(3.3*age+i),.34+.14*Math.cos(2*age+i));
        leaf.rotation.set(.44*Math.cos(age*5+i),age*3.8+i,.66*Math.sin(age*4.3+i));
      });
      for(const [i,{anchor,x,z,release,land,turn,from,seed,plant}] of seeds.entries()){
        const f=clamp((t-release)/(land-release),0,1),settle=ramp(t,land+.08,land+.48);
        seed.visible=settle<1;
        if(t<release)seed.position.copy(props.worldToLocal(actor.localToWorld(anchor.clone())));
        else{
          const forward=1-(1-f)**1.70;
          seed.position.set(lerp(from.x,x,forward),lerp(from.y,.10,f*f)+(.22+.035*i)*Math.sin(Math.PI*f)-.17*settle,
            lerp(from.z,z,forward)+.10*Math.sin(Math.PI*f));
        }
        seed.rotation.set(.17*Math.sin(f*Math.PI),.27*i,turn+f*(1.15+i*.19));
        const rise=ramp(t,land+.56,land+1.72);
        plant.visible=rise>0;plant.scale.setScalar(1.48*rise);
        for(const {i:child,side} of leafIndices)plant.children[child].rotation.z=side*.81*(1-ramp(t,land+.89,land+1.82));
      }
    };
  }
  function water({props,actor,body,feet,reset,stride,clock,ambientWaves,wet,upper,lower,paw,ripple,col,positions,grains,thing}){
    [upper,lower,paw,ripple].forEach(mesh=>mesh.visible=false);
    const mud=new T.Color(0x795237),blue=new T.Color(0x177dec),tone=new T.Color();
    wet.color.set(0xffffff);wet.envMapIntensity=.62;
    const stones=Array.from({length:21},(_,i)=>{
      const a=i*2.39996,r=Math.sqrt((i+.6)/21)*.88,sz=.046+.023*(i%3);
      const m=thing('stone',i%3?0x6195a6:0x758fa5,.03+1.54*r*Math.cos(a),.073,.77+.65*r*Math.sin(a),sz*1.34,.010,sz);
      m.rotation.y=a;return {m,sz};
    });
    const silt=feet.flatMap((foot,i)=>Array.from({length:12},(_,k)=>{
      const a=k*2.39996,r=.020+.009*(k%3),geom=new T.IcosahedronGeometry(r,0);
      const m=new T.Mesh(geom,new T.MeshStandardMaterial({color:k%2?0x73593b:0x9c7850,roughness:.90}));
      m.position.set(.23*Math.cos(a),-.018+.064*Math.sin(a*3),.23*Math.sin(a));foot.add(m);
      return {m,at:.26+k*.15+i*.13};
    }));
    const xAt=t=>-1.63+.72*t,zAt=x=>.76+.10*Math.sin(1.8*x);
    function clarity(x,z,t){
      const at=(x+1.63)/.72;
      const age=t-at,dist=Math.abs(z-zAt(x));
      return ramp(age-.75*dist,.02,.53)*ramp(t,.30,.87);
    }
    return t=>{
      reset();clock.value=t;ambientWaves.forEach(draw=>draw(t));
      const x=xAt(t),depth=ramp(x,-1.73,-1.2)*(1-ramp(x,1.29,1.76));
      actor.position.set(x,-.195*depth+.014*Math.sin(7*t)**2,zAt(x));actor.rotation.y=1.26;
      body.rotation.z=.034*Math.sin(7*t);stride(.72*t);
      for(let i=0;i<col.count;i++){
        tone.copy(mud).lerp(blue,clarity(positions[i*3],positions[i*3+2],t));
        col.setXYZ(i,tone.r,tone.g,tone.b);
      }
      col.needsUpdate=true;
      for(const m of grains)m.visible=clarity(m.position.x,m.position.z,t)<.59;
      for(const {m,sz} of stones){
        const reveal=clarity(m.position.x,m.position.z,t);
        m.visible=reveal>.60;m.scale.y=sz*.18*reveal;
      }
      for(const {m,at} of silt)m.scale.setScalar(ramp(t,at,at+.48));
    };
  }

  function cart({props,actor,body,wagon,collar,reset,stride,localPoint,obj,group}){
    const worker=visitor(props,obj,group,0x307e87);
    const brass=new T.MeshStandardMaterial({color:0xf9c25b,roughness:.31,metalness:.40});
    // Close the breast strap behind the shoulders so the empty harness can be held,
    // lifted over Blicket's tapered head, and lowered into place as one object.
    function strap(points,r,color){
      const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points),32,r,10,false);
      const belt=new T.Mesh(tube,new T.MeshStandardMaterial({color,roughness:.65}));
      belt.castShadow=true;collar.add(belt);
    }
    strap([V(-.63,.71,-.03),V(-.55,.74,-.28),V(-.31,.75,-.44),V(0,.76,-.48),
      V(.31,.75,-.44),V(.55,.74,-.28),V(.63,.71,-.03)],.047,0x985325);
    for(const side of [-1,1]){
      strap([V(side*.44,.80,.38),V(side*.46,.98,.27),V(side*.55,1.00,-.04),
        V(side*.49,.91,-.28),V(side*.42,.74,-.37)],.034,0xa96a34);
    }
    // Each harness ring has its own loose trace. The visitor threads its free end through
    // the eye on the corresponding cart shaft, passes it back round the rim and pulls it tight.
    const ropeMat=new T.MeshStandardMaterial({color:0xf1be70,roughness:.84});
    const twineMat=new T.MeshStandardMaterial({color:0x96633a,roughness:.89});
    const pipe=new T.CylinderGeometry(1,1,1,9),links=48;
    const knotPath=new T.CatmullRomCurve3([
      V(-.010,-.003,.036),V(-.006,.004,-.025),V(.027,.020,-.051),V(.068,.035,-.044),
      V(.084,.039,.006),V(.061,.040,.047),V(.021,.017,.048),V(.017,-.006,.015),
      V(.045,-.030,-.016),V(.095,-.060,.013)
    ]);
    function makeTrace(side){
      const harnessRing=new T.Mesh(new T.TorusGeometry(.089,.017,10,38),brass);
      collar.add(harnessRing);harnessRing.position.set(-side*.664,.744,.11);
      harnessRing.rotation.y=-side*1.17;
      const eye=new T.Mesh(new T.TorusGeometry(.071,.014,10,32),brass);
      wagon.g.add(eye);eye.position.set(.86,.582,side*.30);eye.rotation.y=-.22;
      const ferrule=obj(wagon.g,'ball',0xba873e,.86,.521,side*.30,.052,.038,.054);
      ferrule.castShadow=true;
      const cord=[],ply=[];
      for(let i=0;i<links;i++)for(const [arr,material] of [[cord,ropeMat],[ply,twineMat]]){
        const m=new T.Mesh(pipe,material);props.add(m);arr.push(m);
      }
      function segment(mesh,a,b,r){
        const d=b.clone().sub(a);mesh.visible=d.lengthSq()>.000001;
        mesh.position.copy(a).lerp(b,.5);mesh.scale.set(r,d.length()+.002,r);
        if(mesh.visible)mesh.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
      }
      return (draw,wrap,cinch,taut,fitted)=>{
        const anchor=localPoint(harnessRing,V(0,-.061,.012));
        const flank=localPoint(collar,V(-side*.68,.68,-.37));
        const hanging=anchor.clone().add(V(-.07,-.60,.035*side));
        hanging.y=Math.max(.08,hanging.y);
        const loose=hanging.lerp(localPoint(collar,V(-side*.48,.35,side>0?-.69:-.88)),fitted);
        const tiedAt=f=>localPoint(eye,knotPath.getPoint(f));
        const tip=loose.clone().lerp(tiedAt(wrap),draw).add(V(.052*cinch,-.057*cinch,.013*cinch));
        const end=loose.clone().lerp(tiedAt(0),draw);
        const mid=flank.lerp(anchor.clone().lerp(end,.52),side>0?.76:.32);
        mid.y-=.25*(1-taut);
        mid.lerp(anchor.clone().lerp(end,.50).add(V(-.025,-.025,.016*side)),1-fitted);
        function trace(u){
          if(u<=.72){
            const f=u/.72;
            return anchor.clone().lerp(mid,f).lerp(mid.clone().lerp(end,f),f);
          }
          const f=(u-.72)/.28;
          if(f<.85)return loose.clone().lerp(tiedAt(wrap*f/.85),draw);
          return loose.clone().lerp(tiedAt(wrap),draw).lerp(tip,(f-.85)/.15);
        }
        const parameter=n=>n<=22?.72*n/22:.72+.28*(n-22)/(links-22);
        const twist=f=>V(.009*Math.sin(f*tau*8),.014*Math.cos(f*tau*8),.011*Math.sin(f*tau*8));
        for(let i=0;i<links;i++){
          const u=parameter(i),v=parameter(i+1),a=trace(u),b=trace(v);
          segment(cord[i],a,b,.021);segment(ply[i],a.add(twist(u)),b.add(twist(v)),.0065);
        }
        return tip.add(V(-.017,.028,.020));
      };
    }
    const nearRope=makeTrace(1),farRope=makeTrace(-1);
    return t=>{
      reset();
      const lift=ramp(t,.19,.91),over=ramp(t,.84,1.32),lower=ramp(t,1.36,1.93);
      const travel=1.00*(Math.max(0,t-4.42)-.14*ramp(t,4.42,4.70));
      const cartTravel=Math.max(0,travel-.15),taut=ramp(travel,0,.15);
      actor.position.set(.18+travel,.012*Math.sin(9*travel)**2,.04);actor.rotation.y=1.04;
      stride(travel,ramp(travel,0,.15));body.rotation.x=.058*taut;
      collar.rotation.copy(actor.rotation);collar.rotateX(body.rotation.x);
      collar.rotateZ(.69*(1-lift));collar.rotateX(.39*(1-over));
      const center=V(-.82,1.08,1.04).lerp(V(-.33,1.98,1.09),lift)
        .lerp(V(actor.position.x,1.98,.04),over);
      const restCenter=V(0,.77,0).applyQuaternion(collar.quaternion).add(actor.position);
      center.lerp(restCenter,lower);
      collar.position.copy(center).sub(V(0,.77,0).applyQuaternion(collar.quaternion));
      wagon.g.position.set(-1.73+cartTravel,0,.055);wagon.wheels.forEach(w=>w.rotation.z=-cartTravel/.23);

      const close=ramp(t,.24,1.26),atCart=ramp(t,1.88,2.50),cross=ramp(t,2.76,3.50);
      const retreat=ramp(t,4.16,4.96);
      worker.root.position.set(-1.24+.64*close+.02*atCart-.68*retreat,
        .021+.065*lift*(1-lower)+.016*Math.sin(Math.PI*(atCart+cross+retreat)*2)**2,
        1.01-.78*atCart-.84*cross-.37*retreat);
      worker.root.scale.setScalar(1.06);worker.root.rotation.y=lerp(.78+.15*close,-1.02,atCart)+.36*cross+.30*retreat;
      worker.root.rotation.z=.095*close*(1-retreat);
      worker.walk((close+atCart+cross+retreat)*tau);
      const nearHand=nearRope(ramp(t,2.23,2.53),ramp(t,2.53,2.91),ramp(t,2.91,3.02),taut,lower);
      const farHand=farRope(ramp(t,3.33,3.65),ramp(t,3.65,4.08),ramp(t,4.08,4.21),taut,lower);
      const nearPalm=localPoint(collar,V(-.51,.84,.31)).lerp(nearHand,ramp(t,1.94,2.23));
      worker.arms[1](nearPalm.lerp(worker.at(.23,.73,.12),ramp(t,3.02,3.26)));
      const support=localPoint(collar,V(-.46,.78,-.33));
      support.lerp(worker.at(-.23,.68,.11),ramp(t,1.93,2.26)).lerp(farHand,ramp(t,2.99,3.33));
      const cue=ramp(t,4.22,4.48)*(1-ramp(t,4.62,5.02));
      worker.arms[0](support.lerp(worker.at(-.23,.73+.43*cue,.12+.29*cue),ramp(t,4.21,4.47)));
    };
  }

  function dig({parent,pose,left,right,sand,mesh,rabbit,clump,pellets,offsets,burrow,seedlings,grow}){
    const patch=V(.77,.027,.92),period=.84,first=.29;
    burrow.position.set(-1.09,.032,.86);
    clump.position.copy(patch);
    seedlings.position.copy(patch);seedlings.position.y=.279;

    // Each digging stroke releases the soil at the near paw. Most lands in a broad
    // bank behind Fep; the rabbit happens to leave its pellets on the far end.
    const palmEnd=V(-.41,.23,1.20),bursts=[],chips=[];
    const grit=new T.IcosahedronGeometry(1,0),ochre=sand.clone();ochre.color.set(0xc69a66);
    for(let stroke=0;stroke<7;stroke++){
      const start=first+period*stroke,land=start+.48;
      const far=stroke>0&&stroke<5;
      bursts.push({land,far});
      for(let i=0;i<36;i++){
        const u=(i+.5)/36,a=i*2.4+stroke,reach=far?.22+1.08*u:.043+.40*u;
        const spread=V(.077*Math.cos(a),.028*Math.sin(a*3),.069*Math.sin(a));
        const to=V(-.14+reach+.086*Math.cos(a),.065,.94+.17*Math.sin(a));
        const size=i%5===0?.041:.009+.014*((i*3+stroke*2)%7)/6;
        const chip=mesh(parent,grit,i%3?ochre:sand);
        const when=start-.095+u*.106;
        const from=rake(when,0,true).add(spread);
        chips.push({chip,from,to,size,spread,start:when,flight:.37+.19*u,lift:.12+.15*u,angle:a});
      }
    }
    // A single irregular fan of deposited earth grows around the stationary pellets.
    const positions=[],uv=[],faces=[],heights=[],weights=[],sectors=42,rings=13;
    for(let j=0;j<=rings;j++)for(let i=0;i<=sectors;i++){
      const a=tau*i/sectors,r=j/rings,edge=1+.045*Math.sin(3*a)+.026*Math.cos(7*a);
      const x=.47+1.00*r*edge*Math.cos(a),z=.93+.46*r*edge*Math.sin(a);
      const h=(1-r*r)**1.27*(.15+.24*ramp(x,-.12,.77))*(1+.032*Math.sin(x*27+z*15));
      positions.push(x,.028,z);uv.push(x*2,z*2);heights.push(h);weights.push(ramp(x,.10,.46));
      if(i&&j){const n=j*(sectors+1)+i;faces.push(n-1,n-sectors-2,n,n,n-sectors-2,n-sectors-1);}
    }
    const bankGeo=new T.BufferGeometry(),verts=new T.Float32BufferAttribute(positions,3);
    bankGeo.setAttribute('position',verts);bankGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));bankGeo.setIndex(faces);
    const earth=sand.clone();earth.color.set(0xae8b62);
    const bank=mesh(parent,bankGeo,earth);
    function rake(t,delay,near){
      let f=((t-first-delay)/period+2)%1;
      const front=V(-1.22,.093,near?1.18:.59);
      const back=near?palmEnd:V(-.42,.19,.62);
      if(f<.51){
        const u=ramp(f,0,.51);
        return back.clone().lerp(front,u).add(V(0,.17*Math.sin(Math.PI*u),0));
      }
      f=ramp(f,.51,1);
      return front.lerp(back,f).add(V(0,-.065*Math.sin(Math.PI*f),0));
    }
    return t=>{
      const beat=(t-first)*tau/period;
      pose(-.61+.027*Math.sin(beat),.025,.54,-1.14,.44+.105*Math.sin(beat),.88);
      left(rake(t,.20,false));right(rake(t,0,true));
      const leave=ramp(t,.81,2.08),hop=Math.sin(leave*Math.PI*3);
      rabbit.position.set(patch.x+.41+2.92*leave,.18*Math.abs(hop),patch.z+.13);
      rabbit.rotation.set(-.09*hop,1.20,0);rabbit.visible=leave<1;
      pellets.forEach((pellet,i)=>{
        const start=.06+.053*i,u=clamp((t-start)/.29,0,1),[x,y,z]=offsets[i];
        pellet.visible=t>=start;
        pellet.position.set(x*.96+.04*(1-u),.076+y*.65+.32*(1-u*u),z*.92+.03*(1-u));
      });
      let deposited=0,nearSoil=0;
      for(const {land,far} of bursts){
        const amount=ramp(t,land-.12,land+.20);
        if(far)deposited+=amount/4;
        nearSoil+=amount/7;
      }
      bank.visible=nearSoil>0;
      for(let i=0;i<verts.count;i++)verts.setY(i,.015+heights[i]*lerp(nearSoil,deposited,weights[i]));
      verts.needsUpdate=true;bankGeo.computeVertexNormals();
      for(const {chip,from,to,size,spread,start,flight,lift,angle} of chips){
        const age=t-start,f=clamp(age/flight,0,1);
        chip.visible=age>-.23&&age<flight+.20;
        if(!chip.visible)continue;
        if(age<0)chip.position.copy(rake(t,0,true)).add(spread);
        else{
          chip.position.copy(from).lerp(to,f);chip.position.y+=4*lift*f*(1-f);
        }
        chip.rotation.set(angle+2.8*f,angle*.3+3*f,0);
        const r=size*ramp(age,-.23,-.14)*(1-ramp(age,flight,flight+.20));chip.scale.set(1.7*r,.42*r,r);
      }
      grow(t-.21);
    };
  }

  function filter({actor,parent,pose,visitor,atVisitor,sleeve,forearm,hand,join,oval,group,tube,paint,mesh,shapes,rockPaint}){
    const rub=1.25,anchor=V(.666,1.016,.095);
    const jag=mesh(parent,shapes.rock,rockPaint[2],0,0,0,.29,.55,.194);
    jag.rotation.z=-.29;
    function pass(t){
      pose(.44-.54*t-.34*Math.max(0,t-1.4)**2,.025*Math.sin(t*7)**2,.37,-1.22,.026*Math.sin(t*5));
      actor.getObjectByName('FepArm1').rotation.x=.12*Math.sin(t*7);
    }
    // The shoulder nearest the camera brushes a projecting facet; trace the same tuft from the rock to the bare face.
    pass(rub);
    const snag=actor.localToWorld(anchor.clone());
    jag.position.set(snag.x-.07,snag.y-.54,snag.z-.18);
    mesh(parent,shapes.rock,rockPaint[1],snag.x,snag.y-.14,snag.z-.066,.105,.17,.082);
    const tuft=group(parent),palette=[0xffb9d3,0xffecdb,0xcc6594];
    oval(tuft,palette[0],0,0,0,.128,.086,.030);
    for(let i=0;i<19;i++){
      const y=-.066+.0071*i,x=.061*Math.sin(i*2.4);
      tube(tuft,[V(-.111+x*.15,y,-.002),V(x*.35,y+.016,.026),V(.108+x*.38,y+.017*Math.cos(i),.006)],.006,paint(palette[i%3]));
    }
    const particles=Array.from({length:14},(_,i)=>{
      const r=.009+(i%3)*.003;
      return oval(parent,i%2?0xe7b45e:0xffdb88,0,0,0,r,r,r);
    });
    return t=>{
      pass(t);
      visitor.position.set(1.25-.66*ramp(t,1.37,2.28)+.28*ramp(t,2.73,3.85),.01,.44);
      visitor.rotation.y=-.42+.35*ramp(t,2.83,4.04);
      const pickup=ramp(t,1.60,2.44),carry=ramp(t,2.52,3.52),press=ramp(t,3.52,3.94);
      const face=atVisitor(0,1.277,.291);
      const piece=t<rub?actor.localToWorld(anchor.clone()):snag.clone();
      const lifted=face.clone().add(V(-.045,-.035,.125));
      piece.lerp(lifted,carry).lerp(face,press);
      tuft.position.copy(piece);tuft.rotation.set(0,visitor.rotation.y,.25*(1-press));
      // The visitor keeps a fingertip at the edge while the spores catch on the exposed fibers.
      const grip=tuft.localToWorld(V(-.119,-.045,.012));
      hand.position.copy(atVisitor(-.265,.684,.13)).lerp(grip,pickup);
      const palm=hand.position;
      const shoulder=atVisitor(-.216,.965,.038),elbow=shoulder.clone().lerp(palm,.53).add(V(-.05,-.11,.069));
      join(sleeve,shoulder,elbow,.096);join(forearm,elbow,palm,.070);hand.position.copy(palm);
      particles.forEach((p,i)=>{
        const start=4.08+i*.055,f=clamp((t-start)/.64,0,1);
        p.visible=t>start;
        const angle=i*2.39996,rad=.091*Math.sqrt((i+.4)/14);
        const x=rad*Math.cos(angle),y=.67*rad*Math.sin(angle);
        const surface=.030*Math.sqrt(1-(x/.128)**2-(y/.086)**2);
        p.position.copy(tuft.localToWorld(V(x,y,surface+.007))).add(V(-.69*(1-f),.08*(1-f),.46*(1-f)));
      });
    };
  }
  return {pollen,medicine:rig=>makeShellMedicine(rig,visitor),seed,water,cart,dig,filter};
})();
