async function captureQuestion(sender,rect){
 const keys=['x','y','width','height','viewportWidth','viewportHeight'];
 if(!rect||keys.some(key=>!Number.isFinite(rect[key]))||rect.x<0||rect.y<0||rect.width<20||rect.height<20||rect.viewportWidth>10000||rect.viewportHeight>10000||rect.x+rect.width>rect.viewportWidth||rect.y+rect.height>rect.viewportHeight)throw Error('Área de captura inválida.');
 const active=await chrome.tabs.query({active:true,windowId:sender.tab.windowId});
 if(active[0]?.id!==sender.tab.id)throw Error('Mantenha a aba do Duolingo ativa para capturar a questão.');
 let screenshot;try{screenshot=await chrome.tabs.captureVisibleTab(sender.tab.windowId,{format:'jpeg',quality:85});}catch(error){
  if(/MAX_CAPTURE|quota|too many|per second/i.test(error.message))throw Error('O Chrome limitou as capturas. Aguarde um segundo e tente novamente.');
  throw Error('Clique no ícone do Duo Assistente nesta aba e use Testar captura. Detalhe do Chrome: '+String(error.message||error).slice(0,240));
 }
 const afterCapture=await chrome.tabs.query({active:true,windowId:sender.tab.windowId});
 if(afterCapture[0]?.id!==sender.tab.id)throw Error('A aba mudou durante a captura. Tente novamente.');
 const bitmap=await createImageBitmap(await (await fetch(screenshot)).blob());
 try{
  const scaleX=bitmap.width/rect.viewportWidth,scaleY=bitmap.height/rect.viewportHeight;
  const width=rect.width*scaleX,height=rect.height*scaleY,resize=Math.min(1,1200/Math.max(width,height));
  const canvas=new OffscreenCanvas(Math.round(width*resize),Math.round(height*resize));
  canvas.getContext('2d').drawImage(bitmap,rect.x*scaleX,rect.y*scaleY,width,height,0,0,canvas.width,canvas.height);
  const blob=await canvas.convertToBlob({type:'image/jpeg',quality:.85}),bytes=new Uint8Array(await blob.arrayBuffer());
  if(bytes.length>1500000)throw Error('A imagem da questão ficou grande demais.');
  let binary='';for(let start=0;start<bytes.length;start+=32768)binary+=String.fromCharCode(...bytes.subarray(start,start+32768));
  return {mime_type:'image/jpeg',data:btoa(binary)};
 }finally{bitmap.close();}
}
let healthCache=null;
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(!sender.tab||!sender.url?.startsWith('https://www.duolingo.com/'))return;
  if(message.type==='openSettings'){chrome.runtime.openOptionsPage();return;}
  if(message.type!=='solve')return;
  (async()=>{
    const {token,settings}=await chrome.storage.local.get(['token','settings']);
    if(!token) throw Error('Salve o código de conexão no ícone da extensão.');
    let service;
    if(healthCache?.token===token&&Date.now()-healthCache.at<30000)service=healthCache.service;
    else {
    healthCache=null;
    const health=await fetch('http://127.0.0.1:8765/health',{cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(!health.ok)throw Error('O serviço aberto é antigo. Feche a janela preta antiga e abra Iniciar.cmd do pacote atualizado. Depois salve o novo código de conexão.');
    service=await health.json();
    healthCache={token,service,at:Date.now()};
    }
    if(!service.capabilities?.includes('fast_answer'))throw Error('Para usar o modo rápido, feche o serviço antigo e abra Iniciar.cmd do pacote atualizado. Salve o novo código de conexão.');
    if(service.app!=='duo-assistente-gemini'||service.protocol!==1||
       (message.exercise.responseMode&&!service.capabilities?.includes(message.exercise.responseMode)))
      throw Error('O serviço local não é compatível com esta atividade. Abra Iniciar.cmd da pasta atualizada e salve o novo código.');
    if(message.exercise.structured&&!service.capabilities?.includes('structured_dom'))throw Error('O serviço aberto ainda não aceita a nova leitura do DOM. Reinicie Iniciar.cmd da pasta atualizada e salve o novo código.');
    if(settings?.reviewTranslations!==false&&message.exercise.type==='translate'&&message.exercise.kind==='tokens'&&!message.exercise.responseMode&&!service.capabilities?.includes('translation_review'))throw Error('Reinicie Iniciar.cmd da pasta atualizada para habilitar a revisão da tradução.');
    const exercise={...message.exercise,reviewTranslations:settings?.reviewTranslations!==false,carefulTranslation:settings?.carefulTranslation!==false,secondOpinion:settings?.secondOpinion!==false};delete exercise.image;
    if(message.capture){
     if(settings?.images===false)throw Error('Leitura de imagens desativada nas configurações.');
     if(!service.capabilities?.includes('images'))throw Error('O serviço aberto ('+(service.version||'versão desconhecida')+') não aceita imagens. Feche o terminal antigo, abra Iniciar.cmd da pasta atualizada e salve o novo código de conexão.');
     exercise.image=await captureQuestion(sender,message.capture);
    }
    if(message.capture){try{await chrome.tabs.sendMessage?.(sender.tab.id,{type:'imageCaptured',requestId:message.requestId});}catch{}}
    const r=await fetch('http://127.0.0.1:8765/solve',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify(exercise),signal:AbortSignal.timeout(55000)});
    const data=await r.json(); if(r.ok&&data.supported===false&&exercise.secondOpinion&&!service.capabilities?.includes('second_opinion'))throw Error('O serviço aberto não tem a segunda análise. Feche o terminal antigo, abra Iniciar.cmd da pasta atualizada e salve o novo código.'); if(!r.ok){if(data.retryable!==true)healthCache=null;reply({error:data.error||'Falha no serviço local.',retryable:data.retryable===true,errorCode:data.errorCode,retryAfterSeconds:data.retryAfterSeconds});return;} reply({data});
  })().catch(e=>{healthCache=null;reply({error:e.message==='Failed to fetch'?'Abra Iniciar.cmd e mantenha o serviço funcionando.':e.message});});
  return true;
});
