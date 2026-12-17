import { KiwiBuilder, Match } from './kiwi-assets/dist/index.js';
let engine;
const names=['combiningRule.txt','cong.mdl','default.dict','dialect.dict','extract.mdl','multi.dict','nounchr.mdl','sj.morph','typo.dict'];
async function load(){
 const started=performance.now();
 const builderTask=KiwiBuilder.create(new URL('./kiwi-assets/dist/kiwi-wasm.wasm',import.meta.url).href).then(builder=>({builder,wasmMs:performance.now()-started}));
 const filesTask=Promise.all(names.map(async n=>{
  const t=performance.now();
  const response=await fetch(new URL('./kiwi-assets/models/'+n,import.meta.url));
  if(!response.ok)throw Error('Model download failed: '+n+' '+response.status);
  const bytes=new Uint8Array(await response.arrayBuffer());
  return {n,bytes,ms:performance.now()-t};
 }));
 const [{builder,wasmMs},files]=await Promise.all([builderTask,filesTask]);
 const ready=performance.now();
 const kiwi=await builder.build({modelFiles:Object.fromEntries(files.map(f=>[f.n,f.bytes])),modelType:'cong'});
 console.info('ARAM_KIWI_LOAD '+JSON.stringify({wasmMs,downloads:files.map(f=>({name:f.n,bytes:f.bytes.length,ms:f.ms})),buildMs:performance.now()-ready,totalMs:performance.now()-started}));
 return kiwi;
}
self.onmessage=async ({data})=>{
 try{
  engine ||= load();
  const kiwi=await engine;
  if(data.warm)return;
  // Preserve line separators exactly; analyze each line independently.
  const spaceLines=async text=>{
   const parts=text.split(/(\r\n|\r|\n)/);
   for(let i=0;i<parts.length;i+=2)if(parts[i].trim())parts[i]=(await kiwi.space(parts[i])).replace(/부탁[ \t]+드리(?=다|고|며|는|면|겠|ㅂ)/gu,'부탁드리').replace(/부탁[ \t]+드립니다/gu,'부탁드립니다').replace(/(?<![가-힣])오랜만에[ \t]+연락[ \t]+(드려요|드립니다|드렸습니다|드릴게요)(?![가-힣])/gu,'오랜만에 연락$1').replace(/(?<![가-힣])(학생|사람|친구|직원|고객|대표|교사|연구자|가족|팀원)[ \t]+뿐만[ \t]*아니라(?![가-힣])/gu,'$1뿐만 아니라').replace(/해야(?=합니다|합니다만|한다|한다면|해요|하겠습니다|할)/gu,'해야 ');
   return parts.join('');
  };
  const spacedRaw=await spaceLines(data.text);
  // Preserve explicitly permitted joined auxiliary spellings already present in input.
  const originalPositions=Array.from(data.text.matchAll(/\S/gu),m=>m.index);
  const spaced=spacedRaw.replace(/(?<![가-힣])(읽어|먹어|써|해|알아|찾아) (보았습니다|보았다|보았어요|보세요|봤습니다|봤어요|봤다)(?![가-힣])/gu,(whole,a,b,offset)=>{
   const n=spacedRaw.slice(0,offset).replace(/\s/g,"").length;
   const start=originalPositions[n],end=originalPositions[n+a.length+b.length-1];
   return Number.isInteger(start)&&Number.isInteger(end)&&data.text.slice(start,end+1)===a+b?a+b:whole;
  });
  if(typeof spaced!=='string'||spaced.replace(/\s/g,'')!==data.text.replace(/\s/g,''))throw Error('Original characters not preserved');
  const baseline=await kiwi.analyze(data.text,Match.allWithNormalizing);
  const candidates=await kiwi.analyzeTopN(data.text,3,Match.allWithNormalizing,undefined,undefined,'basic',2.5);
  const best=candidates[0];
  const typos=[];
  if(best&&best.score-baseline.score>=5){
   for(const t of best.tokens){
    if(t.tag!=='NNG'||!(t.typoCost>0&&t.typoCost<=1)||!Number.isInteger(t.position)||!Number.isInteger(t.length))continue;
    const start=t.position,end=start+t.length,original=data.text.slice(start,end);
    if(!/^[가-힣]{2,}$/.test(original)||!/^[가-힣]+$/.test(t.str)||original.length!==t.str.length||original===t.str)continue;
    if(best.tokens.some(u=>u!==t&&u.position<end&&u.position+u.length>start))continue;
    if(!candidates.slice(0,2).every(r=>r.tokens.some(u=>u.position===start&&u.length===t.length&&u.str===t.str&&u.typoCost>0)))continue;
    typos.push({start,end,text:original,alternative:t.str,category:'오탈자 후보',confidence_tier:'contextual',reason:'Kiwi 형태소 분석의 복수 후보가 일치하는 오탈자 제안입니다.'});
   }
  }
  // Curated contextual fallback: do not treat the standalone noun 산 or verb 택하다 as errors.
  for(const m of data.text.matchAll(/산택(?=하러\s*(?:가|오|나가))/gu)){
   const start=m.index,end=start+m[0].length;
   if(typos.some(t=>start<t.end&&t.start<end))continue;
   typos.push({start,end,text:m[0],alternative:'산책',category:'오탈자 후보',confidence_tier:'contextual',reason:'이동 목적을 나타내는 문맥에서 산책의 자모 오타일 가능성이 있습니다.'});
  }
  // Contextual homophone suggestion, never replace the valid noun in isolation.
  for(const m of data.text.matchAll(/(?<![가-힣])어의(?=가[ \t]*(?:없|없어|없었|없겠))/gu)){
   const start=m.index,end=start+m[0].length;
   const context=data.text.slice(Math.max(0,start-80),Math.min(data.text.length,end+80));
   if(/궁궐|궁중|왕실|임금|내의원|의관|진찰|전하|어의의/u.test(context))continue;
   if(!typos.some(t=>start<t.end&&t.start<end))typos.push({start,end,text:m[0],alternative:'어이',category:'문맥 표현 후보',confidence_tier:'contextual',reason:'황당함을 나타내는 관용 표현은 어이가 없다입니다. 어의가 다른 의미로 사용되었는지 확인하세요.'});
  }
  // Context-bound inflection recovery before whitespace segmentation.
  for(const m of data.text.matchAll(/(?:너무|정말|아주|매우|기분이|날씨가)[ \t]*(조아요)(?![가-힣])/gu)){
   const start=m.index+m[0].length-m[1].length,end=start+m[1].length;
   if(!typos.some(t=>start<t.end&&t.start<end))typos.push({start,end,text:m[1],alternative:'좋아요',category:'오탈자 후보',confidence_tier:'contextual',reason:'정도 부사 또는 상태 표현 뒤에서 좋다의 활용형 좋아요일 가능성이 있습니다.'});
  }
  // 금새 is also a noun referring to price; restrict correction to temporal predicate contexts.
  for(const m of data.text.matchAll(/(?<![가-힣])금새(?=[ \t]*(?:끝나|끝났|끝내|끝냈|사라지|사라졌|지나가|지나갔|마르|말랐|녹아|녹았))/gu)){
   const start=m.index,end=start+m[0].length;
   if(!typos.some(t=>start<t.end&&t.start<end))typos.push({start,end,text:m[0],alternative:'금세',category:'문맥 표현 후보',confidence_tier:'contextual',reason:'짧은 시간 안에 일어난 일을 나타내는 부사는 금세입니다.'});
  }
  for(const m of data.text.matchAll(/(?:신청서|보고서|계약서|문서|서류)[ \t]*를[ \t]*(작셩)(?=하|해|했|합)/gu)){
   const start=m.index+m[0].length-m[1].length,end=start+2;
   if(!typos.some(t=>start<t.end&&t.start<end))typos.push({start,end,text:'작셩',alternative:'작성',category:'오탈자 후보',confidence_tier:'contextual',reason:'문서를 작성하는 문맥의 오탈자입니다.'});
  }
  // Browser-native subset of H: bounded final-consonant recovery.
  // No neural dependency; preserve original offsets and existing findings.
  let recovered;
  if(!typos.length&&data.text.length<=160&&/^[가-힣 .,!?]+$/u.test(data.text)){
   const raw=data.text.replace(/ /g,'');
   const segmentation=await spaceLines(raw);
   const words=segmentation.replace(/ /g,'')===raw?segmentation.split(' '):spaced.split(' ');
   const positions=Array.from(data.text.matchAll(/[^ ]/gu),m=>m.index);
   const baseline=await kiwi.analyze(spaced);
   const originalGaps=new Set();let offset=0;for(const w of data.text.split(' ')){offset+=w.length;originalGaps.add(offset);}
   const predicateAt=(r,s,p)=>r.tokens.some(t=>/^(VV|VA|VX)(?:-|$)/u.test(t.tag)&&s.slice(0,t.position).replace(/ /g,'').length<=p&&s.slice(0,t.position+t.length).replace(/ /g,'').length>p);
   const ranked=[];let at=0, budget=54;
   for(let i=0;i<words.length;i++){
    const w=words[i],cp=raw.charCodeAt(at)-0xAC00;
    if(/^[가-힣]$/u.test(w)&&/^[가-힣]{2,}$/u.test(words[i+1]||'')&&cp>=0&&cp<11172&&cp%28===0&&!predicateAt(baseline,spaced,at)&&!originalGaps.has(at+1)){
     for(let j=1;j<28&&budget>0;j++,budget--){
      const replacement=String.fromCharCode(0xAC00+cp+j),start=positions[at];
      const corrected=data.text.slice(0,start)+replacement+data.text.slice(start+1);
      const out=await spaceLines(corrected);
      if(out.replace(/ /g,'')!==corrected.replace(/ /g,''))continue;
      const r=await kiwi.analyze(out);
      if(!predicateAt(r,out,at))continue;
      const gain=r.score-baseline.score;
      if(gain>=8)ranked.push({out,start,replacement,gain});
     }
    }
    at+=w.length;
   }
   ranked.sort((a,b)=>b.gain-a.gain);
   if(ranked[0]&&(!ranked[1]||ranked[0].gain-ranked[1].gain>=3))recovered=ranked[0];
  }
  let correctedSpaced;
  if(typos.length){
   let corrected=data.text;
   for(const t of [...typos].sort((a,b)=>b.start-a.start))corrected=corrected.slice(0,t.start)+t.alternative+corrected.slice(t.end);
   const candidate=await spaceLines(corrected);
   if(typeof candidate==='string'&&candidate.replace(/\s/g,'')===corrected.replace(/\s/g,''))correctedSpaced=candidate;
  }
  self.postMessage({id:data.id,spaced,typos,correctedSpaced,recovered});
 }catch(e){engine=undefined;self.postMessage({id:data.id,error:String(e)});}
};
