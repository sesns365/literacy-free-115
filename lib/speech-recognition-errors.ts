type ReadingMethod='recognition'|'teacher'|'either';

// Device/service failures are not evidence about the student's pronunciation.
export function recognitionErrorMessage(code:unknown,method:ReadingMethod='either'){
 const reason=typeof code==='string'?code:'';
 const message=reason==='unsupported'||reason==='NotSupportedError'?'此瀏覽器未提供可用的中文語音辨識。':
  ['not-allowed','NotAllowedError','SecurityError'].includes(reason)?'麥克風權限未開放。請在瀏覽器的網站權限中允許麥克風，再試一次。':
  reason==='service-not-allowed'?'裝置或瀏覽器目前不允許使用語音辨識服務。請老師協助檢查設定。':
  ['audio-capture','NotFoundError','NotReadableError'].includes(reason)?'無法使用麥克風。請檢查是否已連接、選對輸入裝置，或正由其他程式使用。':
  ['network','NetworkError'].includes(reason)?'語音辨識連線中斷。請檢查網路後再試一次。':
  reason==='no-speech'?'這次沒有收到聲音。請靠近麥克風，準備好再試一次。':
  reason==='language-not-supported'?'此裝置的語音辨識服務不支援中文，請老師協助更換支援的瀏覽器。':
  reason==='aborted'?'這次語音辨識已中止，可以準備好後重新朗讀。':
  '語音辨識暫時無法啟動，請稍後再試一次。';
 const next=method==='recognition'?'若仍無法使用，請老師將朗讀方式改為允許教師聽讀，再重新開始練習。':method==='either'?'也可以按「請老師聽讀」，由老師確認這個語詞。':'';
 return `${message}這次尚未記錄答案。${next}`;
}
