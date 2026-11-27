
// ======================================
// CONFIGURAÇÕES INICIAIS
// ======================================

// Recupera os lembretes salvos pelo calendário principal
function recuperarLembretes() {

    try {

        const dados = localStorage.getItem("lembretesCalendario");

        return dados ? JSON.parse(dados) : {};

    } catch (erro) {

        console.error("Erro ao recuperar os lembretes:", erro);

        return {};
    }
}

// Mês e ano atuais
const dataAtual = new Date();

const mesAtual = dataAtual.getMonth();
const anoAtual = dataAtual.getFullYear();

// Dados dos lembretes
let lembretes = recuperarLembretes();

// Nomes dos meses
const nomesMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

// ======================================
// ELEMENTOS HTML
// ======================================

const elementoMesAno = document.getElementById("miniMesAno");

const elementoDias = document.getElementById("miniDiasCalendario");

// ======================================
// FORMATAR DATA
// ======================================

function formatarData(data) {

    const dia = String(data.getDate()).padStart(2, "0");

    const mes = String(data.getMonth() + 1).padStart(2, "0");

    const ano = data.getFullYear();

    return `${ano}-${mes}-${dia}`;
}

// ======================================
// GERAR MINI CALENDÁRIO
// ======================================

function gerarMiniCalendario() {

    // Atualiza os lembretes armazenados
    lembretes = recuperarLembretes();

    // Limpa o calendário
    elementoDias.innerHTML = "";

    // Atualiza o título
    elementoMesAno.textContent =
        `${nomesMeses[mesAtual]} de ${anoAtual}`;

    // Primeiro e último dia do mês
    const primeiroDia = new Date(anoAtual, mesAtual, 1);

    const ultimoDia = new Date(anoAtual, mesAtual + 1, 0);

    // Dia da semana em que o mês começa
    const diaInicial = primeiroDia.getDay();

    // Quantidade de dias do mês
    const quantidadeDias = ultimoDia.getDate();

    // Espaços vazios antes do primeiro dia
    for (let i = 0; i < diaInicial; i++) {

        const vazio = document.createElement("div");

        vazio.classList.add("mini-dia-vazio");

        elementoDias.appendChild(vazio);
    }

    // Criação dos dias
    for (let dia = 1; dia <= quantidadeDias; dia++) {

        const data = new Date(anoAtual, mesAtual, dia);

        const dataFormatada = formatarData(data);

        const elementoDia = document.createElement("div");

        elementoDia.classList.add("mini-dia");

        elementoDia.textContent = dia;

        // Destaca o dia atual
        if (
            dia === dataAtual.getDate() &&
            mesAtual === dataAtual.getMonth() &&
            anoAtual === dataAtual.getFullYear()
        ) {

            elementoDia.classList.add("mini-hoje");
        }

        // Destaca os dias que possuem lembretes
        if (
            lembretes[dataFormatada] &&
            lembretes[dataFormatada].length > 0
        ) {

            elementoDia.classList.add("mini-tem-evento");
        }

        elementoDias.appendChild(elementoDia);
    }
}

// ======================================
// ATUALIZAÇÃO DOS LEMBRETES
// ======================================

// Atualiza a miniatura quando os dados
// forem modificados em outra aba ou página.
window.addEventListener("storage", function(event) {

    if (event.key === "lembretesCalendario") {

        gerarMiniCalendario();
    }
});

// ======================================
// INICIALIZAÇÃO
// ======================================

gerarMiniCalendario();
