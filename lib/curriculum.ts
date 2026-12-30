import {wordPhonetics} from './word-phonetics';
import catalog from './catalog.json';
export type Word = {id:string;char:string;zhuyin:string;word:string;meaning:string;phonetics:string[];source?:string;sourceWord?:string;speechText?:string};
export type Lesson = {id:number;number:number;bookId:string;title:string;unit:number;words:Word[]};
export const DEFAULT_BOOK='nanyi-5a';
export const CONTENT_VERSION='nanyi5a-2026-word-v2';
const raw = [
['幸福筆記本',`灘|ㄊㄢ|淨灘|清理海灘上的垃圾。
某|ㄇㄡˇ|某天|沒有特別指明的某一天。
邁|ㄇㄞˋ|年邁|年紀大。
拖|ㄊㄨㄛ|拖地|用拖把清潔地板。
疲|ㄆㄧˊ|疲累|身體勞累。
擁|ㄩㄥˇ|一擁而上|許多人一起上前。
灌|ㄍㄨㄢˋ|灌注|注入、流入。
倦|ㄐㄩㄢˋ|疲倦|感到勞累，想休息。
恩|ㄣ|感恩|感謝別人的幫助。
遇|ㄩˋ|遇上|碰到。
擦|ㄘㄚ|擦痕|摩擦留下的痕跡。
痕|ㄏㄣˊ|擦痕|摩擦留下的痕跡。
賠|ㄆㄟˊ|賠償|補償造成的損失。
償|ㄔㄤˊ|賠償|補償造成的損失。
焦|ㄐㄧㄠ|焦急|非常著急。
謹|ㄐㄧㄣˇ|謹慎|小心、仔細。
慎|ㄕㄣˋ|謹慎|小心、仔細。
較|ㄐㄧㄠˋ|比較|對照事物的相同與不同。`],
['做人做事做長久',`傅|ㄈㄨˋ|師傅|有專門技藝的人。
釘|ㄉㄧㄥ|釘子|用來固定物品的細長金屬。
延|ㄧㄢˊ|延長線|延長插座使用範圍的電線。
遞|ㄉㄧˋ|傳遞|把東西或消息交給別人。
富|ㄈㄨˋ|豐富|種類或數量很多。
穩|ㄨㄣˇ|平穩|穩定、牢固。
按|ㄢˋ|按下|用手向下壓。
熟|ㄕㄡˊ|熟練|練習後做得順手。
確|ㄑㄩㄝˋ|準確|正確，沒有差錯。
掃|ㄙㄠˋ|掃把|掃除灰塵、垃圾的用具。
務|ㄨˋ|服務|為別人做事。
讚|ㄗㄢˋ|讚美|稱讚別人的長處。
碑|ㄅㄟ|口碑|大家口頭上的稱讚與評價。
績|ㄐㄧ|業績|工作的成果。
障|ㄓㄤˋ|保障|保護，讓人安心。
率|ㄌㄩˋ|效率|付出的心力與成果之間的關係。
涵|ㄏㄢˊ|內涵|內在的涵養。
預|ㄩˋ|預見|事先可以預料到。`],
['孔雀錯了',`評|ㄆㄧㄥˊ|評語|用來評定表現的文字。
性|ㄒㄧㄥˋ|索性|乾脆、直接。
似|ㄙˋ|好似|好像。
卷|ㄐㄩㄢˋ|考卷|考試用的卷子。
楚|ㄔㄨˇ|清楚|清晰明白。
綵|ㄘㄞˇ|張燈結綵|懸掛燈籠，裝飾彩帶。
橡|ㄒㄧㄤˋ|橡皮擦|擦掉鉛筆字跡的文具。
塗|ㄊㄨˊ|塗改|塗去原來的文字再修改。
拼|ㄆㄧㄣ|拼音|把語音拼合起來。
眉|ㄇㄟˊ|眉清目秀|形容面貌清秀。
秀|ㄒㄧㄡˋ|眉清目秀|形容面貌清秀。
妒|ㄉㄨˋ|妒忌|不高興別人比自己好。
忌|ㄐㄧˋ|妒忌|不高興別人比自己好。
屏|ㄅㄧㄥˇ|屏息|暫時抑制呼吸。
惜|ㄒㄧˊ|愛惜|愛護、珍惜。
慈|ㄘˊ|慈祥|和藹、親切。
慚|ㄘㄢˊ|慚愧|因做得不夠好而感到不好意思。
愧|ㄎㄨㄟˋ|慚愧|因做得不夠好而感到不好意思。`],
['特別的海',`乳|ㄖㄨˇ|乳白色|像乳汁一樣的白色。
渲|ㄒㄩㄢˋ|渲染|用水墨或淡彩襯托物體。
臭|ㄔㄡˋ|臭味|難聞的味道。
滲|ㄕㄣˋ|滲入|液體慢慢透進去。
漿|ㄐㄧㄤ|岩漿|地球內部高溫熔融的物質。
泉|ㄑㄩㄢˊ|熱泉|從地下湧出的熱水。
產|ㄔㄢˇ|產生|出現、發生。
囪|ㄘㄨㄥ|煙囪|排出煙氣的管道。
列|ㄌㄧㄝˋ|排列|依順序排好。
羅|ㄌㄨㄛˊ|星羅棋布|數量多，分布廣。
耀|ㄧㄠˋ|閃耀|發出明亮的光。
螢|ㄧㄥˊ|螢光|生物發出的微弱光線。
眩|ㄒㄩㄢˋ|目眩神迷|看見景色而驚異、入迷。
係|ㄒㄧˋ|關係|事物之間的聯繫。
漲|ㄓㄤˇ|漲潮|海水水位上升。
殊|ㄕㄨ|特殊|和一般不同。
呈|ㄔㄥˊ|呈現|出現、顯現。
貌|ㄇㄠˋ|面貌|事物呈現的樣子。`],
['漫遊花東',`駛|ㄕˇ|行駛|車、船等交通工具前進。
陡|ㄉㄡˇ|陡峭|坡度很大。
峭|ㄑㄧㄠˋ|陡峭|坡度很大。
蕾|ㄌㄟˇ|蕾絲|網狀的裝飾織物。
崖|ㄧㄞˊ|斷崖|高而陡直的山壁。
躍|ㄩㄝˋ|躍動|跳躍、振動。
凹|ㄠ|凹凸不平|表面有高有低。
凸|ㄊㄨˊ|凹凸不平|表面有高有低。
坑|ㄎㄥ|坑洞|凹陷的洞穴。
斧|ㄈㄨˇ|鬼斧神工|景觀奇特，或技藝非常精巧。
雄|ㄒㄩㄥˊ|雄偉|高大、壯觀。
偉|ㄨㄟˇ|雄偉|高大、壯觀。
臨|ㄌㄧㄣˊ|臨海|靠近海邊。
縱|ㄗㄨㄥˋ|縱谷|沿著山脈方向延伸的谷地。
稻|ㄉㄠˋ|稻米|稻子去殼後的米粒。
澄|ㄔㄥˊ|黃澄澄|顏色金黃鮮明。
曳|ㄧㄝˋ|搖曳|搖擺、晃動。
醉|ㄗㄨㄟˋ|醉心|非常喜愛、沉迷。`],
['護送螃蟹過馬路',`綻|ㄓㄢˋ|綻放|花朵開放。
暇|ㄒㄧㄚˊ|目不暇給|美好事物太多，來不及看。
螃|ㄆㄤˊ|螃蟹|有硬殼、常橫著走的動物。
乎|ㄏㄨ|似乎|好像。
召|ㄓㄠˋ|召喚|呼喚。
溝|ㄍㄡ|水溝|讓水流通的溝道。
緩|ㄏㄨㄢˇ|緩緩|慢慢地。
蹲|ㄉㄨㄣ|蹲下|彎曲雙腿，讓身體降低。
腹|ㄈㄨˋ|腹部|胸部下方的肚子部位。
浸|ㄐㄧㄣˋ|浸溼|因水分滲入而變溼。
陸|ㄌㄨˋ|陸蟹|主要住在陸地上的螃蟹。
殖|ㄓˊ|繁殖|產生下一代。
愈|ㄩˋ|愈加|更加。
悲|ㄅㄟ|悲劇|悲慘、不幸的事件。
顯|ㄒㄧㄢˇ|顯得|明顯表現出某種情況。
阻|ㄗㄨˇ|阻斷|因阻礙而中斷。
孵|ㄈㄨ|孵育|讓卵裡的胚胎發育成幼體。
歷|ㄌㄧˋ|歷盡|經歷過所有的過程。`],
['高第的魔法建築',`設|ㄕㄜˋ|設計|事先規畫圖樣或做法。
弧|ㄏㄨˊ|圓弧|圓周上的一段曲線。
杆|ㄍㄢ|欄杆|有攔阻作用的圍欄。
棟|ㄉㄨㄥˋ|一棟|計算房屋建築的單位。
磁|ㄘˊ|磁磚|常鋪在地板或牆面的磚。
鱗|ㄌㄧㄣˊ|鱗片|魚等動物身上的保護薄片。
薑|ㄐㄧㄤ|薑餅屋|用薑餅做成的小房子。
霜|ㄕㄨㄤ|糖霜|用來裝飾糕點的糖製品。
爪|ㄓㄠˇ|張牙舞爪|形容凶惡、張揚作勢的樣子。
聖|ㄕㄥˋ|聖家堂|高第設計的一座教堂。
際|ㄐㄧˋ|天際|天邊。
瞪|ㄉㄥˋ|目瞪口呆|因驚訝而呆住的樣子。
繪|ㄏㄨㄟˋ|彩繪|畫上彩色圖案。
玻|ㄅㄛ|玻璃|透明或半透明的硬質材料。
璃|ㄌㄧˊ|玻璃|透明或半透明的硬質材料。
遺|ㄧˊ|遺產|前人留下的財物或文化資產。
投|ㄊㄡˊ|投入|專心參與。
堅|ㄐㄧㄢ|堅持|持續努力，不輕易改變。`],
['嘗嘗我的家鄉味',`鄉|ㄒㄧㄤ|家鄉|自己的故鄉。
撲|ㄆㄨ|相撲|兩名力士互相角力的競技。
螺|ㄌㄨㄛˊ|螺旋|像螺殼一樣迴轉的形狀。
鮭|ㄍㄨㄟ|鮭魚|一種會洄游的魚。
葵|ㄎㄨㄟˊ|山葵|常磨成泥搭配食物的植物。
稠|ㄔㄡˊ|濃稠|濃厚、有黏性。
旋|ㄒㄩㄢˊ|旋律|有組織地接連出現的樂音。
律|ㄌㄩˋ|旋律|有組織地接連出現的樂音。
麥|ㄇㄞˋ|麥餅|用麥粉做成的餅。
噓|ㄒㄩ|噓聲|表示制止或不贊同的聲音。
硬|ㄧㄥˋ|硬是|堅持要這樣做。
扁|ㄅㄧㄢˇ|扁扁|寬而薄的樣子。
抗|ㄎㄤˋ|抗議|表達反對的意見。
筋|ㄐㄧㄣ|拉筋|拉伸身體的伸展活動。
椒|ㄐㄧㄠ|辣椒|可供調味的植物果實。
蒜|ㄙㄨㄢˋ|大蒜|有刺激性氣味的食用植物。
漢|ㄏㄢˋ|疊羅漢|人疊在人上面的雜技表演。
蓋|ㄍㄞˋ|蓋子|用來覆蓋物品的東西。`],
['小小力量將世界照亮',`股|ㄍㄨˇ|一股|計算力氣、氣體等的單位。
藉|ㄐㄧㄝˋ|藉由|透過、經由。
訪|ㄈㄤˇ|探訪|拜訪、探問。
購|ㄍㄡˋ|購買|花錢買東西。
票|ㄆㄧㄠˋ|火車票|搭乘火車的票券。
售|ㄕㄡˋ|售票|賣票。
協|ㄒㄧㄝˊ|協助|一起幫忙。
譯|ㄧˋ|翻譯|把一種語言轉成另一種語言。
局|ㄐㄩˊ|郵局|辦理寄信等業務的機構。
亡|ㄨㄤˊ|死亡|失去生命。
款|ㄎㄨㄢˇ|捐款|捐出金錢。
挖|ㄨㄚ|開挖|開始挖掘。
賺|ㄓㄨㄢˋ|賺錢|獲得金錢收入。
鄰|ㄌㄧㄣˊ|鄰居|住在附近的人。
幣|ㄅㄧˋ|加幣|加拿大使用的貨幣。
夠|ㄍㄡˋ|不夠|未達到需要的數量。
基|ㄐㄧ|基金會|為某種事業或活動成立的團體。
諸|ㄓㄨ|付諸實行|把想法變成行動。`],
['男生說，女生說',`閒|ㄒㄧㄢˊ|多管閒事|插手不屬於自己責任的事情。
罵|ㄇㄚˋ|責罵|用話語斥責別人。
究|ㄐㄧㄡˋ|究竟|到底。
營|ㄧㄥˊ|陣營|因共同目標而結合的團體。
擔|ㄉㄢ|擔心|掛念、不放心。
彆|ㄅㄧㄝˋ|彆扭|不合作或故意為難的樣子。
扭|ㄋㄧㄡˇ|彆扭|不合作或故意為難的樣子。
規|ㄍㄨㄟ|規勸|認真勸人改過。
勸|ㄑㄩㄢˋ|規勸|認真勸人改過。
仇|ㄔㄡˊ|記仇|把怨恨記在心裡。
討|ㄊㄠˇ|討論|一起探討，尋找結論。
鍋|ㄍㄨㄛ|一鍋|計算鍋中食物的單位。
繫|ㄒㄧˋ|聯繫|聯絡、維持關係。
互|ㄏㄨˋ|互相|彼此對待。
誼|ㄧˋ|情誼|人與人之間的情感。
畢|ㄅㄧˋ|畢業|完成學校規定的課程。
訊|ㄒㄩㄣˋ|音訊|消息。
磊|ㄌㄟˇ|光明磊落|心地坦蕩，清白無私。`],
['耶誕禮物',`瀑|ㄆㄨˋ|瀑布|從高處直落而下的水流。
垂|ㄔㄨㄟˊ|垂下|東西的一端向下。
財|ㄘㄞˊ|財富|有價值的物品。
炫|ㄒㄩㄢˋ|炫耀|向人誇耀自己。
黯|ㄢˋ|黯然失色|失去原本的光彩。
錶|ㄅㄧㄠˇ|金錶|金色的鐘錶。
衛|ㄨㄟˋ|守衛|負責看守、保護的人。
鬍|ㄏㄨˊ|鬍子|嘴巴附近或下巴長的毛。
盈|ㄧㄥˊ|輕盈|輕巧的樣子。
逝|ㄕˋ|飛逝|快速消失、流逝。
貨|ㄏㄨㄛˋ|百貨公司|集中售賣各類商品的商店。
司|ㄙ|公司|經營事業的組織。
禱|ㄉㄠˇ|禱告|向所信仰的神祈求。
帝|ㄉㄧˋ|上帝|基督教信仰中的神。
訝|ㄧㄚˋ|驚訝|感到意外。
恍|ㄏㄨㄤˇ|恍然大悟|忽然完全明白。
悟|ㄨˋ|恍然大悟|忽然完全明白。
昂|ㄤˊ|昂貴|價格很高。`],
['漫遊詩情',`鳴|ㄇㄧㄥˊ|鳥鳴|鳥的啼叫聲。
澗|ㄐㄧㄢˋ|山澗|山間的溪流。
桂|ㄍㄨㄟˋ|桂花|細小而有香味的花。
幽|ㄧㄡ|幽靜|清幽安靜。
繚|ㄌㄧㄠˊ|繚繞|環繞、盤旋。
詩|ㄕ|詩作|以精練語言表達情意的作品。
描|ㄇㄧㄠˊ|描寫|用文字或圖畫呈現事物。
煩|ㄈㄢˊ|煩惱|心中不安、憂愁。
敏|ㄇㄧㄣˇ|敏銳|感覺靈敏，觀察深入。
銳|ㄖㄨㄟˋ|敏銳|感覺靈敏，觀察深入。
城|ㄔㄥˊ|城市|人口集中、建築較多的地方。
辭|ㄘˊ|辭別|告別。
猿|ㄩㄢˊ|猿聲|猿猴的叫聲。
啼|ㄊㄧˊ|啼叫|鳥獸發出叫聲。
舟|ㄓㄡ|輕舟|輕快的小船。
赦|ㄕㄜˋ|獲赦|原本要受的刑罰被免除。
歸|ㄍㄨㄟ|歸心似箭|急著回家的心情。
箭|ㄐㄧㄢˋ|歸心似箭|急著回家的心情。`]
];
export const lessons:Lesson[]=raw.map(([title,rows],i)=>({id:i+1,number:i+1,bookId:DEFAULT_BOOK,title,unit:Math.floor(i/3)+1,words:rows.split('\n').map((row,j)=>{const [char,zhuyin,word,meaning]=row.split('|');return {id:`${i+1}-${j+1}`,char,zhuyin,word,meaning,phonetics:wordPhonetics[word]};})}));
export const allLessons:Lesson[]=[...lessons,...catalog];
export type Book={id:string;publisher:string;grade:number;label:string;lessons:Lesson[]};
export const books:Book[]=['nanyi','kangxuan','hanlin'].flatMap((publisher,p)=>Array.from({length:6},(_,i)=>['a','b'].map(term=>{const grade=i+1,id=`${publisher}-${grade}${term}`;return {id,publisher,grade,label:`${['南一','康軒','翰林'][p]}版・${['一','二','三','四','五','六'][i]}年級${term==='a'?'上':'下'}學期`,lessons:allLessons.filter(l=>l.bookId===id).sort((a,b)=>a.number-b.number)}}).flat()).flat());
export const getBook=(id?:string)=>books.find(b=>b.id===id)||books.find(b=>b.id===DEFAULT_BOOK)!;
export const getLesson=(id:number)=>allLessons.find(l=>l.id===id);
export const lessonLabel=(id:number)=>{const l=getLesson(id);return l?`${getBook(l.bookId).label}・第 ${l.number} 課 ${l.title}`:`第 ${id} 課（舊紀錄）`};
export const contentVersion=(lesson:Lesson)=>lesson.bookId===DEFAULT_BOOK?CONTENT_VERSION:`${lesson.bookId}-115-word-v1`;
export const allWords=allLessons.flatMap(l=>l.words);
export function shuffle<T>(a:T[]):T[]{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
export type Question={id:string;zhuyin:string;options:string[];speech:string;speechRate?:number;word:string;phonetics:string[];targetPositions:number[]};
// Keep different target characters from the same vocabulary word apart.
function orderWords(words:Word[],forbidden:string[][]):Word[]{
 const separated=(list:Word[])=>list.every((w,i)=>i===0||w.word!==list[i-1].word);
 const different=(list:Word[])=>!forbidden.some(order=>order.length===list.length&&list.every((w,i)=>w.id===order[i]));
 let candidate=shuffle(words);
 for(let attempt=0;attempt<64;attempt++){
  if(separated(candidate)&&different(candidate))return candidate;
  candidate=shuffle(words);
 }
 // A count-based fallback also works when randomness repeatedly produces the same order.
 const groups=new Map<string,Word[]>();
 for(const word of shuffle(words))groups.set(word.word,[...(groups.get(word.word)||[]),word]);
 candidate=[];
 while(candidate.length<words.length){
  const remaining=shuffle([...groups.values()].filter(g=>g.length));
  const eligible=remaining.filter(g=>g[0].word!==candidate.at(-1)?.word);
  const group=(eligible.length?eligible:remaining).sort((a,b)=>b.length-a.length)[0];
  candidate.push(group.pop()!);
 }
 if(different(candidate))return candidate;
 // Change the order without introducing adjacent vocabulary duplicates.
 for(let i=0;i<candidate.length;i++)for(let j=i+1;j<candidate.length;j++){
  const alternative=[...candidate];[alternative[i],alternative[j]]=[alternative[j],alternative[i]];
  if(separated(alternative)&&different(alternative))return alternative;
 }
 return candidate;
}
export function makeOptions(lesson:Lesson,target:Word,optionCount=4):string[]{
 const bookWords=getBook(lesson.bookId).lessons.flatMap(l=>l.words);
 const visible=new Set([...target.word].filter(c=>c!==target.char));
 const eligible=(w:Word)=>w.char!==target.char&&!visible.has(w.char);
 const unique=(list:Word[])=>[...new Set(list.filter(eligible).map(w=>w.char))];
 if(optionCount===0||optionCount===-1)return shuffle([target.char,...unique(optionCount===0?lesson.words:bookWords)]);
 const local=shuffle(unique(lesson.words.filter(w=>w.zhuyin!==target.zhuyin)));
 const extra=shuffle(unique(bookWords.filter(w=>w.zhuyin!==target.zhuyin))).filter(c=>!local.includes(c));
 return shuffle([target.char,...[...local,...extra].slice(0,optionCount-1)]);
}
export function makeQuestions(lesson:Lesson,ids?:string[],previousOrder:string[]=[],pairedPreOrder:string[]=[],optionCount=4):Question[]{
 return orderWords(lesson.words.filter(w=>!ids||ids.includes(w.id)),[previousOrder,pairedPreOrder]).map(w=>({id:w.id,zhuyin:w.zhuyin,speech:w.speechText||w.word,word:w.word,phonetics:w.phonetics,targetPositions:[...w.word].flatMap((c,i)=>c===w.char?[i]:[]),options:makeOptions(lesson,w,optionCount)}));
}
export function mark(questions:Question[],answers:Record<string,string>){return questions.map(q=>{const w=allWords.find(w=>w.id===q.id)!;return {...w,word:q.word??w.word,phonetics:q.phonetics??w.phonetics,zhuyin:q.zhuyin??w.zhuyin,speechText:q.speech??w.word,speechRate:q.speechRate??.75,selected:answers[q.id]||'',correct:answers[q.id]===w.char};});}
