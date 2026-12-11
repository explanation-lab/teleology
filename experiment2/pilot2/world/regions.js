// Work in square screen cells so every feature has the same active area at a given viewport,
// regardless of model topology, distance, input device, or which side is facing the viewer.
function makeDiscoveryRegions(renderer,scene,camera){
  const T=THREE,layer=5,quota=154;
  const target=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const ink=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false});
  const depth=new T.MeshBasicMaterial({color:0,side:T.FrontSide,fog:false,toneMapped:false});
  const black=new T.Color(0),point=new T.Vector3();
  let pixels,labels,ids=[],cols=0,rows=0,cell=1;
  const centers=new Map();
  function prepare(object){object.traverse(n=>{if(n.isMesh)n.layers.enable(layer);});}
  function layout(station,width,height){
    cell=Math.max(2,Math.min(width,height)/160);
    const w=Math.ceil(width/cell),h=Math.ceil(height/cell);
    if(cols!==w||rows!==h){
      cols=w;rows=h;target.setSize(w,h);pixels=new Uint8Array(w*h*4);labels=new Uint8Array(w*h);
    }
    const oldLayer=camera.layers.mask,previous=renderer.getRenderTarget(),background=scene.background;
    const material=scene.overrideMaterial,autoClear=renderer.autoClear,autoShadow=renderer.shadowMap.autoUpdate;
    try{
      renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);
      scene.background=black;scene.overrideMaterial=depth;renderer.render(scene,camera);
      scene.background=null;renderer.autoClear=false;camera.layers.set(layer);scene.overrideMaterial=ink;
      renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    }finally{
      renderer.setRenderTarget(previous);camera.layers.mask=oldLayer;scene.background=background;
      scene.overrideMaterial=material;renderer.autoClear=autoClear;renderer.shadowMap.autoUpdate=autoShadow;
    }
    ids=Object.keys(station.anchors);labels.fill(0);centers.clear();
    const inside=[];
    // Erode the raster by one cell so that a selectable cell lies on the model.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=(h-1-y)*w+x;
      if(pixels[i*4]&&pixels[(i+1)*4]&&pixels[(i-1)*4]&&pixels[(i+w)*4]&&pixels[(i-w)*4])inside.push(y*w+x);
    }
    const seeds=ids.map((id,index)=>{
      station.anchors[id].getWorldPosition(point).project(camera);
      return {id,index,x:(1+point.x)*w/2,y:(1-point.y)*h/2};
    });
    const count=Math.min(quota,Math.floor(inside.length/ids.length));
    function assign(group,cells){
      if(group.length===1){
        const seed=group[0],d=i=>((i%w)+.5-seed.x)**2+(Math.floor(i/w)+.5-seed.y)**2;
        cells.sort((a,b)=>d(a)-d(b));
        for(let k=0;k<count;k++)labels[cells[k]]=seed.index+1;
        if(count){
          const patch=cells.slice(0,count);
          const cx=patch.reduce((sum,i)=>sum+i%w,0)/count,cy=patch.reduce((sum,i)=>sum+Math.floor(i/w),0)/count;
          const distance=i=>(i%w-cx)**2+(Math.floor(i/w)-cy)**2;
          const center=patch.reduce((best,i)=>distance(i)<distance(best)?i:best);
          centers.set(seed.id,{x:((center%w)+.5)*width/w,y:(Math.floor(center/w)+.5)*height/h});
        }
        return;
      }
      const span=axis=>Math.max(...group.map(s=>s[axis]))-Math.min(...group.map(s=>s[axis]));
      const vertical=span("y")>span("x"),key=vertical?"y":"x";
      const n=Math.floor(group.length/2),cut=Math.floor(cells.length*n/group.length);
      group.sort((a,b)=>a[key]-b[key]);
      cells.sort(vertical?(a,b)=>a-b:(a,b)=>(a%w)-(b%w)||a-b);
      assign(group.slice(0,n),cells.slice(0,cut));assign(group.slice(n),cells.slice(cut));
    }
    assign(seeds,inside);
    return {centers,count,area:count*width*height/(w*h)};
  }
  function hit(x,y,width,height){
    const col=Math.floor(x*cols/width),row=Math.floor(y*rows/height);
    return col>=0&&row>=0&&col<cols&&row<rows?ids[labels[row*cols+col]-1]||null:null;
  }
  function paintPreview(canvas){
    canvas.width=cols;canvas.height=rows;
    const ctx=canvas.getContext("2d"),image=ctx.createImageData(cols,rows);
    const colors=[[247,187,68],[92,213,240],[244,125,155],[168,214,99],[169,145,247],[249,151,88],[103,222,185]];
    for(let i=0;i<labels.length;i++)if(labels[i]){
      const id=labels[i],edge=labels[i-1]!==id||labels[i+1]!==id||labels[i-cols]!==id||labels[i+cols]!==id;
      image.data.set(edge?[32,29,26,215]:[...colors[id-1],136],4*i);
    }
    ctx.putImageData(image,0,0);
  }
  return {prepare,layout,hit,paintPreview};
}
