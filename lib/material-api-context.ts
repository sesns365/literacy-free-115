'use client';
import {createContext,useContext} from 'react';
export type MaterialApi=(body:any)=>Promise<any>;
export const MaterialApiContext=createContext<{api:MaterialApi;local:boolean}|null>(null);
export function useMaterialApi(){const value=useContext(MaterialApiContext);if(!value)throw Error('本機題庫尚未載入');return value}
