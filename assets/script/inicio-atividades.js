
import { supabaseClient } from "./supabase.js";

// ==================================================
// CONFIGURAÇÕES DO INDEXEDDB
// ==================================================

const NOME_BANCO = "FSABerCampoArquivos";
const VERSAO_BANCO = 2;
const NOME_ARMAZENAMENTO = "documentos";

// ==================================================
// CONFIGURAÇÕES DO SUPABASE
// ==================================================

const NOME_BUCKET = "biblioteca-professores";
const NOME_TABELA = "materiais_biblioteca";

// ==================================================
// ELEMENTOS DA PÁGINA
// ==================================================

const listaAtividades = document.getElementById("lista-atividades");
const listaConteudos = document.getElementById("lista-conteudos");

const mensagemAtividades = listaAtividades?.parentElement.querySelector(".vazio");
const mensagemConteudos = listaConteudos?.parentElement.querySelector(".vazio");

// A presença da lista de conteúdos identifica o dashboard do professor.
const ehProfessor = Boolean(listaConteudos);

// ==================================================
// CONTROLE DE URLS TEMPORÁRIAS
// ==================================================

const urlsArquivos = new Set();

// ==================================================
// AUTENTICAÇÃO
// ==================================================

async function obterUsuario() {
    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();

    if (error || !user) {
        throw new Error("Usuário não autenticado.");
    }

    return user;
}

// ==================================================
// INDEXEDDB
// ==================================================

function abrirBanco() {
    return new Promise((resolve, reject) => {
        const requisicao = indexedDB.open(NOME_BANCO, VERSAO_BANCO);

        requisicao.onupgradeneeded = (evento) => {
            const banco = evento.target.result;

            if (!banco.objectStoreNames.contains(NOME_ARMAZENAMENTO)) {
                banco.createObjectStore(NOME_ARMAZENAMENTO, {
                    keyPath: "id"
                });
            }
        };

        requisicao.onsuccess = (evento) => {
            const banco = evento.target.result;

            banco.onversionchange = () => {
                banco.close();
            };

            resolve(banco);
        };

        requisicao.onerror = () => {
            reject(requisicao.error);
        };

        requisicao.onblocked = () => {
            console.error(
                "A abertura do IndexedDB foi bloqueada por outra conexão."
            );
        };
    });
}

// ==================================================
// DOCUMENTOS LOCAIS
// ==================================================

async function obterDocumentosLocais(banco, usuarioId, categoria) {
    return new Promise((resolve, reject) => {
        if (!banco.objectStoreNames.contains(NOME_ARMAZENAMENTO)) {
            reject(new Error("O armazenamento de documentos não existe."));
            return;
        }

        const transacao = banco.transaction(
            NOME_ARMAZENAMENTO,
            "readonly"
        );

        const armazenamento = transacao.objectStore(NOME_ARMAZENAMENTO);
        const requisicao = armazenamento.getAll();

        requisicao.onsuccess = () => {
            const documentos = requisicao.result.filter(documento =>
                documento.usuarioId === usuarioId &&
                documento.categoria === categoria
            );

            resolve(documentos);
        };

        requisicao.onerror = () => {
            reject(requisicao.error);
        };

        transacao.onerror = () => {
            reject(transacao.error);
        };
    });
}

// ==================================================
// MATERIAIS DO SUPABASE
// ==================================================

async function obterMateriaisSupabase(usuario, categoria) {
    let consulta = supabaseClient
        .from(NOME_TABELA)
        .select(`
            id,
            usuario_id,
            nome_arquivo,
            caminho_arquivo,
            tipo_arquivo,
            categoria,
            data_upload
        `)
        .eq("categoria", categoria)
        .order("data_upload", { ascending: false });

    /*
     * Professor:
     * Consulta somente os materiais enviados pela própria conta.
     *
     * Aluno:
     * Consulta os materiais permitidos pelas políticas RLS.
     * O acesso aos materiais compartilhados depende das regras
     * de relacionamento e armazenamento configuradas no Supabase.
     */

    if (ehProfessor) {
        consulta = consulta.eq("usuario_id", usuario.id);
    }

    const { data, error } = await consulta;

    if (error) {
        throw error;
    }

    return data || [];
}

// ==================================================
// CRIAÇÃO DE ELEMENTOS DOS DOCUMENTOS
// ==================================================

function formatarTipoArquivo(tipo) {
    if (!tipo) {
        return "DOCUMENTO";
    }

    const tipoNormalizado = tipo.toLowerCase();

    if (tipoNormalizado.includes("pdf")) {
        return "DOCUMENTO PDF";
    }

    if (
        tipoNormalizado.includes("word") ||
        tipoNormalizado.includes("document")
    ) {
        return "DOCUMENTO WORD";
    }

    if (
        tipoNormalizado.includes("image") ||
        /\.(png|jpe?g|webp)$/i.test(tipoNormalizado)
    ) {
        return "IMAGEM";
    }

    if (
        tipoNormalizado.includes("presentation") ||
        /\.(ppt|pptx)$/i.test(tipoNormalizado)
    ) {
        return "APRESENTAÇÃO";
    }

    if (
        tipoNormalizado.includes("spreadsheet") ||
        /\.(xls|xlsx|csv)$/i.test(tipoNormalizado)
    ) {
        return "PLANILHA";
    }

    return tipoNormalizado.split("/").pop().toUpperCase();
}

