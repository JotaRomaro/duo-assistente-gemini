const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = name => fs.readFileSync(path.join(__dirname, '../extension', name), 'utf8');
const sender = {url:'https://www.duolingo.com/lesson', documentId:'page1', tab:{id:1,windowId:1}};

async function run() {
  let listener, lastSignal, confirm = true, block = false, queryCount = 0;
  const chrome = {
    storage:{local:{get:async () => ({token:'fake-token',settings:{}})}},
    runtime:{onMessage:{addListener:fn => {listener=fn;}}},
    tabs:{query:async () => [sender.tab], captureVisibleTab:async ()=>'data:image/jpeg;base64,/9j/2Q==',
      sendMessage:async (id,message,options) => {
        assert.equal(options.documentId,sender.documentId);
        return {current:confirm};
      }}
  };
  const context = vm.createContext({
    chrome, AbortController, AbortSignal, Response, btoa, createImageBitmap:async()=>({width:800,height:600,close(){}}),
    OffscreenCanvas:class {getContext(){return {drawImage(){}};} async convertToBlob(){return new Blob(['abc']);}},
    fetch:async (url,opts) => {
      if(url.startsWith('data:'))return new Response('abc');
      if(url.endsWith('/health'))return Response.json({app:'duo-assistente-gemini',protocol:1,capabilities:['fast_answer','images','gap_fields']});
      assert.equal(opts.headers.Authorization,'Bearer fake-token');
      lastSignal=opts.signal; queryCount++;
      if(block)await new Promise((_, reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason),{once:true}));
      return Response.json({supported:true,answer:'ok',indices:[]});
    },
    importScripts:name=>vm.runInContext(script(name),context)
  });
  vm.runInContext(script('background.js'),context);
  const solve = (id,extra={}) => new Promise(resolve=>{
    assert.equal(listener({type:'solve',requestId:id,exercise:{type:'select',kind:'choice'},...extra},sender,resolve),true);
  });
  const capture={x:0,y:0,width:100,height:100,viewportWidth:800,viewportHeight:600};
  assert.equal((await solve('plain')).data.answer,'ok');
  const oldService=await solve('bank',{exercise:{type:'translate',kind:'tokens'}});
  assert.match(oldService.error,/Iniciar.cmd do pacote 1.0.0/);
  assert.equal((await solve('image',{capture})).data.answer,'ok');
  confirm=false;
  assert.match((await solve('stale',{capture})).error,/mudou/);
  assert.equal(queryCount,2);
  block=true;
  const slow=solve('slow');
  await new Promise(resolve=>setImmediate(resolve));
  listener({type:'cancelSolve',requestId:'unrelated'},sender,()=>{});
  assert.equal(lastSignal.aborted,false);
  listener({type:'cancelSolve',requestId:'slow'},sender,()=>{});
  assert.match((await slow).error,/interrompida/);
  assert.equal(lastSignal.aborted,true);
  assert.equal(listener({type:'solve'},{...sender,url:'https://example.com'},()=>{}),undefined);
  console.log('Service worker: consulta, captura, enquadramento alterado e cancelamento OK');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
