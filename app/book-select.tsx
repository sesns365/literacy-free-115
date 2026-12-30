'use client';
import {books} from '@/lib/curriculum';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
export default function BookSelect({value,onChange,label='出版社與年級',disabled=false,allLabel}:{value:string;onChange:(value:string)=>void;label?:string;disabled?:boolean;allLabel?:string}){return <Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectContent>{allLabel&&<SelectItem value="all">{allLabel}</SelectItem>}{books.map(b=><SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>)}</SelectContent></Select>}
