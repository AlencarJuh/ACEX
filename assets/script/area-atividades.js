
import { supabaseClient } from './supabase.js';

// ==========================================
// CONFIGURAÇÕES DO INDEXEDDB
// ==========================================

const NOME_BANCO = "FSABerCampoArquivos";
const VERSAO_BANCO = 2;
const NOME_ARMAZENAMENTO = "documentos";

const NOME_BUCKET = "biblioteca-professores";

let bancoDados;
let usuarioAtual;
let tipoUsuario;

const listaAtividades = document.getElementById("lista-atividades");
const listaConteudos = document.getElementById("lista-conteudos");

const urlsArquivos = new Map();

// ==========================================
// ABERTURA DO BANCO DE DADOS
// ==========================================

function abrirBanco() {
    return new Promise((resolve, reject) => {
        const requisicao = indexedDB.open(
            NOME_BANCO,
            VERSAO_BANCO
        );

        requisicao.onupgradeneeded = (evento) => {
            const banco = evento.target.result;

            // Criar armazenamento caso ainda não exista
            if (!banco.objectStoreNames.contains(NOME_ARMAZENAMENTO)) {
                banco.createObjectStore(NOME_ARMAZENAMENTO, {
                    keyPath: "id"
                });
            }
        };

        requisicao.onsuccess = (evento) => {
            bancoDados = evento.target.result;

            // Fechar conexão caso outra aba solicite atualização
            bancoDados.onversionchange = () => {
                bancoDados.close();
            };

            resolve(bancoDados);
        };

        requisicao.onerror = () => {
            reject(requisicao.error);
        };

        requisicao.onblocked = () => {
            console.error(
                "A atualização do banco foi bloqueada por outra conexão aberta."
            );
        };
    });
}

// ==========================================
// IDENTIFICAR USUÁRIO
// ==========================================

async function identificarUsuario() {
    const {
        data: { user },
        error: erroUsuario
    } = await supabaseClient.auth.getUser();

    if (erroUsuario || !user) {
        throw new Error("Usuário não autenticado.");
    }

    const { data: perfil, error: erroPerfil } = await supabaseClient
        .from("profiles")
        .select("tipo_usuario")
        .eq("id", user.id)
        .single();

    if (erroPerfil || !perfil) {
        throw new Error("Não foi possível identificar o tipo de usuário.");
    }

    if (!["aluno", "professor"].includes(perfil.tipo_usuario)) {
        throw new Error("Tipo de usuário inválido.");
    }

    usuarioAtual = user;
    tipoUsuario = perfil.tipo_usuario;
}

// ==========================================
// SALVAR ARQUIVO LOCAL NO INDEXEDDB
// ==========================================

async function salvarArquivoLocal(arquivo, categoria) {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readwrite"
        );

        const armazenamento = transacao.objectStore(
            NOME_ARMAZENAMENTO
        );

        const documento = {
            id: crypto.randomUUID(),
            usuarioId: usuarioAtual.id,
            nome: arquivo.name,
            tipo: arquivo.type,
            categoria: categoria,
            arquivo: arquivo,
            dataAdicao: new Date().toISOString()
        };

        armazenamento.add(documento);

        transacao.oncomplete = () => resolve(documento);
        transacao.onerror = () => reject(transacao.error);
        transacao.onabort = () => reject(transacao.error);
    });
}

// ==========================================
// ENVIAR MATERIAL DO PROFESSOR AO SUPABASE
// ==========================================

async function enviarMaterialProfessor(arquivo, categoria) {
    if (tipoUsuario !== "professor") {
        throw new Error("Somente professores podem compartilhar materiais.");
    }

    if (!["atividade", "conteudo"].includes(categoria)) {
        throw new Error("Categoria inválida.");
    }

    const extensao = arquivo.name.includes(".")
        ? arquivo.name.split(".").pop().toLowerCase()
        : "pdf";

    const nomeUnico = `${crypto.randomUUID()}.${extensao}`;
    const caminhoArquivo = `${usuarioAtual.id}/${nomeUnico}`;

    // Enviar o arquivo ao Storage
    const { error: erroUpload } = await supabaseClient
        .storage
        .from(NOME_BUCKET)
        .upload(caminhoArquivo, arquivo, {
            contentType: arquivo.type || "application/pdf",
            upsert: false
        });

    if (erroUpload) {
        throw erroUpload;
    }

    // Registrar os dados do arquivo na tabela
    const { error: erroBanco } = await supabaseClient
        .from("materiais_biblioteca")
        .insert({
            usuario_id: usuarioAtual.id,
            nome_arquivo: arquivo.name,
            caminho_arquivo: caminhoArquivo,
            tipo_arquivo: arquivo.type || "application/pdf",
            categoria: categoria
        });

    // Remover o arquivo do Storage se o registro falhar
    if (erroBanco) {
        await supabaseClient
            .storage
            .from(NOME_BUCKET)
            .remove([caminhoArquivo]);

        throw erroBanco;
    }
}

