// Run with node --test tests/album.cjs. All writes go to a fresh temporary directory.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const ts = require('typescript');
const { createRequire } = require('node:module');

test('Two-person album, local storage and history', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'album-test-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  let actor = 'egor';
  const env = {};
  const messages = [];
  let telegramOK = true;
  async function fakeFetch(url, options) {
    messages.push(JSON.parse(options.body));
    return Response.json({ok:telegramOK});
  }
  const modules = new Map([['lib/auth', {getCurrentUser: async () => actor}]]);
  function load(name) {
    if (modules.has(name)) return modules.get(name);
    const file = path.resolve(__dirname, '../src', name + '.ts');
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions:{target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS, esModuleInterop:true}
    }).outputText;
    const out = {};
    const localRequire = createRequire(file);
    const resolve = id => id.startsWith('@/') ? load(id.slice(2)) : localRequire(id);
    new Function('exports','require','process','fetch',js)(out,resolve,{env,cwd:()=>dir},fakeFetch);
    modules.set(name,out);
    return out;
  }
  const store = load('lib/storage');
  const date = '2026-12-19';
  async function call(api, method, data, status=200) {
    const req = new Request('http://localhost/api/'+api+'?date='+date, {method,body:JSON.stringify(data)});
    const res = await load('app/api/'+api+'/route')[method](req);
    assert.equal(res.status,status, api+' '+method);
    return res.json();
  }
  await store.mutateStore(state => {
    for(let d=1;d<=25;d++) {
      const key = '2026-11-'+String(d).padStart(2,'0');
      state.dailyEntries[key] = {date:key,fromEgor:{text:'Test',source:'manual',updatedAt:key}};
    }
  });
  const page = await call('daily','GET');
  assert.equal(page.archive.length,25);
  assert.equal(page.archive.at(-1).date,'2026-11-01');
  assert.equal(page.todayEntry.date,date);
  await call('daily','POST',{date,action:'save_message',source:'manual',text:'Hello'});
  actor='kira';
  const opened = await call('daily','POST',{date,action:'mark_opened',targetAuthor:'egor'});
  assert.ok(opened.todayEntry.fromEgor.openedAt);
  const reply=await call('daily','POST',{date,action:'save_message',source:'manual',text:'Reply'});
  assert.equal(reply.todayEntry.fromEgor.text,'Hello');
  assert.equal(reply.todayEntry.fromKira.text,'Reply');
  const photo = {date,action:'add_polaroid',dataUrl:'data:image/png;base64,AAAA'};
  for(let i=1;i<=4;i++) await call('daily','POST',{...photo,caption:String(i)});
  await call('daily','POST',photo,409);
  const photos = (await store.readStore()).coverPolaroids;
  assert.deepEqual(photos.map(p=>p.caption),['4','3','2','1']);
  await call('daily','POST',{date,action:'remove_polaroid',polaroidId:photos[1].id});
  assert.equal((await store.readStore()).coverPolaroids.length,3);
  const {notes}=await call('board','POST',{title:'Picnic'},201);
  assert.ok(notes.some(n=>n.title==='Picnic'));
  const {plans}=await call('plans','POST',{title:'Trip',horizon:'travel'},201);
  const id=plans.find(p=>p.title==='Trip').id;
  const done=await call('plans','PATCH',{id,status:'done'});
  assert.equal(done.plans.find(p=>p.id===id).status,'done');
  const {daysTogether,dayWord}=load('lib/relationship');
  assert.equal(daysTogether(new Date(2026,10,11,23,59)),0);
  assert.equal(daysTogether(new Date(2026,11,19)),38);
  assert.equal(daysTogether(new Date(2027,10,11)),365);
  assert.deepEqual([1,2,11,21,24,38].map(dayWord),['день','дня','дней','день','дня','дней']);
  actor=null;
  await call('miss-you','POST',{},401);
  actor='egor';
  Object.assign(env,{TELEGRAM_BOT_TOKEN:'test',KIRA_TELEGRAM_CHAT_ID:'test-k',EGOR_TELEGRAM_CHAT_ID:'test-e'});
  assert.equal((await call('miss-you','POST',{})).telegram,true);
  assert.equal(messages[0].chat_id,'test-k');
  assert.match(messages[0].text,/Егор скучает/);
  await call('miss-you','POST',{},429);
  assert.equal(messages.length,1);
  actor='kira';
  const inbox=await call('notifications','GET');
  assert.equal(inbox.notifications[0].targetTab,'us');
  telegramOK=false;
  assert.equal((await call('miss-you','POST',{})).telegram,false);
  assert.equal(messages[1].chat_id,'test-e');
  assert.match(messages[1].text,/Кира скучает/);
  assert.equal((await store.readStore()).notifications[0].recipient,'egor');
  const file=path.join(dir,'.data/store.json');
  fs.writeFileSync(file,'{broken');
  await assert.rejects(store.mutateStore(()=>{}),SyntaxError);
  assert.equal(fs.readFileSync(file,'utf8'),'{broken');
});
