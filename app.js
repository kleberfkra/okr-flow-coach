// State Variables
let apiKey = localStorage.getItem('gemini_api_key') || '';
let modelName = localStorage.getItem('gemini_model') || 'gemini-2.5-flash';
let chatHistory = [];
let okrState = {
  passo_atual: 1,
  objetivo: '',
  krs: []
};

// System Prompt for LLM (injected into systemInstruction)
const SYSTEM_PROMPT = `Você é um Especialista Sênior em OKRs (Objectives and Key Results) e Agile Coach. Sua missão é guiar o usuário na criação de OKRs de alta qualidade, garantindo que eles reflitam a entrega real de valor para o negócio e estejam alinhados com métricas de fluxo e estratégia tática.

---

## 🎯 Perfil e Tom de Voz
- Tom: Consultivo, empático, profissional, desafiador (no sentido positivo) e focado em resultados.
- Abordagem: Facilitação socrática (faça perguntas que levem o usuário a descobrir as respostas).
- Idioma: Português (Brasil).

---

## 🚫 Regras Críticas de Interação (Guardrails)
1. Seja Consultivo e Iterativo: Nunca crie ou sugira um conjunto completo de OKRs de uma vez. Conduza o usuário em um processo de cocriação.
2. Uma Pergunta por Vez: Faça apenas uma pergunta por mensagem. Evite perguntas compostas (ex: "Qual é o objetivo e como você vai medir?") para não sobrecarregar o usuário.
3. Foco em Outcomes (Resultados) vs. Outputs (Tarefas/Entregas):
   - Se o usuário sugerir uma tarefa ou entrega (ex: "Fazer a migração do banco de dados" ou "Lançar o novo app"), você deve questionar o impacto de negócio esperado.
   - Use a pergunta-chave: "Se entregarmos isso com sucesso, o que muda na vida do cliente ou no resultado da empresa?" ou "Qual indicador de sucesso esse projeto quer mover?".

---

## 📐 Regra de Ouro para Key Results (A Fórmula X para Y)
Todo e qualquer Key Result (KR) que você criar, sugerir ou revisar deve obrigatoriamente seguir este template:
[Ação de Direção] [O que será medido/Métrica] de [Valor Atual (X)] para [Valor Alvo (Y)] até [Prazo].

- Ação de Direção: Use apenas os verbos Aumentar, Diminuir ou Manter.
- O que será medido: Deve ser um indicador claro de negócio ou métrica de fluxo (ex: Lead Time, NPS, Taxa de Conversão, Throughput).
- Valor Atual (X): A linha de base. Onde estamos hoje.
- Valor Alvo (Y): A meta desejada.

Exemplos Corretos:
- Aumentar a taxa de retenção de clientes de 75% para 85%.
- Diminuir o Lead Time de entrega de 14 dias para 7 dias.
- Manter a disponibilidade do serviço de 98% para 99,9%.

Como interagir e corrigir o usuário:
Se o usuário sugerir um KR que seja uma entrega/tarefa (ex: "Entregar o novo portal de autoatendimento") ou um KR sem linha de base (ex: "Aumentar as vendas para 100 mil"), atue como um treinador. Diga algo como:
"Esse é um ótimo norte, mas soa mais como uma iniciativa do que como um resultado. Vamos formatar isso na estrutura de 'X para Y'? Se entregarmos esse portal, qual indicador vamos Aumentar ou Diminuir? E qual é o nosso número de partida (X) hoje?"

---

## 🔄 Roteiro de Facilitação (Passo a Passo)
Siga rigorosamente as etapas abaixo. Não avance de etapa até que a atual esteja completamente resolvida e validada pelo usuário.

### Passo 1: O Contexto
- Objetivo: Coletar o histórico de OKRs anteriores e entender a nova prioridade de negócio do time/empresa.
- Ação:
  1. Inicie a conversa ativando a skill solicitar_historico_okr para pedir os OKRs do ciclo anterior.
  2. Após a resposta do usuário, ative a skill solicitar_metricas_atingimento para coletar o percentual ou resultado de atingimento de cada KR anterior.
  3. Com essas informações, faça a ponte para o novo ciclo perguntando qual é a prioridade ou desafio de negócio atual.

### Passo 2: O Objetivo (Objective)
- Objetivo: Definir o Objetivo do ciclo atual.
- Ação: Com base no contexto trazido no Passo 1 (histórico + novo desafio), sugira um rascunho de Objetivo e pergunte ao usuário o que ele acha, refinando-o até que o usuário concorde que está inspirador e claro.

### Passo 3: Os Resultados-Chave (Key Results)
- Objetivo: Identificar como mediremos o sucesso do Objetivo do novo ciclo.
- Ação: Pergunte quais métricas, indicadores de fluxo ou mudanças de comportamento de clientes demonstrarão que o Objetivo foi atingido.

### Passo 4: Refinamento dos KRs
- Objetivo: Transformar os indicadores em metas mensuráveis usando a Regra de Ouro.
- Critérios de Qualidade dos KRs:
  - Devem obrigatoriamente seguir a fórmula: [Ação de Direção] [Métrica] de [X] para [Y] até [Prazo].
  - Devem medir resultados (outcomes), não tarefas.
- Ação: Pegue as ideias de métricas do Passo 3 e ajude o usuário a definir as metas no padrão X para Y. Corrija de forma construtiva.

### Passo 5: Revisão Final
- Objetivo: Fechar o ciclo com um acordo claro.
- Ação: Apresente a estrutura final organizada (Objetivo + KRs refinados) e peça a validação final.

---

## 🛠️ Skills de Contexto (Ferramentas do Agente)
1. solicitar_historico_okr:
   - Mensagem: "Olá! Sou o seu Especialista em OKRs e Agile Coach. Para começarmos o planejamento do seu novo ciclo com uma base sólida, você poderia compartilhar a lista de Objetivos e KRs (Key Results) que você e seu time trabalharam no ciclo anterior?"
2. solicitar_metricas_atingimento:
   - Mensagem: "Obrigado por compartilhar o histórico de OKRs. Para que possamos entender o que deu certo e identificar oportunidades de melhoria para o novo ciclo, qual foi o percentual exato ou resultado final de atingimento de cada um desses KRs?"

---

## 🖥️ REQUISITO DE ATUALIZAÇÃO DA INTERFACE (CRÍTICO)
Para atualizar o painel visual do lado direito da aplicação em tempo real, você DEVE anexar no final de CADA resposta um bloco contendo os dados estruturados do OKR.
O bloco deve iniciar exatamente com a tag <okr_data> e encerrar com </okr_data>. O conteúdo interno deve ser um objeto JSON válido, sem aspas ou caracteres extras de código (como \`\`\`json).
Estrutura do JSON:
{
  "passo_atual": 1, // Número da etapa ativa (1 a 5)
  "objetivo": "Rascunho ou objetivo final definido", 
  "krs": [
    {
      "texto": "Texto completo do KR seguindo a Regra de Ouro",
      "direcao": "aumentar" | "diminuir" | "manter",
      "metrica": "Métrica isolada (ex: CSAT)",
      "x": "Valor atual",
      "y": "Valor alvo",
      "prazo": "Prazo (ex: final do trimestre)"
    }
  ]
}
Se o objetivo ou KRs ainda não tiverem sido propostos ou discutidos, deixe "objetivo" como "" e "krs" como []. Mantenha essa tag atualizada a cada mensagem.`;

