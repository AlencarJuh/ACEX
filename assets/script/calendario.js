
// ======================================
// CONFIGURAÇÕES INICIAIS
// ======================================

const ano = 2026;
const hoje = new Date();

let mesAtual = hoje.getFullYear() === ano ? hoje.getMonth() : 0;
let dataSelecionada = formatarData(hoje);

// Recupera os lembretes armazenados
let lembretes = JSON.parse(
    localStorage.getItem("lembretesCalendario")
) || {};

const nomesMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

// ======================================
// ELEMENTOS HTML
// ======================================

const elementoMesAno = document.getElementById("mesAno");
const elementoDias = document.getElementById("diasCalendario");
const botaoAnterior = document.getElementById("mesAnterior");
const botaoProximo = document.getElementById("proximoMes");
const elementoDataSelecionada = document.getElementById("dataSelecionada");
const campoLembrete = document.getElementById("textoLembrete");
const botaoAdicionar = document.getElementById("adicionarLembrete");
const listaLembretes = document.getElementById("listaLembretes");

// ======================================
// FORMATAR DATAS
// ======================================

function formatarData(data) {
    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const anoData = data.getFullYear();

    return `${anoData}-${mes}-${dia}`;
}

// ======================================
// GERAR CALENDÁRIO
// ======================================

function gerarCalendario() {

    elementoDias.innerHTML = "";

    // Atualiza o título
    elementoMesAno.textContent =
        `${nomesMeses[mesAtual]} de ${ano}`;

    // Primeiro e último dia do mês
    const primeiroDia = new Date(ano, mesAtual, 1);
    const ultimoDia = new Date(ano, mesAtual + 1, 0);

    const diaInicial = primeiroDia.getDay();
    const quantidadeDias = ultimoDia.getDate();

    // Espaços vazios antes do primeiro dia
    for (let i = 0; i < diaInicial; i++) {

        const vazio = document.createElement("div");
        vazio.classList.add("dia-vazio");

        elementoDias.appendChild(vazio);
    }

    // Criação dos dias
    for (let dia = 1; dia <= quantidadeDias; dia++) {

        const data = new Date(ano, mesAtual, dia);
        const dataFormatada = formatarData(data);

        const elementoDia = document.createElement("button");

        elementoDia.textContent = dia;
        elementoDia.classList.add("dia");
        elementoDia.type = "button";

        // Identifica a data selecionada
        if (dataSelecionada === dataFormatada) {
            elementoDia.classList.add("selecionado");
        }

        // Identifica datas com lembretes
        if (
            lembretes[dataFormatada] &&
            lembretes[dataFormatada].length > 0
        ) {
            elementoDia.classList.add("tem-lembrete");
        }

        // Seleciona o dia
        elementoDia.addEventListener("click", function () {
            selecionarData(dataFormatada);
        });

        elementoDias.appendChild(elementoDia);
    }

    // Controla os limites de navegação
    botaoAnterior.disabled = mesAtual === 0;
    botaoProximo.disabled = mesAtual === 11;
}

// ======================================
// SELECIONAR DATA
// ======================================

function selecionarData(data) {

    const partes = data.split("-");

    const anoSelecionado = Number(partes[0]);
    const mesSelecionado = Number(partes[1]);

    // Verifica se a data pertence a 2026
    if (
        anoSelecionado !== ano ||
        mesSelecionado < 1 ||
        mesSelecionado > 12
    ) {
        return;
    }

    // Atualiza a data selecionada
    dataSelecionada = data;

    // Atualiza o mês exibido
    mesAtual = mesSelecionado - 1;

    // Atualiza o campo de data
    elementoDataSelecionada.value = data;

    // Atualiza o calendário e os lembretes
    gerarCalendario();
    mostrarLembretes();
}

// ======================================
// ADICIONAR LEMBRETE
// ======================================