// ==========================================
// RECUPERAR ARQUIVOS LOCAIS
// ==========================================

async function obterArquivosLocais() {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readonly"
        );

        const armazenamento = transacao.objectStore(
            NOME_ARMAZENAMENTO
        );

        const requisicao = armazenamento.getAll();

        requisicao.onsuccess = () => {
            const arquivosUsuario = requisicao.result.filter(
                documento => documento.usuarioId === usuarioAtual.id
            );

            resolve(arquivosUsuario);
        };

        requisicao.onerror = () => reject(requisicao.error);
        transacao.onabort = () => reject(transacao.error);
    });
}

// ==========================================
// RECUPERAR MATERIAIS DO SUPABASE
// ==========================================

async function obterMateriaisCompartilhados() {
    const { data, error } = await supabaseClient
        .from("materiais_biblioteca")
        .select(`
            id,
            usuario_id,
            nome_arquivo,
            caminho_arquivo,
            tipo_arquivo,
            categoria,
            data_upload
        `)
        .order("data_upload", { ascending: false });

    if (error) {
        throw error;
    }

    return (data || []).map(material => ({
        id: material.id,
        usuario_id: material.usuario_id,
        nome: material.nome_arquivo,
        tipo: material.tipo_arquivo,
        categoria: material.categoria,
        caminhoArquivo: material.caminho_arquivo,
        dataAdicao: material.data_upload,
        origem: "supabase"
    }));
}

// ==========================================
// EXCLUIR ARQUIVO LOCAL
// ==========================================

function excluirArquivoLocal(id) {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readwrite"
        );

        const armazenamento = transacao.objectStore(
            NOME_ARMAZENAMENTO
        );

        armazenamento.delete(id);

        transacao.oncomplete = () => resolve();
        transacao.onerror = () => reject(transacao.error);
        transacao.onabort = () => reject(transacao.error);
    });
}

// ==========================================
// EXCLUIR MATERIAL DO SUPABASE
// ==========================================

async function excluirMaterialSupabase(documento) {
    if (
        tipoUsuario !== "professor" ||
        documento.usuario_id !== usuarioAtual.id
    ) {
        throw new Error("Você não tem permissão para excluir este material.");
    }

    // Excluir o registro da tabela
    const { error: erroBanco } = await supabaseClient
        .from("materiais_biblioteca")
        .delete()
        .eq("id", documento.id)
        .eq("usuario_id", usuarioAtual.id);

    if (erroBanco) {
        throw erroBanco;
    }

    // Excluir o arquivo do Storage
    const { error: erroStorage } = await supabaseClient
        .storage
        .from(NOME_BUCKET)
        .remove([documento.caminhoArquivo]);

    if (erroStorage) {
        console.error(
            "O registro foi excluído, mas houve um erro ao remover o arquivo do Storage:",
            erroStorage
        );

        throw new Error(
            "O registro foi removido, mas não foi possível remover o arquivo armazenado."
        );
    }
}

// ==========================================
// GERAR URL PARA ABRIR MATERIAL COMPARTILHADO
// ==========================================

async function obterUrlMaterial(caminhoArquivo) {
    const { data, error } = await supabaseClient
        .storage
        .from(NOME_BUCKET)
        .createSignedUrl(caminhoArquivo, 3600);

    if (error) {
        throw error;
    }

    return data.signedUrl;
}

// ==========================================
// CRIAR CONTAINER DO DOCUMENTO
// ==========================================

async function criarContainerArquivo(documento) {
    const container = document.createElement("div");
    container.classList.add("arquivo-container");

    const link = document.createElement("a");
    link.classList.add("arquivo-abrir");
    link.target = "_blank";
    link.rel = "noopener";
    link.title = `Abrir ${documento.nome}`;

    let url;

    if (documento.origem === "supabase") {
        url = await obterUrlMaterial(documento.caminhoArquivo);
    } else {
        url = URL.createObjectURL(documento.arquivo);
        urlsArquivos.set(documento.id, url);
    }

    link.href = url;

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

    // Verificar se o usuário pode excluir o documento
    const podeExcluir =
        documento.origem !== "supabase" ||
        (
            tipoUsuario === "professor" &&
            documento.usuario_id === usuarioAtual.id
        );

    if (podeExcluir) {
        const botaoExcluir = document.createElement("button");

        botaoExcluir.type = "button";
        botaoExcluir.classList.add("arquivo-excluir");
        botaoExcluir.textContent = "×";
        botaoExcluir.title = "Excluir arquivo";

        botaoExcluir.setAttribute(
            "aria-label",
            `Excluir ${documento.nome}`
        );

        botaoExcluir.addEventListener("click", async () => {
            const confirmar = confirm(
                `Deseja realmente excluir o arquivo "${documento.nome}"?`
            );

            if (!confirmar) {
                return;
            }

            try {
                if (documento.origem === "supabase") {
                    await excluirMaterialSupabase(documento);
                } else {
                    await excluirArquivoLocal(documento.id);
                }

                await atualizarListas();

            } catch (erro) {
                console.error("Erro ao excluir arquivo:", erro);
                alert("Não foi possível excluir o arquivo.");
            }
        });

        container.appendChild(botaoExcluir);
    }

    return container;
}