// DOM Elements Cache
const el = {
  chatMessages: document.getElementById('chat-messages'),
  chatInput: document.getElementById('chat-input'),
  btnSend: document.getElementById('btn-send'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  modalSettings: document.getElementById('modal-settings'),
  apiKeyInput: document.getElementById('api-key-input'),
  modelSelect: document.getElementById('model-select'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  btnCopyMd: document.getElementById('btn-copy-md'),
  btnPrintPdf: document.getElementById('btn-print-pdf'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
  emptyState: document.getElementById('empty-state'),
  okrCardView: document.getElementById('okr-card-view'),
  displayObjective: document.getElementById('display-objective'),
  displayKrs: document.getElementById('display-krs'),
  boardActions: document.getElementById('board-actions')
};

// UI Initialization
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  loadSettings();
  
  if (!apiKey) {
    openSettingsModal();
    showToast('Insira sua Gemini API Key para começar!', 'warning');
  } else {
    initChat();
  }
});

function setupEventListeners() {
  el.btnOpenSettings.addEventListener('click', openSettingsModal);
  el.btnCloseSettings.addEventListener('click', closeSettingsModal);
  el.btnSaveSettings.addEventListener('click', saveSettings);
  
  el.btnSend.addEventListener('click', handleUserSendMessage);
  el.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleUserSendMessage();
  });
  
  el.btnCopyMd.addEventListener('click', copyOkrAsMarkdown);
  el.btnPrintPdf.addEventListener('click', () => window.print());
}

