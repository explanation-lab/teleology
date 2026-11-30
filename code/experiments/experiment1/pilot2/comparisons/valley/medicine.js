// The review cut follows one matte shell flake from an upper scute into a specimen jar.
function makeShellMedicine({props,actor,head,localPoint,obj,group},visitor){
  const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const {lerp,smoothstep:ramp}=T.MathUtils;
  function material(color,roughness){
    return new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
  }
  function mesh(parent,geometry,paint){
    const m=new T.Mesh(geometry,paint);parent.add(m);m.castShadow=m.receiveShadow=true;return m;
  }
  function lathe(parent,profile,paint){
    return mesh(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56),paint);
  }
  function rest(){
    actor.position.set(-.68,.51,-.065);
    actor.rotation.set(0,-1.15,-.026,'YXZ');
    head.rotation.x=0;
  }
  rest();actor.updateWorldMatrix(true,true);
  // Fit the whole patch to the actual shell triangles, including the raised scutes.
  const location=localPoint(actor,V(.29,0,.16)),caster=new T.Raycaster();
  const down=V(0,-1,0);
  function shellY(x,z){
    caster.set(props.localToWorld(V(location.x+x,3,location.z+z)),down);
    const hit=caster.intersectObject(actor,true)[0];
    if(!hit)throw Error('Shell patch misses the upper plate');
    return props.worldToLocal(hit.point).y;
  }
  location.y=shellY(0,0);

  // Three ridges, a jagged perimeter and a pale cut edge keep the flake visibly solid.
  const points=[],onScoop=[],colors=[],faces=[],sides=17;
  function vertex(x,z,thickness,color){
    points.push(x,shellY(x,z)-location.y+thickness,z);
    onScoop.push(x,thickness+.015*(z/.15)**2,z);
    const c=new T.Color(color);colors.push(c.r,c.g,c.b);
  }
  vertex(0,0,.024,0xae78d3);
  for(const [j,r] of [.40,.71,1,1].entries()){
    for(let i=0;i<sides;i++){
      const a=2*Math.PI*i/sides,edge=1+.12*Math.sin(3*a+.55)+.072*Math.cos(6*a);
      const x=.200*r*edge*Math.cos(a),z=-.148*r*edge*Math.sin(a);
      const palette=[0xc697db,0xbf8bd6,0xc797db,0xb988cf];
      vertex(x,z,[.024,.032,.024,.008][j],j===3?0x865aa4:palette[(i+2*j)%4]);
      const k=1+j*sides+i,next=1+j*sides+(i+1)%sides;
      if(!j)faces.push(0,k,next);
      else faces.push(k-sides,k,next,next,next-sides,k-sides);
    }
  }
  // Fine, uneven bands make the same dry flake recognizable in the jar.
  for(let row=0;row<4;row++){
    const begin=points.length/3,start=-.153+.017*(row%3),reach=.205+.015*(row%2);
    for(let i=0;i<=14;i++){
      const u=i/14,x=start+reach*u,z=-.077+.037*row+.028*Math.sin(2.4*u+.31*row)+.021*u;
      const width=.0006+.0026*Math.sin(Math.PI*u);
      for(const side of [-1,1])vertex(x,z+side*width,.037,0xe0bfeb);
      if(i){const j=begin+2*i;faces.push(j-2,j-1,j,j,j-1,j+1);}
    }
  }
  const chipGeo=new T.BufferGeometry();
  chipGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  chipGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));chipGeo.setIndex(faces);
  chipGeo.morphAttributes.position=[new T.Float32BufferAttribute(onScoop,3)];chipGeo.computeVertexNormals();
  const chipPaint=material(0xffffff,.94);chipPaint.vertexColors=true;
  const chip=mesh(props,chipGeo,chipPaint);
  const patchPaint=material(0xb58cbd,.86);patchPaint.vertexColors=true;
  const patch=mesh(props,chipGeo,patchPaint);patch.position.copy(location);patch.position.y-=.005;

  const jar=group(props),glass=new T.MeshPhysicalMaterial({color:0xd8f0ee,roughness:.12,
    transparent:true,opacity:.23,side:T.FrontSide,depthWrite:false});
  const wall=lathe(jar,[[.001,.018],[.222,.018],[.248,.047],[.248,.35],[.244,.41],
    [.252,.43],[.252,.454],[.227,.454],[.227,.429],[.231,.390],[.231,.055],[.001,.051]],glass);
  wall.castShadow=false;wall.renderOrder=3;
  const edgePaint=material(0xd1e9e3,.22);
  for(const [r,y,d] of [[.241,.449,.012],[.242,.417,.007],[.228,.037,.009]]){
    const rim=mesh(jar,new T.TorusGeometry(r,d,8,56),edgePaint);
    rim.rotation.x=Math.PI/2;rim.position.y=y;rim.castShadow=false;
  }
  const sticker=group(jar);sticker.rotation.y=.48;
  const paper=mesh(sticker,new T.CylinderGeometry(.250,.250,.146,30,1,true,-.59,1.18),material(0xfff4dc,.84));
  paper.position.y=.212;
  obj(sticker,'box',0x127563,0,.212,.253,.113,.034,.009);
  obj(sticker,'box',0x127563,0,.212,.254,.035,.109,.010);
  for(const [x,y,z,a,size] of [[-.052,.079,-.015,.43,.69],[.061,.116,.003,2.77,.64],[-.028,.143,.035,-.65,.70]]){
    const other=mesh(jar,chipGeo,chipPaint);other.position.set(x,y,z);
    other.rotation.set(.12,a,-.07);other.scale.setScalar(size);other.morphTargetInfluences[0]=1;
  }

  const worker=visitor(props,obj,group,0x367b7e);
  const support=obj(props,'stone',0xb89e79,.65,.025,-.09,.83,.225,.75);support.rotation.y=.18;
  const scoop=group(props),wood=material(0xb17840,.76);
  const bowl=lathe(scoop,[[.001,0],[.54,.004],[.83,.015],[1,.034],[1,.046],[.94,.051],
    [.78,.029],[.48,.018],[.001,.014]],wood);
  bowl.scale.set(.202,1,.163);
  for(const shift of [-.10,-.015,.088]){
    const ridge=Array.from({length:9},(_,i)=>{
      const u=i/8,x=-.14+.25*u,z=shift+.018*Math.sin(Math.PI*u);
      const r=Math.sqrt((x/.202)**2+(z/.163)**2);
      return V(x,.016+.037*r*r+.002,z);
    });
    const vein=mesh(scoop,new T.TubeGeometry(new T.CatmullRomCurve3(ridge),14,.002,5,false),material(0xd09a60,.85));
    vein.castShadow=false;
  }
  const handle=obj(scoop,'ball',0xa46b38,.33,.055,0,.25,.023,.037);handle.rotation.z=.065;
  obj(scoop,'ball',0x8b542c,.52,.068,0,.080,.030,.041);
  for(const z of [-.025,.023]){
    const grain=mesh(scoop,new T.TubeGeometry(new T.CatmullRomCurve3([V(.17,.048,z*.8),
      V(.28,.070,z),V(.40,.080,z*.74),V(.48,.081,z*.31)]),12,.0028,5,false),material(0xc99354,.80));
    grain.castShadow=false;
  }
  return t=>{
    rest();
    const approach=ramp(t,2.22,3.23),lift=ramp(t,3.23,3.84),carry=ramp(t,3.62,4.59);
    const pour=ramp(t,4.56,4.98),fall=ramp(t,4.91,5.26),withdraw=ramp(t,5.24,5.74);
    worker.root.position.set(.76-.17*approach+.16*carry,.196,-.09);
    worker.root.rotation.y=-.63+.28*carry;
    worker.root.rotation.z=.08+.13*approach*(1-carry);
    worker.root.scale.setScalar(1.05);
    const jarLift=.045*carry;
    jar.position.set(.61+.035*carry,.785+jarLift,.51);jar.rotation.y=-.26;
    const mouth=localPoint(jar,V(0,.45,0));
    const slide=location.clone().add(V(.005,.009,.014));
    const standby=V(.14,1.20,.57),hover=location.clone().add(V(.35,.125,.16));
    scoop.position.copy(standby).lerp(hover,ramp(t,2.13,2.74)).lerp(slide,ramp(t,2.72,3.23));
    scoop.position.add(V(.030,.21,.045).multiplyScalar(lift));
    scoop.position.lerp(mouth.clone().add(V(.060,.158,-.004)),carry);
    scoop.position.lerp(V(.18,1.08,.50),withdraw);
    scoop.rotation.set(-.06*(1-approach),.24+.78*carry-.54*withdraw,
      .02+.66*pour-.61*withdraw,'YXZ');
    worker.arms[0](localPoint(scoop,V(.476,.078,0)));
    worker.arms[1](localPoint(jar,V(.256,.193,.060)));

    // The shell and flake stay in place until the visitor lifts the scoop.
    chip.morphTargetInfluences[0]=ramp(t,3.23,3.50);
    chip.position.copy(location);chip.quaternion.identity();
    if(t>=3.23){
      const onBowl=localPoint(scoop,V(-.008-.103*pour,.009,0));
      chip.position.lerp(onBowl,ramp(t,3.23,3.39));
      const orientation=scoop.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-.23));
      chip.quaternion.slerp(orientation,ramp(t,3.23,3.61));
      if(t>=4.91){
        const rest=localPoint(jar,V(-.029,.186,.005));
        chip.position.lerp(rest,fall);
        chip.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.11,-.30,-.08)),fall);
      }
    }
  };
}
