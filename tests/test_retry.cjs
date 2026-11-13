const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={};vm.runInNewContext(fs.readFileSync('extension/retry.js','utf8'),context);
const temporary={error:'ocupado',errorCode:503,retryable:true},success={data:{answer:'ok'}};
async function run(responses,{cancel=false,enabled=true}={}){
 let calls=0,seconds=0,active=true;const counts=[];
 const promise=context.DuoRetry.run({send:async()=>responses[Math.min(calls++,responses.length-1)],valid:()=>active,wait:async ms=>{assert.equal(ms,1000);seconds++;if(cancel)active=false;},onWait:item=>counts.push(item),enabled});
 if(cancel){await assert.rejects(promise,/cancelada/);return {calls,seconds};}
 const result=await promise;return {result,calls,seconds,counts};
}
(async()=>{
 let result=await run([temporary,temporary,success]);assert.equal(result.calls,3);assert.equal(result.seconds,7);assert.equal(result.result.data.answer,'ok');
 result=await run([temporary]);assert.equal(result.calls,4);assert.equal(result.seconds,17);assert.equal(result.result.error,'ocupado');
 result=await run([{error:'limite',retryable:true,errorCode:429,retryAfterSeconds:12},success]);assert.equal(result.seconds,13);assert.equal(result.calls,2);
 result=await run([temporary,success],{cancel:true});assert.equal(result.calls,1);assert.equal(result.seconds,1);
 for(const error of [{error:'cota diária',retryable:false},{error:'chave inválida'},{error:'tempo longo',retryable:true,retryAfterSeconds:3600}]){result=await run([error]);assert.equal(result.calls,1);assert.equal(result.seconds,0);}
 result=await run([temporary],{enabled:false});assert.equal(result.calls,1);assert.equal(result.seconds,0);
 console.log('Recuperação: limite de 3 tentativas, 2/5/10 s, Retry-After, cancelamento, cota diária e opção desativada OK');
})().catch(error=>{console.error(error);process.exitCode=1});
