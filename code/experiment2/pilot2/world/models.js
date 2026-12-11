// Small reusable modelling primitives, in Willow Valley's original Y-up coordinates.
const Model = (() => {
  const T=THREE, ball=new T.SphereGeometry(1,26,18), cube=new T.BoxGeometry(1,1,1);
  const post=new T.CylinderGeometry(1,1,1,24), paints=new Map();
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  function paint(color,metal=0) {
    const key=color+"/"+metal;
    if(!paints.has(key)) paints.set(key,new T.MeshStandardMaterial({color,roughness:metal?.38:.59,metalness:metal}));
    return paints.get(key);
  }
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(parent,geo,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geo,material.isMaterial?material:paint(material));
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function scaled(parent,geom,mat,x,y,z,w,h,d) {
    const m=mesh(parent,geom,mat,x,y,z);m.scale.set(w,h,d);return m;
  }
  const oval=(...a)=>scaled(a[0],ball,...a.slice(1));
  const box=(...a)=>scaled(a[0],cube,...a.slice(1));
  function beam(parent,mat,a,b,r) {
    const m=mesh(parent,post,mat);setBeam(m,a,b,r);return m;
  }
  function setBeam(m,a,b,r) {
    const axis=b.clone().sub(a);m.position.copy(a).lerp(b,.5);
    m.scale.set(r,Math.max(.001,axis.length()),r);
    if(axis.lengthSq()>.000001)m.quaternion.setFromUnitVectors(v(0,1,0),axis.normalize());
  }
  function tube(parent,mat,points,r,segments=28) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,8,false),mat);
  }
  // A bevelled metal casting. Dimensions are full extents including the softened lip.
  function casting(parent,mat,x,y,z,w,h,d,r=.09) {
    const bevel=Math.min(.024,w*.22,h*.22,d*.26);
    const s=new T.Shape(),l=-w/2+bevel,b=-h/2+bevel,R=-l,t=-b;
    r=Math.min(r,(R-l)/2,(t-b)/2);
    s.moveTo(l+r,b);s.lineTo(R-r,b);s.quadraticCurveTo(R,b,R,b+r);
    s.lineTo(R,t-r);s.quadraticCurveTo(R,t,R-r,t);s.lineTo(l+r,t);
    s.quadraticCurveTo(l,t,l,t-r);s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);
    const geo=new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});
    geo.translate(0,0,-(d-2*bevel)/2);return mesh(parent,geo,mat,x,y,z);
  }
  function marker(parent,x,y,z){return group(parent,x,y,z);}
  function feature(node,id){node.userData.part=id;return node;}
  function wood(color) {const m=ValleyFinish.surface("wood",2,1).clone();m.color.set(color);return m;}
  const ramp=(u,a,b)=>T.MathUtils.smoothstep(u,a,b);
  const pulse=(u,a=.04,b=.31,c=.70,d=.96)=>ramp(u,a,b)*(1-ramp(u,c,d));
  function waistMorph(object,widthAt,depthFraction){
    const geo=object.geometry.clone(),target=geo.clone(),pos=target.attributes.position;
    for(let i=0;i<pos.count;i++){
      const width=widthAt(pos.getY(i));
      pos.setXYZ(i,pos.getX(i)*width,pos.getY(i),pos.getZ(i)*(1-depthFraction*(1-width)));
    }
    target.computeVertexNormals();
    geo.morphAttributes.position=[pos];geo.morphAttributes.normal=[target.attributes.normal];
    object.geometry=geo;object.updateMorphTargets();
  }
  return {waistMorph,v,group,mesh,oval,box,beam,setBeam,tube,casting,marker,feature,wood,paint,ramp,pulse};
})();
