import { KiwiBuilder, Match } from 'kiwi-nlp';
import fs from 'node:fs';
import path from 'node:path';
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.resolve(dir,e.name)])}
const wasm=files('node_modules/kiwi-nlp').find(p=>p.endsWith('kiwi-wasm.wasm'));
if(!wasm)throw new Error('Official package WASM asset not found');
const names=['combiningRule.txt','cong.mdl','default.dict','dialect.dict','extract.mdl','multi.dict','nounchr.mdl','sj.morph','typo.dict'];
const available=files('.kiwi-model');
const modelFiles=Object.fromEntries(names.map(n=>{const p=available.find(p=>path.basename(p)===n);if(!p)throw new Error('Missing matching model file: '+n);return [n,fs.readFileSync(p)]}));
const builder=await KiwiBuilder.create(wasm);
const kiwi=await builder.build({modelFiles,modelType:'cong'});
if(typeof kiwi.space!=='function')throw new Error('WASM space API unavailable');
const cases=[['내가 니를왜 죽여?','내가 니를 왜 죽여?'],['너를내 가 왜?','너를 내가 왜?'],['내가 왜너를 죽여?','내가 왜 너를 죽여?'],['오늘나는학교에갔어','오늘 나는 학교에 갔어'],['나는 학교에 갔어.','나는 학교에 갔어.']];
for(const [input,expected] of cases){const tokens=kiwi.analyze(input,Match.allWithNormalizing);const spaced=await kiwi.space(input);console.log(JSON.stringify({input,expected,spaced,tokens,exact:spaced===expected,charactersPreserved:typeof spaced==='string'&&spaced.replace(/\s/g,'')===input.replace(/\s/g,'')}));if(typeof spaced!=='string')throw new Error('Unexpected space return type')}
const required=[['오늘은산책하러가요','오늘은 산책하러 가요'],['오늘날씨가너무좋아','오늘 날씨가 너무 좋아'],['밥을먹을수있어','밥을 먹을 수 있어'],['오늘은 산책하러 가요.','오늘은 산책하러 가요.']];
for(const [input,expected] of required){const actual=await kiwi.space(input);if(actual!==expected)throw Error(JSON.stringify({input,expected,actual}));}
console.log('Kiwi initialization and API smoke test completed; exact matches are reported separately.');

// Inspect the installed package's actual typo API before enabling any character-changing corrections.
for(const p of files('node_modules/kiwi-nlp').filter(p=>p.endsWith('.d.ts'))){const lines=fs.readFileSync(p,'utf8').split('\n');for(let i=0;i<lines.length;i++){if(/typo|analyze\(|join\(|space\(/i.test(lines[i]))console.log('KIWI_API '+path.basename(p)+':'+(i+1)+' '+lines.slice(Math.max(0,i-1),i+2).join(' ').slice(0,500));}}

for(const input of ['오늘은산택하러가요','오늘은 산 택하러 가요','오늘은 산책하러 가요.','그렇게하면안되요','안녕하세여','회의를 진헹합니다','새로운 프로젝트를 시작합니다.']){
 for(const mode of ['none','basic','basicWithContinual']){
  try{const result=await kiwi.analyzeTopN(input,3,Match.allWithNormalizing,undefined,undefined,mode,2.5);console.log('TYPO_PROBE '+JSON.stringify({input,mode,result:result.map(r=>({score:r.score,tokens:r.tokens.map(t=>({str:t.str,tag:t.tag,position:t.position,length:t.length,typoCost:t.typoCost}))}))}));}catch(e){console.log('TYPO_PROBE_ERROR '+JSON.stringify({input,mode,error:String(e)}));}
 }
}
