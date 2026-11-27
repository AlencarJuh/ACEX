
// ==========================================
// CONTAINERS
// ==========================================

const container_menus = document.getElementById("container-menus");
const container_notificacoes = document.getElementById("container-notificacoes");
const container_configuracoes = document.getElementById("container-configuracoes");
const container_perfil = document.getElementById("container-perfil");

// ==========================================
// BOTÕES
// ==========================================

const botoes_fechar = document.querySelectorAll(".botao-fechar");

const botao_notificacoes = document.getElementById("botao-notificacoes");
const botao_configuracoes = document.getElementById("botao-configuracoes");
const botao_perfil = document.getElementById("botao-perfil");

const botaoAtalhoConfiguracoes = document.getElementById(
    "configuracoes-notificacoes-atalho"
);

// ==========================================
// FECHAR MENUS
// ==========================================

function fecharMenus() {
    if (!container_menus) return;

    container_menus.style.display = "none";

    if (container_notificacoes) {
        container_notificacoes.style.display = "none";
    }

    if (container_configuracoes) {
        container_configuracoes.style.display = "none";
    }

    if (container_perfil) {
        container_perfil.style.display = "none";
    }
}

// ==========================================
// ABRIR NOTIFICAÇÕES
// ==========================================

function abrirNotificacoes() {
    if (!container_menus || !container_notificacoes) return;

    fecharMenus();

    container_menus.style.display = "flex";
    container_notificacoes.style.display = "flex";
}

botao_notificacoes?.addEventListener("click", abrirNotificacoes);

// ==========================================
// ABRIR CONFIGURAÇÕES
// ==========================================

function abrirConfiguracoes() {
    if (!container_menus || !container_configuracoes) return;

    fecharMenus();

    container_menus.style.display = "flex";
    container_configuracoes.style.display = "flex";
}

botao_configuracoes?.addEventListener(
    "click",
    abrirConfiguracoes
);

// Atalho dentro das notificações
botaoAtalhoConfiguracoes?.addEventListener(
    "click",
    abrirConfiguracoes
);

// ==========================================
// ABRIR PERFIL
// ==========================================

function abrirPerfil() {
    if (!container_menus || !container_perfil) return;

    fecharMenus();

    container_menus.style.display = "flex";
    container_perfil.style.display = "flex";
}

botao_perfil?.addEventListener("click", abrirPerfil);

// ==========================================
// FECHAR AO CLICAR NO FUNDO
// ==========================================

container_menus?.addEventListener("click", (event) => {
    if (event.target === container_menus) {
        fecharMenus();
    }
});

// ==========================================
// BOTÕES DE FECHAR
// ==========================================

botoes_fechar.forEach((botao) => {
    botao.addEventListener("click", fecharMenus);
});