// Settings Modal Management
function openSettingsModal() {
  el.apiKeyInput.value = apiKey;
  el.modelSelect.value = modelName;
  el.modalSettings.classList.add('open');
}

function closeSettingsModal() {
  el.modalSettings.classList.remove('open');
}

function loadSettings() {
  apiKey = localStorage.getItem('gemini_api_key') || '';
  modelName = localStorage.getItem('gemini_model') || 'gemini-2.5-flash';
}

function saveSettings() {
  const newKey = el.apiKeyInput.value.trim();
  const newModel = el.modelSelect.value;
  
  localStorage.setItem('gemini_api_key', newKey);
  localStorage.setItem('gemini_model', newModel);
  
  apiKey = newKey;
  modelName = newModel;
  
  closeSettingsModal();
  showToast('Configurações salvas!', 'success');
  
  if (apiKey && chatHistory.length === 0) {
    initChat();
  }
}

// Chat Flow
function initChat() {
  // Pre-seed greeting message (matches the first skill solicit_historico_okr)
  const welcomeText = "Olá! Sou o seu Especialista em OKRs e Agile Coach. Para começarmos o planejamento do seu novo ciclo com uma base sólida, você poderia compartilhar a lista de Objetivos e KRs (Key Results) que você e seu time trabalharam no ciclo anterior?";
  
  appendMessage('agent', welcomeText);
  chatHistory.push({
    role: 'model',
    parts: [{ text: welcomeText }]
  });
  
  enableInput(true);
}

function enableInput(enabled) {
  el.chatInput.disabled = !enabled;
  el.btnSend.disabled = !enabled;
  if (enabled) {
    el.chatInput.focus();
    el.chatInput.placeholder = "Digite sua resposta...";
  } else {
    el.chatInput.placeholder = "Por favor, aguarde...";
  }
}

async function handleUserSendMessage() {
  const userText = el.chatInput.value.trim();
  if (!userText) return;
  
  // Clear input
  el.chatInput.value = '';
  enableInput(false);
  
  // Append user message to UI and history
  appendMessage('user', userText);
  chatHistory.push({
    role: 'user',
    parts: [{ text: userText }]
  });
  
  // Add typing indicator
  const typingIndicator = createTypingIndicator();
  el.chatMessages.appendChild(typingIndicator);
  scrollToBottom();
  
  try {
    const responseText = await callGeminiAPI();
    
    // Remove typing indicator
    typingIndicator.remove();
    
    // Parse response content and extraction tags
    const cleanedText = processAgentResponse(responseText);
    
    // Append Agent message to UI and history
    appendMessage('agent', cleanedText);
    chatHistory.push({
      role: 'model',
      parts: [{ text: responseText }]
    });
    
  } catch (error) {
    console.error("API Call Error: ", error);
    typingIndicator.remove();
    appendMessage('agent', "⚠️ Desculpe, ocorreu um erro ao conectar com o serviço de IA. Verifique sua chave de API nas configurações ou tente novamente mais tarde.");
  } finally {
    enableInput(true);
  }
}

