const field = document.querySelector('#token');
const saveButton = document.querySelector('#save');
const state = document.querySelector('#connection-state');
const status = document.querySelector('#status');
let revision = 0;

function showConnection(text, isError = false) {
  state.textContent = text;
  state.dataset.state = isError ? 'error' : '';
}

async function initialize() {
  try {
    const {token = ''} = await chrome.storage.local.get('token');
    field.value = token;
    field.disabled = saveButton.disabled = false;
    if (!token) return showConnection('Aguardando o código de conexão.');
    const version = await DuoService.checkConnection(token);
    if (revision === 0) showConnection('Conectado ao serviço local · v' + version);
  } catch (error) {
    if (revision === 0) showConnection(DuoService.message(error), true);
    field.disabled = saveButton.disabled = false;
  }
}

field.addEventListener('input', () => {
  revision++;
  showConnection('Clique em Testar e salvar para confirmar este código.');
});

document.querySelector('#connection').onsubmit = async event => {
  event.preventDefault();
  const token = field.value.trim();
  revision++;
  field.disabled = saveButton.disabled = true;
  showConnection('Verificando o código…');
  try {
    const version = await DuoService.checkConnection(token);
    await chrome.storage.local.set({token});
    field.value = token;
    showConnection('Conexão confirmada e salva · v' + version);
  } catch (error) {
    showConnection(DuoService.message(error), true);
  } finally {
    field.disabled = saveButton.disabled = false;
  }
};

document.querySelector('#options').onclick = () => chrome.runtime.openOptionsPage();
document.querySelector('#test-capture').onclick = async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
    if (!tab?.url?.startsWith('https://www.duolingo.com/')) throw Error('Abra o ícone da extensão em uma aba do Duolingo.');
    await chrome.tabs.captureVisibleTab(tab.windowId, {format:'jpeg', quality:30});
    status.textContent = 'Captura disponível nesta aba. A imagem de teste foi descartada.';
  } catch (error) {
    status.textContent = 'Falha no teste de captura. ' + DuoService.message(error).slice(0,240);
  } finally {
    button.disabled = false;
  }
};
initialize();
