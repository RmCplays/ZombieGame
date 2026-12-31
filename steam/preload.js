/* ponte entre o jogo e o programa. QM_APP avisa o jogo de que ele não está no navegador; QM_CONTA guarda o progresso no arquivo que o Steam Cloud copia */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('QM_APP', 'steam');
contextBridge.exposeInMainWorld('QM_PC', { sair: () => ipcRenderer.send('sair'), telaCheia: () => ipcRenderer.send('telaCheia') });
contextBridge.exposeInMainWorld('QM_CONTA', {
  nome: ipcRenderer.sendSync('steam?') ? 'Steam Cloud' : '', // fora da Steam, a tela de Conquistas diz "Salvo neste aparelho"
  load: () => ipcRenderer.invoke('perfil:le'),
  save: texto => ipcRenderer.invoke('perfil:grava', texto)
});