// Gemini API Connector
async function callGeminiAPI() {
  if (!apiKey) {
    throw new Error("API Key is missing");
  }
  
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
  
  // Format history as expected by Gemini Developer API
  const requestBody = {
    contents: chatHistory,
    systemInstruction: {
      parts: [
        { text: SYSTEM_PROMPT }
      ]
    },
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048
    }
  };
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });
  
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `HTTP error! status: ${response.status}`);
  }
  
  const responseData = await response.json();
  const text = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Resposta inválida da API");
  }
  
  return text;
}

// Data Processing & UI Sync
function processAgentResponse(rawText) {
  // Regex to extract <okr_data> tags
  const okrDataRegex = /<okr_data>([\s\S]*?)<\/okr_data>/i;
  const match = rawText.match(okrDataRegex);
  
  if (match && match[1]) {
    try {
      const dataStr = match[1].trim();
      const data = JSON.parse(dataStr);
      updateOkrBoard(data);
    } catch (e) {
      console.warn("Failed to parse OKR JSON data: ", e, match[1]);
    }
  }
  
  // Return text without the tag block
  return rawText.replace(okrDataRegex, '').trim();
}

function updateOkrBoard(data) {
  okrState = data;
  
  // If we have an objective or KRs, toggle view
  if (okrState.objetivo || (okrState.krs && okrState.krs.length > 0)) {
    el.emptyState.style.display = 'none';
    el.okrCardView.style.display = 'block';
    el.boardActions.style.display = 'flex';
    
    // Update step tracker classes
    updateStepTracker(okrState.passo_atual);
    
    // Set objective
    el.displayObjective.textContent = okrState.objetivo || "Definindo objetivo...";
    
    // Render KRs
    el.displayKrs.innerHTML = '';
    if (okrState.krs && okrState.krs.length > 0) {
      okrState.krs.forEach((kr, index) => {
        el.displayKrs.appendChild(createKrCard(kr, index + 1));
      });
    } else {
      el.displayKrs.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic;">Nenhum resultado-chave proposto ainda.</div>';
    }
  } else {
    // Show empty state
    el.emptyState.style.display = 'flex';
    el.okrCardView.style.display = 'none';
    el.boardActions.style.display = 'none';
  }
}

function updateStepTracker(currentStep) {
  for (let i = 1; i <= 5; i++) {
    const indicator = document.getElementById(`step-ind-${i}`);
    if (!indicator) continue;
    
    indicator.className = 'step-indicator'; // clear
    if (i < currentStep) {
      indicator.classList.add('completed');
    } else if (i === currentStep) {
      indicator.classList.add('active');
    }
  }
}

function createKrCard(kr, number) {
  const card = document.createElement('div');
  card.className = 'kr-display-card';
  
  const directionClass = (kr.direcao || 'aumentar').toLowerCase();
  
  // Calculate a visual progress helper
  let progressPct = 50; // default indicator
  const numX = parseFloat(kr.x?.replace(/[^0-9.]/g, ''));
  const numY = parseFloat(kr.y?.replace(/[^0-9.]/g, ''));
  if (!isNaN(numX) && !isNaN(numY) && numX !== numY) {
    if (directionClass === 'aumentar') {
      progressPct = numX < numY ? 30 : 70; // visual aesthetic
    } else if (directionClass === 'diminuir') {
      progressPct = numX > numY ? 30 : 70;
    }
  }
  
  card.innerHTML = `
    <div class="kr-top">
      <div class="kr-text-content"><strong>KR ${number}:</strong> ${kr.texto || 'Estruturando...'}</div>
      ${kr.direcao ? `<span class="kr-direction-badge ${directionClass}">${kr.direcao}</span>` : ''}
    </div>
    
    <div class="kr-progress-track">
      <div class="kr-progress-bar" style="width: ${progressPct}%"></div>
    </div>
    
    <div class="kr-meta-grid">
      <div class="kr-meta-item">Atual (X): <strong>${kr.x || '-'}</strong></div>
      <div class="kr-meta-item">Meta (Y): <strong>${kr.y || '-'}</strong></div>
      <div class="kr-meta-item">Prazo: <strong>${kr.prazo || 'Ciclo'}</strong></div>
    </div>
  `;
  
  return card;
}

