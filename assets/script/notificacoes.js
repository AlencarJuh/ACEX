
import { supabaseClient } from "./supabase.js";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const listaNotificacoes = document.querySelector(
    "#container-notificacoes .container-notificacoes"
);

const mensagemVazia = document.querySelector(
    "#container-notificacoes .campo-notificacoes .vazio"
);

const botaoSelecionar = document.getElementById("selecionar");
const botaoMarcarLida = document.getElementById("marcar-lida");
const botaoExcluir = document.getElementById("excluir-notificacoes");

let notificacoes = [];
let usuarioAtual = null;
let selecionadoTudo = false;

// ==========================================
// IDENTIFICAR USUÁRIO
// ==========================================

async function obterUsuario() {
    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();

    if (error || !user) {
        throw new Error("Usuário não autenticado.");
    }

    usuarioAtual = user;

    return user;
}

// ==========================================
// CRIAR NOTIFICAÇÃO
// ==========================================

export async function criarNotificacao(titulo, mensagem, tipoEvento) {

    // Verifica se as notificações do aplicativo estão ativadas
    if (localStorage.getItem("notificacoesAplicativo") === "false") {
        return;
    }

    const user = usuarioAtual || await obterUsuario();

    const { error } = await supabaseClient
        .from("notificacoes")
        .insert({
            usuario_id: user.id,
            titulo,
            mensagem,
            tipo_evento: tipoEvento
        });

    if (error) throw error;

    if (listaNotificacoes && mensagemVazia) {
        await carregarNotificacoes();
    }
}

// ==========================================
// CARREGAR NOTIFICAÇÕES
// ==========================================

async function carregarNotificacoes() {
    if (!listaNotificacoes || !mensagemVazia) {
        return;
    }

    try {
        const user = usuarioAtual || await obterUsuario();

        const { data, error } = await supabaseClient
            .from("notificacoes")
            .select("*")
            .eq("usuario_id", user.id)
            .order("data_criacao", { ascending: false });

        if (error) {
            throw error;
        }

        notificacoes = data || [];

        renderizarNotificacoes();

    } catch (erro) {
        console.error("Erro ao carregar notificações:", erro);
    }
}

// ==========================================
// RENDERIZAR NOTIFICAÇÕES
// ==========================================

function renderizarNotificacoes() {
    if (!listaNotificacoes || !mensagemVazia) {
        return;
    }

    listaNotificacoes.innerHTML = "";

    notificacoes.forEach(notificacao => {
        const label = document.createElement("label");

        label.classList.add(
            notificacao.lida
                ? "notificacao-lida"
                : "notificacao-nao-lida"
        );

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = notificacao.id;
        checkbox.classList.add("checkbox-notificacao");

        const texto = document.createElement("span");

        texto.textContent =
            `${notificacao.titulo}: ${notificacao.mensagem}`;

        label.appendChild(checkbox);
        label.appendChild(texto);

        listaNotificacoes.appendChild(label);
    });

    mensagemVazia.style.display =
        notificacoes.length === 0 ? "flex" : "none";

    listaNotificacoes.style.display =
        notificacoes.length === 0 ? "none" : "flex";

    selecionadoTudo = false;

    if (botaoSelecionar) {
        botaoSelecionar.textContent = "Selecionar tudo";
    }
}

// ==========================================
// SELECIONAR TUDO
// ==========================================

botaoSelecionar?.addEventListener("click", () => {
    if (!listaNotificacoes) {
        return;
    }

    const caixas = listaNotificacoes.querySelectorAll(
        ".checkbox-notificacao"
    );

    selecionadoTudo = !selecionadoTudo;

    caixas.forEach(checkbox => {
        checkbox.checked = selecionadoTudo;
    });

    botaoSelecionar.textContent = selecionadoTudo
        ? "Desmarcar tudo"
        : "Selecionar tudo";
});

// ==========================================
// OBTER IDS SELECIONADOS
// ==========================================

function obterIdsSelecionados() {
    if (!listaNotificacoes) {
        return [];
    }

    return Array.from(
        listaNotificacoes.querySelectorAll(
            ".checkbox-notificacao:checked"
        )
    ).map(checkbox => checkbox.value);
}

// ==========================================
// MARCAR COMO LIDA
// ==========================================

botaoMarcarLida?.addEventListener("click", async () => {
    const ids = obterIdsSelecionados();

    if (ids.length === 0) {
        alert("Selecione pelo menos uma notificação.");
        return;
    }

    try {
        const user = usuarioAtual || await obterUsuario();

        const { error } = await supabaseClient
            .from("notificacoes")
            .update({ lida: true })
            .eq("usuario_id", user.id)
            .in("id", ids);

        if (error) {
            throw error;
        }

        await carregarNotificacoes();

    } catch (erro) {
        console.error("Erro ao marcar notificações:", erro);

        alert("Não foi possível marcar as notificações como lidas.");
    }
});

// ==========================================
// EXCLUIR NOTIFICAÇÕES
// ==========================================

botaoExcluir?.addEventListener("click", async () => {
    const ids = obterIdsSelecionados();

    if (ids.length === 0) {
        alert("Selecione pelo menos uma notificação.");
        return;
    }

    const confirmar = confirm(
        `Deseja excluir ${ids.length} notificação(ões) selecionada(s)?`
    );

    if (!confirmar) {
        return;
    }

    try {
        const user = usuarioAtual || await obterUsuario();

        const { error } = await supabaseClient
            .from("notificacoes")
            .delete()
            .eq("usuario_id", user.id)
            .in("id", ids);

        if (error) {
            throw error;
        }

        await carregarNotificacoes();

    } catch (erro) {
        console.error("Erro ao excluir notificações:", erro);

        alert("Não foi possível excluir as notificações.");
    }
});

// ==========================================
// INICIALIZAÇÃO
// ==========================================

async function inicializarNotificacoes() {
    if (!listaNotificacoes || !mensagemVazia) {
        return;
    }

    try {
        await obterUsuario();
        await carregarNotificacoes();

    } catch (erro) {
        console.error("Erro ao inicializar notificações:", erro);
    }
}

inicializarNotificacoes();
