
// ======================================
// ELEMENTOS HTML
// ======================================

const listaObservacoes = document.querySelector("#lista-observacoes");

const campoNome = document.querySelector("#nome-usuario");

const campoObservacao = document.querySelector("#texto-observacao");

const botaoAdicionar = document.querySelector("#adicionar-observacao");


// ======================================
// CARREGAR OBSERVAÇÕES
// ======================================

let observacoes = [];

try {

    observacoes = JSON.parse(
        localStorage.getItem("observacoesUsuarios") || "[]"
    );

    if (!Array.isArray(observacoes)) {
        observacoes = [];
    }

} catch (erro) {

    console.error("Erro ao carregar observações:", erro);

    observacoes = [];
}


// ======================================
// ADICIONAR OBSERVAÇÃO
// ======================================

function adicionarObservacao() {

    const nome = campoNome.value.trim();

    const texto = campoObservacao.value.trim();

    // Verifica se o nome foi preenchido.
    if (nome === "") {

        alert("Digite o nome do professor ou aluno.");

        campoNome.focus();

        return;
    }

    // Verifica se a observação foi preenchida.
    if (texto === "") {

        alert("Digite uma observação.");

        campoObservacao.focus();

        return;
    }

    // Cria um novo objeto de observação.
    const novaObservacao = {

        id: Date.now() + Math.random(),

        nome: nome,

        texto: texto

    };

    // Adiciona à lista.
    observacoes.push(novaObservacao);

    // Atualiza o armazenamento.
    salvarObservacoes();

    // Atualiza a exibição.
    mostrarObservacoes();

    // Limpa os campos.
    campoNome.value = "";

    campoObservacao.value = "";

}


// ======================================
// EXIBIR OBSERVAÇÕES
// ======================================

function mostrarObservacoes() {

    // Limpa a lista atual.
    listaObservacoes.innerHTML = "";

    // Verifica se existem observações.
    if (observacoes.length === 0) {

        const item = document.createElement("li");

        item.textContent = "Nenhuma observação criada";

        listaObservacoes.appendChild(item);

        return;
    }

    // Percorre as observações cadastradas.
    observacoes.forEach(observacao => {

        const item = document.createElement("li");

        const conteudo = document.createElement("div");

        const nome = document.createElement("strong");

        const texto = document.createElement("span");

        // Define o conteúdo.
        nome.textContent = observacao.nome;

        texto.textContent = observacao.texto;

        // Organiza os elementos.
        conteudo.classList.add("observacao-info");

        conteudo.appendChild(nome);

        conteudo.appendChild(texto);


        // ======================================
        // BOTÃO DE EXCLUSÃO
        // ======================================

        const botaoExcluir = document.createElement("button");

        botaoExcluir.textContent = "Excluir";

        botaoExcluir.type = "button";

        botaoExcluir.addEventListener("click", () => {

            excluirObservacao(observacao.id);

        });


        // Adiciona os elementos à lista.
        item.appendChild(conteudo);

        item.appendChild(botaoExcluir);

        listaObservacoes.appendChild(item);

    });

}


// ======================================
// EXCLUIR OBSERVAÇÃO
// ======================================

function excluirObservacao(id) {

    // Remove a observação correspondente.
    observacoes = observacoes.filter(observacao => {

        return observacao.id !== id;

    });

    // Atualiza o armazenamento.
    salvarObservacoes();

    // Atualiza a exibição.
    mostrarObservacoes();

}


// ======================================
// SALVAR NO LOCALSTORAGE
// ======================================

function salvarObservacoes() {

    try {

        localStorage.setItem(
            "observacoesUsuarios",
            JSON.stringify(observacoes)
        );

    } catch (erro) {

        console.error("Erro ao salvar observações:", erro);

        alert("Não foi possível salvar a observação.");

    }

}


// ======================================
// EVENTO DO BOTÃO ADICIONAR
// ======================================

botaoAdicionar.addEventListener("click", adicionarObservacao);


// ======================================
// INICIALIZAÇÃO
// ======================================

mostrarObservacoes();