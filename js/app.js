const VAGAS_POR_TURMA = {
  "Dança (Balé) Matutino": 50,
  "Dança (Balé) Vespertino": 50,
  "Futsal Matutino": 30,
  "Futsal Vespertino": 50,
  "Judô Matutino": 30,
  "Judô Vespertino": 30,
  "Jiu-Jitsu Matutino": 16,
  "Jiu-Jitsu Vespertino": 16,
  "Jiu-Jitsu Noturno": 33,
  "Funcional Matutino": 30,
  "Funcional Noturno": 70
};

const TURMA_ORDEM = Object.keys(VAGAS_POR_TURMA);

const REGIOES_PRIORITARIAS = ["P Sul", "Sol Nascente", "Pôr do Sol"];

// Nova regra de vínculo (conforme solicitado)
const PONTOS_VINCULO = {
  "Aluno atual com frequência regular e conduta adequada": 10,
  "Novo aluno": 7,
  "Ex-aluno": 3
};

function normalizeVinculo(raw) {
  if (!raw) return '';
  const v = String(raw).toLowerCase();
  if (
    v.includes('aluno atual') ||
    v.includes('matrícula ativa') ||
    v.includes('matricula ativa') ||
    v.includes('frequentando') ||
    v.includes('frequente') ||
    v.includes('frequência') ||
    v.includes('frequencia') ||
    v.includes('com matrícula ativa') ||
    v.includes('com matricula ativa')
  ) return 'Aluno atual com frequência regular e conduta adequada';
  if (v.includes('novo') || v.includes('novo aluno') || v.includes('novo candidato')) return 'Novo aluno';
  if (v.includes('ex') || v.includes('ex-aluno') || v.includes('ex aluno') || v.includes('já participou') || v.includes('ja participou')) return 'Ex-aluno';
  return raw;
}

