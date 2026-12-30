import {plainSentence} from './sentence-text';
import {PracticeError} from './practice-error';

/** A separate, plain speech script keeps visual phonetics out of the voice. */
export function validateSentenceSpeech(value:unknown,word:string,sentence:string):string {
 if(value===undefined)return '';
 if(typeof value!=='string'||[...value].length>300||/[\u0000-\u001f\u007f]/u.test(value))throw new PracticeError('句子報讀替代文字請使用 300 字以內的純文字。');
 const speech=value.trim();
 if(!speech)return '';
 if(!sentence.trim())throw new PracticeError('停用句子題時，請一併清空句子報讀替代文字。');
 if(speech.includes('|')||plainSentence(speech)!==speech||/[ㄅ-ㄩˉˊˇˋ˙]/u.test(speech))throw new PracticeError('句子報讀替代文字請使用裝置可以報讀的文字，不要填入注音標記。');
 if(speech.split('[  ]').length!==2||speech.includes(word))throw new PracticeError('句子報讀替代文字請保留一個 [  ] 空格，且不可包含答案語詞。');
 return speech;
}
