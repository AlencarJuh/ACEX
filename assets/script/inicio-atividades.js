import { supabaseClient } from "./supabase.js";

// Configurações do IndexedDB
const NOME_BANCO = "FSABerCampoArquivos";
const VERSAO_BANCO = 1;
const NOME_ARMAZENAMENTO = "documentos";

// Listas da página inicial
const listaAtividades = document.getElementById("lista-atividades");
const listaConteudos = document.getElementById("lista-conteudos");

const mensagemAtividades = listaAtividades?.parentElement.querySelector(".vazio");
const mensagemConteudos = listaConteudos?.parentElement.querySelector(".vazio");

const urlsArquivos = new Map();

// Abre o banco de dados
function abrirBanco() {
    return new Promise((resolve, reject) => {
        const requisicao = indexedDB.open(NOME_BANCO, VERSAO_BANCO);

        requisicao.onsuccess = (evento) => {
            const banco = evento.target.result;

            banco.onversionchange = () => banco.close();

            resolve(banco);
        };

        requisicao.onerror = () => reject(requisicao.error);
    });
}

// Recupera os documentos do usuário
async function obterDocumentos(banco, categoria) {
    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();

    if (error || !user) {
        throw new Error("Usuário não autenticado.");
    }

    return new Promise((resolve, reject) => {
        const transacao = banco.transaction(
            NOME_ARMAZENAMENTO,
            "readonly"
        );

        const armazenamento = transacao.objectStore(NOME_ARMAZENAMENTO);
        const requisicao = armazenamento.getAll();

        requisicao.onsuccess = () => {
            const documentos = requisicao.result.filter(documento =>
                documento.usuarioId === user.id &&
                documento.categoria === categoria
            );

            resolve(documentos);
        };

        requisicao.onerror = () => reject(requisicao.error);
    });
}

// Cria o elemento de um documento
function criarContainerDocumento(documento) {
    const container = document.createElement("div");
    container.classList.add("arquivo-container");

    const link = document.createElement("a");
    link.classList.add("arquivo-abrir");
    link.target = "_blank";
    link.rel = "noopener";
    link.title = `Abrir ${documento.nome}`;

    const url = URL.createObjectURL(documento.arquivo);
    link.href = url;

    urlsArquivos.set(documento.id, url);

    const icone = document.createElement("span");
    icone.classList.add("arquivo-icone");
    icone.textContent = "📄";

    const informacoes = document.createElement("div");
    informacoes.classList.add("arquivo-informacoes");

    const nome = document.createElement("p");
    nome.classList.add("arquivo-nome");
    nome.textContent = documento.nome;

    const formato = document.createElement("span");
    formato.classList.add("arquivo-formato");
    formato.textContent = "DOCUMENTO PDF";

    informacoes.appendChild(nome);
    informacoes.appendChild(formato);

    link.appendChild(icone);
    link.appendChild(informacoes);

    container.appendChild(link);

    return container;
}

// Atualiza uma lista de documentos
async function atualizarLista(banco, categoria, lista, mensagem) {
    if (!lista) return;

    lista.innerHTML = "";

    const documentos = await obterDocumentos(banco, categoria);

    documentos.forEach(documento => {
        const container = criarContainerDocumento(documento);
        lista.appendChild(container);
    });

    if (mensagem) {
        mensagem.classList.toggle("visivel", documentos.length === 0);
    }
}

// Inicializa as bibliotecas
async function inicializarBibliotecas() {
    try {
        const banco = await abrirBanco();

        await Promise.all([
            atualizarLista(
                banco,
                "atividade",
                listaAtividades,
                mensagemAtividades
            ),
            atualizarLista(
                banco,
                "conteudo",
                listaConteudos,
                mensagemConteudos
            )
        ]);

    } catch (erro) {
        console.error("Erro ao carregar as bibliotecas:", erro);

        mensagemAtividades?.classList.add("visivel");
        mensagemConteudos?.classList.add("visivel");
    }
}

inicializarBibliotecas();

// Libera as URLs temporárias ao sair da página
window.addEventListener("pagehide", () => {
    urlsArquivos.forEach(url => URL.revokeObjectURL(url));
    urlsArquivos.clear();
});