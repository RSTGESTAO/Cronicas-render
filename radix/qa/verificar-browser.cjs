/* Optional smoke test, with chromium and Playwright installed on the render machine. */
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const MIME={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.html':'text/html','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'), file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+'/'))return res.writeHead(404).end();
 fs.readFile(file,(err,buf)=>err?res.writeHead(404).end():res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream'}).end(buf));
});
(async()=>{
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:1});
   if(process.env.THREE_DIR)await page.route('https://esm.sh/**',route=>{
    const tail=new URL(route.request().url()).pathname.replace('/three@0.161.0','');
    const local=path.resolve(process.env.THREE_DIR,'.'+(tail||'/build/three.module.js'));
    const body=fs.readFileSync(local,'utf8').replace(/from 'three';/g,"from 'https://esm.sh/three@0.161.0';");
    return route.fulfill({contentType:'application/javascript',body});
   });
   page.on('pageerror',e=>console.error(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/radix/qa/review.html',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>Boolean(window.radixQA),{timeout:30000});
   const out=await page.evaluate(()=>radixQA);
   const planned=JSON.parse(spawnSync(process.execPath,[path.join(__dirname,'guard.mjs'),'plan','morador-radix'],{encoding:'utf8'}).stdout.trim());
   if(out.fingerprint!==planned.fingerprint||out.quadros!==10||await page.locator('article img').count()!==20||!(await page.locator('#approve').isDisabled()))throw Error('Falha: a revisão não representa o mesmo modelo e o mesmo roteiro.');
   if(process.env.QA_SCREENSHOT)await page.screenshot({path:process.env.QA_SCREENSHOT,fullPage:true});
   console.log(JSON.stringify(out,null,2));
  }finally{await browser.close();}
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