function parseIdade(raw) {
  if (raw === undefined || raw === null) return null;
  const cleaned = String(raw).replace(/[^0-9\-\.]/g, '').trim();
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function normalizeModalidade(raw) {
  if (!raw) return '';
  const v = String(raw).toLowerCase();
  if (v.includes('dança') || v.includes('danca') || v.includes('balé') || v.includes('bale')) return 'Dança/Balé';
  if (v.includes('futsal')) return 'Futsal';
  if (v.includes('jiu-jitsu') || v.includes('jiu jitsu')) return 'Jiu-Jitsu';
  if (v.includes('judô') || v.includes('judo')) return 'Judô';
  if (v.includes('ginástica') || v.includes('ginastica') || v.includes('funcional')) return 'Ginástica Master/Funcional';
  return String(raw).trim();
}

function parseModalidades(raw) {
  if (!raw) return [];
  const parts = String(raw).split(/[,;]+/).map((part) => part.trim()).filter(Boolean);
  return [...new Set(parts)];
}

function getCategoriaModalidade(modalidade) {
  if (!modalidade) return null;
  const v = String(modalidade).toLowerCase();
  if (v.includes('dança') || v.includes('danca') || v.includes('balé') || v.includes('bale')) return 'Dança/Balé';
  if (v.includes('futsal')) return 'Futsal';
  if (v.includes('jiu-jitsu') || v.includes('jiu jitsu')) return 'Jiu-Jitsu';
  if (v.includes('judô') || v.includes('judo')) return 'Judô';
  if (v.includes('funcional') || v.includes('ginastica master')) return 'Ginástica Master/Funcional';
  return null;
}

function identificarTurma(modalidadeOriginal) {
  const texto = String(modalidadeOriginal || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tipo = texto.includes('danca') || texto.includes('bale') ? 'Dança (Balé)'
    : texto.includes('futsal') ? 'Futsal'
    : texto.includes('jiu-jitsu') || texto.includes('jiu jitsu') ? 'Jiu-Jitsu'
    : texto.includes('judo') || texto.includes('judô') ? 'Judô'
    : texto.includes('funcional') || texto.includes('ginastica') ? 'Funcional'
    : null;
  const turno = texto.includes('matutino') ? 'Matutino'
    : texto.includes('vespertino') ? 'Vespertino'
    : texto.includes('noturno') ? 'Noturno'
    : null;

  if (!tipo || !turno) {
    return 'TURMA NÃO IDENTIFICADA';
  }
  return `${tipo} ${turno}`;
}

function normalizeVulnerabilidade(raw) {
  if (!raw) return 'Não informado';
  const v = String(raw).trim().toLowerCase();
  if (v === 'sim' || v.includes('sim')) return 'CadÚnico';
  return 'Não informado';
}

const PONTOS_VULNERABILIDADE = {
  "CadÚnico": 5,
  "Programa social": 4,
  "Declaração de baixa renda": 4,
  "Não informado": 0
};

const FAIXAS_ETARIAS = {
  "Dança/Balé": { min: 4, max: 17 },
  "Futsal": { min: 4, max: 17 },
  "Jiu-Jitsu": { min: 4, max: 17 },
  "Judô": { min: 4, max: 17 },
  "Ginástica Master/Funcional": { min: 16, max: 120 }
};

let candidatos = [];

// URL fixa da planilha CSV (constante solicitada)
const GOOGLE_SHEETS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRy2_mqngh0JP2TGOaioY3So4N9WRYeVds_MrHgOKbRZY9qOyNDnyXJn2LhhG5Dc5ONmOzYzlsfki9p/pub?gid=305136546&single=true&output=csv";

function initDashboard() {
  carregarFiltros();
  // Detecta protocolo local e mostra aviso de uso do Live Server
  if (window.location && window.location.protocol === 'file:') {
    const lw = document.getElementById('localWarning'); if (lw) lw.style.display = 'block';
  }
  // carregar dados da planilha (e repetir a cada 60s)
  carregarDadosPlanilha();
  setInterval(carregarDadosPlanilha, 60000);
  document.getElementById("buscaNome").addEventListener("input", renderizarTabela);
  document.getElementById("filtroModalidade").addEventListener("change", renderizarTabela);
  document.getElementById("filtroStatus").addEventListener("change", renderizarTabela);
  document.getElementById("filtroRegiao").addEventListener("change", renderizarTabela);
  const limparFiltrosBtn = document.getElementById("limparFiltros");
  if (limparFiltrosBtn) limparFiltrosBtn.addEventListener("click", limparFiltros);
  document.getElementById("exportCsv").addEventListener("click", exportCSV);
  document.getElementById("exportExcel").addEventListener("click", exportExcel);
  document.getElementById("exportPdf").addEventListener("click", exportPDF);

  // Fallback handlers: usar URL, upload CSV, colar CSV
  const useBtn = document.getElementById('useCsvUrl');
  if (useBtn) useBtn.addEventListener('click', () => {
    const url = document.getElementById('customCsvUrl').value.trim();
    if (!url) return alert('Cole a URL pública do CSV antes de usar.');
    loadFromUrl(url);
  });

  const upload = document.getElementById('uploadCsv');
  if (upload) upload.addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      loadFromCsvText(text);
    };
    reader.readAsText(f, 'utf-8');
  });

  const pasteBtn = document.getElementById('loadPastedCsv');
  if (pasteBtn) pasteBtn.addEventListener('click', () => {
    const txt = document.getElementById('pasteCsv').value || '';
    if (!txt.trim()) return alert('Cole o conteúdo CSV antes de carregar.');
    loadFromCsvText(txt);
  });

  // pré-preencher campo com a URL pública fornecida (facilita testes locais)
  const cu = document.getElementById('customCsvUrl'); if (cu) cu.value = GOOGLE_SHEETS_CSV_URL;
}
// Função para mostrar erros com instrução de Live Server
function mostrarErro(mensagem, sheetUrl) {
  const errBox = document.getElementById('dataError');
  if (!errBox) return;
  errBox.style.display = 'block';
  const sheetLink = sheetUrl ? ('<a href="' + sheetUrl + '" target="_blank" rel="noopener">Abrir planilha (CSV)</a>') : '';
  errBox.innerHTML = `
    <div style="background:#ffe8e6;border:1px solid #f5c2c0;padding:12px;border-radius:10px;color:#7a231f;">
      <strong>Erro ao carregar a planilha oficial.</strong>
      <div style="margin-top:6px;">Detalhes: ${escapeHtml(String(mensagem || 'Erro desconhecido'))}</div>
      <div style="margin-top:8px;color:#7a231f;font-weight:600;">Para testar localmente, abra com Live Server. Não abra diretamente pelo arquivo C:/.</div>
      <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
        <button id="retryLoad" style="background:#1f3c88;color:#fff;border:none;padding:8px 10px;border-radius:8px;cursor:pointer;">Tentar novamente</button>
        ${sheetLink}
      </div>
    </div>
  `;
  const lu = document.getElementById('lastUpdated'); if (lu) lu.textContent = 'Dados indisponíveis.';
  const retryBtn = document.getElementById('retryLoad');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      errBox.style.display = 'none';
      carregarDadosPlanilha();
    });
  }
}

// Carrega os dados da planilha pública com bust de cache e tratamento de erro robusto
async function carregarDadosPlanilha() {
  const url = GOOGLE_SHEETS_CSV_URL + "&cacheBust=" + new Date().getTime();

  try {
    const resposta = await fetch(url);

    if (!resposta.ok) {
      throw new Error("Erro HTTP: " + resposta.status);
    }

    const csv = await resposta.text();

    if (!csv || csv.trim().length === 0) {
      throw new Error("CSV vazio ou indisponível");
    }

    const dados = converterCSVParaObjetos(csv);

    candidatos = dados;
    atualizarFiltroModalidade();
    const listaProcessada = processarCandidatos();
    renderizarTabela(listaProcessada);
    atualizarCards(listaProcessada);
    atualizarResumoTurma(listaProcessada);

    // mostrar última atualização
    window.__dashboard_last_updated = new Date();
    const lu = document.getElementById('lastUpdated'); if (lu) lu.textContent = 'Última atualização: ' + new Date().toLocaleString();
    const errBox = document.getElementById('dataError'); if (errBox) errBox.style.display = 'none';

    console.log("Planilha carregada com sucesso:", dados.length, "registros");
    if (dados.length) console.log("Primeiro registro:", dados[0]);

  } catch (erro) {
    console.error("Erro ao carregar planilha:", erro);
    mostrarErro(erro.message || String(erro), url);
  }
}

