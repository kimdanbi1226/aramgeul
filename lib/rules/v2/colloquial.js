(()=>{"use strict";
// S04: explicit spoken variants; no automatic conversion of register or dialect.
const variants=new Map([
["니가","네가"],["니를","너를"],["니는","너는"],["니한테","너한테"],["니에게","너에게"],["니랑","너랑"],["니도","너도"],["니만","너만"],
["머해","뭐 해"],["머야","뭐야"],["글쿠나","그렇구나"],["글쎄여","글쎄요"],["아니여","아니요"],["맞아여","맞아요"],["고마워여","고마워요"],["미안해여","미안해요"],["했어여","했어요"],["알겠어여","알겠어요"],["어케","어떻게"],["그니까","그러니까"],["근데","그런데"]
]);
const informal=new Set(["근데"]);
function collect(ctx,edits=[]){const items=[];for(const m of ctx.text.matchAll(/[가-힣]+/gu)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end)||edits.some(e=>start<e.end&&end>e.start))continue;const alternative=variants.get(m[0]);if(!alternative)continue;if(informal.has(m[0])&&ctx.criterion==="basic")continue;items.push({start,end,text:m[0],alternative,category:informal.has(m[0])?"문장 다듬기":"구어체 검토",reason:informal.has(m[0])?"격식 있는 문서에서는 풀어 쓸 수 있습니다. 원래 표현도 오류는 아닙니다.":"구어체·비격식 표기입니다. 표준적인 문장이 필요한 경우에만 제안된 표현을 사용하세요.",confidence:"review",sourceId:"S04"});}
return items}
globalThis.AramColloquial={collect,count:variants.size};})();