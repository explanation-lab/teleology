// From this directory: node render.cjs [directory for preview frames]
// Requires Playwright Chromium and FFmpeg. Examples of environment overrides:
// CHROMIUM_PATH, FFMPEG_PATH. With no directory argument, writes both 6 s MP4s here.
const fs = require("node:fs/promises"), path = require("node:path"), os = require("node:os");
const {spawnSync} = require("node:child_process");
const {chromium} = require("playwright");
const study = path.resolve(__dirname, "../.."), preview = process.argv[2];
const width = preview ? 960 : 1600, height = preview ? 540 : 900;
function insert(source, marker, before) {
  if (source.split(marker).length !== 2) throw Error("The meadow authoring source has changed: " + marker);
  return source.replace(marker, () => before + marker);
}
(async()=>{
  // Extend only the in-memory authoring scene. Both participant movies remain the reference cuts.
  let scene = await fs.readFile(path.join(study,"author/scene.js"),"utf8");
  scene = insert(scene,"      show(visible){bed.visible=dust.visible=visible;},","      dust,\n");
  scene = insert(scene,"  function drawPose(id,t){",`  const stageAlternates = makeZorpAlternates({
    scene,zorp,head,tail,left,right,leftArm,rightArm,upperArm,forearm,paw,meadowFlowers,
    sewing,sleeve,needle,stitches,thread,stems,segment
  });\n`);
  scene = insert(scene,"    shadow.position.set(zorp.position.x","    stageAlternates(id,t);\n");
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:["--enable-unsafe-swiftshader"]});
  const temp = preview || await fs.mkdtemp(path.join(os.tmpdir(),"zorp-comparison-"));
  await fs.mkdir(temp,{recursive:true});
  try {
    const page=await browser.newPage({viewport:{width,height}});
    page.on("pageerror",e=>console.error(e));
    await page.route("http://comparison.test/**",async route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      if(file==="studio"){
        await route.fulfill({contentType:"text/html",body:`<!doctype html><meta charset="utf-8"><canvas></canvas>
          <script src="/vendor/three-0.160.1.min.js"></script><script src="/vendor/gltf-loader.min.js"></script>
          <script src="/appearance.js"></script><script src="/comparisons/zorp/alternates.js"></script><script src="/author/scene.js"></script>`});
      } else if(file==="author/scene.js")await route.fulfill({contentType:"application/javascript",body:scene});
      else if(file==="favicon.ico")await route.fulfill({status:204,body:""});
      else await route.fulfill({path:path.join(study,file)});
    });
    for (const shot of ["E1","H1"]) {
      await page.goto("http://comparison.test/studio");
      await page.evaluate(async({width,height})=>{
        const renderer=new THREE.WebGLRenderer({canvas:document.querySelector("canvas"),antialias:true,preserveDrawingBuffer:true});
        renderer.setSize(width,height,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
        window.stage=await createMeadowScene(renderer,"/author/meadow.glb");stage.resize(width,height);
      },{width,height});
      const times=preview?[0,.65,1.1,1.5,2.15,2.8,3.4,4.12,4.7,5.2,5.87]:Array.from({length:144},(_,i)=>i/24);
      for(const [i,t] of times.entries()){
        const data=await page.evaluate(({shot,t})=>{stage.draw(shot,t);return document.querySelector("canvas").toDataURL("image/jpeg",.97).split(",")[1];},{shot,t});
        await fs.writeFile(path.join(temp,shot+"-"+String(i).padStart(3,"0")+".jpg"),Buffer.from(data,"base64"));
      }
      if(!preview){
        const result=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",["-loglevel","error","-y","-framerate","24","-i",path.join(temp,shot+"-%03d.jpg"),"-an","-c:v","libx264","-preset","fast","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",path.join(__dirname,shot+"-after.mp4")],{stdio:"inherit"});
        if(result.status!==0)throw Error("Could not encode "+shot);
      }
      console.log("Rendered",shot);
    }
  } finally {await browser.close();if(!preview)await fs.rm(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
