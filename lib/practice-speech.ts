import {beginSpeechPlayback,cancelSpeech as cancelSharedSpeech,type SpeechPlaybackStatus} from './speech';
export type SpeechOptions={speechVoiceURI?:string;speechVoiceName?:string;speechVoiceLang?:string;speechRate?:number};
export type SpeechStatus=SpeechPlaybackStatus;
export const chineseVoices=(voices:SpeechSynthesisVoice[])=>voices.filter(v=>/^(zh|cmn)(-|_|$)/i.test(v.lang)).sort((a,b)=>Number(/TW/i.test(b.lang))-Number(/TW/i.test(a.lang))||a.name.localeCompare(b.name));
const mandarin=(v:SpeechSynthesisVoice)=>!/(HK|MO|yue)/i.test(v.lang);
export function resolveVoice(voices:SpeechSynthesisVoice[],settings:SpeechOptions={}){const list=chineseVoices(voices);return list.find(v=>settings.speechVoiceURI&&v.voiceURI===settings.speechVoiceURI)||list.find(v=>settings.speechVoiceName&&v.name===settings.speechVoiceName&&v.lang===settings.speechVoiceLang)||list.find(v=>/TW/i.test(v.lang))||list.find(v=>mandarin(v)&&v.lang===settings.speechVoiceLang)||list.find(mandarin);}
export function cancelSpeech(){cancelSharedSpeech()}
export function speakText(text:string,settings:SpeechOptions={},status?:(value:SpeechStatus)=>void){
 if(typeof window==='undefined'||!('speechSynthesis'in window)){status?.('error');return false}
 const rate=Number.isFinite(settings.speechRate)?Math.max(.5,Math.min(1.2,settings.speechRate!)):.9,playback=beginSpeechPlayback(text,rate,status),synth=window.speechSynthesis;
 const play=(voices:SpeechSynthesisVoice[])=>{
  if(!playback.isCurrent())return;const voice=resolveVoice(voices,settings);let utterance=0;
  const start=(chosen:SpeechSynthesisVoice|undefined,retry=false)=>{if(!playback.isCurrent())return;const generation=++utterance,u=new SpeechSynthesisUtterance(text),current=()=>generation===utterance&&playback.isCurrent();u.lang=chosen?.lang||'zh-TW';if(chosen)u.voice=chosen;u.rate=rate;u.onstart=()=>{if(current())playback.start()};u.onend=()=>{if(current())playback.finish('done')};u.onerror=e=>{if(!current())return;if(e.error==='canceled'||e.error==='interrupted'){playback.finish('error');return;}const fallback=resolveVoice(voices.filter(v=>v!==chosen));if(!retry&&chosen)start(fallback,true);else playback.finish('error')};try{synth.speak(u)}catch{if(current())playback.finish('error')}};
  start(voice);
 };
 const voices=synth.getVoices();if(voices.length){play(voices);return true}
 playback.loading();if(!playback.isCurrent())return true;let timer:ReturnType<typeof setTimeout>|undefined;const ready=()=>{if(!playback.isCurrent())return;const available=synth.getVoices();if(!available.length)return;cleanup();play(available)},cleanup=()=>{if(timer!==undefined)clearTimeout(timer);timer=undefined;synth.removeEventListener('voiceschanged',ready)};playback.addCleanup(cleanup);synth.addEventListener('voiceschanged',ready);timer=setTimeout(()=>{cleanup();play(synth.getVoices())},500);return true;
}