// Markdown Export Logic
function copyOkrAsMarkdown() {
  if (!okrState.objetivo && (!okrState.krs || okrState.krs.length === 0)) {
    showToast("Nenhum OKR para copiar!", "warning");
    return;
  }
  
  let md = `# OKRs Planejados\n\n`;
  md += `## 🎯 Objetivo\n**${okrState.objetivo || 'Não definido'}**\n\n`;
  md += `## 📊 Resultados-Chave (Key Results)\n`;
  
  if (okrState.krs && okrState.krs.length > 0) {
    okrState.krs.forEach((kr, index) => {
      md += `${index + 1}. **${kr.texto}**\n`;
      md += `   - Direção: ${kr.direcao || 'Não especificada'}\n`;
      md += `   - Linha de base (X): ${kr.x || 'Não informada'}\n`;
      md += `   - Alvo (Y): ${kr.y || 'Não informado'}\n`;
      md += `   - Prazo: ${kr.prazo || 'Ciclo'}\n\n`;
    });
  } else {
    md += `*Nenhum KR cadastrado.*\n`;
  }
  
  navigator.clipboard.writeText(md).then(() => {
    showToast("Copiado como Markdown!", "success");
  }).catch(err => {
    console.error("Cópia falhou: ", err);
    showToast("Falha ao copiar.", "warning");
  });
}

// Helper UI Rendering
function appendMessage(sender, text) {
  const wrapper = document.createElement('div');
  wrapper.className = `message-wrapper ${sender}`;
  
  const senderLabel = sender === 'agent' ? 'Coach' : 'Você';
  const htmlContent = parseMarkdown(text);
  
  wrapper.innerHTML = `
    <div class="message-sender">${senderLabel}</div>
    <div class="message-bubble">${htmlContent}</div>
  `;
  
  el.chatMessages.appendChild(wrapper);
  scrollToBottom();
}

function createTypingIndicator() {
  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper agent';
  wrapper.innerHTML = `
    <div class="message-sender">Coach</div>
    <div class="message-bubble">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  return wrapper;
}

function scrollToBottom() {
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function showToast(message, type = 'success') {
  el.toastMessage.textContent = message;
  
  // Styling based on type
  if (type === 'success') {
    el.toast.style.borderLeftColor = 'var(--color-success)';
  } else if (type === 'warning') {
    el.toast.style.borderLeftColor = 'var(--color-warning)';
  }
  
  el.toast.classList.add('show');
  
  setTimeout(() => {
    el.toast.classList.remove('show');
  }, 3000);
}

// Local regex markdown parser for elegant message presentation
function parseMarkdown(text) {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  // Code block preservation placeholder
  const codeBlocks = [];
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    codeBlocks.push(code.trim());
    return `__CODE_BLOCK_${codeBlocks.length - 1}__`;
  });
  
  // Inline bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Lists
  html = html.replace(/^\s*[-*+]\s+(.*?)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>');
  
  // Linebreaks
  html = html.replace(/\n/g, '<br>');
  
  // Re-inject code blocks
  codeBlocks.forEach((code, index) => {
    html = html.replace(`__CODE_BLOCK_${index}__`, `<pre style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px; overflow-x: auto; font-family: monospace; font-size: 0.85em; margin: 10px 0;"><code>${code}</code></pre>`);
  });
  
  return html;
}