// ==========================================
// ATUALIZAR LISTAS DE ARQUIVOS
// ==========================================

async function atualizarListas() {
    urlsArquivos.forEach(url => URL.revokeObjectURL(url));
    urlsArquivos.clear();

    listaAtividades.innerHTML = "";
    listaConteudos.innerHTML = "";

    const [arquivosLocais, materiaisSupabase] = await Promise.all([
        obterArquivosLocais(),
        obterMateriaisCompartilhados()
    ]);

    const todosDocumentos = [
        ...arquivosLocais.map(documento => ({
            ...documento,
            origem: "indexeddb"
        })),
        ...materiaisSupabase
    ];

    for (const documento of todosDocumentos) {
        try {
            const container = await criarContainerArquivo(documento);

            if (documento.categoria === "atividade") {
                listaAtividades.appendChild(container);
            }

            if (documento.categoria === "conteudo") {
                listaConteudos.appendChild(container);
            }

        } catch (erro) {
            console.error(
                `Não foi possível carregar o arquivo ${documento.nome}:`,
                erro
            );
        }
    }
}

// ==========================================
// SELEÇÃO E ENVIO DOS ARQUIVOS
// ==========================================

function configurarBotaoAdicionar(idBotao, categoria) {
    const botao = document.getElementById(idBotao);

    if (!botao) {
        return;
    }

    const seletor = document.createElement("input");

    seletor.type = "file";
    seletor.accept = ".pdf,application/pdf";
    seletor.multiple = true;
    seletor.hidden = true;

    document.body.appendChild(seletor);

    botao.addEventListener("click", () => {
        seletor.click();
    });

    seletor.addEventListener("change", async () => {
        const arquivos = Array.from(seletor.files);

        for (const arquivo of arquivos) {
            const ehPdf =
                arquivo.type === "application/pdf" ||
                arquivo.name.toLowerCase().endsWith(".pdf");

            if (!ehPdf) {
                alert("Selecione somente arquivos PDF.");
                continue;
            }

            try {
                if (tipoUsuario === "professor") {
                    await enviarMaterialProfessor(arquivo, categoria);
                } else {
                    await salvarArquivoLocal(arquivo, categoria);
                }

            } catch (erro) {
                console.error("Erro ao salvar arquivo:", erro);

                alert(`Não foi possível salvar ${arquivo.name}.`);
            }
        }

        try {
            await atualizarListas();
        } catch (erro) {
            console.error("Erro ao atualizar as listas:", erro);
            alert("Não foi possível atualizar a biblioteca.");
        }

        seletor.value = "";
    });
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

async function inicializarBiblioteca() {
    try {
        if (!listaAtividades || !listaConteudos) {
            throw new Error("Os containers da biblioteca não foram encontrados.");
        }

        await abrirBanco();
        await identificarUsuario();

        configurarBotaoAdicionar(
            "adicionar-atividade",
            "atividade"
        );

        configurarBotaoAdicionar(
            "adicionar-conteudo",
            "conteudo"
        );

        await atualizarListas();

    } catch (erro) {
        console.error("Erro ao inicializar a biblioteca:", erro);

        alert(
            "Não foi possível acessar a biblioteca de arquivos. Verifique sua conexão e tente novamente."
        );
    }
}

inicializarBiblioteca();

// ==========================================
// LIBERAR URLS LOCAIS AO SAIR DA PÁGINA
// ==========================================

window.addEventListener("pagehide", () => {
    urlsArquivos.forEach(url => {
        URL.revokeObjectURL(url);
    });

    urlsArquivos.clear();
});

// ==========================================
// EXCLUIR ARQUIVOS LOCAIS DO USUÁRIO
// ==========================================

async function excluirArquivosUsuario() {
    if (!usuarioAtual) {
        await identificarUsuario();
    }

    const arquivos = await obterArquivosLocais();

    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readwrite"
        );

        const armazenamento = transacao.objectStore(
            NOME_ARMAZENAMENTO
        );

        arquivos.forEach(documento => {
            armazenamento.delete(documento.id);
        });

        transacao.oncomplete = () => resolve();
        transacao.onerror = () => reject(transacao.error);
        transacao.onabort = () => reject(transacao.error);
    });
}
