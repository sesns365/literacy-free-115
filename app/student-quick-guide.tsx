'use client';
import {CheckCircle2,Headphones,MousePointer2,Volume2} from 'lucide-react';
import './student-quick-guide.css';

export default function StudentQuickGuide({modeCount,speechEnabled}:{modeCount:number;speechEnabled:boolean}){
 return <details className="student-quick-guide">
  <summary>第一次使用？看這裡</summary>
  <ol>
   <li><MousePointer2 aria-hidden="true"/><span><b>先選練習方式，再選課次</b><small>不確定時，可以從「聽音配對」開始。</small></span></li>
   <li><CheckCircle2 aria-hidden="true"/><span><b>先選答案，再按「確定答案」</b><small>確認前可以改選；按下後才會記錄並顯示回饋。</small></span></li>
   <li><Headphones aria-hidden="true"/><span><b>需要幫忙就按喇叭</b><small>{speechEnabled?'本班已開放報讀；每題旁邊的喇叭可以重聽。':'目前報讀由老師關閉，請先看注音或請老師協助。'}</small></span></li>
  </ol>
  <p className="student-quick-guide-note"><Volume2 aria-hidden="true"/>目前有 {modeCount} 種練習方式；做完一題再按「下一題」，不用急著連續點選。</p>
 </details>;
}
