import { KiwiBuilder } from './kiwi-assets/dist/index.js';
let engine;
const names=['combiningRule.txt','cong.mdl','default.dict','dialect.dict','extract.mdl','multi.dict','nounchr.mdl','sj.morph','typo.dict'];
async function load(){
 const builder=await KiwiBuilder.create(new URL('./kiwi-assets/dist/kiwi-wasm.wasm',import.meta.url).href);
 const modelFiles=Object.fromEntries(names.map(n=>[n,new URL('./kiwi-assets/models/'+n,import.meta.url).href]));
 return builder.build({modelFiles,modelType:'cong'});
}
self.onmessage=async ({data})=>{
 try{
  engine ||= load();
  const kiwi=await engine;
  const spaced=await kiwi.space(data.text);
  if(typeof spaced!=='string'||spaced.replace(/\s/g,'')!==data.text.replace(/\s/g,''))throw Error('Original characters not preserved');
  self.postMessage({id:data.id,spaced});
 }catch(e){engine=undefined;self.postMessage({id:data.id,error:String(e)});}
};
