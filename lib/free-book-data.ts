// 自由練習版：只下載選定教材那一冊的詞表（lib/free-data/<冊>.json，由 scripts/build-free-data.mjs 產生）。
import {addActivityCatalogs,type ActivityCatalogPart} from './activity-catalogs';

const loaded=new Map<string,Promise<void>>();
export function loadFreeBookData(bookId:string):Promise<void>{
 if(!/^[a-z0-9-]+$/.test(bookId))return Promise.reject(new Error('教材代號不正確。'));
 let pending=loaded.get(bookId);
 if(!pending){
  pending=import(`./free-data/${bookId}.json`).then(module=>addActivityCatalogs((module.default||module) as ActivityCatalogPart)).catch(error=>{loaded.delete(bookId);throw error});
  loaded.set(bookId,pending);
 }
 return pending;
}
