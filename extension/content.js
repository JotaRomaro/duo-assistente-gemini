(()=>{
 const host=document.createElement('div');host.style.cssText='position:fixed;top:16px;right:16px;z-index:2147483647';
 const ui=host.attachShadow({mode:'closed'});
 ui.innerHTML=`<style>:host{all:initial}section{width:310px;box-sizing:border-box;max-height:85vh;overflow:auto;padding:20px;background:white;color:#19382d;border:1px solid #bcd5c9;border-radius:18px;box-shadow:0 8px 35px #0003;font:14px/1.5 system-ui}#why{display:none}h2{font-size:19px;margin:0}button{width:100%;padding:12px;border:0;border-radius:9px;background:#145b43;color:white;margin:6px 0;cursor:pointer;font:inherit}button:disabled{opacity:.5}#stop{background:#953a3a}p{white-space:pre-wrap;overflow-wrap:anywhere}label{display:block;margin:12px 0}[hidden]{display:none!important}header{display:flex;align-items:center;justify-content:space-between;gap:8px}#hide{width:auto;margin:0;padding:6px 9px;font-size:12px}#mini{display:flex;gap:6px;align-items:center;font:14px system-ui}#show,#mini-stop{width:auto;margin:0;padding:10px 14px;box-shadow:0 3px 12px #0002}#mini-stop{background:#953a3a}</style><section id="panel"><header><h2>Duo Assistente</h2><button id="hide" aria-label="Ocultar painel Duo Assistente">Ocultar</button></header><small>Gemini · v0.8.0</small><p id="status" role="status">Abra uma questão e peça uma sugestão.</p><p id="answer"></p><p id="why"></p><details><summary>Última leitura enviada</summary><pre id="readout" style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.4 monospace"></pre></details><button id="solve">Mostrar resposta</button><button id="fill" disabled>Preencher sem enviar</button><label><input id="auto" type="checkbox"> Modo automático: responder e avançar</label><button id="stop">Parar</button><button id="config">Configurações</button><small>O texto e, quando ativado, um recorte da questão são enviados ao Google Gemini. A IA pode errar. Pular só ocorre quando habilitado nas configurações. Erros da IA pausam.</small></section><div id="mini" hidden><button id="show" aria-label="Mostrar painel Duo Assistente" aria-expanded="false">Duo</button><button id="mini-stop" aria-label="Parar automação">Parar</button></div>`;
 document.documentElement.append(host);
 const $=id=>ui.querySelector('#'+id), visible=el=>!!el&&el.getClientRects().length>0, norm=s=>s.normalize('NFC').trim().replace(/\s+/g,' ');
 let panelTouched=false;
 function foldPanel(collapsed,persist=false){$('panel').hidden=collapsed;$('mini').hidden=!collapsed;if(persist){panelTouched=true;chrome.storage?.local?.set({panelCollapsed:collapsed}).catch(()=>{});}}
 $('hide').onclick=()=>foldPanel(true,true);$('show').onclick=()=>{foldPanel(false,true);$('hide').focus?.();};$('mini-stop').onclick=()=>stop();
 chrome.storage?.local?.get('panelCollapsed').then(value=>{if(!panelTouched)foldPanel(value.panelCollapsed===true);}).catch(()=>{});
 let generation=0,busy=false,solution=null,lastAuto='',displayKey='',displayRoot=null,displayFingerprint='',waiting=null;
 let pageDirty=true,tickTimer=null,requestSequence=0,capturingRequest='';
 chrome.runtime.onMessage?.addListener(message=>{if(message.type==='imageCaptured'&&message.requestId===capturingRequest)host.style.visibility='';});
 let settings={...DuoSettings.defaults},settingsError=null;
 const settingsReady=chrome.storage?.local?chrome.storage.local.get('settings').then(value=>{settings=DuoSettings.normalize(value.settings);}).catch(()=>{settingsError=Error('Não foi possível carregar as configurações. Recarregue a página.');}):null;
 chrome.storage?.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes.settings){settings=DuoSettings.normalize(changes.settings.newValue);stop('Configurações alteradas. Ative o automático novamente.');scheduleTick();}});
 const skipAllowed=e=>settings.allowSkip&&(e.code==='audio'?settings.skipAudio:e.code==='speech'?settings.skipSpeech:e.code==='disabled'?settings.skipDisabled:settings.skipUnknown);
 function unavailable(message,code){const error=Error(message);error.code=code;throw error;}
 const hasObserver=typeof MutationObserver==='function';
 const activeRoot=()=>[...document.querySelectorAll('[data-test^="challenge challenge-"]')].find(visible)||[...document.querySelectorAll('[data-test^="challenge-"]')].find(el=>visible(el)&&/^challenge-(translate|select|assist|name|partialReverseTranslate|completeReverseTranslation|completeTranslation|fillBlank|cloze|gapFill|tapComplete|form|pattern|match|matchPairs|readComprehension|readingComprehension|readAndRespond|dialogue|completeConversation|selectDialogue|listen|listenTap|listenComplete|listenComprehension|speak)$/.test(el.dataset.test));
 const fingerprint=root=>root?root.dataset.test+'\n'+root.innerText:'';
 const label=el=>norm(el?.innerText||el?.textContent||el?.getAttribute?.('aria-label')||'').replace(/[\u200B-\u200D\uFEFF]/g,'');
 const skipLabel=el=>/^(pular|skip|saltar|não posso ouvir agora|nao posso ouvir agora|can[’']t listen now|cannot listen now|no puedo escuchar ahora)$/i.test(label(el));
 const enabled=el=>visible(el)&&!el.disabled&&el.getAttribute?.('aria-disabled')!=='true';
 const findSkip=()=>[...new Set([...document.querySelectorAll('button,[role="button"],a[data-test="player-skip"],[data-test="player-skip"],[data-test="player-skip-button"]')].map(el=>el.closest?.('button,[role="button"],a')||el))].filter(el=>enabled(el)&&skipLabel(el));
 const unsupported=e=>['audio','speech','disabled','unknown'].includes(e.code)||/^Este tipo de exercício ainda não é suportado/.test(e.message);
 function read(allowFilled=false){
  const root=activeRoot();
  if(!root)throw Error('Não encontrei uma questão compatível nesta tela.');
  let type=(root.dataset.test.match(/challenge-(\w+)/)||[])[1];
  const rawType=type;
  if(/^listen/.test(rawType))unavailable('Atividade de escuta ainda sem suporte.','audio');
  if(/speak/i.test(rawType))unavailable('Atividade de fala ainda sem suporte.','speech');
  const heading=[...document.querySelectorAll('h1,[data-test="challenge-header"]')].find(visible);
  const rootText=root.innerText.trim(),headingText=(heading?.innerText||'').trim();
  const pattern=/siga o modelo|follow the (?:model|pattern)|sigue el modelo/i.test(headingText||rootText);
  const exampleChoice=/escolha a palavra que falta|choose the missing word|elige la palabra que falta/i.test(headingText||rootText);
  const gapHeading=pattern||/complete os? espa[çc]os? vazios?|complete a frase|palavra que falta|missing word|fill.*blank|complete the sentence/i.test(headingText||rootText);
  const pairs=/combine os pares|match (?:the )?pairs|empareja/i.test(headingText||rootText)||['match','matchPairs'].includes(rawType);
  if(pairs)type='select';
  const multiGap=/complete os espa[çc]os vazios|fill (?:in )?the blanks|complete the blanks|completa los espacios/i.test(headingText||rootText);
  const conversation=/complete a conversa|complete the conversation|completa la conversaci[oó]n/i.test(headingText||rootText);
  const reading=/leia e responda|read and (?:respond|answer)|lee y responde/i.test(headingText||rootText);
  if(reading||conversation||['readComprehension','readingComprehension','readAndRespond','dialogue','completeConversation','selectDialogue'].includes(type))type='select';
  const known=['translate','select','assist','name','partialReverseTranslate','completeReverseTranslation','completeTranslation','fillBlank','cloze','gapFill','tapComplete'];
  if(!known.includes(type)&&!gapHeading)throw Error('Este tipo de exercício ainda não é suportado.');
  if(!known.includes(type)&&gapHeading)type='cloze';
  if(type==='assist')type='select';
  if(['partialReverseTranslate','completeReverseTranslation','completeTranslation','fillBlank','gapFill','tapComplete'].includes(type))type='cloze';

  let text=(headingText&&!rootText.includes(headingText)?headingText+'\n':'')+rootText;
  const structured=globalThis.DuoDOM?.extract(root,heading);
  if(structured)text=[structured.instruction,structured.context||structured.prompt].filter(Boolean).join('\n');
  if(!text||text.length>10000)throw Error('Não consegui ler o enunciado.');
  const inputs=[...root.querySelectorAll('textarea,input[type="text"],input:not([type])')].filter(visible);
  const choices=[...new Set([...root.querySelectorAll('[data-test="challenge-choice"],[data-test="challenge-select-choice"],[role="radio"]')].map(el=>el.closest('[data-test="challenge-choice"],[data-test="challenge-select-choice"]')||el))].filter(el=>visible(el)&&!el.disabled&&el.getAttribute('aria-disabled')!=='true');
  const scope=root.querySelector('[data-test="word-bank"]')||root;
  let tokens=[...new Set([...scope.querySelectorAll('[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"]')].map(el=>el.closest('button,[role="button"]')||el))].filter(el=>visible(el)&&!el.disabled&&el.getAttribute('aria-disabled')!=='true'&&norm(el.innerText));
  if(!allowFilled&&visible(root.querySelector('[data-test="challenge-translate-input"] [data-test="challenge-tap-token"], [data-test="challenge-translate-input"] [data-test="challenge-tap-token-text"]')))throw Error('Remova as palavras já selecionadas antes de pedir outra sugestão.');
  if(pairs&&root.querySelector('audio,[data-test*="audio"],[data-test*="speak"]'))unavailable('Pares com áudio ainda sem suporte.','audio');
  if(pairs){tokens=[...new Set([...root.querySelectorAll('[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"],button,[role="button"]')].map(el=>el.closest('button,[role="button"]')||el))].filter(el=>enabled(el)&&norm(el.innerText.trim().replace(/^\d+\s*\n\s*/,''))&&!/^\d+$/.test(norm(el.innerText)));if(tokens.length<4||tokens.length%2)unavailable('O formato de pares ainda não é suportado nesta tela.','unknown');}
  const kind=pairs?'tokens':inputs.length===1?'text':choices.length?'choice':tokens.length?'tokens':null;
  if(!kind)throw Error('O formato de resposta ainda não é suportado.');
  if(!allowFilled&&kind==='text'&&inputs[0].value)throw Error('Apague a resposta atual antes de pedir outra sugestão.');
  const options=(kind==='choice'?choices:kind==='tokens'?tokens:[]).map(el=>globalThis.DuoDOM?.option?.(el)||norm(kind==='choice'||pairs?el.innerText.trim().replace(/^\d+\s*\n\s*/,''):el.innerText));
  const fullTranslation=kind==='text'&&inputs[0].tagName==='TEXTAREA'&&/^(escreva em|write in|traduza|translate)/i.test((headingText||rootText).trim());
  if(fullTranslation){
   type='translate';
   if(structured){
    structured.context=structured.context.replace(/\s*\[LACUNA\]\s*$/,'').trim();
    if(!structured.prompt)structured.prompt=structured.context;
    text=[structured.instruction,structured.prompt||structured.context].filter(Boolean).join('\n');
   }
  }
  const exercise={type,kind,text,options};
  if(structured)exercise.structured=structured;
  if(pairs)exercise.responseMode='pairs';
  const gap=!fullTranslation&&(type==='cloze'||gapHeading);
  if(gap){
   exercise.type='cloze';
   if(kind!=='text'){
    if(pattern&&kind==='tokens'){exercise.responseMode='gap_tokens';}
    else if(multiGap){if(kind!=='tokens'||options.length<2)unavailable('Lacunas múltiplas neste formato ainda sem suporte.','unknown');exercise.responseMode='gap_order';}
    else exercise.responseMode='gap_choice';
   }else{
   const selector='textarea,input[type="text"],input:not([type])';
   const original=[...root.querySelectorAll(selector)],index=original.indexOf(inputs[0]);
   const clone=root.cloneNode(true),fields=[...clone.querySelectorAll(selector)];
   if(index<0||!fields[index])throw Error('Não consegui localizar a lacuna na frase.');
   fields[index].replaceWith(' [LACUNA] ');
   exercise.type='cloze';exercise.responseMode='gap';exercise.template=norm(clone.textContent);
   }
  }
  const blankCount=structured?(structured.context.match(/\[LACUNA\]/g)||[]).length:0;
  if((pattern&&blankCount===1)||(multiGap&&blankCount>=2))exercise.template=structured.context;
  const category=pattern?'patterns':pairs?'pairs':multiGap?'multipleGaps':reading?'reading':conversation?'conversation':gap?'gaps':kind==='choice'?'choices':kind==='tokens'?'wordBank':'translation';
  exercise.family=category;
  if(category==='wordBank'&&structured?.prompt){structured.context=structured.prompt;exercise.text=[structured.instruction,structured.prompt].filter(Boolean).join('\n');}
  if(!settings[category])unavailable('Este tipo de atividade está desativado nas configurações.','disabled');
  const hasVisual=selector=>[...root.querySelectorAll(selector)].some(element=>{
   if(!visible(element))return false;
   const rect=element.getBoundingClientRect();return rect.width>=64&&rect.height>=64;
  });
  const lostChoiceGap=exercise.responseMode==='gap_choice'&&blankCount!==1&&!/_{2,}/.test(text);
  const needsImage=lostChoiceGap||((pattern||exampleChoice)&&blankCount!==1)||(multiGap&&blankCount<2)||type==='name'||(gap&&!pattern&&!exampleChoice&&!multiGap&&hasVisual('img,svg,canvas,[role="img"]'))||hasVisual('[data-test="challenge-choice"] img,[data-test="challenge-select-choice"] img,[role="radio"] img');
  if(needsImage&&!settings.images)unavailable('Leitura de imagens desativada nas configurações.','disabled');
  return {root,inputs,choices,tokens,exercise,needsImage,key:JSON.stringify(exercise)};
 }
 function stop(message='Automação desligada.'){generation++;host.style.visibility='';capturingRequest='';waiting=null;solution=null;$('fill').disabled=true;$('auto').checked=false;rememberCurrent();$('status').textContent=message;}
 function validate(data,s){
  if(!data?.supported||!data.answer||!Array.isArray(data.indices))throw Error(data?.explanation||'A IA não conseguiu resolver esta questão.');
  if(s.exercise.responseMode==='pairs'&&data.indices.length!==s.exercise.options.length)throw Error('A resposta não combina todas as palavras.');
  if(s.exercise.responseMode==='gap_order'&&s.exercise.template&&data.indices.length!==(s.exercise.template.match(/\[LACUNA\]/g)||[]).length)throw Error('A quantidade de palavras não corresponde às lacunas.');
  if(s.exercise.responseMode==='gap_order'&&data.indices.length<2)throw Error('A resposta precisa preencher mais de uma lacuna.');
  if((s.exercise.kind==='choice'||s.exercise.responseMode==='gap_choice')&&data.indices.length!==1)throw Error('Esta lacuna precisa de uma única alternativa.');
  if(s.exercise.kind!=='text'&&(!data.indices.length||new Set(data.indices).size!==data.indices.length||data.indices.some(i=>!Number.isInteger(i)||i<0||i>=s.exercise.options.length)))throw Error('Resposta incompatível com as opções.');
 }
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const active=ticket=>ticket===generation&&$('auto').checked&&!document.hidden;
 async function skipUnsupported(reason,ticket){
  const root=activeRoot();
  if(!root)throw Error('Não encontrei uma atividade ativa para pular.');
  const key=fingerprint(root);
  let buttons=findSkip();
  for(let attempt=0;buttons.length===0&&attempt<5;attempt++){
   await delay(200);if(!active(ticket))return;
   if(activeRoot()!==root||fingerprint(root)!==key)throw Error('A questão mudou antes de pular. Automação pausada.');
   buttons=findSkip();
  }
  if(buttons.length!==1)throw Error(buttons.length?'Há mais de um botão para pular. Continue manualmente.':'O botão Pular não está disponível ou está desativado. Continue manualmente.');
  $('answer').textContent='';$('why').textContent='';$('fill').disabled=true;solution=null;
  $('status').textContent=reason+' Pulando esta atividade… Use Parar para cancelar.';
  await delay(250);
  if(!active(ticket))return;
  if(activeRoot()!==root||fingerprint(root)!==key)throw Error('A questão mudou antes de pular. Automação pausada.');
  const button=buttons[0];
  if(!enabled(button)||button.isConnected===false||!skipLabel(button))throw Error('O botão Pular mudou. Continue manualmente.');
  waiting={root,key,at:Date.now(),ticket};button.click();$('status').textContent='Atividade pulada. Aguardando o resultado…';
 }
 async function continueAfterResult(){
  const state=waiting;
  if(!state||!active(state.ticket))return;
  const next=document.querySelector('[data-test="player-next"]');
  if(settings.pauseOnWrong&&visible(document.querySelector('[data-test="blame"],[data-test="incorrect-feedback"]')))throw Error('O Duolingo indicou erro. Confira a resposta antes de continuar.');
  if(!settings.advance&&state.phase!=='transition'&&visible(next)&&/^(continuar|continue|entendi|got it|entendido)$/i.test(label(next)))throw Error('Resposta enviada. Avanço automático desativado; continue manualmente.');
  if(state.phase!=='transition'&&visible(next)&&!next.disabled&&/^(continuar|continue|continuar de todos modos|entendi|got it|entendido)$/i.test(label(next))){
   $('status').textContent='Avançando… Use Parar para cancelar.';await delay(250);
   if(!active(state.ticket)||waiting!==state)return;
   const current=document.querySelector('[data-test="player-next"]');
   if(current!==next||!visible(current)||current.disabled||!/^(continuar|continue|continuar de todos modos|entendi|got it|entendido)$/i.test(label(current)))throw Error('A tela mudou antes de avançar. Continue manualmente.');
   const before=activeRoot();waiting={root:before,key:fingerprint(before),at:Date.now(),ticket:state.ticket,phase:'transition'};lastAuto='';current.click();$('status').textContent='Avançando para a próxima questão…';return;
  }
  const root=activeRoot();
  if(root&&(root!==state.root||fingerprint(root)!==state.key)&&visible(next)&&/^(verificar|check|comprobar)$/i.test(label(next))){
   waiting=null;lastAuto='';clearPrevious();scheduleTick();return;
  }
  if(Date.now()-state.at>12000)throw Error('Não apareceu um botão Continuar reconhecido. Continue manualmente.');
 }
 function rememberCurrent(){try{const current=read(true);displayKey=current.key;displayRoot=current.root;displayFingerprint=fingerprint(current.root);}catch{displayKey='';displayRoot=null;displayFingerprint='';}}
 function clearPrevious(){generation++;solution=null;displayKey='';displayRoot=null;displayFingerprint='';$('fill').disabled=true;$('answer').textContent='';$('why').textContent='';$('status').textContent='Questão alterada. Peça uma nova sugestão.';}
 async function fill(s,data,ticket){
  const current=read();
  if(ticket!==generation||current.key!==s.key||current.root!==s.root)throw Error('A questão mudou. Peça uma nova resposta.');
  if(s.exercise.responseMode==='pairs'){
   for(let offset=0;offset<data.indices.length;offset+=2){
    const pair=data.indices.slice(offset,offset+2).map(index=>s.tokens[index]);
    for(const element of pair){if(ticket!==generation||document.hidden||!s.root.isConnected||!enabled(element)||element.isConnected===false)throw Error('Os pares mudaram. Confira antes de continuar.');element.click();await delay(80);}
    let confirmed=false;
    for(let attempt=0;attempt<20;attempt++){
     if(ticket!==generation||document.hidden)throw Error('Preenchimento interrompido.');
     if(!s.root.isConnected){if(offset+2===data.indices.length){confirmed=true;break;}throw Error('A atividade mudou durante os pares.');}
     if(pair.every(element=>element.isConnected!==false&&(!enabled(element)||/^(matched|correct)$/.test(element.getAttribute?.('data-state')||'')))){confirmed=true;break;}
     await delay(40);
    }
    if(!confirmed)throw Error('O Duolingo não confirmou este par. Confira antes de continuar.');
   }
   rememberCurrent();return;
  }
  if(s.exercise.kind==='text'){
   const input=s.inputs[0],proto=input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
   Object.getOwnPropertyDescriptor(proto,'value').set.call(input,data.answer);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
  }else{
   const expected=[];
   for(const i of data.indices){
    const el=(s.exercise.kind==='choice'?s.choices:s.tokens)[i];
    if(ticket!==generation||document.hidden||!s.root.isConnected||el.isConnected===false||!visible(el)||el.disabled)throw Error('Preenchimento interrompido.');
    const parent=el.parentElement;el.click();expected.push(s.exercise.options[i]);await delay(80);
    if(s.exercise.kind==='tokens'&&globalThis.DuoDOM&&s.root.ownerDocument?.createTextNode){
     let confirmed=false;
     for(let attempt=0;attempt<8;attempt++){
      if(ticket!==generation||document.hidden||!s.root.isConnected)throw Error('Preenchimento interrompido.');
      const selected=DuoDOM.selected(s.root);
      if(selected!==null){if(JSON.stringify(selected.map(norm))===JSON.stringify(expected.map(norm))){confirmed=true;break;}}
      else if(el.isConnected===false||!enabled(el)||!norm(el.textContent||el.innerText)||el.parentElement!==parent){confirmed=true;break;}
      await delay(80);
     }
     if(!confirmed)throw Error('O site não confirmou a palavra “'+s.exercise.options[i]+'”. Preenchimento pausado antes de Verificar.');
    }
   }
   if(s.exercise.kind==='tokens'&&globalThis.DuoDOM){const selected=DuoDOM.selected(s.root);if(selected!==null&&JSON.stringify(selected.map(norm))!==JSON.stringify(expected.map(norm)))throw Error('As palavras preenchidas diferem da resposta planejada. Confira antes de Verificar.');}
  }
  rememberCurrent();
 }
 async function requestAnswer(message,s,ticket){
  let attempts=0;
  const send=async()=>{
   if(attempts++>0){$('status').textContent='Tentando novamente no Gemini…';if(message.capture&&globalThis.DuoCapture)message.capture=await DuoCapture.prepare(s.root,{width:innerWidth,height:innerHeight,valid:()=>ticket===generation&&!document.hidden&&s.root.isConnected&&read().key===s.key,scroll:(x,y)=>window.scrollBy({left:x,top:y,behavior:'instant'}),wait:delay});}
   const requestId=String(++requestSequence)+'-'+ticket;
   if(message.capture){capturingRequest=requestId;host.style.visibility='hidden';}
   try{return await chrome.runtime.sendMessage({...message,requestId});}finally{if(capturingRequest===requestId){capturingRequest='';host.style.visibility='';}}
  };
  if(!globalThis.DuoRetry)return send();
  return DuoRetry.run({send,valid:()=>ticket===generation&&!document.hidden&&s.root.isConnected&&activeRoot()===s.root&&read().key===s.key,wait:delay,enabled:settings.retryTemporary,
   onWait:({seconds,attempt,code})=>{$('status').textContent=(code===429?'Limite de solicitações.':'Gemini temporariamente ocupado.')+' Nova tentativa '+attempt+'/3 em '+seconds+' s. Use Parar para cancelar.';}});
 }
 async function solve(){
  if(busy||waiting)return;busy=true;$('fill').textContent='Preencher sem enviar';$('solve').disabled=true;$('fill').disabled=true;solution=null;const ticket=generation;
  try{
   if(settingsReady)await settingsReady;
   if(settingsError)throw settingsError;
   if(ticket!==generation)return;
   let s;try{s=read();}catch(e){if($('auto').checked&&unsupported(e)&&skipAllowed(e)){await skipUnsupported(e.message,ticket);return;}throw e;}
   if($('auto').checked&&s.key===lastAuto)throw Error('Confira o resultado desta questão manualmente.');
   $('answer').textContent='';$('why').textContent='';$('readout').textContent=JSON.stringify({...s.exercise,visual:s.needsImage},null,2);$('status').textContent='Consultando o Gemini…';
   let response;
   if(s.needsImage){
    $('status').textContent='Preparando e verificando a imagem automaticamente…';
    let capture;
    capture=await DuoCapture.prepare(s.root,{width:innerWidth,height:innerHeight,valid:()=>ticket===generation&&!document.hidden&&s.root.isConnected&&read().key===s.key,scroll:(x,y)=>window.scrollBy({left:x,top:y,behavior:'instant'}),wait:delay});
    if(ticket!==generation||document.hidden)return;
    response=await requestAnswer({type:'solve',exercise:s.exercise,capture},s,ticket);
   }else response=await requestAnswer({type:'solve',exercise:s.exercise},s,ticket);
   if(ticket!==generation)return;if(response.error)throw Error(response.error);if(read().key!==s.key)throw Error('A questão mudou durante a análise.');
   validate(response.data,s);solution={s,data:response.data,ticket};displayKey=s.key;displayRoot=s.root;displayFingerprint=fingerprint(s.root);$('answer').textContent=response.data.answer;$('why').textContent=response.data.explanation;$('status').textContent=response.data.cached?'Resposta recuperada da memória.':Number.isFinite(response.data.elapsedMs)?'Resposta recebida em '+(response.data.elapsedMs/1000).toFixed(1)+' s.':'Sugestão pronta. Confira antes de enviar.';$('fill').disabled=false;if(response.data.fallback)$('status').textContent+=' Segunda análise.';if(s.exercise.responseMode==='pairs'){$('fill').textContent='Combinar pares (confirma na hora)';$('status').textContent+=' Cada par é confirmado pelo Duolingo ao clicar.';}
   if($('auto').checked){$('status').textContent='Enviando a resposta… Use Parar para cancelar.';await delay(250);if(ticket!==generation||!$('auto').checked||document.hidden)return;
    await fill(s,response.data,ticket);await delay(150);if(ticket!==generation||!$('auto').checked||document.hidden)return;
    const next=document.querySelector('[data-test="player-next"]');
    if(s.exercise.responseMode==='pairs'){
     waiting={root:s.root,key:fingerprint(s.root),at:Date.now(),ticket};
     if(activeRoot()===s.root&&enabled(next)&&/^(verificar|check|comprobar)$/i.test(label(next)))next.click();
     $('fill').disabled=true;$('status').textContent='Pares preenchidos. Aguardando o resultado…';return;
    }
    if(!visible(next)||next.disabled||!s.root.isConnected||!visible(s.root)||!/^(verificar|check|comprobar)$/i.test(next.innerText.trim()))throw Error('Confira o preenchimento e envie manualmente.');
    lastAuto=s.key;waiting={root:s.root,key:fingerprint(s.root),at:Date.now(),ticket};next.click();$('fill').disabled=true;$('status').textContent='Resposta enviada. Aguardando o resultado para avançar…';
   }
  }catch(e){if(ticket!==generation)return;stop(/context invalidated/i.test(e.message)?'A extensão foi recarregada. Atualize esta página com F5.':e.message);}finally{busy=false;$('solve').disabled=false;if(pageDirty||waiting)scheduleTick();}
 }
 $('config').onclick=()=>chrome.runtime.sendMessage({type:'openSettings'});
 $('solve').onclick=solve;$('stop').onclick=()=>stop();
 $('fill').onclick=async()=>{if(!solution||busy)return;busy=true;const current=solution;$('fill').disabled=true;try{await fill(current.s,current.data,current.ticket);$('status').textContent=current.s.exercise.responseMode==='pairs'?'Preenchido: pares combinados e confirmados ao clicar.':'Preenchido. Confira e envie quando quiser.';}catch(e){stop(e.message);}finally{busy=false;scheduleTick();}};
 $('auto').onchange=()=>{generation++;solution=null;$('fill').disabled=true;if($('auto').checked){lastAuto='';if(!busy)solve();}else stop();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Pausado ao sair da aba.');});
 function scheduleTick(){
  pageDirty=true;if(tickTimer!==null)return;
  tickTimer=setTimeout(()=>{tickTimer=null;if(!busy&&!document.hidden)void tick();},50);
 }
 async function tick(){if(busy||document.hidden)return;
  const changed=pageDirty;pageDirty=false;
  if($('auto').checked&&waiting){busy=true;try{await continueAfterResult();}catch(e){stop(e.message);}finally{busy=false;if(pageDirty)scheduleTick();}return;}
  if(!changed)return;
  if(displayKey){try{const current=read(true);if(current.key!==displayKey||current.root!==displayRoot)clearPrevious();}catch{clearPrevious();}}
  if(!$('auto').checked)return;try{if(read().key!==lastAuto)solve();}catch(e){if(unsupported(e)&&skipAllowed(e)){busy=true;try{await skipUnsupported(e.message,generation);}catch(error){stop(error.message);}finally{busy=false;}}else stop(e.message);}
 }
 if(hasObserver){
  new MutationObserver(scheduleTick).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','data-test','hidden']});
  document.addEventListener('input',scheduleTick,true);
 }
 setInterval(()=>{
  if(busy||document.hidden||(!$('auto').checked&&!displayKey))return;
  if(!hasObserver||$('auto').checked)pageDirty=true;
  else if(!pageDirty){const root=activeRoot();pageDirty=root!==displayRoot||fingerprint(root)!==displayFingerprint;}
  return tick();
 },1000);
})();