async function loadFromUrl(sheetCsvUrl) {
  try {
    const resposta = await fetch(sheetCsvUrl);
    if (!resposta.ok) {
      throw new Error('Planilha indisponível: ' + resposta.status + ' ' + resposta.statusText);
    }
    const texto = await resposta.text();
    loadFromCsvText(texto);
    const errBox = document.getElementById('dataError'); if (errBox) errBox.style.display = 'none';
  } catch (err) {
    candidatos = [];
    console.error(err);
    mostrarErro(err.message || String(err), sheetCsvUrl);
  }
}

function loadFromCsvText(text) {
  // Converte CSV cru para objetos padronizados
  const registros = converterCSVParaObjetos(text || '');
  candidatos = registros;
  atualizarFiltroModalidade();
  const listaProcessada = processarCandidatos();
  renderizarTabela(listaProcessada);
  atualizarCards(listaProcessada);
  atualizarResumoTurma(listaProcessada);
  window.__dashboard_last_updated = new Date();
  const lu = document.getElementById('lastUpdated'); if (lu) lu.textContent = 'Última atualização: ' + new Date().toLocaleString();
}

// Converte CSV em objetos padronizados, tratando acentuação, BOM e múltiplas variações de cabeçalho
function converterCSVParaObjetos(csv) {
  if (typeof csv !== 'string') return [];
  // remover BOM se presente
  if (csv.charCodeAt(0) === 0xFEFF) csv = csv.slice(1);
  const rows = parseCsvToObjects(csv);
  const montados = [];

  rows.forEach((r) => {
    // função util para obter valor por várias variações de header
    const g = (keys) => {
      for (let k of keys) {
        if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return String(r[k]).trim();
      }
      return '';
    };

    const nome = g(['Nome do candidato','Nome completo','Nome Completo','Nome completo','nome','Nome','Nome do candidato','Nome']);
    const modalidadeRaw = g(['Modalidade','MODALIDADES / TURNO','Modalidades / Turno','modalidade','Modalidade(s)','modalidades']);
    const vinculoRaw = g(['Vínculo com o projeto','Vínculo','Vinculo', 'Qual o vínculo do candidato à vaga, com o Instituto Meninos do Pôr do Sol?','vinculo']);
    const territorioRaw = g(['Território','Territorio','Região','Regiao','Cidade / Bairro','Cidade/Bairro','regiao']);
    const vulnerabilidadeRaw = g(['Vulnerabilidade','vulnerabilidade','A família possui inscrição ativa no Cadastro Único (Cadúnico)?']);
    const perfilRaw = g(['Perfil técnico','Perfil','perfil','Perfil técnico (sim/não)']);
    const dataInscricaoRaw = g(['Data inscrição','Data de inscrição','dataInscricao','Carimbo de data/hora','Data','data']);
    const documentacaoRaw = g(['Documentação','Documentacao','documentacao']);
    const idadeRaw = g(['Idade','idade','IDADE']);

    const modalidades = parseModalidades(modalidadeRaw || '');
    const base = {
      nome: nome || '' ,
      modalidadeOriginal: modalidadeRaw || '',
      turma: identificarTurma(modalidadeRaw || ''),
      idade: parseIdade(idadeRaw || ''),
      regiao: territorioRaw || '',
      vinculo: normalizeVinculo(vinculoRaw || ''),
      vulnerabilidade: normalizeVulnerabilidade(vulnerabilidadeRaw || ''),
      documentacao: documentacaoRaw || 'Completa',
      dataInscricao: dataInscricaoRaw || '',
      perfil: perfilRaw || ''
    };

    if (modalidades.length === 0) {
      montados.push({ ...base, modalidade: (modalidadeRaw || 'Não informada').trim() });
    } else {
      modalidades.forEach((m) => {
        const original = m || modalidadeRaw;
        montados.push({ ...base, modalidade: original, turma: identificarTurma(original) });
      });
    }
  });

  return montados;
}

// Parser CSV simples que lida com aspas e vírgulas
function parseCsvToObjects(csvText) {
  const lines = csvText.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]);
  const results = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    if (row.length === 0) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j].trim()] = row[j] !== undefined ? row[j].trim() : '';
    }
    results.push(obj);
  }
  return results;
}

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i+1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
      continue;
    }
    if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  result.push(cur);
  return result;
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function verificarFaixaEtaria(modalidade, idade) {
  const categoria = getCategoriaModalidade(modalidade);
  const faixa = FAIXAS_ETARIAS[categoria];
  if (!faixa) return { adequada: false, descricao: "Incompatível" };
  const adequada = idade >= faixa.min && idade <= faixa.max;
  return { adequada, descricao: adequada ? "Adequado" : "Incompatível" };
}

function getVagasPorTurma(modalidade) {
  if (!modalidade) return 0;
  if (VAGAS_POR_TURMA.hasOwnProperty(modalidade)) {
    return VAGAS_POR_TURMA[modalidade];
  }
  const normalized = modalidade.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const key of Object.keys(VAGAS_POR_TURMA)) {
    const keyNormalized = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (keyNormalized.toLowerCase() === normalized.toLowerCase()) {
      return VAGAS_POR_TURMA[key];
    }
  }
  return 0;
}

function calcularPontuacao(candidato, perfilAdequado) {
  let pontos = 0;
  pontos += PONTOS_VINCULO[candidato.vinculo] || 0;
  pontos += REGIOES_PRIORITARIAS.includes(candidato.regiao) ? 5 : 0;
  pontos += PONTOS_VULNERABILIDADE[candidato.vulnerabilidade] || 0;
  pontos += perfilAdequado ? 3 : 0;
  return pontos;
}

