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
const cases=['v19-cases.json','v20-chat-cases.json'].flatMap(p=>JSON.parse(read('data/qa/'+p)).cases);
function evaluate(c,r){const review=r.criterion_review.items;if(c.mode==="clean")return r.revised===c.expected&&review.length===0;if(c.mode!=="detect")return r.revised===c.expected&&(!c.alternative||review.some(x=>x.alternative===c.alternative));if(r.revised===c.expected)return true;const edits=[...r.edits,...review.filter(x=>typeof x.alternative==="string"&&x.alternative&&x.alternative.replace(/\s/g,"")===c.text.slice(x.start,x.end).replace(/\s/g,"")).map(x=>({...x,replacement:x.alternative}))];const byStart=new Map();for(const e of edits){if(!byStart.has(e.start))byStart.set(e.start,[]);byStart.get(e.start).push(e)}const memo=new Map();function walk(i,j){if(i===c.text.length)return j===c.expected.length;const key=i+":"+j;if(memo.has(key))return memo.get(key);let ok=false;for(const e of byStart.get(i)||[])if(e.end>i&&c.expected.startsWith(e.replacement,j)&&walk(e.end,j+e.replacement.length)){ok=true;break}if(!ok&&c.text[i]===c.expected[j])ok=walk(i+1,j+1);memo.set(key,ok);return ok}return walk(0,0)}
const groups={}, failures=[];
for(const c of cases){const g=groups[c.group]??={total:0,passed:0};g.total++;try{const r=scope.AramV2Checker.checkText(c.text,c.options);const review=r.criterion_review.items;const pass=evaluate(c,r);if(pass)g.passed++;else failures.push({id:c.id,group:c.group,text:c.text,expected:c.expected,actual:r.revised,expectedAlternative:c.alternative,alternatives:review.map(e=>e.alternative)})}catch(e){failures.push({id:c.id,group:c.group,text:c.text,error:String(e.message||e)})}}
const report={engine:scope.AramV2Checker.version,total:cases.length,passed:cases.length-failures.length,groups,failures};
console.log(JSON.stringify(report,null,2));if(failures.length)process.exitCode=1;
