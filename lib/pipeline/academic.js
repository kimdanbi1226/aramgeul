// Explicit delimiters only: never infer that an arbitrary paragraph is a quotation.
export function academicProtectedRanges(text) {
 const ranges=[];
 const patterns=[/“[^”\n]+”|‘[^’\n]+’|「[^」\n]+」|『[^』\n]+』|"[^"\n]+"/gu, /\[(?:\d+\s*[-–,;]?\s*)+\]/gu, /\([^()\n]{1,100},\s*(?:19|20)\d{2}[a-z]?(?:,\s*pp?\.\s*\d+(?:[-–]\d+)?)?\)/gu];
 for(const p of patterns) for(const m of text.matchAll(p)) ranges.push({start:m.index,end:m.index+m[0].length});
 const heading=/^[ \t]*(?:참고\s*문헌|References|Bibliography)[ \t]*[:：]?[ \t]*$/imu.exec(text);
 if(heading) ranges.push({start:heading.index,end:text.length});
 return ranges;
}
export const academicExtraRules = [
 ['academic-subjective', /(?:놀랍게도|안타깝게도|개인적으로|당연히)(?![가-힣])/gu,'주관적 표현','연구자의 평가와 관찰 결과를 구분하고 판단 근거를 제시했는지 확인해 보세요.'],
 ['academic-passive', /(?:되어지다|되어진다|되어졌다|되어진|보여진다|보여졌다)(?![가-힣])/gu,'피동 표현','문맥에 따라 불필요한 피동 표현인지 검토해 보세요.'],
 ['academic-causal', /(?:때문임이 분명하다|원인임이 틀림없다|인과관계가 확실하다)(?![가-힣])/gu,'인과관계 서술','연구 설계와 분석 결과가 인과관계 주장을 뒷받침하는지 확인해 보세요.'],
 ['academic-generalization', /(?:모든 사람은|누구나 반드시|예외 없이)(?![가-힣])/gu,'일반화 범위','표본과 모집단, 연구의 적용 범위를 확인해 보세요.']
];