function ordenarCandidatos(lista) {
  return lista.sort((a, b) => {
    const ordemA = TURMA_ORDEM.indexOf(a.turma);
    const ordemB = TURMA_ORDEM.indexOf(b.turma);
    if (ordemA !== ordemB) {
      if (ordemA === -1) return 1;
      if (ordemB === -1) return -1;
      return ordemA - ordemB;
    }
    if (a.turma !== b.turma) {
      return a.turma.localeCompare(b.turma, 'pt-BR', { sensitivity: 'base' });
    }
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if ((PONTOS_VINCULO[b.vinculo] || 0) !== (PONTOS_VINCULO[a.vinculo] || 0)) {
      return (PONTOS_VINCULO[b.vinculo] || 0) - (PONTOS_VINCULO[a.vinculo] || 0);
    }
    const regA = REGIOES_PRIORITARIAS.includes(a.regiao) ? 1 : 0;
    const regB = REGIOES_PRIORITARIAS.includes(b.regiao) ? 1 : 0;
    if (regA !== regB) return regB - regA;
    const vulA = PONTOS_VULNERABILIDADE[a.vulnerabilidade] || 0;
    const vulB = PONTOS_VULNERABILIDADE[b.vulnerabilidade] || 0;
    if (vulA !== vulB) return vulB - vulA;
    return a.dataInscricaoObj - b.dataInscricaoObj;
  });
}

function processarCandidatos() {
  const lista = candidatos.map((candidato) => {
    const faixa = verificarFaixaEtaria(candidato.turma, candidato.idade);
    const pontos = calcularPontuacao(candidato, faixa.adequada);
    return {
      ...candidato,
      faixaAdequada: faixa.adequada,
      perfil: candidato.perfil || '',
      pontos,
      dataInscricaoObj: new Date(candidato.dataInscricao)
    };
  });

  const ordenados = ordenarCandidatos(lista);
  const contadorPorTurma = {};

  return ordenados.map((candidato) => {
    contadorPorTurma[candidato.turma] = (contadorPorTurma[candidato.turma] || 0) + 1;
    const classificacao = contadorPorTurma[candidato.turma];
    const vagas = getVagasPorTurma(candidato.turma);

    let status = "";
    if (!candidato.faixaAdequada) {
      status = "INDEFERIDO";
    } else if (candidato.documentacao !== "Completa") {
      status = "PENDENTE";
    } else if (classificacao <= vagas) {
      status = "CLASSIFICADO";
    } else {
      status = "LISTA DE ESPERA";
    }

    console.log('Modalidade original:', candidato.modalidadeOriginal || candidato.modalidade, 'Turma identificada:', candidato.turma, 'Vagas da turma:', vagas, 'Posição na turma:', classificacao, 'Status final:', status);

    return {
      ...candidato,
      classificacao,
      vagasDisponiveis: vagas,
      status
    };
  });
}

function carregarFiltros() {
  const filtroModalidade = document.getElementById("filtroModalidade");
  const filtroStatus = document.getElementById("filtroStatus");
  const filtroRegiao = document.getElementById("filtroRegiao");

  if (filtroModalidade) {
    filtroModalidade.innerHTML = '<option value="" disabled selected>Selecionar modalidades / turmas (Ctrl/Cmd)</option>';
    filtroModalidade.selectedIndex = -1;
  }

  if (filtroStatus) {
    filtroStatus.innerHTML = '<option value="" disabled selected>Selecionar status (Ctrl/Cmd)</option>';
    filtroStatus.selectedIndex = -1;
  }

  if (filtroRegiao) {
    filtroRegiao.innerHTML = '<option value="" disabled selected>Selecionar regiões (Ctrl/Cmd)</option>';
    filtroRegiao.selectedIndex = -1;
  }

  ["P Sul", "Sol Nascente", "Pôr do Sol", "Ceilândia", "Taguatinga", "Recanto das Emas"].forEach((regiao) => {
    const option = document.createElement("option");
    option.value = regiao;
    option.textContent = regiao;
    filtroRegiao.appendChild(option);
  });

  ["CLASSIFICADO", "LISTA DE ESPERA", "PENDENTE", "INDEFERIDO"].forEach((status) => {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    filtroStatus.appendChild(option);
  });
}

