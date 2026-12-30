'use client';
import {createContext, useContext} from 'react';
import {FreeZhuyin} from './free-zhuyin';
export const FreeZhuyinContext=createContext(false);
export function Zhuyin({value}:{value:string}){
 const isFree=useContext(FreeZhuyinContext);
 if(isFree)return <FreeZhuyin value={value}/>;
 const tone=value.match(/[ˊˇˋ˙]/)?.[0]||'';
 const symbols=[...value.replace(/[ˊˇˋ˙]/g,'')];
 return <span className="zhuyin" aria-label={value}>
  {tone==='˙'&&<span className="zy-tone neutral" aria-hidden="true">˙</span>}
  <span className="zy-body" aria-hidden="true">{symbols.map((symbol,i)=><span className="zy-symbol" key={i}>{symbol}{i===symbols.length-1&&tone&&tone!=='˙'&&<span className="zy-tone">{tone}</span>}</span>)}</span>
 </span>
}
export function WordPrompt({word,phonetics,targetPositions,filled}:{word:string;phonetics:string[];targetPositions:number[];filled?:string}){return <div className="whole-word" aria-label={[...word].map((c,i)=>targetPositions.includes(i)?(filled||'空格'):c).join('')}>{[...word].map((c,i)=>{const missing=targetPositions.includes(i);return <span key={i} className={'word-token '+(missing?'target-token':'')}><span className={'word-character '+(missing&&!filled?'word-blank':'')}>{missing?(filled||'？'):c}</span><span className="right-phonetic"><Zhuyin value={phonetics[i]}/></span></span>})}</div>}
