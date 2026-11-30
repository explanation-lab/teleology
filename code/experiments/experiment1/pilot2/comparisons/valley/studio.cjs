// Adapt the authoring studio in memory. Participant playback and the two earlier Zorp cuts
// continue to use their original files. Anchors fail loudly if a shared rig is renamed.
const fs=require('node:fs/promises'), path=require('node:path');
function index(source,key) {
  const at=source.indexOf(key);
  if(at<0 || source.indexOf(key,at+key.length)>=0)throw Error('Expected one studio anchor: '+key);
  return at;
}
function change(s,key,value){const at=index(s,key);return s.slice(0,at)+value+s.slice(at+key.length);}
function span(s,first,last,value){const start=index(s,first),end=index(s,last);if(end<=start)throw Error(first);return s.slice(0,start)+value+s.slice(end);}
async function sources(root){
  const files=new Map();
  async function adapt(file,fn){files.set(file,fn(await fs.readFile(path.join(root,file),'utf8')));}
  await adapt('author/studio.html',s=>change(s,'<script src="scene.js','<script src="../comparisons/valley/medicine.js"></script><script src="../comparisons/valley/poses.js"></script><script src="scene.js'));
  await adapt('author/scene.js',s=>{
    s=change(s,'show(visible){bed.visible=dust.visible=visible;}', 'dust,show(visible){bed.visible=dust.visible=visible;}');
    s=change(s,'  function drawPose(id,t){','  const wingPass=ReviewPoses.pollen({zorp,head,tail,left,right,leftArm,rightArm,upperArm,forearm,paw,scene,meadowFlowers,stems});\n  function drawPose(id,t){');
    return change(s,'    shadow.position.set(zorp.position.x','    if(id==="E1")wingPass(t);\n    shadow.position.set(zorp.position.x');
  });
  await adapt('author/reedwater.js',s=>{
    s=span(s,'      const lift=start=>','      const nose=localPoint',`      const breath=Math.sin(t*Math.PI*2/2.49);
      const exhale=start=>ramp(t,start,start+.23)*(1-ramp(t,start+.72,start+1.16));
      const blow=exhale(1.68)+exhale(4.17);
      actor.position.set(-.81,-.18+.009*breath,.17);actor.rotation.y=.91;
      head.rotation.x=-.032-.026*breath;
`);
    s=change(s,'p.x+.046*Math.sin','p.x+1.12*(1-ramp(t,0,1.16))+.046*Math.sin');
    s=change(s,'p.x+.048*Math.cos','p.x+1.12*(1-ramp(t,0,1.16))+.048*Math.cos');
    return s.slice(0,index(s,'  const source=V(.743,'))+
      '  return ReviewPoses.medicine({props,actor,head,localPoint,obj,group});\n}\n';
  });
  await adapt('author/pinewood.js',s=>{
    s=span(s,'  return t=>{\n    pose(t);','// The two stops',
      '  return ReviewPoses.seed({props,actor,bed,heap,acorn,seedling,leaves});\n}\n\n');
    s=change(s,'  const body=group(frame);','  const rider=group(props),body=group(rider);');
    s=s.replaceAll('obj(frame,"ball",','obj(rider,"ball",');
    s=change(s,'start=.963,end=.774','start=.879,end=.774');
    s=span(s,'    const mount=ramp(t,.32','    const bounce=',`    const mount=ramp(t,2.19,2.98),dismount=ramp(t,4.39,5.36),seat=mount*(1-dismount);
    const u=.999-.05*t,stride=(.999-u)*180,moving=1,crouch=1;
    placeOnPath(frame,u);
    placeOnPath(rider,lerp(t<3.5?start:end,u,seat));
    const approach=ramp(t,1.02,2.22),jog=Math.sin(approach*6*Math.PI);
    rider.translateZ(2.42*(1-approach));
    // Turn toward the passing animal around the traveler's feet at the stump.
    rider.translateX(-1.08);rider.translateZ(-.80);
    rider.rotateY(-Math.PI*(1-ramp(t,1.65,2.24)));
    rider.translateZ(.80);rider.translateX(1.08);
    rider.position.y+=.21*Math.sin(mount*Math.PI)+.032*jog*jog;
`);
    s=change(s,'ankle.z+=exitDistance+side*.14*Math.sin(walkPhase);','ankle.z+=exitDistance+side*(.14*Math.sin(walkPhase)-.13*jog);ankle.y+=.096*Math.max(0,side*jog);');
    s=change(s,'exitDistance=.88*dismount+1.37*walk','exitDistance=.88*dismount+.48*walk');
    return change(s,'frame.position.y+=bounce;actor.position.copy','frame.position.y+=bounce;rider.position.y+=seat*bounce;actor.position.copy');
  });
  await adapt('author/copper-ridge.js',s=>{
    s=span(s,'    const traces=','  if(id==="E4"){',
      '    return ReviewPoses.cart({props,actor,body,wagon,collar,reset,stride,localPoint,obj,group});\n  }\n');
    return span(s,'    const startX=-1.12','  if(id==="N4"){',
      '    return ReviewPoses.water({props,actor,body,feet,reset,stride,clock,ambientWaves,wet,upper,lower,paw,ripple,col,positions,grains,thing});\n  }\n');
  });
  await adapt('author/habitats.js',s=>{
    s=change(s,'    if(id==="N4"){\n      // Keep Blicket',`    if(id==="H2"){
      const reveal=ramp(t,2.45,4.15),aim=base.clone().add(V(-.31+.17*reveal,1.27-.09*reveal,.18));
      camera.position.copy(aim).add(V(-.76,2.02-.52*reveal,4.55+.24*reveal));camera.lookAt(aim);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan((.92+.16*reveal)/camera.position.distanceTo(aim)));
    }
    if(id==="N4"){
      // Keep Blicket`);
    s=change(s,'Math.max(1.21,1.64/aspect)','Math.max(1.31,1.77/aspect)');
    s=change(s,'id==="H4"?.30:0','id==="H4"?-1.32:0');
    s=change(s,'const follow=cart?-.59+.73*ramp(t,1.52,5.49):0','const follow=cart?-.52+1.34*ramp(t,4.14,5.98):0');
    // Raise the sightline during the hitch so both cart shafts and the two knots are visible.
    s=change(s,'camera.position.copy(base).add(V(intro?-1.89:follow+.025,intro?2.15:water?3.23:jump?2.11:1.77,intro?7.30:jump?6.36:4.90));',`const hitchView=cart?ramp(t,1.72,2.62):0;
      camera.position.copy(base).add(V(intro?-1.89:follow+.025-1.12*hitchView,intro?2.15:water?3.23:jump?2.11:1.77+2.44*hitchView,intro?7.30:jump?6.36:4.90-.62*hitchView));`);
    s=change(s,'water?1.44:1.24','water?1.44:cart?1.46:1.24');
    s=change(s,'jump?1.29:water?.76:.96','jump?1.29:water?.76:cart?1.09-.24*ramp(t,1.72,2.62):.96');
    s=change(s,'aim.add(V(-.33+1.12*arrival',`const stop=valley.groveTrail.getPoint(.774);
      aim.x=T.MathUtils.lerp(aim.x,stop.x,arrival);aim.z=T.MathUtils.lerp(aim.z,stop.z,arrival);
      aim.add(V(-.25-.64*(1-ramp(t,.75,1.88))+.42*arrival`);
    s=change(s,'add(V(.05,1.06,5.95))','add(V(.05-1.32*arrival,1.06+.61*arrival,5.95))');
    return s;
  });
  await adapt('author/echo-cave.js',s=>{
    s=change(s,'const grow=growSeedlings(burrow);','const seedlings=group(parent),grow=growSeedlings(seedlings);');
    s=span(s,'    return t=>{\n      const depart=ramp(t,.82','  // Only the imported',`    return ReviewPoses.dig({parent,pose,left,right,sand,mesh,rabbit,clump,pellets,offsets,burrow,seedlings,grow});
  }
`);
    s=change(s,'const reach=armRig(parent),visitor=','const visitor=');
    s=span(s,'    const mask=group(parent);','    const atVisitor=', '');
    s=span(s,'    return t=>{\n      const offer=','  const makers=',`    return ReviewPoses.filter({actor,parent,pose,visitor,atVisitor,sleeve,forearm,hand,join,oval,group,tube,paint,mesh,shapes,rockPaint});
  }
`);
    s=change(s,'    camera.updateProjectionMatrix();renderer.render',`    if(id==="H5"){
      const close=ramp(t,2.40,4.46),target=V(-.05+.85*close,.96+.28*close,.44);
      camera.position.copy(target).add(V(.06,.52-.32*close,5.15));camera.lookAt(target);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan((1.26-.62*close)/camera.position.distanceTo(target)));
    }
    camera.updateProjectionMatrix();renderer.render`);
    return s;
  });
  return files;
}
module.exports={sources};
