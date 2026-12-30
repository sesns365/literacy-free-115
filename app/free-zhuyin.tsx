import type { CSSProperties } from 'react';

// Match Findword's four-row syllable layout, including neutral tone placement.
export function FreeZhuyin({value}:{value:string}) {
 return <>{String(value || '').split('／').map((syllable,index)=>{
  const tone=syllable.match(/[ˊˇˋ˙ˉ]/)?.[0] || '';
  const letters=[...syllable.replace(/[ˊˇˋ˙ˉ\s]/g,'')];
  if(!letters.length || letters.some(letter=>!/[ㄅ-ㄩ]/.test(letter))) return <span key={index}>{syllable}</span>;
  const top=.5+Math.max(0,(3-letters.length)/2);
  const style={'--fw-stack-top':`${top}em`,'--fw-tone-top':`${top+letters.length-1}em`} as CSSProperties;
  return <span key={index} className="free-zhuyin-syllable" role="img" aria-label={syllable} style={style}>
   <span className="free-zhuyin-stack" aria-hidden="true">{letters.map((letter,i)=><span key={i}>{letter}</span>)}</span>
   {tone==='˙'?<span className="free-zhuyin-neutral" aria-hidden="true">˙</span>:tone&&tone!=='ˉ'?<span className="free-zhuyin-tone" aria-hidden="true">{tone}</span>:null}
  </span>;
 })}</>;
}