function adicionarLembrete() {

    if (!dataSelecionada) {
        alert("Selecione uma data no calendário.");
        return;
    }

    const texto = campoLembrete.value.trim();

    if (texto === "") {
        alert("Digite um lembrete.");
        return;
    }

    // Cria uma lista caso a data ainda não possua lembretes
    if (!lembretes[dataSelecionada]) {
        lembretes[dataSelecionada] = [];
    }

    // Adiciona o novo lembrete
    lembretes[dataSelecionada].push({
        id: Date.now(),
        texto: texto
    });

    // Salva no navegador
    salvarLembretes();

    // Limpa o campo
    campoLembrete.value = "";

    // Atualiza as informações
    mostrarLembretes();
    gerarCalendario();
}

// ======================================
// EXIBIR LEMBRETES
// ======================================

function mostrarLembretes() {

    listaLembretes.innerHTML = "";

    // Obtém todas as datas que possuem lembretes
    const eventos = Object.entries(lembretes)

        // Mantém todas as datas com lembretes cadastrados
        .filter(([data, lista]) => {
            return lista.length > 0;
        })

        // Organiza as datas em ordem cronológica
        .sort(([dataA], [dataB]) => {
            return dataA.localeCompare(dataB);
        });

    // Verifica se existem eventos cadastrados
    if (eventos.length === 0) {

        const item = document.createElement("li");

        item.textContent = "Nenhum evento cadastrado.";

        listaLembretes.appendChild(item);

        return;
    }

    // Percorre todas as datas
    eventos.forEach(([data, lista]) => {

        // Percorre os lembretes de cada data
        lista.forEach(lembrete => {

            const item = document.createElement("li");

            const conteudo = document.createElement("div");
            const dataEvento = document.createElement("strong");
            const texto = document.createElement("span");

            // Formata a data
            const [anoEvento, mes, dia] = data.split("-");

            dataEvento.textContent = `${dia}/${mes}/${anoEvento}`;
            texto.textContent = lembrete.texto;

            // Organiza as informações
            conteudo.classList.add("evento-info");

            conteudo.appendChild(dataEvento);
            conteudo.appendChild(texto);

            // Botão de exclusão
            const botaoExcluir = document.createElement("button");

            botaoExcluir.textContent = "Excluir";
            botaoExcluir.type = "button";

            botaoExcluir.addEventListener("click", function () {
                excluirLembrete(data, lembrete.id);
            });

            item.appendChild(conteudo);
            item.appendChild(botaoExcluir);

            listaLembretes.appendChild(item);
        });
    });
}

// ======================================
// EXCLUIR LEMBRETE
// ======================================

function excluirLembrete(data, id) {

    // Remove o lembrete correspondente
    lembretes[data] = lembretes[data].filter(lembrete => {
        return lembrete.id !== id;
    });

    // Remove a data caso não existam mais lembretes
    if (lembretes[data].length === 0) {
        delete lembretes[data];
    }

    // Atualiza o armazenamento
    salvarLembretes();

    // Atualiza a listagem e o calendário
    mostrarLembretes();
    gerarCalendario();
}

// ======================================
// SALVAR NO LOCALSTORAGE
// ======================================

function salvarLembretes() {

    localStorage.setItem(
        "lembretesCalendario",
        JSON.stringify(lembretes)
    );
}

// ======================================
// NAVEGAÇÃO ENTRE OS MESES
// ======================================

botaoAnterior.addEventListener("click", function () {

    if (mesAtual > 0) {
        mesAtual--;
        gerarCalendario();
    }
});

botaoProximo.addEventListener("click", function () {

    if (mesAtual < 11) {
        mesAtual++;
        gerarCalendario();
    }
});

// ======================================
// EVENTOS DOS CAMPOS
// ======================================

// Botão de adicionar lembrete
botaoAdicionar.addEventListener("click", adicionarLembrete);

// Permite adicionar pressionando Enter
campoLembrete.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        adicionarLembrete();
    }
});

// Permite alterar a data pelo campo de seleção
elementoDataSelecionada.addEventListener("change", function () {

    const novaData = this.value;

    if (novaData) {
        selecionarData(novaData);
    }
});

// ======================================
// INICIALIZAÇÃO
// ======================================

selecionarData(dataSelecionada);
