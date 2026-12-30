// 活動題庫用的大型詞表（詞義、同反義、詞性、例句）集中放在這裡。
// 伺服器載入 activity-catalogs-full.ts 取得全部資料；
// 自由練習版只下載選定教材那一冊（free-book-data.ts），第一次開啟較快。
import type {RelationCatalogEntry} from './activity-relation-catalog';

export type MeaningCatalogEntry={standard:string;plain:string;options?:string[]};
export type WordClassCatalogEntry={word:string;category:'名詞'|'動詞'|'形容詞';sentence:string;reason:string};
export type ActivityCatalogPart={
 meanings?:Record<string,MeaningCatalogEntry>;
 relations?:Record<string,RelationCatalogEntry>;
 wordClasses?:Record<string,WordClassCatalogEntry[]>;
 sentences?:Record<string,string>;
};
export const activityCatalogs={
 meanings:{} as Record<string,MeaningCatalogEntry>,
 relations:{} as Record<string,RelationCatalogEntry>,
 wordClasses:{} as Record<string,WordClassCatalogEntry[]>,
 sentences:{} as Record<string,string>,
};
/** 合併一份詞表（只增不減）。 */
export function addActivityCatalogs(part:ActivityCatalogPart){
 Object.assign(activityCatalogs.meanings,part.meanings);
 Object.assign(activityCatalogs.relations,part.relations);
 Object.assign(activityCatalogs.wordClasses,part.wordClasses);
 Object.assign(activityCatalogs.sentences,part.sentences);
}

