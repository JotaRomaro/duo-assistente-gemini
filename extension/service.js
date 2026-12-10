const DuoService = (() => {
  const base = 'http://127.0.0.1:8765';
  const updateMessage = 'Feche o serviço antigo e abra Iniciar.cmd da pasta atualizada.';

  async function request(path, options = {}) {
    try {
      return await fetch(base + path, {cache: 'no-store', redirect: 'error', credentials: 'omit', ...options});
    } catch (error) {
      if (options.signal?.aborted) throw options.signal.reason;
      throw Error('Serviço local indisponível. Abra Iniciar.cmd e mantenha a janela aberta.');
    }
  }

  async function health(signal = AbortSignal.timeout(5000)) {
    const response = await request('/health', {signal});
    const info = response.ok ? await response.json().catch(() => null) : null;
    if (info?.app !== 'duo-assistente-gemini' || info.protocol !== 1 || !Array.isArray(info.capabilities)) {
      throw Error('O serviço encontrado é incompatível. ' + updateMessage);
    }
    return info;
  }

  async function checkConnection(token) {
    if (/^AIza/.test(token)) throw Error('Use o código do botão Copiar código em Iniciar.cmd. A chave do Google é configurada no Windows.');
    if (!/^[A-Za-z0-9_-]{43,128}$/.test(token)) throw Error('Cole o código completo da janela de conexão do Duo Assistente.');
    const signal = AbortSignal.timeout(5000);
    const info = await health(signal);
    if (!info.capabilities.includes('connection_check')) throw Error(updateMessage);
    const response = await request('/connection', {signal, headers: {Authorization: 'Bearer ' + token}});
    if (response.status === 401) throw Error('Código recusado. Copie o código da janela de conexão e tente novamente.');
    if (!response.ok || (await response.json()).connected !== true) throw Error('O serviço não confirmou a conexão. ' + updateMessage);
    return info.version;
  }

  function message(error) {
    if (error?.name === 'TimeoutError') return 'O serviço demorou para responder. Confira a janela de Iniciar.cmd e tente novamente.';
    return error?.message || 'Não foi possível concluir a operação.';
  }
  return {request, health, checkConnection, message};
})();
