const form=document.querySelector('#settings'),status=document.querySelector('#status');
const groups={quality:[['reviewTranslations','Revisar o sentido da tradução antes de preencher (uma consulta adicional)'],['carefulTranslation','Priorizar precisão nas traduções (pode demorar e consumir mais tokens)'],['retryTemporary','Tentar novamente em sobrecarga temporária ou limite por minuto'],['secondOpinion','Permitir uma segunda análise para recusa ou formato inválido (pode demorar mais)']],types:[['translation','Tradução em campo de texto'],['wordBank','Ordenação de palavras'],['choices','Seleção de alternativas'],['pairs','Combinar pares de palavras escritas'],['gaps','Completar uma lacuna'],['patterns','Siga o modelo (usa imagem quando necessário)'],['multipleGaps','Lacunas múltiplas por cliques ou em campos de texto'],['reading','Leia e responda'],['conversation','Complete a conversa']],automation:[['allowSkip','Permitir pular atividades sem responder (erros da IA sempre pausam)'],['advance','Avançar após conferir o resultado'],['pauseOnWrong','Pausar quando o Duolingo indicar erro'],['skipDisabled','Pular tipos desativados acima']],unsupported:[['skipAudio','Pular atividades de escuta'],['skipSpeech','Pular atividades de fala'],['skipUnknown','Pular formatos desconhecidos (erros da IA sempre pausam)']]};
for(const [group,items] of Object.entries(groups))for(const [key,title] of items){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.name=key;label.append(input,document.createTextNode(title));document.querySelector('#'+group).append(label);}
const controls=document.querySelector('#controls');
function updateSkip() {
  for(const key of ['skipDisabled','skipAudio','skipSpeech','skipUnknown']){
    form.elements.namedItem(key).disabled=!form.elements.namedItem('allowSkip').checked;
  }
}
function render(settings){
  for(const [key,value] of Object.entries(settings)) form.elements.namedItem(key).checked=value;
  updateSkip();
}
chrome.storage.local.get('settings').then(({settings})=>{
  render(DuoSettings.normalize(settings));
  controls.disabled=false;
}).catch(()=>status.textContent='Não foi possível carregar suas configurações. Reabra esta página para tentar de novo.');
form.onchange=()=>{updateSkip();status.textContent='Alterações pendentes. Clique em Salvar para aplicar.';};
form.onsubmit=async event=>{
  event.preventDefault();
  if(controls.disabled)return;
  const settings={};
  for(const key of Object.keys(DuoSettings.defaults))settings[key]=form.elements.namedItem(key).checked;
  controls.disabled=true;
  try{
    await chrome.storage.local.set({settings});
    status.textContent='Configurações salvas.';
  }catch{status.textContent='Não foi possível salvar. Tente novamente.';}
  finally{controls.disabled=false;}
};
document.querySelector('#reset').onclick=()=>{render(DuoSettings.defaults);status.textContent='Padrões restaurados no formulário. Clique em Salvar para aplicar.';};
document.querySelector('#economy').onclick=()=>{
  for(const [key] of groups.quality)form.elements.namedItem(key).checked=false;
  status.textContent='Economia selecionada. Clique em Salvar para aplicar.';
};
