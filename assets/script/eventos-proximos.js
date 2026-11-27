
document.addEventListener("DOMContentLoaded", () => {

    const listaEventos = document.getElementById("lista-eventos-proximos");

    const CHAVE_LEMBRETES = "lembretesCalendario";

    function recuperarLembretes() {

        try {

            const dados = localStorage.getItem(CHAVE_LEMBRETES);

            return dados ? JSON.parse(dados) : {};

        } catch (erro) {

            console.error("Erro ao recuperar os lembretes:", erro);

            return {};
        }
    }

    function formatarData(data) {

        const [ano, mes, dia] = data.split("-");

        return `${dia}/${mes}/${ano}`;
    }

    function obterDataAtual() {

        const hoje = new Date();

        const ano = hoje.getFullYear();
        const mes = String(hoje.getMonth() + 1).padStart(2, "0");
        const dia = String(hoje.getDate()).padStart(2, "0");

        return `${ano}-${mes}-${dia}`;
    }

    function mostrarEventosProximos() {

        if (!listaEventos) return;

        const lembretes = recuperarLembretes();
        const dataAtual = obterDataAtual();

        listaEventos.innerHTML = "";

        const eventos = [];

        // Recupera todos os lembretes futuros
        Object.entries(lembretes).forEach(([data, lembretesDoDia]) => {

            if (data >= dataAtual && Array.isArray(lembretesDoDia)) {

                lembretesDoDia.forEach(lembrete => {

                    eventos.push({
                        data: data,
                        texto: lembrete.texto
                    });

                });

            }

        });

        // Organiza os eventos por data
        eventos.sort((a, b) => a.data.localeCompare(b.data));

        if (eventos.length === 0) {

            const mensagem = document.createElement("li");

            mensagem.textContent = "Nenhum evento criado";

            listaEventos.appendChild(mensagem);

            return;
        }

        // Exibe os eventos
        eventos.forEach(evento => {

            const item = document.createElement("li");

            const data = document.createElement("strong");
            const texto = document.createElement("span");

            data.textContent = formatarData(evento.data);
            texto.textContent = evento.texto;

            item.appendChild(data);
            item.appendChild(texto);

            listaEventos.appendChild(item);

        });

    }

    // Atualiza a lista
    mostrarEventosProximos();

    // Atualiza caso os lembretes sejam alterados em outra aba
    window.addEventListener("storage", (evento) => {

        if (evento.key === CHAVE_LEMBRETES) {
            mostrarEventosProximos();
        }

    });

});
