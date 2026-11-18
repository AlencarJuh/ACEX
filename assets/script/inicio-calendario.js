
const anoCalendario = 2026;

// IMPORTANTE: utilize a mesma chave de armazenamento
// definida no JavaScript da página calendario.html.
const CHAVE_LEMBRETES = "lembretes";

const hoje = new Date();

let mesInicio = hoje.getMonth();
let dataSelecionadaInicio = formatarDataInicio(hoje);

const elementoMesInicio = document.getElementById("inicio-mes-ano");
const elementoDiasInicio = document.getElementById("inicio-dias-calendario");

const botaoMesAnterior = document.getElementById("inicio-mes-anterior");
const botaoProximoMes = document.getElementById("inicio-proximo-mes");

function formatarDataInicio(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function obterLembretesInicio() {
    return JSON.parse(localStorage.getItem(CHAVE_LEMBRETES)) || {};
}

function gerarCalendarioInicio() {
    const nomesMeses = [
        "Janeiro", "Fevereiro", "Março", "Abril",
        "Maio", "Junho", "Julho", "Agosto",
        "Setembro", "Outubro", "Novembro", "Dezembro"
    ];

    elementoMesInicio.textContent =
        `${nomesMeses[mesInicio]} de ${anoCalendario}`;

    elementoDiasInicio.innerHTML = "";

    const primeiroDia = new Date(anoCalendario, mesInicio, 1).getDay();
    const quantidadeDias = new Date(anoCalendario, mesInicio + 1, 0).getDate();

    const lembretes = obterLembretesInicio();

    // Espaços vazios antes do primeiro dia do mês
    for (let i = 0; i < primeiroDia; i++) {
        const vazio = document.createElement("span");
        vazio.classList.add("inicio-dia-vazio");
        elementoDiasInicio.appendChild(vazio);
    }

    // Dias do mês
    for (let dia = 1; dia <= quantidadeDias; dia++) {
        const data = `${anoCalendario}-${String(mesInicio + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

        const elementoDia = document.createElement("button");
        elementoDia.type = "button";
        elementoDia.textContent = dia;
        elementoDia.classList.add("inicio-dia");

        // Destaca a data selecionada
        if (data === dataSelecionadaInicio) {
            elementoDia.classList.add("inicio-dia-selecionado");
        }

        // Destaca dias que possuem lembretes
        if (lembretes[data] && lembretes[data].length > 0) {
            elementoDia.classList.add("inicio-dia-com-evento");
        }

        elementoDia.addEventListener("click", () => {
            dataSelecionadaInicio = data;
            localStorage.setItem("dataSelecionada", data);
            gerarCalendarioInicio();
        });

        elementoDiasInicio.appendChild(elementoDia);
    }

    botaoMesAnterior.disabled = mesInicio === 0;
    botaoProximoMes.disabled = mesInicio === 11;
}

botaoMesAnterior.addEventListener("click", () => {
    if (mesInicio > 0) {
        mesInicio--;
        gerarCalendarioInicio();
    }
});

botaoProximoMes.addEventListener("click", () => {
    if (mesInicio < 11) {
        mesInicio++;
        gerarCalendarioInicio();
    }
});

// Atualiza a visualização quando os lembretes forem alterados
// em outra aba ou janela do navegador.
window.addEventListener("storage", (evento) => {
    if (evento.key === CHAVE_LEMBRETES) {
        gerarCalendarioInicio();
    }
});

gerarCalendarioInicio();
