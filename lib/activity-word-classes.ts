import {activityCatalogs} from './activity-catalogs';
// Curated, lesson-scoped word classes. Context fixes the intended usage;
// these are not global POS tags for a word in every possible sentence.
type WordClass='名詞'|'動詞'|'形容詞';
type Entry={word:string;category:WordClass;sentence:string;reason:string};
export const wordClassOptions:WordClass[]=['名詞','動詞','形容詞'];
const curatedWordClasses:Record<string,Entry[]>={
 '10':[
  {word:'陣營',category:'名詞',sentence:'兩個「陣營」各派一人參加比賽。',reason:'表示具有共同目標的團體名稱'},
  {word:'情誼',category:'名詞',sentence:'我們很珍惜這份「情誼」。',reason:'表示人與人之間的情感名稱'},
  {word:'音訊',category:'名詞',sentence:'大家都在等待他的「音訊」。',reason:'表示消息的名稱'},
  {word:'責罵',category:'動詞',sentence:'他因為說謊而被爸爸「責罵」。',reason:'表示用話語斥責別人的行為'},
  {word:'規勸',category:'動詞',sentence:'老師耐心地「規勸」他改過。',reason:'表示勸人改過的行為'},
  {word:'討論',category:'動詞',sentence:'大家一起「討論」比賽規則。',reason:'表示一起交換想法的行為'},
  {word:'記仇',category:'動詞',sentence:'他原諒了同學，沒有「記仇」。',reason:'表示把怨恨記在心裡的心理活動'},
  {word:'彆扭',category:'形容詞',sentence:'他的脾氣有些「彆扭」。',reason:'形容不隨和、難相處的性情'},
  {word:'光明磊落',category:'形容詞',sentence:'他是個「光明磊落」的人。',reason:'形容坦蕩、正直的品格'},
 ],
 '1303':[
  {word:'鬼怪',category:'名詞',sentence:'故事裡出現了可怕的「鬼怪」。',reason:'表示故事中一類角色的名稱'},
  {word:'表情',category:'名詞',sentence:'妹妹的「表情」很可愛。',reason:'表示臉部神情的名稱'},
  {word:'準備',category:'動詞',sentence:'我正在「準備」明天的午餐。',reason:'表示事先安排、備妥的行為'},
  {word:'熱鬧',category:'形容詞',sentence:'下課時，操場很「熱鬧」。',reason:'形容人多、活動豐富的情景'},
  {word:'暢快',category:'形容詞',sentence:'說出心裡的話後，我感到很「暢快」。',reason:'形容舒暢、痛快的感受'},
  {word:'響亮',category:'形容詞',sentence:'他的歌聲十分「響亮」。',reason:'形容聲音宏亮清楚'},
 ],
 '2503':[
  {word:'虯鬚',category:'名詞',sentence:'老人的「虯鬚」又長又捲。',reason:'表示捲曲鬍鬚的名稱'},
  {word:'冷箭',category:'名詞',sentence:'一支「冷箭」從暗處射來。',reason:'表示從暗處射來的箭的名稱'},
  {word:'充飢',category:'動詞',sentence:'他吃了兩塊餅乾「充飢」。',reason:'表示吃東西消除飢餓的行為'},
  {word:'拉扯',category:'動詞',sentence:'弟弟用力「拉扯」繩子。',reason:'表示用力拉的動作'},
  {word:'陡峭',category:'形容詞',sentence:'前面的山坡十分「陡峭」。',reason:'形容坡度很大的樣子'},
  {word:'強勁',category:'形容詞',sentence:'今天的風勢非常「強勁」。',reason:'形容力量強大的狀態'},
  {word:'尖銳',category:'形容詞',sentence:'這根針的尖端很「尖銳」。',reason:'形容尖細銳利的形狀'},
  {word:'堅韌',category:'形容詞',sentence:'這條繩子十分「堅韌」。',reason:'形容結實、不容易斷裂的性質'},
  {word:'繁茂',category:'形容詞',sentence:'這棵樹的枝葉十分「繁茂」。',reason:'形容植物生長茂盛的樣子'},
 ],
 '2608':[
  {word:'寓言',category:'名詞',sentence:'老師說了一則「寓言」。',reason:'表示一種帶有道理的故事名稱'},
  {word:'戰國策',category:'名詞',sentence:'我借了一本名叫「戰國策」的書。',reason:'表示書籍的專有名稱'},
  {word:'劉向',category:'名詞',sentence:'「劉向」是漢代的學者。',reason:'表示人物的專有名稱'},
  {word:'編纂',category:'動詞',sentence:'學者們共同「編纂」這部辭典。',reason:'表示蒐集資料並編寫成書的行為'},
  {word:'記述',category:'動詞',sentence:'他在日記裡「記述」今天的經過。',reason:'表示用文字記錄、敘述的行為'},
  {word:'詢問',category:'動詞',sentence:'我向老師「詢問」集合時間。',reason:'表示向人打聽、請教的行為'},
  {word:'蒙蔽',category:'動詞',sentence:'他用謊話「蒙蔽」大家。',reason:'表示隱瞞事實、欺騙別人的行為'},
  {word:'誘導',category:'動詞',sentence:'老師用問題「誘導」學生思考。',reason:'表示引導別人往某個方向思考或行動'},
  {word:'顯赫',category:'形容詞',sentence:'這個家族的聲望十分「顯赫」。',reason:'形容聲名盛大的狀態'},
 ],
};

// 其他課次的詞性題：依各課例句判斷名詞／動詞／形容詞（副詞、連接詞、量詞等不出題）。
// 人工整理的課次優先；同一課已整理過的語詞不會被覆蓋。
/** 本課詞性題：人工整理優先，再補 activityCatalogs.wordClasses（伺服器為全部，自由練習為已下載的那一冊）。 */
export function lessonWordClasses(lesson:string):Entry[]{
 const curated=curatedWordClasses[lesson]||[];
 const extra=(activityCatalogs.wordClasses[lesson]||[]) as Entry[];
 return [...curated,...extra.filter(entry=>!curated.some(item=>item.word===entry.word))];
}
