export type PaperRelationKind='synonym'|'antonym';

/** A frozen worksheet must not infer its relation from a mutable bank or its answer. */
export function paperRelationInstruction(kind:PaperRelationKind|undefined){
 if(kind==='synonym')return '找出意思相近的語詞。';
 if(kind==='antonym')return '找出意思相反的語詞。';
 return '舊版題目未記錄詞語關係，請老師先確認要找相近或相反的語詞；建議重新產生學習單。';
}

export const PAPER_MEANING_INSTRUCTION='讀題目，圈出相符的語詞或意思。';
