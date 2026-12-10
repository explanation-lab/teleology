// A separate object for learning the controls. Nothing here appears in either visit.
function makePractice(){
  const {v,group,mesh,box,casting,oval,feature,marker,pulse}=Model,T=THREE;
  const scene=new T.Scene();
  scene.background=new T.Color(0xdae9e3);
  scene.fog=new T.Fog(0xdae9e3,10,28);
  scene.add(new T.HemisphereLight(0xfffcf3,0xb7c6bb,1.65));
  const sun=new T.DirectionalLight(0xffe4bd,2.2);sun.position.set(-3,7,5);scene.add(sun);
  const ground=box(scene,0xc3dcd4,0,-.065,0,80,.12,80);
  const base=mesh(scene,new T.CylinderGeometry(1.45,1.52,.21,80),0x97b8a9,0,.10,0);
  const object=group(scene,0,.22,0),green=0x217e77,lip=0xf5d196;
  casting(object,green,0,.35,-.40,1.54,.68,.13);
  for(const x of [-.72,.72])casting(object,green,x,.35,0,.12,.68,.90,.04);
  casting(object,green,0,.30,.41,1.54,.57,.14);
  casting(object,0x244f56,0,.36,0,1.34,.08,.78,.035);
  for(const [i,c] of [0xe89b71,0xecd77c,0xb3a1ca].entries()){
    const tile=casting(object,c,(i-1)*.41,.46,.03,.33,.12,.54,.04);tile.rotation.y=(i-1)*.085;
  }
  const lid=feature(group(object,0,.68,-.44),"lid");
  casting(lid,lip,0,.065,.45,1.60,.13,.96);
  casting(lid,0xe6ac61,0,.142,.45,1.40,.065,.77,.05);
  const knob=feature(group(object,0,.33,.53),"switch");
  oval(knob,0x224e56,0,0,0,.247,.247,.095);
  const signal=oval(knob,0xcf604a,0,0,.064,.197,.197,.088);
  signal.material=signal.material.clone();signal.material.emissive.set(0xffd450);
  return {scene,site:v(),object,anchors:{lid:marker(lid,.25,.18,.49),switch:marker(knob,0,0,.14)},
    tick(id,u){const p=pulse(u);lid.rotation.x=id==="lid"?-1.80*p:0;
      signal.material.emissiveIntensity=id==="switch"?p*1.3:0;signal.position.z=.064-(id==="switch"?.05*p:0);},
    framing(){return {look:v(0,.70,0),width:3.25,height:2.55,angle:.19,lift:.54};}};
}
