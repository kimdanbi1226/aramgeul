import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const scope=vm.createContext({});
const modules=['local-rules.js','v2/core.js','v2/orthography.js','v2/spacing.js','v2/review.js','v2/lexicon.js','v2/hangul.js','v2/inflection.js','v2/compound.js','v2/morphology.js','v2/segmentation.js','v2/typo.js','v2/split-word.js','v2/dependent.js','v2/auxiliary.js','v2/particle.js','v2/context.js','v2/safety.js','v2/boundary.js','v2/sentence-spacing.js','v2/basic-spacing.js','v2/colloquial.js','v2/chat-spelling.js','v2/chat-compound.js','v2/pipeline.js'];
for(const p of modules)vm.runInContext(read('lib/rules/'+p),scope,{filename:p});
for(const p of ['seed-01.json','seed-02.json'])scope.AramV2Lexicon.load(JSON.parse(read('data/lexicon/'+p)));

import {KiwiBuilder} from 'kiwi-nlp';
import readline from 'node:readline';
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.resolve(dir,e.name)])}
const names=['combiningRule.txt','cong.mdl','default.dict','dialect.dict','extract.mdl','multi.dict','nounchr.mdl','sj.morph','typo.dict'];
const available=files('.kiwi-model');
const builder=await KiwiBuilder.create(files('node_modules/kiwi-nlp').find(p=>p.endsWith('kiwi-wasm.wasm')));
const kiwi=await builder.build({modelFiles:Object.fromEntries(names.map(n=>[n,fs.readFileSync(available.find(p=>path.basename(p)===n))])),modelType:'cong'});
const rule=s=>scope.AramV2Checker.checkText(s,{}).revised;
const space=async s=>{const out=await kiwi.space(s);return out.replace(/\s/g,'')===s.replace(/\s/g,'')?out:s};
// Merge only same-length character substitutions and whitespace boundaries.
// Rule edits take priority; neural substitutions accepted only if rule corroborates them.
function merge(input,r,k,d){
 const compact=s=>s.replace(/ /g,'');
 const a=compact(input),b=compact(r),c=compact(k),e=compact(d);
 if(a.length!==b.length||a.length!==c.length||a.length!==e.length||/[\t\n\r]/.test(input))return r;
 let chars=[...b]; // Hangul BMP only; other Unicode falls back.
 if(chars.length!==b.length||[...a].length!==a.length)return r;
 const gaps=s=>{let i=0;const set=new Set();for(const ch of s){if(ch===' ')set.add(i);else i++;}return set};
 const orig=gaps(input),rg=gaps(r),kg=gaps(k),dg=gaps(d);
 let out='';
 for(let i=0;i<=chars.length;i++){
  const gap=rg.has(i)!==orig.has(i)?rg.has(i):kg.has(i)===dg.has(i)?kg.has(i):orig.has(i);
  if(gap)out+=' ';
  if(i<chars.length)out+=chars[i];
 }
 return out;
}
// Reference-blind guard: rule-supported character changes only; preserve original
// auxiliary boundaries when morphology indicates VX and no explicit rule requires separation.
const compact=s=>s.replace(/ /g,'');
const gaps=s=>{let i=0;const set=new Set();for(const ch of s){if(ch===' ')set.add(i);else i++;}return set};
async function restoreAux(input,output,mandatory){
 if(compact(input)!==compact(output)||/[\t\r\n]| {2,}/u.test(input))return output;
 const original=gaps(input), required=gaps(mandatory), proposed=gaps(output);
 const analysis=await kiwi.analyze(output);
 if(!analysis||!Array.isArray(analysis.tokens))throw Error('Kiwi analyze contract: expected TokenResult.tokens');
 const tokens=analysis.tokens;
 for(const token of tokens)if(typeof token.tag!=='string'||!Number.isInteger(token.position)||!Number.isInteger(token.length)||token.position<0||token.length<0||token.position+token.length>output.length)throw Error('Kiwi token offset contract violation');
 for(const token of tokens){
  if(!/^VX(?:-|$)/.test(token.tag))continue;
  const at=compact(output.slice(0,token.position)).length;
  if(!original.has(at)&&!required.has(at))proposed.delete(at);
 }
 const chars=compact(output);let result='';
 for(let i=0;i<=chars.length;i++){if(proposed.has(i))result+=' ';if(i<chars.length)result+=chars[i]}
 return result;
}
async function guarded(input,dadeum){
 const direct=rule(input);
 if(/[^가-힣 .,!?"'“”‘’]/u.test(input)||/ {2,}/u.test(input))return {output:direct,review:dadeum!==direct?[dadeum]:[]};
 const spaced=await space(input);
 const corroborated=rule(spaced);
 // Use the rule-corrected, morphologically segmented text as the trusted character path.
 // Neural-only character edits remain review candidates, not automatic edits.
 const base=compact(direct)!==compact(input)&&compact(corroborated)===compact(input)?direct:corroborated;
 const candidate=rule(await space(base));
 const originalChars=compact(input), finalChars=compact(candidate);
 // Preserve spacing boundaries from the original even when character substitutions occurred,
 // provided character offsets remain stable.
 let anchor=input;
 if(originalChars.length===finalChars.length){
  const g=gaps(input);anchor='';
  for(let i=0;i<=finalChars.length;i++){if(g.has(i))anchor+=' ';if(i<finalChars.length)anchor+=finalChars[i]}
 }
 const mandatory=compact(base)===finalChars?base:candidate;
 // Mandatory rule gaps are derived from the original, not from Kiwi's spacing output.
 const explicit=compact(direct)===finalChars?direct:anchor;
 const output=await restoreAux(anchor,candidate,explicit);
 return {output,review:compact(dadeum)!==compact(output)?[dadeum]:[],mandatory};
}
// Real installed API and module checks before accepting any benchmark input.
const probe=await kiwi.analyze('책을 읽어 보았다.');
if(!probe||!Array.isArray(probe.tokens)||!probe.tokens.length)throw Error('Kiwi TokenResult contract failed');
if(!probe.tokens.some(t=>t.tag==='VX'))throw Error('Kiwi auxiliary morphology probe failed');
const preserved=await restoreAux('책을 읽어보았다.','책을 읽어 보았다.','책을 읽어보았다.');
if(preserved!=='책을 읽어보았다.')throw Error('Auxiliary preservation unit test failed: '+preserved);
const required=await restoreAux('책을 읽어보았다.','책을 읽어 보았다.','책을 읽어 보았다.');
if(required!=='책을 읽어 보았다.')throw Error('Mandatory boundary unit test failed');
const unchanged=await restoreAux('학교에 갔다.','학교에 갔다.','학교에 갔다.');
if(unchanged!=='학교에 갔다.')throw Error('Identity unit test failed');
console.error('V3_UNIT_GATE PASS '+JSON.stringify({tokens:probe.tokens,preserved,required,unchanged}));
for await(const line of readline.createInterface({input:process.stdin})){
 try{
 const {input,dadeum}=JSON.parse(line);
 const results={};
 async function run(name,fn){const t=performance.now();try{results[name]={output:await fn(),ms:performance.now()-t}}catch(e){results[name]={error:String(e),ms:performance.now()-t}}}
 await run('A',async()=>space(rule(input)));
 await run('B',async()=>rule(await space(input)));
 await run('C',async()=>rule(await space(dadeum)));
 await run('D',async()=>{const [r,k]=await Promise.all([rule(input),space(input)]);return merge(input,r,k,dadeum)});
 const t=performance.now();try{results.E={...await guarded(input,dadeum),ms:performance.now()-t}}catch(e){results.E={error:String(e),ms:performance.now()-t}}
 console.log(JSON.stringify(results));
 }catch(e){console.log(JSON.stringify({error:String(e)}))}
}
