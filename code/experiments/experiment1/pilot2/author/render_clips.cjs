// node render_clips.cjs <studio URL> [--samples] [--only=A1,A2,world or B5,travel-A5]
const {chromium}=require("playwright");
const fs=require("node:fs/promises"),path=require("node:path"),os=require("node:os");
const {spawnSync}=require("node:child_process");
const source=new URL(process.argv[2]);source.searchParams.set("capture","1");
const only=process.argv.find(a=>a.startsWith("--only="))?.slice(7).split(",");
const portrait=process.argv.includes("--portrait"),tablet=process.argv.includes("--tablet");
const sample=process.argv.includes("--samples"),media=path.resolve(__dirname,"../media"),fps=24;
function encode(args) {
  const res=spawnSync(process.env.FFMPEG_PATH||"ffmpeg",["-loglevel","error","-y",...args],{stdio:"inherit"});
  if(res.status!==0)throw Error("FFmpeg failed.");
}
(async()=>{
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),"valley-frames-"));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--enable-unsafe-swiftshader"]});
  try {
    const page=await browser.newPage({viewport:portrait?{width:864,height:1152}:tablet?{width:1280,height:960}:{width:1600,height:900}});
    page.on("pageerror",e=>console.error(e));
    async function open(region){
      source.searchParams.set("animal",region==="world"?"A1":region);
      source.searchParams.set("shot",region==="world"?"valley":"intro");
      await page.goto(source.href);await page.evaluate(()=>window.sceneReady);
    }
    async function frame(id,t){
      const url=await page.evaluate(({id,t})=>{
        window.drawPose(id,t);return document.querySelector("canvas").toDataURL("image/jpeg",.96);
      },{id,t});return Buffer.from(url.split(",")[1],"base64");
    }
    await open("world");
    const {animals,times}=await page.evaluate(()=>({animals:ANIMALS.map(a=>({id:a.id,features:a.properties.map(f=>f.id)})),times:PilotMaterials.stillTimes}));
    for(const region of ["world",...animals.map(a=>a.id)]){
      const world=region==="world",wholeRegion=!only||only.includes(region);
      const shots=(world?animals.map(a=>"travel-"+a.id):animals.find(a=>a.id===region).features)
        .filter(shot=>wholeRegion||only.includes(shot));
      if(!shots.length)continue;
      await open(region);
      const dir=path.join(media,region,portrait?"portrait":tablet?"tablet":"");await fs.mkdir(dir,{recursive:true});
      if(wholeRegion)await fs.writeFile(path.join(dir,"intro.jpg"),await frame(world?"valley":"intro",.30));
      for(const shot of shots){
        const seconds=world?4.5:6;
        if(sample){
          await fs.writeFile(path.join(tmp,shot+".jpg"),await frame(shot,world?3.7:times[shot]));continue;
        }
        for(let i=0;i<seconds*fps;i++)await fs.writeFile(path.join(tmp,String(i).padStart(3,"0")+".jpg"),await frame(shot,i/fps));
        const movie=path.join(dir,shot+".mp4");
        encode(["-framerate",String(fps),"-start_number","0","-i",path.join(tmp,"%03d.jpg"),"-an","-t",String(seconds),"-c:v","libx264","-preset","fast","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",movie]);
        if(!world)encode(["-ss",String(times[shot]),"-i",movie,"-frames:v","1","-q:v","2",path.join(dir,shot+".jpg")]);
        console.log("Rendered",shot);
      }
    }
    if(sample)console.log("Sample frames:",tmp);
  }finally{await browser.close();if(!sample)await fs.rm(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
