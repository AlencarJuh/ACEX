// ==========================================
// CONFIGURAÇÕES DE NOTIFICAÇÕES
// ==========================================

const notificacoesAplicativo = document.getElementById("notificacoes-aplicativo");
const notificacoesPush = document.getElementById("notificacoes-push");
const notificacoesEmail = document.getElementById("notificacoes-email");

const CHAVE_NOTIFICACOES = "notificacoesAplicativo";
const CHAVE_PUSH = "notificacoesPush";
const CHAVE_EMAIL = "notificacoesEmail";

// ==========================================
// CARREGAR PREFERÊNCIAS
// ==========================================

function carregarConfiguracoes() {
    notificacoesAplicativo.checked =
        localStorage.getItem(CHAVE_NOTIFICACOES) !== "false";

    notificacoesPush.checked =
        localStorage.getItem(CHAVE_PUSH) !== "false";

    notificacoesEmail.checked =
        localStorage.getItem(CHAVE_EMAIL) !== "false";
}

// ==========================================
// SALVAR PREFERÊNCIAS
// ==========================================

notificacoesAplicativo.addEventListener("change", () => {
    localStorage.setItem(
        CHAVE_NOTIFICACOES,
        notificacoesAplicativo.checked
    );
});

notificacoesPush.addEventListener("change", () => {
    localStorage.setItem(
        CHAVE_PUSH,
        notificacoesPush.checked
    );
});

notificacoesEmail.addEventListener("change", () => {
    localStorage.setItem(
        CHAVE_EMAIL,
        notificacoesEmail.checked
    );
});

// ==========================================
// INICIALIZAÇÃO
// ==========================================

carregarConfiguracoes();