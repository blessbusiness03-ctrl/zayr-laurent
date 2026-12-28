const fs=require('fs');
const {chromium}=require('playwright');
const {buildSync}=require('esbuild');
const code=buildSync({stdin:{resolveDir:__dirname,contents:`
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
window.bake=()=>{
 const renderer=new T.WebGLRenderer();
 const env=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.015,.1,100,{size:64});
 const data=new Uint16Array(env.width*env.height*4);
 renderer.readRenderTargetPixels(env,0,0,env.width,env.height,data);
 return [env.width,env.height,Array.from(data)];
}
`},bundle:true,write:false}).outputFiles[0].text;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
 const page=await b.newPage();await page.addScriptTag({content:code});
 const [w,h,values]=await page.evaluate(()=>bake());
 console.log(w,h,values.length,new Set(values).size);
 if(new Set(values).size<100)throw Error('No light samples');
 const bytes=Buffer.from(new Uint16Array([w,h,...values]).buffer);
 const packed=require('zlib').gzipSync(bytes,{level:9});
 console.log('packed',packed.length);fs.writeFileSync(__dirname+'/preview-assets/room.bin',packed);
}finally{await b.close()}})()
