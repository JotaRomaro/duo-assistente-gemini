importScripts('service.js');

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

const requests = new Map();
let healthCache;
async function solve(message, sender, signal) {
  const {token, settings = {}} = await chrome.storage.local.get(['token','settings']);
  if (!token) throw Error('Abra o ícone da extensão para conectar o serviço local.');
  if (!healthCache || healthCache.token !== token || Date.now() - healthCache.at >= 30000) {
    const info = await DuoService.health(AbortSignal.any([signal, AbortSignal.timeout(5000)]));
    healthCache = {token, info, at: Date.now()};
  }
  const caps = healthCache.info.capabilities;
  const exercise = {...message.exercise, reviewTranslations:settings.reviewTranslations !== false,
    carefulTranslation:settings.carefulTranslation !== false, secondOpinion:settings.secondOpinion !== false};
  delete exercise.image;
  delete exercise.sentenceRetry;
  if (message.sentenceRetry) {
    if (!caps.includes('sentence_retry')) return {error:'Atualize o serviço local para usar a tradução completa.',serviceVersion:healthCache.info.version};
    exercise.sentenceRetry=true;
  }
  const serviceVersion=healthCache.info.version;
  if (exercise.type === 'translate' && exercise.kind === 'tokens' && !exercise.responseMode && !caps.includes('word_labels')) {
    healthCache = null;
    throw Error('O serviço aberto usa o banco de palavras antigo. Feche a janela do serviço e abra Iniciar.cmd do pacote 1.0.0.');
  }
  const required = ['fast_answer'];
  if (exercise.responseMode) required.push(exercise.responseMode);
  if (exercise.structured) required.push('structured_dom');
  if (exercise.reviewTranslations && exercise.type === 'translate' && exercise.kind === 'tokens' && !exercise.responseMode) required.push('translation_review');
  if (message.capture) required.push('images');
  if (required.some(name => !caps.includes(name))) throw Error('Esta atividade precisa do serviço atualizado. Feche o serviço e abra Iniciar.cmd da versão atual.');
  signal.throwIfAborted();
  if (message.capture) {
    if (settings.images === false) throw Error('Leitura de imagens desativada nas configurações.');
    exercise.image = await captureQuestion(sender, message.capture);
    signal.throwIfAborted();
    const confirmation = await chrome.tabs.sendMessage(sender.tab.id,
      {type:'imageCaptured', requestId:message.requestId}, {documentId:sender.documentId});
    if (!confirmation?.current) return {
      error:'A atividade ou o enquadramento mudou. Peça uma nova captura.',
      captureMoved:confirmation?.sameExercise===true,
      serviceVersion
    };
  }
  signal.throwIfAborted();
  const response = await DuoService.request('/solve', {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + token},
    body:JSON.stringify(exercise), signal
  });
  const data = await response.json().catch(() => { throw Error('Resposta inválida do serviço. Reinicie Iniciar.cmd.'); });
  if (!response.ok) {
    if (data.retryable !== true) healthCache = null;
    return {serviceVersion,error:data.error || 'Falha no serviço local.', retryable:data.retryable === true,
      errorCode:data.errorCode, retryAfterSeconds:data.retryAfterSeconds};
  }
  if (data.supported === false && exercise.secondOpinion && !caps.includes('second_opinion')) throw Error('Reinicie o serviço atualizado para usar a segunda análise.');
  return {data,serviceVersion};
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!sender.tab || !sender.url?.startsWith('https://www.duolingo.com/')) return;
  const key = sender.documentId || sender.tab.id;
  if (message.type === 'openSettings') { chrome.runtime.openOptionsPage(); return; }
  if (message.type === 'cancelSolve') {
    const pending = requests.get(key);
    if (pending?.id === message.requestId) pending.controller.abort();
    return;
  }
  if (message.type !== 'solve') return;
  requests.get(key)?.controller.abort();
  const controller = new AbortController();
  const entry = {id:message.requestId, controller};
  requests.set(key, entry);
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(55000)]);
  solve(message, sender, signal).then(reply, error => {
    healthCache = null;
    reply({error:controller.signal.aborted ? 'Consulta interrompida.' : DuoService.message(error)});
  }).finally(() => {
    if (requests.get(key) === entry) requests.delete(key);
  });
  return true;
});
