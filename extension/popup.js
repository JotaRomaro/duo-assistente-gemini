const field=document.querySelector('#token');
chrome.storage.local.get('token').then(({token})=>field.value=token||'');
document.querySelector('#save').onclick=async()=>{await chrome.storage.local.set({token:field.value.trim()});document.querySelector('#status').textContent='Conexão salva. Atualize a página do Duolingo.';};

document.querySelector('#options').onclick=()=>chrome.runtime.openOptionsPage();

document.querySelector('#test-capture').onclick=async()=>{
 const status=document.querySelector('#status'),button=document.querySelector('#test-capture');button.disabled=true;
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.url?.startsWith('https://www.duolingo.com/'))throw Error('Abra este pop-up na aba do Duolingo.');
  await chrome.tabs.captureVisibleTab(tab.windowId,{format:'jpeg',quality:30});
  status.textContent='Captura funcionando nesta aba. A imagem de teste foi descartada e não foi enviada ao Google. Feche o pop-up, aguarde um segundo e tente Mostrar resposta.';
 }catch(error){status.textContent='Não foi possível capturar. Recarregue a extensão em chrome://extensions, atualize o Duolingo com F5 e abra o ícone novamente. Detalhe: '+String(error.message||error).slice(0,240);}
 finally{button.disabled=false;}
};
