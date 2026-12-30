export type SpeechActivityStatus='idle'|'loading'|'playing'|'done'|'error';
export type SpeechActivity={id:number;text:string;status:SpeechActivityStatus};
export type SpeechPlaybackStatus='loading'|'playing'|'done'|'error'|'cancelled';
const idle:SpeechActivity={id:0,text:'',status:'idle'};
let activity=idle;
const listeners=new Set<()=>void>();
export const getSpeechActivity=()=>activity;
export const getServerSpeechActivity=()=>idle;
export function subscribeSpeechActivity(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
function publish(next:SpeechActivity){activity=next;listeners.forEach(listener=>listener())}
export function beginSpeechActivity(text:string){const id=activity.id+1;publish({id,text,status:'loading'});return id}
export function updateSpeechActivity(id:number,status:SpeechActivityStatus){if(activity.id===id&&activity.status!==status)publish({...activity,status})}
export function clearSpeechActivity(){publish({id:activity.id+1,text:'',status:'idle'})}

export const SPEECH_START_TIMEOUT_MS=8000;
// Teacher speech overrides may contain 400 characters at half speed. Leave
// enough time for valid long readings while still recovering a stuck engine.
export const SPEECH_COMPLETION_TIMEOUT_MAX_MS=900000;
export const speechCompletionTimeout=(text:string,rate:number)=>Math.min(SPEECH_COMPLETION_TIMEOUT_MAX_MS,Math.max(15000,Math.ceil([...text].length*1000/Math.max(.5,Number.isFinite(rate)?rate:.9))+5000));
type Playback={id:number;dispose:()=>void;stopped:()=>void};
let currentPlayback:Playback|undefined;
function cancelEngine(){if(typeof window!=='undefined'&&'speechSynthesis'in window){try{window.speechSynthesis.cancel()}catch{/* State still clears if the device speech service has stopped. */}}}
function cancelPlayback(notify:boolean){
 const previous=currentPlayback;currentPlayback=undefined;previous?.dispose();clearSpeechActivity();cancelEngine();
 // Changing questions or unmounting stays silent. Only a user's stop action
 // releases a caller waiting for the current utterance, without grading it.
 if(notify)previous?.stopped();
}
export function cancelSpeech(){cancelPlayback(false)}
export function stopCurrentSpeech(){cancelPlayback(true)}

// Both assessment and practice playback use this lifecycle. A replaced voice
// loader, browser event or timeout can never affect the current question.
export function beginSpeechPlayback(text:string,rate:number,status?:(value:SpeechPlaybackStatus)=>void){
 cancelSpeech();const id=beginSpeechActivity(text),cleanups=new Set<()=>void>();let finished=false,started=false;
 let startTimer:ReturnType<typeof setTimeout>|undefined,endTimer:ReturnType<typeof setTimeout>|undefined;
 const dispose=()=>{if(startTimer!==undefined)clearTimeout(startTimer);if(endTimer!==undefined)clearTimeout(endTimer);startTimer=endTimer=undefined;for(const cleanup of cleanups)cleanup();cleanups.clear()};
 const playback:Playback={id,dispose,stopped:()=>status?.('cancelled')};currentPlayback=playback;
 const isCurrent=()=>!finished&&currentPlayback===playback&&activity.id===id;
 const finish=(value:'done'|'error',cancel=false)=>{if(!isCurrent())return;finished=true;currentPlayback=undefined;dispose();updateSpeechActivity(id,value);if(cancel)cancelEngine();status?.(value)};
 startTimer=setTimeout(()=>finish('error',true),SPEECH_START_TIMEOUT_MS);
 return {id,isCurrent,addCleanup:(cleanup:()=>void)=>{if(isCurrent())cleanups.add(cleanup);else cleanup()},loading:()=>{if(isCurrent())status?.('loading')},start:()=>{if(!isCurrent()||started)return false;started=true;if(startTimer!==undefined)clearTimeout(startTimer);startTimer=undefined;endTimer=setTimeout(()=>finish('error',true),speechCompletionTimeout(text,rate));updateSpeechActivity(id,'playing');status?.('playing');return true},finish};
}

// Teacher preview and student playback share exactly the same browser voice policy.
export function speakText(text:string,rate:number,onError:(message:string)=>void,onStart?:()=>void){
 if(typeof window==='undefined'||!('speechSynthesis' in window)){onError('此瀏覽器不支援報讀，請改用支援語音的瀏覽器。');return false;}
 const playback=beginSpeechPlayback(text,rate,status=>{if(status==='error')onError('目前無法播放語音，請檢查裝置音量與中文語音設定。')});
 const u=new SpeechSynthesisUtterance(text),voices=window.speechSynthesis.getVoices();
 u.voice=voices.find(v=>/zh[-_]TW/i.test(v.lang))||voices.find(v=>/zh/i.test(v.lang))||null;u.lang='zh-TW';u.rate=rate;
 u.onstart=()=>{if(playback.start())onStart?.()};u.onend=()=>playback.finish('done');
 u.onerror=e=>{if(!playback.isCurrent())return;playback.finish(['interrupted','canceled'].includes(e.error)?'done':'error')};
 try{window.speechSynthesis.speak(u);return true}catch{playback.finish('error');return false}
}
