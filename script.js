// BD Em Memória (Inicializado do localStorage)
let carnes = JSON.parse(localStorage.getItem('jackson_carnes')) || [];

let clienteSelecionadoParaNotificacao = null;

// Inicializar na carga da página
window.onload = function() {
    const inputData = document.getElementById('venda-data-inicio');
    if (inputData) {
        inputData.value = new Date().toISOString().split('T')[0];
    }
    
    calcularRestante();
    atualizarSimulacao();
    renderizarTabela();
};

// Função para formatar data DD/MM/YYYY
function formatarDataBR(dataIso) {
    if (!dataIso) return '';
    const partes = dataIso.split('-');
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return dataIso;
}

// Scroll Suave
function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// Calcula Saldo Restante
function calcularRestante() {
    const total = parseFloat(document.getElementById('venda-total').value) || 0;
    const entrada = parseFloat(document.getElementById('venda-entrada').value) || 0;
    const troca = parseFloat(document.getElementById('venda-troca-val').value) || 0;

    const saldo = Math.max(0, total - (entrada + troca));
    const inputSaldo = document.getElementById('venda-saldo');
    if (inputSaldo) inputSaldo.value = saldo.toFixed(2);

    atualizarSimulacao();
}

// Atualiza o simulador visual de parcelas no painel direito
function atualizarSimulacao() {
    const saldoInput = document.getElementById('venda-saldo');
    const qtdInput = document.getElementById('venda-qtd-parcelas');
    const freqInput = document.getElementById('venda-frequencia');
    const dataInicioInput = document.getElementById('venda-data-inicio');

    if (!saldoInput || !qtdInput || !freqInput || !dataInicioInput) return;

    const saldo = parseFloat(saldoInput.value) || 0;
    const qtd = parseInt(qtdInput.value) || 12;
    const freq = freqInput.value;
    const dataInicioStr = dataInicioInput.value;

    const valorParcela = saldo > 0 ? (saldo / qtd) : 0;

    const simuSaldo = document.getElementById('simu-saldo');
    const simuValor = document.getElementById('simu-valor-parcela');
    if (simuSaldo) simuSaldo.innerText = `R$ ${saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
    if (simuValor) simuValor.innerText = `${qtd}x de R$ ${valorParcela.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;

    const container = document.getElementById('simu-lista-parcelas');
    if (!container) return;
    container.innerHTML = '';

    if (saldo <= 0 || !dataInicioStr) {
        container.innerHTML = `<div class="text-slate-500 text-xs italic py-4 text-center">Informe o valor total para gerar a simulação.</div>`;
        return;
    }

    let dataBase = new Date(dataInicioStr + 'T00:00:00');

    for (let i = 1; i <= qtd; i++) {
        let dataVenc = new Date(dataBase);

        if (freq === 'mensal_1') {
            dataVenc.setMonth(dataVenc.getMonth() + (i - 1));
        } else if (freq === 'quinzenal_2') {
            dataVenc.setDate(dataVenc.getDate() + ((i - 1) * 15));
        }

        const dataFormatada = dataVenc.toLocaleDateString('pt-BR');

        const item = document.createElement('div');
        item.className = 'flex justify-between items-center bg-dark-input/60 border border-dark-border p-2.5 rounded-lg text-xs';
        item.innerHTML = `
            <div class="flex items-center space-x-2">
                <span class="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-mono font-bold flex items-center justify-center text-[10px]">${i}</span>
                <span class="text-slate-300">Parcela ${i}/${qtd}</span>
            </div>
            <div class="text-right">
                <strong class="text-slate-100 font-mono">R$ ${valorParcela.toFixed(2)}</strong>
                <span class="block text-[10px] text-slate-400"><i class="fa-regular fa-calendar text-[9px]"></i> ${dataFormatada}</span>
            </div>
        `;
        container.appendChild(item);
    }
}

// Salva uma Nova Venda do Formulário
function salvarVenda(e) {
    e.preventDefault();

    const total = parseFloat(document.getElementById('venda-total').value) || 0;
    const entrada = parseFloat(document.getElementById('venda-entrada').value) || 0;
    const trocaVal = parseFloat(document.getElementById('venda-troca-val').value) || 0;
    const saldo = Math.max(0, total - (entrada + trocaVal));

    const nome = document.getElementById('cli-nome').value;
    const phone = document.getElementById('cli-phone').value;
    const cpf = document.getElementById('cli-cpf').value;
    const modelo = document.getElementById('prod-modelo').value;
    const imei = document.getElementById('prod-imei').value;
    const trocaDesc = document.getElementById('venda-troca-desc').value;
    const qtd = parseInt(document.getElementById('venda-qtd-parcelas').value);
    const freq = document.getElementById('venda-frequencia').value;
    const dataInicio = document.getElementById('venda-data-inicio').value;

    if (saldo <= 0) {
        alert("O valor parcelado no carnê deve ser maior que R$ 0,00");
        return;
    }

    const novoCarne = {
        id: Date.now(),
        cliente: nome,
        phone: phone,
        cpf: cpf,
        modelo: modelo,
        imei: imei,
        valorTotal: total,
        entrada: entrada,
        trocaValor: trocaVal,
        trocaDesc: trocaDesc,
        saldoParcelado: saldo,
        qtdParcelas: qtd,
        valorParcela: (saldo / qtd),
        frequencia: freq,
        proximoVencimento: dataInicio,
        parcelaAtual: 1,
        totalPagoAcumulado: 0,
        status: 'em_dia'
    };

    carnes.unshift(novoCarne);
    localStorage.setItem('jackson_carnes', JSON.stringify(carnes));
    
    document.getElementById('form-venda').reset();
    document.getElementById('venda-data-inicio').value = new Date().toISOString().split('T')[0];
    calcularRestante();

    renderizarTabela();

    alert('✅ Venda cadastrada com sucesso! O carnê inteligente foi gerado.');
    scrollToSection('tabela-carnes-body');
}

// Renderiza a Tabela e Atualiza Cards Dinâmicos do Topo com Precisão
function renderizarTabela() {
    const tbody = document.getElementById('tabela-carnes-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    let countHoje = 0;
    let totalAReceberMes = 0;
    let totalJaRecebido = 0;

    const dataHojeObj = new Date();
    const anoAtual = dataHojeObj.getFullYear();
    const mesAtual = String(dataHojeObj.getMonth() + 1).padStart(2, '0');
    const diaAtual = String(dataHojeObj.getDate()).padStart(2, '0');
    const dataIsoHoje = `${anoAtual}-${mesAtual}-${diaAtual}`;

    carnes = JSON.parse(localStorage.getItem('jackson_carnes')) || [];

    if (carnes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-6 text-slate-500 italic">
                    Nenhum carnê cadastrado no momento. Cadastre uma nova venda acima.
                </td>
            </tr>`;
    } else {
        carnes.forEach(item => {
            totalJaRecebido += Number(item.totalPagoAcumulado || 0);

            if (item.proximoVencimento) {
                const [anoVenc, mesVenc] = item.proximoVencimento.split('-');
                
                if (mesVenc === mesAtual && Number(anoVenc) === anoAtual) {
                    totalAReceberMes += Number(item.valorParcela || 0);
                }

                if (item.proximoVencimento === dataIsoHoje) {
                    item.status = 'hoje';
                    countHoje++;
                } else if (item.proximoVencimento < dataIsoHoje) {
                    item.status = 'atrasado';
                } else {
                    item.status = 'em_dia';
                }
            }

            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-800/30 transition';

            let badgeStatus = '';
            if (item.status === 'hoje') {
                badgeStatus = `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-1 w-fit"><i class="fa-solid fa-clock"></i> Vence Hoje</span>`;
            } else if (item.status === 'atrasado') {
                badgeStatus = `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-1 w-fit"><i class="fa-solid fa-triangle-exclamation"></i> Atrasado</span>`;
            } else {
                badgeStatus = `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center gap-1 w-fit"><i class="fa-solid fa-check"></i> Em Dia</span>`;
            }

            tr.innerHTML = `
                <td class="py-4 font-medium">
                    <div class="text-white font-semibold">${item.cliente}</div>
                    <div class="text-slate-400 text-[11px] font-mono"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${item.phone}</div>
                </td>
                <td class="py-4">
                    <div class="text-slate-200 font-medium">${item.modelo}</div>
                    <div class="text-slate-500 text-[10px] font-mono">ID/IMEI: ${item.imei}</div>
                </td>
                <td class="py-4">
                    <div class="text-slate-200 font-semibold">${item.parcelaAtual}/${item.qtdParcelas}x de R$ ${Number(item.valorParcela || 0).toFixed(2)}</div>
                    <div class="text-slate-400 text-[10px]">Pago: R$ ${Number(item.totalPagoAcumulado || 0).toFixed(2)}</div>
                </td>
                <td class="py-4">
                    <div class="text-slate-200 font-mono font-medium">${formatarDataBR(item.proximoVencimento)}</div>
                    <div class="text-slate-500 text-[10px]">${item.frequencia === 'mensal_1' ? 'Mensal' : 'Quinzenal'}</div>
                </td>
                <td class="py-4">
                    ${badgeStatus}
                </td>
                <td class="py-4 text-right space-x-2">
                    <button onclick="darBaixaParcela(${item.id})" title="Registrar Pagamento de Parcela ou Adiantamento" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium transition">
                        <i class="fa-solid fa-money-bill-check text-cyan-400"></i> Baixar
                    </button>
                    <button onclick="abrirModalNotificacao(${item.id})" title="Enviar Cobrança via WhatsApp" class="px-2.5 py-1.5 rounded-lg bg-brand-whatsapp/20 hover:bg-brand-whatsapp/30 text-brand-whatsapp border border-brand-whatsapp/40 text-[11px] font-semibold transition">
                        <i class="fa-brands fa-whatsapp"></i> WhatsApp
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    const elHoje = document.getElementById('stat-vencem-hoje');
    const elMes = document.getElementById('stat-total-mes');
    const elPago = document.getElementById('stat-pago-mes');
    const elAtivos = document.getElementById('stat-carnes-ativos');

    if (elHoje) elHoje.innerText = `${countHoje} Parcela${countHoje !== 1 ? 's' : ''}`;
    if (elMes) elMes.innerText = `R$ ${totalAReceberMes.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
    if (elPago) elPago.innerText = `R$ ${totalJaRecebido.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
    if (elAtivos) elAtivos.innerText = `${carnes.length} Cliente${carnes.length !== 1 ? 's' : ''}`;
}

// Filtra elementos na tabela
function filtrarTabela() {
    const buscaInput = document.getElementById('busca-cliente');
    const filtroInput = document.getElementById('filtro-status');
    if (!buscaInput || !filtroInput) return;

    const busca = buscaInput.value.toLowerCase();
    const filtro = filtroInput.value;
    const linhas = document.querySelectorAll('#tabela-carnes-body tr');

    carnes.forEach((item, index) => {
        const atendeBusca = item.cliente.toLowerCase().includes(busca) || item.imei.toLowerCase().includes(busca) || item.modelo.toLowerCase().includes(busca);
        let atendeFiltro = true;

        if (filtro !== 'todos') {
            atendeFiltro = (item.status === filtro);
        }

        if (linhas[index]) {
            linhas[index].style.display = (atendeBusca && atendeFiltro) ? '' : 'none';
        }
    });
}

// Ação de dar baixa ou adiantar parcelas do cliente
function darBaixaParcela(id) {
    const item = carnes.find(c => c.id === id);
    if (!item) return;

    const parcelasRestantes = item.qtdParcelas - item.parcelaAtual + 1;
    const inputQtd = prompt(`Quantas parcelas o cliente ${item.cliente} deseja pagar/adiantar agora?\n(Parcela atual: ${item.parcelaAtual}/${item.qtdParcelas})`, "1");
    
    if (!inputQtd) return;
    const qtdPagar = parseInt(inputQtd);

    if (isNaN(qtdPagar) || qtdPagar <= 0) {
        alert("Por favor, informe um número válido de parcelas.");
        return;
    }

    if (qtdPagar > parcelasRestantes) {
        alert(`O cliente possui apenas ${parcelasRestantes} parcelas restantes para quitar.`);
        return;
    }

    const valorTotalBaixa = item.valorParcela * qtdPagar;

    if (confirm(`Confirmar o recebimento de ${qtdPagar} parcela(s) no valor total de R$ ${valorTotalBaixa.toFixed(2)}?`)) {
        item.totalPagoAcumulado += valorTotalBaixa;
        item.parcelaAtual += qtdPagar;

        if (item.parcelaAtual <= item.qtdParcelas) {
            item.status = 'em_dia';
            
            let d = new Date(item.proximoVencimento + 'T00:00:00');
            
            if (item.frequencia === 'mensal_1') {
                d.setMonth(d.getMonth() + qtdPagar);
            } else {
                d.setDate(d.getDate() + (15 * qtdPagar));
            }

            item.proximoVencimento = d.toISOString().split('T')[0];

            alert(`✅ Adiantamento/Baixa de ${qtdPagar} parcela(s) confirmado! O carnê avançou para a Parcela ${item.parcelaAtual}/${item.qtdParcelas}. Próximo vencimento: ${formatarDataBR(item.proximoVencimento)}`);
        } else {
            alert(`🎉 PARABÉNS! O cliente ${item.cliente} quitou todas as ${item.qtdParcelas} parcelas do iPhone com este adiantamento! Carnê Concluído!`);
            carnes = carnes.filter(c => c.id !== id);
        }

        localStorage.setItem('jackson_carnes', JSON.stringify(carnes));
        renderizarTabela();
    }
}

// Modal WhatsApp - Preview da Mensagem
function abrirModalNotificacao(id) {
    const item = carnes.find(c => c.id === id);
    if (!item) return;

    clienteSelecionadoParaNotificacao = item;

    document.getElementById('modal-cliente-nome').innerText = item.cliente;
    document.getElementById('modal-cliente-phone').innerText = item.phone;

    const textoMensagem = `Olá, *${item.cliente.split(' ')[0]}*! Tudo bem? 😊\n\n` +
        `Aqui é do *Jackson Iphones*! 📱\n\n` +
        `Passando só para lembrar com carinho que hoje vence a sua parcela (*${item.parcelaAtual}/${item.qtdParcelas}*) no valor de *R$ ${item.valorParcela.toFixed(2)}*, referente ao seu *${item.modelo}* (ID/IMEI: ${item.imei}).\n\n` +
        `Qualquer dúvida ou se precisar da chave PIX para pagamento, é só me chamar por aqui!\n\n` +
        `Tenha um excelente dia! 👊✨`;

    document.getElementById('modal-mensagem-texto').innerText = textoMensagem;
    
    const agora = new Date();
    document.getElementById('modal-mensagem-hora').innerText = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;

    document.getElementById('modal-whatsapp').classList.remove('hidden');
}

function fecharModal() {
    document.getElementById('modal-whatsapp').classList.add('hidden');
    clienteSelecionadoParaNotificacao = null;
}

// 👉 REDIRECIONA DIRETO PARA O WHATSAPP DO CLIENTE COM A MENSAGEM PRONTA
function abrirWhatsAppManual() {
    if (!clienteSelecionadoParaNotificacao) return;

    const telefoneLimpo = clienteSelecionadoParaNotificacao.phone.replace(/\D/g, '');
    const primeiroNome = clienteSelecionadoParaNotificacao.cliente.split(' ')[0];
    
    const textoMensagem = `Olá, *${primeiroNome}*! Tudo bem? 😊\n\n` +
        `Aqui é do *Jackson Iphones*! 📱\n\n` +
        `Passando só para lembrar com carinho que hoje vence a sua parcela (*${clienteSelecionadoParaNotificacao.parcelaAtual}/${clienteSelecionadoParaNotificacao.qtdParcelas}*) no valor de *R$ ${clienteSelecionadoParaNotificacao.valorParcela.toFixed(2)}*, referente ao seu *${clienteSelecionadoParaNotificacao.modelo}* (ID/IMEI: ${clienteSelecionadoParaNotificacao.imei}).\n\n` +
        `Qualquer dúvida ou se precisar da chave PIX para pagamento, é só me chamar por aqui!\n\n` +
        `Tenha um excelente dia! 👊✨`;

    const urlWhatsApp = `https://wa.me/55${telefoneLimpo}?text=${encodeURIComponent(textoMensagem)}`;

    window.open(urlWhatsApp, '_blank');
    fecharModal();
}