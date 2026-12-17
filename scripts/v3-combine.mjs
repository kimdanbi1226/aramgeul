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

import {KiwiBuilder, Match} from 'kiwi-nlp';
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
// F: conservative original-coordinate edits; no reference answers or lexical exceptions.
const skeleton=s=>s.replace(/[가-힣 ]/gu,'');
function editsBetween(a,b){
 const n=a.length,m=b.length;
 if(n*m>250000)return [];
 const dp=Array.from({length:n+1},()=>new Uint32Array(m+1));
 for(let i=n;i>=0;i--)for(let j=m;j>=0;j--){
  if(i===n)dp[i][j]=m-j;else if(j===m)dp[i][j]=n-i;
  else dp[i][j]=a[i]===b[j]?dp[i+1][j+1]:1+Math.min(dp[i+1][j+1],dp[i+1][j],dp[i][j+1]);
 }
 let i=0,j=0,edits=[];
 while(i<n||j<m){
  if(i<n&&j<m&&a[i]===b[j]){i++;j++;continue}
  const start=i,from=j;
  while(i<n||j<m){
   if(i<n&&j<m&&a[i]===b[j])break;
   if(i<n&&j<m&&dp[i][j]===1+dp[i+1][j+1]){i++;j++}
   else if(i<n&&dp[i][j]===1+dp[i+1][j])i++;
   else j++;
  }
  edits.push({start,end:i,text:b.slice(from,j)});
 }
 return edits;
}
function applyEdits(s,edits){
 for(const e of [...edits].sort((a,b)=>b.start-a.start||b.end-a.end))s=s.slice(0,e.start)+e.text+s.slice(e.end);
 return s;
}
async function enhanced(input,dadeum){
 // Preserve non-Hangul content and line separators; analyze each line separately.
 const parts=input.split(/(\r\n|\r|\n)/);
 const neuralParts=dadeum.split(/(\r\n|\r|\n)/);
 const aligned=parts.length===neuralParts.length&&parts.every((p,i)=>i%2===0||p===neuralParts[i]);
 for(let i=0;i<parts.length;i+=2){
  const original=parts[i];if(!original.trim())continue;
  const neural=aligned?neuralParts[i]:original;
  const base=(await guarded(original,neural)).output;
  const spaced=await space(original);
  let out=base;
  if(/[^가-힣 .,!?'"“”‘’]/u.test(original)){
   const candidate=rule(spaced);
   if(skeleton(candidate)===skeleton(original)&&compact(candidate)===compact(original))out=candidate;
  }
  // Accept neural character substitutions only with independent rule evidence.
  const raw=compact(original), current=compact(out), proposed=compact(neural);
  const rulePaths=[compact(rule(original)),compact(rule(spaced)),compact(rule(await space(neural)))];
  const supported=editsBetween(raw,proposed).filter(e=>e.end>e.start&&/^[가-힣]+$/u.test(raw.slice(e.start,e.end))&&/^[가-힣]+$/u.test(e.text)&&rulePaths.slice(0,2).some(p=>editsBetween(raw,p).some(q=>q.start===e.start&&q.end===e.end&&q.text===e.text)));
  const existing=editsBetween(raw,current);
  const additions=supported.filter(e=>!existing.some(q=>e.start<=q.end&&q.start<=e.end));
  if(additions.length&&current===raw){
   const merged=applyEdits(raw,additions);
   const candidate=rule(await space(merged));
   if(skeleton(candidate)===skeleton(original))out=candidate;
  }
  // Retain existing spaces where analysis identifies a grammatical boundary
  // and no explicit rule removes it. Restrict to identical character streams.
  if(compact(out)===compact(original)){
   const analysis=await kiwi.analyze(out);
   const g=gaps(out),orig=gaps(original),explicit=gaps(rule(original));
   for(const t of analysis.tokens){
    const at=compact(out.slice(0,t.position)).length;
    if(/^(VX|NNB)(?:-|$)/u.test(t.tag)&&orig.has(at)&&explicit.has(at))g.add(at);
   }
   const chars=compact(out);let rebuilt='';
   for(let k=0;k<=chars.length;k++){if(g.has(k))rebuilt+=' ';if(k<chars.length)rebuilt+=chars[k]}
   if(!/ {2,}|\t/u.test(original))out=rebuilt;
  }
  parts[i]=skeleton(out)===skeleton(original)?out:original;
 }
 return parts.join('');
}
for(const [a,b] of [['가나다','가라다'],['가나다','가나다라'],['가나다','가다'],['가 나','가나']]){
 if(applyEdits(a,editsBetween(a,b))!==b)throw Error('F edit alignment unit failure');
}
// G: require independent morphological evidence for neural spelling changes.
async function morphology(s){
 const r=await kiwi.analyze(s);
 if(!Array.isArray(r?.tokens)||!Number.isFinite(r.score))throw Error('G morphology contract');
 return r;
}
const jamoDistance=(a,b)=>{
 const x=a.normalize('NFD'),y=b.normalize('NFD');
 return editsBetween(x,y).reduce((n,e)=>n+Math.max(e.end-e.start,e.text.length),0);
};
async function qualityGuard(input,dadeum){
 const base=await enhanced(input,dadeum);
 if(/[\r\n\t]| {2,}/u.test(input)||skeleton(input)!==skeleton(dadeum))return {output:base,review:[]};
 const raw=compact(input), neural=compact(dadeum);
 const delta=editsBetween(raw,neural);
 const candidate=rule(await space(dadeum));
 const before=await morphology(base),after=await morphology(candidate);
 // Require local, low-distance changes and improved analysis, not a dictionary of examples.
 const local=delta.length>0&&delta.length<=3&&delta.every(e=>e.end>e.start&&e.end-e.start<=2&&/^[가-힣]+$/u.test(e.text)&&/^[가-힣]+$/u.test(raw.slice(e.start,e.end))&&jamoDistance(raw.slice(e.start,e.end),e.text)<=2);
 const pred=r=>r.tokens.filter(t=>/^(VV|VA|VX|XSV|XSA)(?:-|$)/u.test(t.tag)).length;
 const strong=local&&skeleton(candidate)===skeleton(input)&&compact(candidate)===neural&&after.score-before.score>=5&&pred(after)>pred(before);
 if(strong)return {output:candidate,review:[],evidence:{gain:after.score-before.score}};
 // Never expose unvalidated neural alternatives. Suppress spacing-only proposals
 // that split a Hangul run into a one-syllable fragment adjacent to another run.
 const introduced=editsBetween(input,base).some(e=>e.start===e.end&&e.text===' '&&/[가-힣]/u.test(input[e.start-1]||'')&&/[가-힣]/u.test(input[e.start]||''));
 const suspicious= introduced&&base.split(/ +/u).some((w,i,words)=>/^[가-힣]$/u.test(w)&&/^[가-힣]{2,}$/u.test(words[i+1]||'')&&!input.split(/ +/u).includes(w));
 return {output:suspicious?input:base,review:[],suppressed:suspicious};
}
// H: generate inflection candidates from Hangul jamo, then verify full-sentence morphology.
// No lexical exceptions. Preserve F unless independent evidence supports a repair.
async function recovered(input,dadeum){
 const base=await enhanced(input,dadeum);
 if(/[^가-힣 .,!?]/u.test(input)||input.length>160)return {output:base,review:[]};
 const raw=compact(input);
 const normal=await morphology(base);
 const top=await kiwi.analyzeTopN(input,3,Match.allWithNormalizing,undefined,undefined,'basic',2.5);
 const candidates=new Map();
 const add=(s,source)=>{if(s!==raw&&s.length===raw.length&&skeleton(s)===skeleton(raw)){if(!candidates.has(s))candidates.set(s,new Set());candidates.get(s).add(source)}};
 add(compact(dadeum),'neural');
 for(const r of top){
  for(const t of r.tokens){
   if(!(t.typoCost>0)||!Number.isInteger(t.position)||!Number.isInteger(t.length))continue;
   const start=compact(input.slice(0,t.position)).length,end=start+compact(input.slice(t.position,t.position+t.length)).length;
   if(t.str.length===end-start)add(raw.slice(0,start)+t.str+raw.slice(end),'kiwi');
  }
 }
 // Search only around suspicious newly split fragments; generate final consonants
 // algorithmically rather than memorizing surface forms.
 const words=base.split(' ');let at=0;
 for(let i=0;i<words.length;i++){
  const w=words[i];
  if(/^[가-힣]$/u.test(w)&&/^[가-힣]{2,}$/u.test(words[i+1]||'')&&!input.split(' ').includes(w)){
   const cp=raw.charCodeAt(at)-0xAC00;
   if(cp>=0&&cp<11172&&cp%28===0)for(let j=1;j<28;j++)add(raw.slice(0,at)+String.fromCharCode(0xAC00+cp+j)+raw.slice(at+1),'jamo');
  }
  at+=w.length;
 }
 const ranked=[];
 for(const [s,sources] of candidates){
  const d=editsBetween(raw,s);
  if(d.length!==1||d[0].end-d[0].start!==1||jamoDistance(raw.slice(d[0].start,d[0].end),d[0].text)!==1)continue;
  const out=rule(await space(s));
  if(compact(out)!==s)continue;
  const r=await morphology(out);
  const pos=d[0].start;
  const predicates=r.tokens.filter(t=>/^(VV|VA|VX)(?:-|$)/u.test(t.tag)&&compact(out.slice(0,t.position)).length<=pos&&compact(out.slice(0,t.position+t.length)).length>pos);
  if(!predicates.length)continue;
  const gain=r.score-normal.score;
  if(gain>=8)ranked.push({out,gain,sources:[...sources],tags:predicates.map(t=>t.tag)});
 }
 ranked.sort((a,b)=>b.gain-a.gain);
 const best=ranked[0];
 if(best&&(!ranked[1]||best.gain-ranked[1].gain>=3))return {output:best.out,review:[],evidence:best,alternatives:ranked.slice(0,3)};
 return {output:base,review:[],alternatives:ranked.slice(0,3)};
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
 await run('F',async()=>enhanced(input,dadeum));
 const tg=performance.now();try{results.G={...await qualityGuard(input,dadeum),ms:performance.now()-tg}}catch(e){results.G={error:String(e),ms:performance.now()-tg}}
 const th=performance.now();try{results.H={...await recovered(input,dadeum),ms:performance.now()-th}}catch(e){results.H={error:String(e),ms:performance.now()-th}}
 console.log(JSON.stringify(results));
 }catch(e){console.log(JSON.stringify({error:String(e)}))}
}
