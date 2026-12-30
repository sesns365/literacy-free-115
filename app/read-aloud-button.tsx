'use client';
import {useRef,useSyncExternalStore,type ComponentProps} from 'react';
import {Volume2,LoaderCircle,Square} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {getSpeechActivity,getServerSpeechActivity,subscribeSpeechActivity,stopCurrentSpeech} from '@/lib/speech';
import './read-aloud-button.css';

export type ReadAloudButtonProps=Omit<ComponentProps<typeof Button>,'children'|'asChild'> & {
 label:string;speechText?:string;active?:boolean;loading?:boolean;
};

export function ReadAloudButton({label,speechText,active,loading,onClick,className='',title,variant='outline',...props}:ReadAloudButtonProps){
 const playback=useSyncExternalStore(subscribeSpeechActivity,getSpeechActivity,getServerSpeechActivity),owned=useRef<number|null>(null);
 const matches=playback.id===owned.current||(speechText!==undefined&&speechText===playback.text);
 const playing=active??(matches&&playback.status==='playing'),preparing=loading??(matches&&playback.status==='loading');
 const state=preparing?'loading':playing?'playing':'idle',stoppable=matches&&(preparing||playing)&&['loading','playing'].includes(playback.status),actionLabel=stoppable?`停止報讀：${label}`:label;
 return <Button {...props} type={props.type||'button'} variant={variant} size="icon" className={`read-aloud-button ${className}`} title={stoppable?`停止報讀${preparing?'（正在準備語音）':'（正在報讀）'}`:title||label+(preparing?'（正在準備語音）':playing?'（正在報讀）':'')} aria-label={stoppable?actionLabel:props['aria-label']||label} aria-busy={preparing||undefined} data-speech-state={state} onClick={event=>{
  event.stopPropagation();if(props.disabled)return;if(stoppable){stopCurrentSpeech();return}const before=getSpeechActivity().id;onClick?.(event);const after=getSpeechActivity().id;if(after!==before)owned.current=after;
 }}>{stoppable?<Square className="read-aloud-stop" aria-hidden="true"/>:preparing?<LoaderCircle className="read-aloud-loading" aria-hidden="true"/>:<Volume2 aria-hidden="true"/>}<span className="sr-only" aria-live="polite">{preparing?'正在準備語音':playing?'正在報讀':''}</span></Button>;
}
