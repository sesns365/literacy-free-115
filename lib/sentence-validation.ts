import {plainSentence} from './sentence-text';
import {PracticeError} from './practice-error';

/** 句子選字例句：用一個 [  ] 代替語詞，句子其他位置不能出現答案；空白表示停用。 */
export function validSentence(value:unknown,word:string){
 if(typeof value!=='string'||value.length>3000)throw new PracticeError('例句格式不正確或過長。');
 const sentence=value.trim(),visible=plainSentence(sentence);
 if(visible.includes('|'))throw new PracticeError('注音格式不正確，請使用逐字注音編輯修正。');
 if([...visible].length>300)throw new PracticeError('例句文字請使用 300 字以內。');
 if(sentence&&(sentence.split('[  ]').length!==2||visible.includes(word)))throw new PracticeError('例句請使用一個 [  ] 代替語詞，且不要在句子其他位置顯示答案；也可以留白停用。');
 return sentence;
}
