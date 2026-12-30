import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), require = createRequire(root + '/package.json'), ts = require('typescript');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  if (file.endsWith('.json')) return { default: JSON.parse(fs.readFileSync(root + '/' + file, 'utf8')) };
  const output = {}, source = ts.transpileModule(fs.readFileSync(root + '/' + file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  cache.set(file, output);
  new Function('exports', 'require', source)(output, name => {
    const target = name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), name)) : null;
    return target ? load([target, target + '.ts', target + '.json'].find(value => fs.existsSync(root + '/' + value))) : require(name);
  });
  return output;
}
for(const name of fs.readdirSync(root+'/lib/free-data')) load('lib/activity-catalogs.ts').addActivityCatalogs(load('lib/free-data/'+name).default); // 測試使用全部詞表
const { books } = load('lib/curriculum.ts');
const { createFreePracticeApi } = load('lib/free-practice-api.ts');
const { lessonVocabulary } = load('lib/listening-pool.ts');
let lessons = 0, questions = 0;
for (const book of books) {
  const api = createFreePracticeApi(book.id);
  for (const lesson of book.lessons) {
    for(const mode of ['reading','shape','category','ordering','meaning','relation']){
      let count=0
      for (const relationType of mode==='relation'?['synonym','antonym']:[undefined]){
        try{const r=await api({action:'startPractice',lesson:lesson.id,mode,relationType,id:crypto.randomUUID()});count+=r.questions.length}
        catch(err){if(mode!=='relation')throw err}
      }
      assert.ok(count,book.id+' '+lesson.number+' '+mode)
    }
    const pool = new Map([...lesson.words, ...lessonVocabulary(lesson.id)].map(w => [w.word, w]));
    for (const word of pool.values()) assert.ok([...pool.values()].filter(other => other.word !== word.word && other.phonetics.join(' ') !== word.phonetics.join(' ')).length >= 3, `${book.id}/${lesson.number}: insufficient choices for ${word.word}`);
    const run = await api({ action: 'startPractice', id: crypto.randomUUID(), lesson: lesson.id, mode: 'listening' });
    assert.ok(run.questions.length, `${book.id}/${lesson.number}: no questions`);
    assert.equal(run.settings.choiceCount, 4);
    for (const q of run.questions) {
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.includes(q.word));
      assert.ok(q.options.every(word => pool.has(word)), `${book.id}/${lesson.number}: option outside lesson`);
      for (const option of q.options.filter(word => word !== q.word)) assert.notDeepEqual(pool.get(option).phonetics, q.phonetics);
      questions++;
    }
    for (const mode of ['card', 'sentence']) {
      const extra = await api({ action: 'startPractice', id: crypto.randomUUID(), lesson: lesson.id, mode });
      assert.equal(extra.settings.choiceCount, 4);
      for (const question of extra.questions) assert.equal(question.options.length, 4, `${book.id}/${lesson.number}: ${mode} has fewer than four choices`);
    }
    lessons++;
  }
}
// Each mode defaults to its full available question set, while an explicit
// five-question choice remains effective.
for (const mode of ['listening','card','reading','sentence','shape','category','ordering','meaning','relation']) {
  let checked = false;
  for (const book of books) {
    const defaults = createFreePracticeApi(book.id), all = createFreePracticeApi(book.id, 0), five = createFreePracticeApi(book.id, 5);
    for (const lesson of book.lessons) {
      const request = { action:'startPractice', lesson:lesson.id, mode, ...(mode==='relation'?{relationType:'synonym'}:{}) };
      let defaultRun;
      try { defaultRun = await defaults({...request,id:crypto.randomUUID()}); } catch { continue; }
      const allRun = await all({...request,id:crypto.randomUUID()});
      const fiveRun = await five({...request,id:crypto.randomUUID()});
      assert.equal(defaultRun.settings.questionCount,0,`${mode}: default is all`);
      assert.equal(defaultRun.questions.length,allRun.questions.length,`${mode}: all questions`);
      assert.equal(fiveRun.questions.length,Math.min(5,allRun.questions.length),`${mode}: explicit five`);
      checked = true; break;
    }
    if (checked) break;
  }
  assert.ok(checked,`${mode}: no test lesson found`);
}
console.log(`PASS: ${lessons} lessons, ${questions} listening questions; all nine modes default to all, explicit five remains effective.`);
