(function () {
  'use strict';

  const STORAGE_KEY = 'controle-perdas-relatorio';

  const categoriasPadrao = ['BETANIA 200G', 'CAMPONESA 200G', 'BETANIA 750G', 'CAMPONESA 750G', 'MATÉRIA PRIMA'];

  const materiaisIniciais = [
    // BETANIA 200G — Utilizado = Paletes × fator
    { codigo: '192994', material: 'FILME FAST E BOSCH 200G BETANIA', un: 'KG', categoria: 'BETANIA 200G', fator: 15825 },
    { codigo: '193007', material: 'FILME RAUMAK 10KG', un: 'KG', categoria: 'BETANIA 200G', fator: 4500 },
    { codigo: '193522', material: 'FILME RAUMAK 5KG', un: 'KG', categoria: 'BETANIA 200G', fator: 5016 },
    // CAMPONESA 200G
    { codigo: '192849', material: 'FILME FAST E BOSCH 200G CAMPONESA', un: 'KG', categoria: 'CAMPONESA 200G', fator: 16875 },
    { codigo: '192969', material: 'FILME RAUMAK 10KG', un: 'KG', categoria: 'CAMPONESA 200G', fator: 4500 },
    { codigo: '193045', material: 'FILME RAUMAK 5KG', un: 'KG', categoria: 'CAMPONESA 200G', fator: 5016 },
    // BETANIA 750G
    { codigo: '192993', material: 'FILME INTEGRAL VS', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193023', material: 'FILME INSTANTANEO VS', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193515', material: 'FILME INTEGRAL RAUMAK', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193523', material: 'FILME INSTANTANEO RAUMAK', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    // CAMPONESA 750G
    { codigo: '192856', material: 'FILME INTEGRAL VS', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '192852', material: 'FILME INSTANTANEO VS', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '193524', material: 'FILME INTEGRAL RAUMAK', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '193532', material: 'FILME INSTANTANEO RAUMAK', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    // MATÉRIA PRIMA (sem fator: utilizado manual)
    { codigo: '500340', material: 'BETANIA INTEGRAL', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500480', material: 'CAMPONESA INTEGRAL', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500482', material: 'CAMPONESA INTEGRAL VIT.', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500483', material: 'CAMPONESA INSTANTANEO VIT', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500484', material: 'CAMPONESA INSTANTANEO', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '-', material: 'OUTROS', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
  ];

  let materiais = [...materiaisIniciais];

  const colsPorTurno = ['inicial', 'recebido', 'paletes', 'utiliz', 'perda', 'final'];
  const numTurnos = 3;

  const tableBody = document.getElementById('table-body');
  const totalsRow = document.getElementById('totals-row');
  const reportDate = document.getElementById('report-date');

  function getOperadoresPorTurno() {
    const out = [[], [], []];
    for (let t = 0; t < 3; t++) {
      for (let o = 1; o <= 3; o++) {
        const el = document.getElementById('operador-t' + t + '-' + o);
        out[t].push(el ? el.value.trim() : '');
      }
    }
    return out;
  }

  function setOperadoresPorTurno(arr) {
    if (!arr || !Array.isArray(arr)) return;
    for (let t = 0; t < 3; t++) {
      const turno = arr[t];
      if (!turno || !Array.isArray(turno)) continue;
      for (let o = 1; o <= 3; o++) {
        const el = document.getElementById('operador-t' + t + '-' + o);
        if (el) el.value = turno[o - 1] != null ? String(turno[o - 1]) : '';
      }
    }
  }

  function setDataHoje() {
    const hoje = new Date().toISOString().slice(0, 10);
    reportDate.value = hoje;
  }

  function criarCelulaNumérica(prefix, turno, col, item) {
    const td = document.createElement('td');
    td.className = 'cell-num cell-' + col;
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.dataset.turno = String(turno);
    input.dataset.col = col;
    input.dataset.prefix = prefix;
    const fator = item && (item.fator != null) ? Number(item.fator) : 0;
    if (col === 'final') {
      input.readOnly = true;
      input.className = 'cell-final';
    } else if (col === 'utiliz' && fator > 0) {
      input.readOnly = true;
      input.className = 'cell-utiliz';
    } else {
      input.addEventListener('input', atualizarTotais);
      input.addEventListener('change', atualizarTotais);
    }
    td.appendChild(input);
    return td;
  }

  function renderizarLinha(item, index) {
    const tr = document.createElement('tr');
    tr.dataset.index = String(index);

    const tdCode = document.createElement('td');
    const inputCode = document.createElement('input');
    inputCode.type = 'text';
    inputCode.className = 'code';
    inputCode.value = item.codigo;
    inputCode.dataset.field = 'codigo';
    inputCode.dataset.index = String(index);
    tdCode.appendChild(inputCode);
    tr.appendChild(tdCode);

    const tdMaterial = document.createElement('td');
    const inputMaterial = document.createElement('input');
    inputMaterial.type = 'text';
    inputMaterial.className = 'material';
    inputMaterial.value = item.material;
    inputMaterial.dataset.field = 'material';
    inputMaterial.dataset.index = String(index);
    tdMaterial.appendChild(inputMaterial);
    tr.appendChild(tdMaterial);

    const tdUn = document.createElement('td');
    const inputUn = document.createElement('input');
    inputUn.type = 'text';
    inputUn.value = item.un || 'KG';
    inputUn.dataset.field = 'un';
    inputUn.dataset.index = String(index);
    inputUn.style.width = '100%';
    tdUn.appendChild(inputUn);
    tr.appendChild(tdUn);

    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        tr.appendChild(criarCelulaNumérica(`m${index}`, t, col, item));
      }
    }

    const tdDel = document.createElement('td');
    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-outline';
    btnDel.textContent = 'Remover';
    btnDel.style.fontSize = '0.75rem';
    btnDel.style.padding = '0.2rem 0.4rem';
    btnDel.addEventListener('click', function () {
      materiais.splice(index, 1);
      renderizarTabela();
      atualizarTotais();
    });
    tdDel.appendChild(btnDel);
    tr.appendChild(tdDel);

    return tr;
  }

  function agruparPorCategoria() {
    const grupos = {};
    materiais.forEach((item, index) => {
      const cat = item.categoria || 'OUTROS';
      if (!grupos[cat]) grupos[cat] = [];
      grupos[cat].push({ item, index });
    });
    const ordemCats = categoriasPadrao.filter(c => grupos[c]);
    const rest = Object.keys(grupos).filter(c => !categoriasPadrao.includes(c));
    return [...ordemCats, ...rest];
  }

  function renderizarLinhaCategoria(nomeCategoria) {
    const tr = document.createElement('tr');
    tr.className = 'category-row';
    tr.dataset.category = nomeCategoria;
    const td = document.createElement('td');
    td.colSpan = 3 + numTurnos * colsPorTurno.length + 1;
    td.className = 'category-cell';
    td.textContent = nomeCategoria;
    tr.appendChild(td);
    return tr;
  }

  function renderizarTabela() {
    tableBody.innerHTML = '';
    const grupos = {};
    materiais.forEach((item, index) => {
      const cat = item.categoria || 'OUTROS';
      if (!grupos[cat]) grupos[cat] = [];
      grupos[cat].push({ item, index });
    });
    const ordemCats = agruparPorCategoria();
    ordemCats.forEach(function (nomeCat) {
      const itens = grupos[nomeCat];
      if (!itens || !itens.length) return;
      tableBody.appendChild(renderizarLinhaCategoria(nomeCat));
      itens.forEach(function (_) {
        tableBody.appendChild(renderizarLinha(_.item, _.index));
      });
    });
    atualizarTotais();
  }

  function atualizarTotais() {
    // Utilizado = Paletes × fator (quando fator > 0). Final = Inicial + Recebido - Utilizado - Perda
    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    linhas.forEach(function (tr) {
      const idx = parseInt(tr.dataset.index, 10);
      const fator = (materiais[idx] && materiais[idx].fator != null) ? Number(materiais[idx].fator) : 0;
      for (let t = 0; t < numTurnos; t++) {
        const inicial = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="inicial"]`)?.value);
        const recebido = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="recebido"]`)?.value);
        const paletes = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="paletes"]`)?.value);
        let utiliz;
        if (fator > 0) {
          utiliz = paletes * fator;
          const inputUtiliz = tr.querySelector(`input[data-turno="${t}"][data-col="utiliz"]`);
          if (inputUtiliz) inputUtiliz.value = formatarNumero(utiliz);
        } else {
          utiliz = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="utiliz"]`)?.value);
        }
        const perda = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="perda"]`)?.value);
        const finalCalculado = inicial + recebido - utiliz - perda;
        const inputFinal = tr.querySelector(`input[data-turno="${t}"][data-col="final"]`);
        if (inputFinal) inputFinal.value = formatarNumero(finalCalculado);
      }
    });

    const totais = {};
    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        totais[`t${t}_${col}`] = 0;
      }
    }

    const inputs = tableBody.querySelectorAll('input[data-turno][data-col]');
    inputs.forEach(function (input) {
      const turno = input.dataset.turno;
      const col = input.dataset.col;
      const val = parseValor(input.value);
      totais[`t${turno}_${col}`] += val;
    });

    // Total Final por turno = Total Inicial + Total Recebido - Total Utiliz - Total Perda
    for (let t = 0; t < numTurnos; t++) {
      totais[`t${t}_final`] =
        (totais[`t${t}_inicial`] || 0) +
        (totais[`t${t}_recebido`] || 0) -
        (totais[`t${t}_utiliz`] || 0) -
        (totais[`t${t}_perda`] || 0);
    }

    let html = '<tr><td colspan="2" style="text-align:right; font-weight:700;">TOTAL</td><td>KG</td>';
    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        const v = totais[`t${t}_${col}`];
        html += `<td class="input-cell">${formatarNumero(v)}</td>`;
      }
    }
    html += '<td></td></tr>';
    totalsRow.innerHTML = html;
  }

  function formatarNumero(n) {
    if (Number.isNaN(n) || n === 0) return '0';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function parseValor(str) {
    const s = String(str || '').trim().replace(/\./g, '').replace(',', '.');
    return parseFloat(s) || 0;
  }

  function coletarDados() {
    const dados = {
      data: reportDate.value,
      operadoresPorTurno: getOperadoresPorTurno(),
      materiais: materiais.map((m) => ({
        codigo: m.codigo,
        material: m.material,
        un: m.un || 'KG',
        categoria: m.categoria || 'OUTROS',
        fator: m.fator != null ? m.fator : 0,
      })),
      valores: [],
    };

    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    linhas.forEach(function (tr) {
      const idx = parseInt(tr.dataset.index, 10);
      const codigo = tr.querySelector('input[data-field="codigo"]').value;
      const material = tr.querySelector('input[data-field="material"]').value;
      const un = tr.querySelector('input[data-field="un"]').value || 'KG';
      const cat = tr.closest('tbody') && materiais[idx] ? (materiais[idx].categoria || 'OUTROS') : 'OUTROS';
      const fatorAtual = materiais[idx] && materiais[idx].fator != null ? materiais[idx].fator : 0;
      dados.materiais[idx] = { codigo, material, un, categoria: cat, fator: fatorAtual };

      const rowValores = {};
      tr.querySelectorAll('input[data-turno][data-col]').forEach(function (inp) {
        const t = inp.dataset.turno;
        const c = inp.dataset.col;
        if (!rowValores[t]) rowValores[t] = {};
        rowValores[t][c] = parseValor(inp.value);
      });
      dados.valores.push(rowValores);
    });

    return dados;
  }

  function aplicarDados(dados) {
    if (!dados || !dados.materiais || !Array.isArray(dados.materiais)) return;
    reportDate.value = dados.data || '';
    setOperadoresPorTurno(dados.operadoresPorTurno);
    materiais = dados.materiais.map(m => ({
      codigo: m.codigo || '',
      material: m.material || '',
      un: m.un || 'KG',
      categoria: m.categoria || 'OUTROS',
      fator: m.fator != null ? m.fator : 0,
    }));
    renderizarTabela();

    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    const valores = dados.valores || [];
    linhas.forEach(function (tr, i) {
      const rowVal = valores[i];
      if (!rowVal) return;
      tr.querySelectorAll('input[data-turno][data-col]').forEach(function (inp) {
        const t = inp.dataset.turno;
        const c = inp.dataset.col;
        const v = rowVal[t] && rowVal[t][c];
        inp.value = v !== undefined && v !== null && v !== '' ? String(v) : '';
      });
    });
    atualizarTotais();
  }

  function salvar() {
    const dados = coletarDados();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
      alert('Relatório salvo com sucesso.');
    } catch (e) {
      alert('Erro ao salvar: ' + (e.message || 'storage'));
    }
  }

  function carregar() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        alert('Nenhum relatório salvo encontrado.');
        return;
      }
      const dados = JSON.parse(raw);
      aplicarDados(dados);
      alert('Último relatório carregado.');
    } catch (e) {
      alert('Erro ao carregar: ' + (e.message || 'dados inválidos'));
    }
  }

  function exportarCSV() {
    const dados = coletarDados();
    const headers = ['Categoria', 'Código', 'Material', 'Un', 'Turno', 'Inicial', 'Recebido', 'Paletes', 'Utiliz.', 'Perda', 'Final'];
    const linhas = [headers.join(';')];

    dados.materiais.forEach((m, i) => {
      const val = dados.valores[i] || {};
      for (let t = 0; t < numTurnos; t++) {
        const v = val[t] || {};
        const row = [
          m.categoria || 'OUTROS',
          m.codigo,
          '"' + (m.material || '').replace(/"/g, '""') + '"',
          m.un || 'KG',
          'Turno ' + (t + 1),
          v.inicial ?? '',
          v.recebido ?? '',
          v.paletes ?? '',
          v.utiliz ?? '',
          v.perda ?? '',
          v.final ?? '',
        ];
        linhas.push(row.join(';'));
      }
    });

    const csv = '\uFEFF' + linhas.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'controle-perdas-' + (dados.data || 'relatorio') + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportarPDF() {
    if (typeof window.jspdf === 'undefined' || !window.jspdf.jsPDF) {
      alert('Biblioteca de PDF não carregada. Verifique sua conexão com a internet e recarregue a página.');
      return;
    }
    atualizarTotais();
    const dados = coletarDados();
    const jsPDF = window.jspdf.jsPDF;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const dataRelatorio = dados.data || new Date().toISOString().slice(0, 10);
    doc.setFontSize(14);
    doc.text('CONTROLE DE PERDAS', 14, 12);
    doc.setFontSize(10);
    doc.text('Data: ' + dataRelatorio, 14, 18);
    const ops = dados.operadoresPorTurno || [];
    let opsY = 18;
    ['Turno 1 (00h-06h)', 'Turno 2 (06h-18h)', 'Turno 3 (18h-00h)'].forEach(function (label, t) {
      const nomes = (ops[t] && Array.isArray(ops[t])) ? ops[t].filter(Boolean).join(', ') : '';
      doc.setFontSize(9);
      doc.text(label + ': ' + (nomes || '-'), 14, opsY);
      opsY += 5;
    });

    const colLabels = ['Cód', 'Material', 'Un'];
    for (let t = 1; t <= 3; t++) {
      colLabels.push('Ini' + t, 'Rec' + t, 'Pal' + t, 'Util' + t, 'Perda' + t, 'Fin' + t);
    }
    const numCols = colLabels.length;
    const pageW = doc.internal.pageSize.getWidth();
    const startX = 14;
    const startY = 35;
    const rowH = 5;
    const fontSize = 6;
    doc.setFontSize(fontSize);
    const colWidths = [14, 42, 10];
    const turnoColW = (pageW - startX - 14 - 42 - 10 - 14) / (6 * 3);
    for (let t = 0; t < 18; t++) colWidths.push(turnoColW);
    const totalW = colWidths.reduce(function (a, b) { return a + b; }, 0);

    function desenharLinha(y, cells, isHeader, isTotal) {
      let x = startX;
      doc.setDrawColor(180, 180, 180);
      for (let c = 0; c < cells.length; c++) {
        const w = colWidths[c] || turnoColW;
        const text = String(cells[c] !== undefined && cells[c] !== null ? cells[c] : '');
        const maxLen = c === 1 ? 22 : 8;
        const displayText = text.length > maxLen ? text.substring(0, maxLen) + '…' : text;
        if (isHeader) {
          doc.setFillColor(30, 58, 95);
          doc.rect(x, y, w, rowH, 'FD');
          doc.setTextColor(255, 255, 255);
        } else if (isTotal) {
          doc.setFillColor(230, 235, 245);
          doc.rect(x, y, w, rowH, 'FD');
          doc.setTextColor(0, 0, 0);
        }
        doc.text(displayText, x + 1, y + rowH - 1.2);
        if (!isHeader && !isTotal) doc.setTextColor(0, 0, 0);
        doc.rect(x, y, w, rowH);
        x += w;
      }
    }

    desenharLinha(startY, colLabels, true, false);
    let y = startY + rowH;
    const totais = {};
    for (let t = 0; t < numTurnos; t++) {
      totais[t] = { inicial: 0, recebido: 0, paletes: 0, utiliz: 0, perda: 0, final: 0 };
    }
    dados.materiais.forEach((m, i) => {
      const val = dados.valores[i] || {};
      const row = [m.codigo || '', m.material || '', m.un || 'KG'];
      for (let t = 0; t < numTurnos; t++) {
        const v = val[t] || {};
        const ini = v.inicial ?? 0;
        const rec = v.recebido ?? 0;
        const pal = v.paletes ?? 0;
        const util = v.utiliz ?? 0;
        const perda = v.perda ?? 0;
        const fin = v.final ?? 0;
        row.push(formatarNumero(ini), formatarNumero(rec), formatarNumero(pal), formatarNumero(util), formatarNumero(perda), formatarNumero(fin));
        totais[t].inicial += Number(ini) || 0;
        totais[t].recebido += Number(rec) || 0;
        totais[t].paletes += Number(pal) || 0;
        totais[t].utiliz += Number(util) || 0;
        totais[t].perda += Number(perda) || 0;
        totais[t].final += Number(fin) || 0;
      }
      desenharLinha(y, row, false, false);
      y += rowH;
    });
    const totalRow = ['TOTAL', '', 'KG'];
    for (let t = 0; t < numTurnos; t++) {
      totalRow.push(
        formatarNumero(totais[t].inicial),
        formatarNumero(totais[t].recebido),
        formatarNumero(totais[t].paletes),
        formatarNumero(totais[t].utiliz),
        formatarNumero(totais[t].perda),
        formatarNumero(totais[t].final)
      );
    }
    desenharLinha(y, totalRow, false, true);

    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text('Desenvolvido por Fellipe Lima', pageW - 52, doc.internal.pageSize.getHeight() - 8);
    doc.save('controle-perdas-' + dataRelatorio + '.pdf');
  }

  function adicionarMaterial() {
    const categoria = prompt('Categoria (BETANIA 200G, CAMPONESA 200G, BETANIA 750G, CAMPONESA 750G, MATÉRIA PRIMA):', 'MATÉRIA PRIMA');
    if (categoria === null) return;
    const codigo = prompt('Código do material:');
    if (codigo === null) return;
    const material = prompt('Nome do material:');
    if (material === null) return;
    const fatorStr = prompt('Fator (Utilizado = Paletes × Fator; use 0 para digitar Utilizado manual):', '0');
    const fator = fatorStr !== null ? (parseValor(fatorStr) || 0) : 0;
    materiais.push({
      codigo: (codigo || '').trim(),
      material: (material || '').trim(),
      un: 'KG',
      categoria: (categoria || 'OUTROS').trim().toUpperCase(),
      fator: fator,
    });
    renderizarTabela();
  }

  document.getElementById('add-material').addEventListener('click', adicionarMaterial);
  document.getElementById('save-data').addEventListener('click', salvar);
  document.getElementById('load-data').addEventListener('click', carregar);
  document.getElementById('export-csv').addEventListener('click', exportarCSV);
  document.getElementById('export-pdf').addEventListener('click', exportarPDF);

  setDataHoje();
  renderizarTabela();
})();