function atualizarFiltroModalidade() {
  const filtroModalidade = document.getElementById("filtroModalidade");
  if (!filtroModalidade) return;
  const selecionados = Array.from(filtroModalidade.selectedOptions).map((opt) => opt.value).filter(Boolean);
  const modalidades = Array.from(new Set(candidatos.map((c) => c.turma).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
  filtroModalidade.innerHTML = '<option value="" disabled selected>Selecionar modalidades / turmas (Ctrl/Cmd)</option>';
  modalidades.forEach((modalidade) => {
    const option = document.createElement("option");
    option.value = modalidade;
    option.textContent = modalidade;
    if (selecionados.includes(modalidade)) {
      option.selected = true;
    }
    filtroModalidade.appendChild(option);
  });
}

function atualizarResumoTurma(listaProcessada) {
  const resumo = {};
  listaProcessada.forEach((candidato) => {
    const turma = candidato.turma || 'Não informada';
    const vagas = getVagasPorTurma(turma);
    if (!resumo[turma]) {
      resumo[turma] = { inscritos: 0, classificados: 0, vagas, ocupadas: 0 };
    }
    resumo[turma].inscritos += 1;
    if (candidato.status === 'CLASSIFICADO') {
      resumo[turma].classificados += 1;
      resumo[turma].ocupadas += 1;
    }
  });

  const container = document.getElementById('turmaSummary');
  if (!container) return;

  const linhas = Object.keys(resumo).sort((a, b) => {
    const idxA = TURMA_ORDEM.indexOf(a);
    const idxB = TURMA_ORDEM.indexOf(b);
    if (idxA !== idxB) {
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    }
    return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
  }).map((turma) => {
    const item = resumo[turma];
    const restante = Math.max(0, item.vagas - item.ocupadas);
    const taxa = item.vagas > 0 ? Math.round((item.ocupadas / item.vagas) * 100) : 0;
    return `
      <tr>
        <td>${turma}</td>
        <td>${item.vagas}</td>
        <td>${item.inscritos}</td>
        <td>${item.ocupadas}</td>
        <td>${restante}</td>
        <td>${taxa}%</td>
      </tr>
    `;
  });

  if (linhas.length === 0) {
    container.innerHTML = '<div style="padding:14px;color:#576073;">Nenhuma turma encontrada.</div>';
    return;
  }

  container.innerHTML = `
    <table style="width:100%;border-collapse:collapse;min-width:720px;">
      <thead>
        <tr style="background:#1f3c88;color:#fff;">
          <th style="padding:10px;text-align:left;">Turma / Modalidade</th>
          <th style="padding:10px;text-align:right;">Vagas</th>
          <th style="padding:10px;text-align:right;">Inscritos</th>
          <th style="padding:10px;text-align:right;">Vagas ocupadas</th>
          <th style="padding:10px;text-align:right;">Vagas restantes</th>
          <th style="padding:10px;text-align:right;">% Ocupação</th>
        </tr>
      </thead>
      <tbody>${linhas.join('')}</tbody>
    </table>
  `;
}

function formatarData(iso) {
  const [ano, mes, dia] = iso.split("-");
  if (!iso) return '';
  const s = String(iso).trim();
  if (s.includes('-')) {
    const partes = s.split('-');
    // esperando YYYY-MM-DD
    if (partes.length === 3 && partes[0].length === 4) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return s;
  }
  if (s.includes('/')) {
    // já no formato DD/MM/YYYY
    return s;
  }
  return s;
}

function limparFiltros() {
  const busca = document.getElementById("buscaNome");
  const filtroModalidade = document.getElementById("filtroModalidade");
  const filtroStatus = document.getElementById("filtroStatus");
  const filtroRegiao = document.getElementById("filtroRegiao");

  if (busca) busca.value = "";
  [filtroModalidade, filtroStatus, filtroRegiao].forEach((select) => {
    if (!select) return;
    Array.from(select.options).forEach((option) => {
      option.selected = false;
    });
    select.selectedIndex = -1;
  });

  renderizarTabela(processarCandidatos());
}

function getSelectedValues(elementId) {
  const select = document.getElementById(elementId);
  if (!select) return [];
  return Array.from(select.selectedOptions).map((opt) => opt.value).filter(Boolean);
}

function filtrarCandidatos(lista) {
  const busca = document.getElementById("buscaNome").value.trim().toLowerCase();
  const modalidadeSelecionada = getSelectedValues("filtroModalidade");
  const statusSelecionado = getSelectedValues("filtroStatus");
  const regiaoSelecionado = getSelectedValues("filtroRegiao");

  return lista.filter((candidato) => {
    const correspondeNome = candidato.nome.toLowerCase().includes(busca);
    const correspondeModalidade = modalidadeSelecionada.length === 0 || modalidadeSelecionada.includes(candidato.turma);
    const correspondeStatus = statusSelecionado.length === 0 || statusSelecionado.includes(candidato.status);
    const correspondeRegiao = regiaoSelecionado.length === 0 || regiaoSelecionado.includes(candidato.regiao);
    return correspondeNome && correspondeModalidade && correspondeStatus && correspondeRegiao;
  });
}

function atualizarCards(lista) {
  document.getElementById("totalInscritos").textContent = lista.length;
  document.getElementById("totalClassificados").textContent = lista.filter((c) => c.status === "CLASSIFICADO").length;
  document.getElementById("totalEspera").textContent = lista.filter((c) => c.status === "LISTA DE ESPERA").length;
  document.getElementById("totalPendentes").textContent = lista.filter((c) => c.status === "PENDENTE").length;
  document.getElementById("totalIndeferidos").textContent = lista.filter((c) => c.status === "INDEFERIDO").length;
}

function renderizarTabela(listaProcessada) {
  const tabela = document.getElementById("tabelaRanking");
  const tabelaLista = Array.isArray(listaProcessada) ? listaProcessada : processarCandidatos();
  const listaFiltrada = filtrarCandidatos(tabelaLista);

  tabela.innerHTML = "";

  if (listaFiltrada.length === 0) {
    tabela.innerHTML = `<tr><td colspan=12 style="text-align:center; padding: 22px; color: #576073;">Nenhum candidato encontrado.</td></tr>`;
  } else {
    listaFiltrada.forEach((candidato) => {
      const linha = document.createElement("tr");
      const classeStatus = {
        CLASSIFICADO: "classificado",
        "LISTA DE ESPERA": "espera",
        PENDENTE: "pendente",
        INDEFERIDO: "indeferido"
      }[candidato.status] || "";

      linha.innerHTML = `
        <td>${candidato.classificacao}º</td>
        <td>${candidato.nome}</td>
        <td>${candidato.idade}</td>
        <td>${candidato.modalidadeOriginal || candidato.modalidade}</td>
        <td>${candidato.turma}</td>
        <td>${candidato.regiao}</td>
        <td>${candidato.vinculo}</td>
        <td>${candidato.vulnerabilidade}</td>
        <td>${candidato.documentacao}</td>
        <td>${candidato.pontos}</td>
        <td>${formatarData(candidato.dataInscricao)}</td>
        <td><span class="status ${classeStatus}">${candidato.status}</span></td>
      `;
      tabela.appendChild(linha);
    });
  }

  atualizarCards(tabelaLista);
  atualizarResumoTurma(tabelaLista);
}

function exportarArquivo(conteudo, nome, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function gerarCSV(candidatosExport) {
  const cabecalho = [
    "Classificação",
    "Nome",
    "Idade",
    "Modalidade",
    "Turma identificada",
    "Região",
    "Vínculo",
    "Vulnerabilidade",
    "Documentação",
    "Pontuação",
    "Data de inscrição",
    "Status"
  ];

  const escape = (valor) => `"${String(valor).replace(/"/g, '""')}"`;
  const linhas = candidatosExport.map((candidato) => [
    `${candidato.classificacao}º`,
    candidato.nome,
    candidato.idade,
    candidato.modalidadeOriginal || candidato.modalidade,
    candidato.turma,
    candidato.regiao,
    candidato.vinculo,
    candidato.vulnerabilidade,
    candidato.documentacao,
    candidato.pontos,
    formatarData(candidato.dataInscricao),
    candidato.status
  ].map(escape).join(","));

  return [cabecalho.map(escape).join(","), ...linhas].join("\r\n");
}

function exportCSV() {
  const exportacaoRaw = filtrarCandidatos(processarCandidatos());
  // Ordenar conforme requisito de exportação: Modalidade, Pontuação (desc), Data de inscrição (asc)
  const exportacao = exportacaoRaw.slice().sort((a, b) => {
    const modA = TURMA_ORDEM.indexOf(a.turma);
    const modB = TURMA_ORDEM.indexOf(b.turma);
    if (modA !== modB) {
      if (modA === -1) return 1;
      if (modB === -1) return -1;
      return modA - modB;
    }
    if (a.turma !== b.turma) return a.turma.localeCompare(b.turma, 'pt-BR', { sensitivity: 'base' });
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    return new Date(a.dataInscricao) - new Date(b.dataInscricao);
  });
  // Recalcular classificação por turma para exibição no arquivo
  const contador = {};
  exportacao.forEach((c) => {
    contador[c.turma] = (contador[c.turma] || 0) + 1;
    c.classificacao = contador[c.turma];
  });
  const csv = gerarCSV(exportacao);
  // Prepend UTF-8 BOM so Excel recognizes UTF-8 and separates columns correctly
  exportarArquivo('\uFEFF' + csv, "dashboard-selecao.csv", "text/csv;charset=utf-8;");
}

function exportExcel() {
    const exportacaoRaw = filtrarCandidatos(processarCandidatos());
    const exportacao = exportacaoRaw.slice().sort((a, b) => {
      const modA = TURMA_ORDEM.indexOf(a.turma);
      const modB = TURMA_ORDEM.indexOf(b.turma);
      if (modA !== modB) {
        if (modA === -1) return 1;
        if (modB === -1) return -1;
        return modA - modB;
      }
      if (a.turma !== b.turma) return a.turma.localeCompare(b.turma, 'pt-BR', { sensitivity: 'base' });
      if (b.pontos !== a.pontos) return b.pontos - a.pontos;
      return new Date(a.dataInscricao) - new Date(b.dataInscricao);
    });
    const contadorPdf = {};
    exportacao.forEach((c) => { contadorPdf[c.turma] = (contadorPdf[c.turma] || 0) + 1; c.classificacao = contadorPdf[c.turma]; });

  if (typeof XLSX === 'undefined') {
    alert('SheetJS (xlsx) não encontrado. Certifique-se de carregar a biblioteca.');
    return;
  }

  // Monta workbook e planilha
  const wb = XLSX.utils.book_new();

  // Cabeçalho institucional no topo
  const nowStr = new Date().toLocaleString();
  const headerLines = [
    ["INSTITUTO MENINOS DO PÔR DO SOL"],
    ["RESULTADO PRELIMINAR DE CLASSIFICAÇÃO"],
    ["EDITAL Nº 001/2026"],
    [`Gerado em: ${nowStr}`],
    []
  ];

  const cols = [
    "Classificação",
    "Nome do candidato",
    "Modalidade",
    "Turma identificada",
    "Vínculo com o projeto",
    "Território",
    "Vulnerabilidade",
    "Perfil técnico",
    "Data de inscrição",
    "Pontuação",
    "Status"
  ];

  const dataRows = exportacao.map(c => [
    `${c.classificacao}º`,
    c.nome,
    c.modalidadeOriginal || c.modalidade,
    c.turma,
    c.vinculo,
    c.regiao,
    c.vulnerabilidade,
    c.perfil,
    formatarData(c.dataInscricao),
    c.pontos,
    c.status
  ]);

  const aoa = [...headerLines, cols, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  const headerRowIndexZeroBased = headerLines.length; // 0-based row index for the column headers
  const lastDataRowIndexZeroBased = headerRowIndexZeroBased + dataRows.length;

  // Configurar autofiltro e congelar primeira linha do cabeçalho de colunas
  const startCol = 0;
  const endCol = cols.length - 1;
  const startRow = headerRowIndexZeroBased + 1; // 1-based for ref strings
  const endRow = lastDataRowIndexZeroBased + 1;
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { c: startCol, r: headerRowIndexZeroBased }, e: { c: endCol, r: lastDataRowIndexZeroBased } }) };
  ws['!freeze'] = { xSplit: 0, ySplit: headerRowIndexZeroBased + 1, topLeftCell: XLSX.utils.encode_cell({ c: 0, r: headerRowIndexZeroBased + 1 }), activePane: 'bottomLeft' };

  // Ajuste automático de largura aproximada
  ws['!cols'] = cols.map((c) => ({ wch: Math.max(12, Math.min(40, c.length + 10)) }));

  // Estilos básicos para cabeçalho de colunas e status
  const orange = 'E67E22';
  const white = 'FFFFFF';
  const thinBorder = { style: 'thin', color: { rgb: '000000' } };

  // Estilizar cabeçalho de colunas
  for (let c = 0; c < cols.length; c++) {
    const cellAddress = XLSX.utils.encode_cell({ c, r: headerRowIndexZeroBased });
    if (!ws[cellAddress]) ws[cellAddress] = { t: 's', v: cols[c] };
    ws[cellAddress].s = {
      fill: { patternType: 'solid', fgColor: { rgb: orange } },
      font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: white } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder }
    };
  }

  // Estilizar dados (bordas, alinhamento e formatação de status)
  const rowsTotal = dataRows.length;
  for (let r = 0; r < rowsTotal; r++) {
    for (let c = 0; c < cols.length; c++) {
      const cellR = headerRowIndexZeroBased + 1 + r; // first data row
      const cellAddress = XLSX.utils.encode_cell({ c, r: cellR });
      if (!ws[cellAddress]) continue;
      // default style
      ws[cellAddress].s = ws[cellAddress].s || {};
      ws[cellAddress].s.alignment = { vertical: 'center', wrapText: true, horizontal: c === 1 ? 'left' : 'center' };
      ws[cellAddress].s.border = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

      // Aplicar cores especiais para a coluna Status (última coluna)
      if (c === cols.length - 1) {
        const status = String(ws[cellAddress].v || '').toUpperCase();
        if (status === 'CLASSIFICADO') {
          ws[cellAddress].s.fill = { patternType: 'solid', fgColor: { rgb: 'D4EDDA' } };
          ws[cellAddress].s.font = { color: { rgb: '164D2D' }, bold: true };
        } else if (status === 'LISTA DE ESPERA') {
          ws[cellAddress].s.fill = { patternType: 'solid', fgColor: { rgb: 'FFF3CD' } };
          ws[cellAddress].s.font = { color: { rgb: '664D03' }, bold: true };
        } else if (status === 'PENDENTE') {
          ws[cellAddress].s.fill = { patternType: 'solid', fgColor: { rgb: 'FFE5E8' } };
          ws[cellAddress].s.font = { color: { rgb: '8B1C28' }, bold: true };
        } else if (status === 'INDEFERIDO') {
          ws[cellAddress].s.fill = { patternType: 'solid', fgColor: { rgb: 'F0F0F0' } };
          ws[cellAddress].s.font = { color: { rgb: '333333' } };
        }
      }
    }
  }

  // Adicionar planilha principal
  XLSX.utils.book_append_sheet(wb, ws, 'Classificação Final');

  // Gerar aba de Resumo
  const resumo = [];
  const lista = exportacao;
  resumo.push(['Resumo']);
  resumo.push(['Total de inscritos', lista.length]);
  resumo.push(['Total de classificados', lista.filter((c) => c.status === 'CLASSIFICADO').length]);
  resumo.push(['Total em lista de espera', lista.filter((c) => c.status === 'LISTA DE ESPERA').length]);
  resumo.push(['Total pendentes', lista.filter((c) => c.status === 'PENDENTE').length]);
  resumo.push(['Total indeferidos', lista.filter((c) => c.status === 'INDEFERIDO').length]);
  resumo.push([]);
  resumo.push(['Quantidade por turma']);
  const porTurma = {};
  lista.forEach((c) => { porTurma[c.turma] = (porTurma[c.turma] || 0) + 1; });
  Object.keys(porTurma).forEach((m) => resumo.push([m, porTurma[m]]));

  const wsResumo = XLSX.utils.aoa_to_sheet(resumo);
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo');

  // Escrever arquivo e forçar download
  const wbout = XLSX.write(wb, { bookType: 'xlsx', bookSST: false, type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'resultado-classificacao.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportPDF() {
  const exportacao = filtrarCandidatos(processarCandidatos());
  // Garantir que a biblioteca jsPDF esteja carregada (tenta carregar dinamicamente se necessário)
  ensureJsPDF().then(() => {
    const UMD = window.jspdf && window.jspdf.jsPDF;
    const jsPDFCtor = UMD ? window.jspdf.jsPDF : window.jsPDF;
    const doc = new jsPDFCtor({ orientation: 'landscape' });

    const titleLines = [
      'INSTITUTO MENINOS DO PÔR DO SOL',
      'PROJETO MENINOS DO PÔR DO SOL 2026',
      'EDITAL Nº 001/2026',
      'RESULTADO DE CLASSIFICAÇÃO'
    ];

    const cols = [
      { header: 'Classificação', dataKey: 'classificacao' },
      { header: 'Nome', dataKey: 'nome' },
      { header: 'Idade', dataKey: 'idade' },
      { header: 'Modalidade', dataKey: 'modalidade' },
      { header: 'Turma identificada', dataKey: 'turma' },
      { header: 'Região', dataKey: 'regiao' },
      { header: 'Vínculo', dataKey: 'vinculo' },
      { header: 'Vulnerabilidade', dataKey: 'vulnerabilidade' },
      { header: 'Perfil', dataKey: 'perfil' },
      { header: 'Pontuação', dataKey: 'pontos' },
      { header: 'Data de inscrição', dataKey: 'dataInscricao' },
      { header: 'Status', dataKey: 'status' }
    ];

    const body = exportacao.map((c) => ({
      classificacao: `${c.classificacao}º`,
      nome: c.nome,
      idade: c.idade,
      modalidade: c.modalidadeOriginal || c.modalidade,
      turma: c.turma,
      regiao: c.regiao,
      vinculo: c.vinculo,
      vulnerabilidade: c.vulnerabilidade,
      perfil: c.perfil,
      pontos: c.pontos,
      dataInscricao: formatarData(c.dataInscricao),
      status: c.status
    }));

    const exportDate = new Date();
    const exportDateStr = exportDate.toLocaleString();

    // autoTable with header/footer and styles
    doc.autoTable({
      head: [cols.map(c => c.header)],
      body: body.map(row => cols.map(c => row[c.dataKey])),
      startY: 40,
      styles: { cellPadding: 4, fontSize: 8, valign: 'middle' },
      headStyles: { fillColor: [230, 126, 34], textColor: [255, 255, 255], halign: 'center', fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 250, 250] },
      didDrawPage: function (data) {
        // Header
        doc.setFillColor(230, 126, 34);
        doc.rect(data.settings.margin.left, 10, doc.internal.pageSize.getWidth() - data.settings.margin.left - data.settings.margin.right, 22, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        const headerTxt = titleLines.join('  |  ');
        doc.text(headerTxt, data.settings.margin.left + 6, 26);
        doc.setFontSize(9);
        doc.text(`Gerado em: ${exportDateStr}`, data.settings.margin.left + 6, 34);

        // Footer
        const pageCount = doc.getNumberOfPages();
        const page = doc.getCurrentPageInfo ? doc.getCurrentPageInfo().pageNumber : doc.internal.getNumberOfPages();
        const footerText = 'Documento gerado automaticamente pelo Sistema de Seleção do Instituto Meninos do Pôr do Sol.';
        doc.setFontSize(8);
        doc.setTextColor(100);
        const footerY = doc.internal.pageSize.getHeight() - 10;
        doc.text(footerText, data.settings.margin.left, footerY);
        // Página X de Y
        const pageText = `Página ${page} de ${pageCount}`;
        doc.text(pageText, doc.internal.pageSize.getWidth() - data.settings.margin.right - doc.getTextWidth(pageText), footerY);
      },
      // ordenar conforme requisito: Modalidade, Pontuação desc, Data inscrição
      didParseCell: function (data) {
        // noop here; sorting done prior to building body if needed
      },
      margin: { top: 46 }
    });

    // Salvar PDF
    doc.save('resultado-classificacao.pdf');
  }).catch((err) => {
    console.error('Falha ao carregar jsPDF:', err);
    alert('Não foi possível carregar a biblioteca de PDF. Verifique a conexão ou abra o site via servidor (http).');
  });
}

window.addEventListener("load", initDashboard);

// Carrega dinamicamente o jsPDF via CDN se não estiver presente
function ensureJsPDF() {
  return new Promise(async (resolve, reject) => {
    try {
      const hasJspdf = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
      if (!hasJspdf) {
        // carregar jspdf UMD
        await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
        await new Promise(r => setTimeout(r, 50));
      }

      // carregar autotable se necessário
      const hasAutoTable = typeof window.jspdf !== 'undefined' ? (window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable) : (window.jsPDF && window.jsPDF.API && window.jsPDF.API.autoTable);
      if (!hasAutoTable) {
        await loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.5.23/dist/jspdf.plugin.autotable.js');
        await new Promise(r => setTimeout(r, 50));
      }

      // final check
      const nowHas = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
      if (nowHas) resolve();
      else reject(new Error('jsPDF não disponível após tentativa de carregamento'));
    } catch (err) {
      reject(err);
    }
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = (e) => reject(e || new Error('Erro ao carregar ' + src));
    document.head.appendChild(s);
  });
}