function criarContainerDocumento(nomeDocumento, tipoDocumento, url) {
    const container = document.createElement("div");
    container.classList.add("arquivo-container");

    const link = document.createElement("a");
    link.classList.add("arquivo-abrir");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = `Abrir ${nomeDocumento}`;

    const icone = document.createElement("span");
    icone.classList.add("arquivo-icone");
    icone.textContent = "📄";

    const informacoes = document.createElement("div");
    informacoes.classList.add("arquivo-informacoes");

    const nome = document.createElement("p");
    nome.classList.add("arquivo-nome");
    nome.textContent = nomeDocumento;

    const formato = document.createElement("span");
    formato.classList.add("arquivo-formato");
    formato.textContent = formatarTipoArquivo(tipoDocumento);

    informacoes.appendChild(nome);
    informacoes.appendChild(formato);

    link.appendChild(icone);
    link.appendChild(informacoes);

    container.appendChild(link);

    return container;
}

// ==================================================
// RENDERIZAÇÃO DOS DOCUMENTOS LOCAIS
// ==================================================

function renderizarDocumentosLocais(documentos, lista) {
    documentos.forEach(documento => {
        if (!(documento.arquivo instanceof Blob)) {
            console.warn(
                "Documento local sem arquivo válido:",
                documento.nome
            );
            return;
        }

        const url = URL.createObjectURL(documento.arquivo);

        urlsArquivos.add(url);

        const container = criarContainerDocumento(
            documento.nome,
            documento.tipo,
            url
        );

        lista.appendChild(container);
    });
}

// ==================================================
// RENDERIZAÇÃO DOS MATERIAIS COMPARTILHADOS
// ==================================================

async function renderizarMateriaisSupabase(materiais, lista) {
    for (const material of materiais) {
        try {
            const { data, error } = await supabaseClient
                .storage
                .from(NOME_BUCKET)
                .createSignedUrl(material.caminho_arquivo, 3600);

            if (error) {
                throw error;
            }

            if (!data?.signedUrl) {
                continue;
            }

            const container = criarContainerDocumento(
                material.nome_arquivo,
                material.tipo_arquivo,
                data.signedUrl
            );

            lista.appendChild(container);

        } catch (erro) {
            console.error(
                `Erro ao gerar o link do arquivo ${material.nome_arquivo}:`,
                erro
            );
        }
    }
}

// ==================================================
// CONTROLE DAS MENSAGENS DE LISTA VAZIA
// ==================================================

function atualizarMensagemVazia(lista, mensagem) {
    if (!lista || !mensagem) {
        return;
    }

    const possuiDocumentos = lista.children.length > 0;

    mensagem.style.display = possuiDocumentos ? "none" : "";
    lista.style.display = possuiDocumentos ? "" : "none";
}

// ==================================================
// ATUALIZAÇÃO DE UMA BIBLIOTECA
// ==================================================

async function atualizarLista(
    banco,
    usuario,
    categoria,
    lista,
    mensagem
) {
    if (!lista) {
        return;
    }

    lista.innerHTML = "";

    let documentosLocais = [];
    let materiaisCompartilhados = [];

    // Recupera documentos do IndexedDB.
    try {
        documentosLocais = await obterDocumentosLocais(
            banco,
            usuario.id,
            categoria
        );
    } catch (erro) {
        console.error(
            `Erro ao recuperar documentos locais da categoria ${categoria}:`,
            erro
        );
    }

    // Recupera materiais do Supabase.
    try {
        materiaisCompartilhados = await obterMateriaisSupabase(
            usuario,
            categoria
        );
    } catch (erro) {
        console.error(
            `Erro ao recuperar materiais do Supabase da categoria ${categoria}:`,
            erro
        );
    }

    // Exibe os documentos locais.
    renderizarDocumentosLocais(documentosLocais, lista);

    // Exibe os materiais armazenados no Supabase.
    await renderizarMateriaisSupabase(
        materiaisCompartilhados,
        lista
    );

    // Atualiza a mensagem de lista vazia.
    atualizarMensagemVazia(lista, mensagem);
}

// ==================================================
// INICIALIZAÇÃO DAS BIBLIOTECAS
// ==================================================

async function inicializarBibliotecas() {
    try {
        const usuario = await obterUsuario();
        const banco = await abrirBanco();

        const atualizacoes = [];

        // Biblioteca de atividades: professor e aluno.
        if (listaAtividades) {
            atualizacoes.push(
                atualizarLista(
                    banco,
                    usuario,
                    "atividade",
                    listaAtividades,
                    mensagemAtividades
                )
            );
        }

        // Biblioteca de conteúdos: somente professor.
        if (listaConteudos) {
            atualizacoes.push(
                atualizarLista(
                    banco,
                    usuario,
                    "conteudo",
                    listaConteudos,
                    mensagemConteudos
                )
            );
        }

        await Promise.all(atualizacoes);

        banco.close();

    } catch (erro) {
        console.error(
            "Erro ao inicializar as bibliotecas:",
            erro
        );

        atualizarMensagemVazia(
            listaAtividades,
            mensagemAtividades
        );

        atualizarMensagemVazia(
            listaConteudos,
            mensagemConteudos
        );
    }
}

inicializarBibliotecas();

// ==================================================
// LIBERAÇÃO DAS URLS TEMPORÁRIAS
// ==================================================

window.addEventListener("pagehide", () => {
    urlsArquivos.forEach(url => {
        URL.revokeObjectURL(url);
    });

    urlsArquivos.clear();
});