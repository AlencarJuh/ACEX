
import { supabaseClient } from './supabase.js';

const NOME_BANCO = "FSABerCampoArquivos";
const NOME_ARMAZENAMENTO = "documentos";

const botaoExcluir = document.getElementById("botao-excluir-conta");

// ==========================================
// ABRIR INDEXEDDB
// ==========================================

function abrirBanco() {
    return new Promise((resolve, reject) => {

        const requisicao = indexedDB.open(NOME_BANCO);

        requisicao.onsuccess = () => {
            resolve(requisicao.result);
        };

        requisicao.onerror = () => {
            reject(requisicao.error);
        };

        requisicao.onupgradeneeded = () => {
            requisicao.transaction.abort();
            reject(new Error("O banco de arquivos ainda não existe."));
        };
    });
}

// ==========================================
// EXCLUIR ARQUIVOS DO USUÁRIO
// ==========================================

async function excluirArquivosUsuario(usuarioId) {

    const banco = await abrirBanco();

    try {

        if (!banco.objectStoreNames.contains(NOME_ARMAZENAMENTO)) {
            return;
        }

        await new Promise((resolve, reject) => {

            const transacao = banco.transaction(
                NOME_ARMAZENAMENTO,
                "readwrite"
            );

            const armazenamento = transacao.objectStore(
                NOME_ARMAZENAMENTO
            );

            const requisicao = armazenamento.getAll();

            requisicao.onsuccess = () => {

                const arquivos = requisicao.result;

                arquivos.forEach(documento => {

                    if (documento.usuarioId === usuarioId) {
                        armazenamento.delete(documento.id);
                    }

                });

            };

            requisicao.onerror = () => reject(requisicao.error);

            transacao.oncomplete = () => resolve();
            transacao.onerror = () => reject(transacao.error);
            transacao.onabort = () => reject(transacao.error);

        });

    } finally {
        banco.close();
    }
}

// ==========================================
// EXCLUIR CONTA
// ==========================================

async function excluirConta() {

    const confirmacao = confirm(
        "Tem certeza de que deseja excluir sua conta?\n\n" +
        "Todos os seus dados cadastrados serão excluídos permanentemente. " +
        "Essa ação não poderá ser desfeita."
    );

    if (!confirmacao) return;

    botaoExcluir.disabled = true;
    botaoExcluir.textContent = "Excluindo conta...";

    try {

        // Verificar sessão
        const {
            data: { user },
            error: erroUsuario
        } = await supabaseClient.auth.getUser();

        if (erroUsuario) throw erroUsuario;

        if (!user) {
            throw new Error("Nenhum usuário autenticado foi encontrado.");
        }

        // Excluir arquivos locais do usuário
        await excluirArquivosUsuario(user.id);

        // Chamar Edge Function
        const { data, error } =
            await supabaseClient.functions.invoke("excluir-conta", {
                method: "POST"
            });

        if (error) throw error;

        if (!data?.success) {
            throw new Error(
                data?.error || "Não foi possível excluir sua conta."
            );
        }

        // Encerrar sessão local
        const { error: erroLogout } =
            await supabaseClient.auth.signOut({ scope: "local" });

        if (erroLogout) {
            console.error("Erro ao encerrar sessão:", erroLogout);
        }

        alert("Sua conta foi excluída com sucesso.");

        window.location.href = "../cadastro.html";

    } catch (erro) {

        console.error("ERRO COMPLETO:", erro);
        console.error("Nome:", erro?.name);
        console.error("Mensagem:", erro?.message);
        console.error("Stack:", erro?.stack);
        console.error("Objeto:", JSON.stringify(erro, Object.getOwnPropertyNames(erro)));

        if (erro?.context instanceof Response) {
            console.error("STATUS HTTP:", erro.context.status);
            console.error("RESPOSTA:", await erro.context.clone().text());
        }

        alert(
            "Erro ao excluir conta. Consulte o Console (F12) para obter os detalhes."
        );

        botaoExcluir.disabled = false;
        botaoExcluir.textContent = "Excluir conta";

    }
}

// ==========================================
// EVENTO DO BOTÃO
// ==========================================

if (botaoExcluir) {
    botaoExcluir.addEventListener("click", excluirConta);
}