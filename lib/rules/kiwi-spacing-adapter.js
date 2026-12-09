// S03: experimental adapter. Does not load Kiwi or activate production checking.
(function(root){"use strict";
const horizontal=/[ \t]/;
const strip=s=>s.replace(/[ \t]/g,"");
function plan(text,options={}){
 if(typeof text!=="string"||text.length>5000)throw Error("Invalid input");
 const ranges=[];
 const add=(start,end)=>ranges.push({start,end});
 for(const m of text.matchAll(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s@]+@[^\s@]+\.[^\s@]+|\x60[^\x60]*\x60|“[^”]*”|‘[^’]*’|"[^"\n]*"|[\r\n\u2028\u2029]+|[\u00a0\u2000-\u200b\u202f\u3000]+/gu))add(m.index,m.index+m[0].length);
 for(const term of (Array.isArray(options.protected_terms)?options.protected_terms:[]).slice(0,50)){if(typeof term!=="string"||!term.trim()||term.length>100)continue;for(let i=text.indexOf(term);i>=0;i=text.indexOf(term,i+term.length))add(i,i+term.length)}
 if(options.criterion==="academic"){const m=text.match(/(?:^|\n)[ \t]*(?:참고문헌|References)[ \t]*(?:\r?\n|$)/i);if(m)add(m.index,text.length);for(const m of text.matchAll(/\[\d+(?:[–,\-]\d+)*\]/gu))add(m.index,m.index+m[0].length)}
 const merged=[];for(const x of ranges.sort((a,b)=>a.start-b.start||a.end-b.end)){const last=merged.at(-1);if(last&&x.start<=last.end)last.end=Math.max(last.end,x.end);else merged.push({...x})}
 const parts=[];let p=0;
 function open(a,b){if(a>=b)return;const s=text.slice(a,b);const lead=s.match(/^[ \t]+/)?.[0].length||0;const trail=s.slice(lead).match(/[ \t]+$/)?.[0].length||0;if(lead)parts.push({start:a,end:a+lead,protected:true});if(a+lead<b-trail)parts.push({start:a+lead,end:b-trail,protected:!/[가-힣]/u.test(text.slice(a+lead,b-trail))});if(trail)parts.push({start:b-trail,end:b,protected:true})}
 for(const x of merged){open(p,x.start);parts.push({...x,protected:true});p=x.end}open(p,text.length);
 return parts;
}
function gaps(s){const chars=[],spaces=[""],positions=[];for(let i=0;i<s.length;){const cp=String.fromCodePoint(s.codePointAt(i));if(horizontal.test(cp))spaces[chars.length]+=cp;else{positions.push(i);chars.push(cp);spaces.push("")}i+=cp.length}return {chars,spaces,positions}}
function diff(original,proposed,offset=0){
 if(typeof proposed!=="string"||strip(original)!==strip(proposed)||/[\r\n\u2028\u2029]/u.test(proposed))return null;
 const a=gaps(original),b=gaps(proposed);
 // Ignore changes to edge whitespace; never touch fragment boundaries.
 if(a.spaces[0]!==b.spaces[0]||a.spaces.at(-1)!==b.spaces.at(-1))return null;
 const raw=[];
 for(let i=1;i<a.chars.length;i++){if(a.spaces[i]===b.spaces[i])continue;const start=a.positions[i-1],end=a.positions[i]+a.chars[i].length;const replacement=a.chars[i-1]+b.spaces[i]+a.chars[i];raw.push({start,end,replacement,first:i-1,last:i})}
 const merged=[];for(const x of raw){const last=merged.at(-1);if(last&&x.start<last.end){last.end=x.end;last.last=x.last;let r=a.chars[last.first];for(let j=last.first+1;j<=last.last;j++)r+=b.spaces[j]+a.chars[j];last.replacement=r}else merged.push({...x})}
 return merged.map(e=>({start:e.start+offset,end:e.end+offset,original:original.slice(e.start,e.end),replacement:e.replacement,category:"spacing",reason:"형태소 분석기의 공백 재배치 제안입니다. 문맥을 확인하세요.",confidence:"review",sourceId:"S03-kiwi-spacing"}));
}
async function inspect(text,space,options={}){
 if(typeof space!=="function")throw Error("Spacing provider unavailable");
 const edits=[],rejected=[];for(const p of plan(text,options)){if(p.protected)continue;const original=text.slice(p.start,p.end);const proposed=await space(original);const changes=diff(original,proposed,p.start);if(changes===null){rejected.push({start:p.start,end:p.end,reason:"character-or-boundary-change"});continue}edits.push(...changes)}
 let revised="",pos=0;for(const e of edits){revised+=text.slice(pos,e.start)+e.replacement;pos=e.end}revised+=text.slice(pos);
 return {revised,edits,rejected,mode:"experimental-review"};
}
root.AramKiwiSpacing={plan,diff,inspect};
})(globalThis);
