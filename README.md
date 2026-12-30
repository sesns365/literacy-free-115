# 識字語詞研究所｜自由練習版

115 學年度南一、康軒、翰林，一至六年級上下學期，共 36 冊、407 課。網站直接使用瀏覽器本機儲存，無登入或成績伺服器。保留原本網址與儲存鍵，測試網址不會讀取正式站紀錄。

使用 Node.js 24，依序執行 npm ci、npm run typecheck、npm test、npm run build。使用 npm run dev 在本機預覽。部署時僅發布 dist 目錄到網域根目錄，支援 / 和 /free/。請勿提交帳密、學生資料或本機紀錄。

教材位於 lib/catalog.json、lib/curriculum.ts 及 lib/word-phonetics.ts。聽音補充選項位於 lib/lesson-vocabulary.json。各冊例句、詞義、分類與同反義詞使用 lib/free-data。修改時保留既有課次與題目識別碼。字型及 PDF 工具授權見 public/fonts 與 public/vendor。
