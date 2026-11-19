
// ==========================================
// CONFIGURAÇÕES DO INDEXEDDB
// ==========================================

const NOME_BANCO = "FSABerCampoArquivos";
const VERSAO_BANCO = 1;
const NOME_ARMAZENAMENTO = "documentos";

let bancoDados;

const listaAtividades = document.getElementById("lista-atividades");
const listaConteudos = document.getElementById("lista-conteudos");

const urlsArquivos = new Map();

// ==========================================
// ABERTURA DO BANCO DE DADOS
// ==========================================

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
            bancoDados = evento.target.result;
            resolve(bancoDados);
        };

        requisicao.onerror = () => {
            reject(requisicao.error);
        };
    });
}

// ==========================================
// SALVAR ARQUIVOS
// ==========================================

function salvarArquivo(arquivo, categoria) {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readwrite"
        );

        const armazenamento = transacao.objectStore(NOME_ARMAZENAMENTO);

        const documento = {
            id: crypto.randomUUID(),
            nome: arquivo.name,
            tipo: arquivo.type,
            categoria: categoria,
            arquivo: arquivo,
            dataAdicao: new Date().toISOString()
        };

        const requisicao = armazenamento.add(documento);

        requisicao.onsuccess = () => resolve(documento);
        requisicao.onerror = () => reject(requisicao.error);
    });
}

// ==========================================
// RECUPERAR ARQUIVOS
// ==========================================

function obterArquivos() {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readonly"
        );

        const armazenamento = transacao.objectStore(NOME_ARMAZENAMENTO);
        const requisicao = armazenamento.getAll();

        requisicao.onsuccess = () => resolve(requisicao.result);
        requisicao.onerror = () => reject(requisicao.error);
    });
}

// ==========================================
// EXCLUIR ARQUIVOS
// ==========================================

function excluirArquivo(id) {
    return new Promise((resolve, reject) => {
        const transacao = bancoDados.transaction(
            NOME_ARMAZENAMENTO,
            "readwrite"
        );

        const armazenamento = transacao.objectStore(NOME_ARMAZENAMENTO);
        const requisicao = armazenamento.delete(id);

        requisicao.onsuccess = () => resolve();
        requisicao.onerror = () => reject(requisicao.error);
    });
}

// ==========================================
// CRIAR CONTAINER DO DOCUMENTO
// ==========================================

function criarContainerArquivo(documento) {

    // Container principal
    const container = document.createElement("div");
    container.classList.add("arquivo-container");

    // Link para abrir o PDF
    const link = document.createElement("a");
    link.classList.add("arquivo-abrir");
    link.target = "_blank";
    link.rel = "noopener";
    link.title = `Abrir ${documento.nome}`;

    // Cria uma URL temporária para o documento
    const url = URL.createObjectURL(documento.arquivo);

    link.href = url;
    urlsArquivos.set(documento.id, url);

    // Ícone do documento
    const icone = document.createElement("span");
    icone.classList.add("arquivo-icone");
    icone.textContent = "📄";

    // Informações do documento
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

    // Botão de exclusão
    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.classList.add("arquivo-excluir");
    botaoExcluir.textContent = "×";
    botaoExcluir.title = "Excluir arquivo";
    botaoExcluir.setAttribute("aria-label", `Excluir ${documento.nome}`);

    // Evento de exclusão
    botaoExcluir.addEventListener("click", async () => {

        const confirmar = confirm(
            `Deseja realmente excluir o arquivo "${documento.nome}"?`
        );

        if (!confirmar) {
            return;
        }

        try {
            // Exclui o documento do IndexedDB
            await excluirArquivo(documento.id);

            // Libera a URL temporária
            const urlArquivo = urlsArquivos.get(documento.id);

            if (urlArquivo) {
                URL.revokeObjectURL(urlArquivo);
                urlsArquivos.delete(documento.id);
            }

            // Atualiza as listas
            await atualizarListas();

        } catch (erro) {
            console.error("Erro ao excluir arquivo:", erro);
            alert("Não foi possível excluir o arquivo.");
        }
    });

    container.appendChild(link);
    container.appendChild(botaoExcluir);

    return container;
}

// ==========================================
// ATUALIZAR LISTAS DE ARQUIVOS
// ==========================================

async function atualizarListas() {

    // Libera as URLs anteriores antes de recriar os containers
    urlsArquivos.forEach(url => URL.revokeObjectURL(url));
    urlsArquivos.clear();

    listaAtividades.innerHTML = "";
    listaConteudos.innerHTML = "";

    const arquivos = await obterArquivos();

    arquivos.forEach(documento => {

        const container = criarContainerArquivo(documento);

        if (documento.categoria === "atividade") {
            listaAtividades.appendChild(container);
        }

        if (documento.categoria === "conteudo") {
            listaConteudos.appendChild(container);
        }
    });
}

// ==========================================
// SELEÇÃO E ENVIO DOS ARQUIVOS
// ==========================================

function configurarBotaoAdicionar(idBotao, categoria) {

    const botao = document.getElementById(idBotao);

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
                await salvarArquivo(arquivo, categoria);

            } catch (erro) {
                console.error("Erro ao salvar arquivo:", erro);
                alert(`Não foi possível salvar ${arquivo.name}.`);
            }
        }

        await atualizarListas();

        // Permite selecionar novamente o mesmo arquivo
        seletor.value = "";
    });
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

async function inicializarBiblioteca() {

    try {
        await abrirBanco();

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

        alert("Não foi possível acessar o armazenamento de arquivos.");
    }
}

inicializarBiblioteca();

// ==========================================
// LIBERAR URLs AO SAIR DA PÁGINA
// ==========================================

window.addEventListener("pagehide", () => {

    urlsArquivos.forEach(url => {
        URL.revokeObjectURL(url);
    });

    urlsArquivos.clear();
});