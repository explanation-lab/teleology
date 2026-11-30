// node render.cjs [E1,H4,...] [preview directory]. H1 uses the approved cut in ../zorp.
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {chromium} = require('playwright');
const {sources} = require('./studio.cjs');
const study = path.resolve(__dirname, '../..');
const films = ['E1','E2','H2','E3','H3','E4','H4','E5','H5'];
const shots = process.argv[2] ? process.argv[2].split(',') : films;
const preview = process.argv[3];
async function render(){
  if(shots.some(shot => !films.includes(shot))) throw new Error('Unknown alternate');
  const overrides = await sources(study);
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  const frames = preview || await fs.mkdtemp(path.join(os.tmpdir(),'valley-frames-'));
  const viewport = preview ? {width:800,height:450} : {width:1600,height:900};
  await fs.mkdir(frames,{recursive:true});
  try {
    for(const shot of shots){
      const page = await browser.newPage({viewport});
      await page.route('http://comparison.test/**',async route=>{
        const file = new URL(route.request().url()).pathname.slice(1);
        if(overrides.has(file)) await route.fulfill({body:overrides.get(file),contentType:file.endsWith('html')?'text/html':'application/javascript'});
        else if(file==='favicon.ico') await route.fulfill({status:204,body:''});
        else await route.fulfill({path:path.join(study,file)});
      });
      page.on('pageerror',err=>console.error(shot,err));
      await page.goto('http://comparison.test/author/studio.html?capture=1&animal=A'+shot[1]+'&shot='+shot);
      await page.evaluate(()=>window.sceneReady);
      const times = preview ? [0,.75,1.42,2.05,2.70,3.33,4.22,5.80] : Array.from({length:144},(_,i)=>i/24);
      for(const [i,t] of times.entries()){
        const jpeg = await page.evaluate(({shot,t})=>{
          drawPose(shot,t);
          return document.querySelector('canvas').toDataURL('image/jpeg',.97).split(',')[1];
        },{shot,t});
        await fs.writeFile(path.join(frames,shot+'-'+String(i).padStart(3,'0')+'.jpg'),Buffer.from(jpeg,'base64'));
      }
      await page.close();
      if(!preview){
        const out=path.join(__dirname,shot+'-after.mp4');
        const r=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-i',path.join(frames,shot+'-%03d.jpg'),'-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:'inherit'});
        if(r.status!==0) throw Error('Encoding failed for '+shot);
      }
      console.log('Rendered '+shot);
    }
  } finally {await browser.close();if(!preview) await fs.rm(frames,{recursive:true,force:true});}
}
render().catch(err=>{console.error(err);process.exitCode=1;});
