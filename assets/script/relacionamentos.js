
import { supabaseClient } from "./supabase.js";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const campoPrincipal = document.querySelector(
    ".grade-alunos .campo-principal"
);

const botaoAdicionar = document.getElementById("adicionar");
const botaoSelecionar = document.getElementById("selecionar");
const botaoExcluir = document.getElementById("excluir");

// ==========================================
// CONFIGURAÇÕES
// ==========================================

let usuarioAtual = null;
let tipoUsuarioAtual = null;
let relacionamentos = [];
let perfisSelecionados = new Set();

// ==========================================
// CARREGAR USUÁRIO
// ==========================================

async function carregarUsuario() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        throw new Error("Usuário não autenticado.");
    }

    usuarioAtual = user;

    const { data: perfil, error: erroPerfil } =
        await supabaseClient
            .from("profiles")
            .select("tipo_usuario")
            .eq("id", user.id)
            .single();

    if (erroPerfil) {
        throw erroPerfil;
    }

    tipoUsuarioAtual = perfil.tipo_usuario;

    if (
        tipoUsuarioAtual !== "aluno" &&
        tipoUsuarioAtual !== "professor"
    ) {
        throw new Error("Tipo de usuário inválido.");
    }
}

// ==========================================
// CARREGAR RELACIONAMENTOS
// ==========================================

async function carregarRelacionamentos() {
    campoPrincipal.innerHTML = "<p>Carregando perfis...</p>";

    try {
        const coluna = tipoUsuarioAtual === "aluno"
            ? "aluno_id"
            : "professor_id";

        const colunaDestino = tipoUsuarioAtual === "aluno"
            ? "professor_id"
            : "aluno_id";

        const { data, error } = await supabaseClient
            .from("relacionamentos_professor_aluno")
            .select(`id, ${colunaDestino}, data_vinculo`)
            .eq(coluna, usuarioAtual.id)
            .eq("status", "ativo")
            .order("data_vinculo", { ascending: false });

        if (error) {
            throw error;
        }

        relacionamentos = data || [];

        await carregarPerfisRelacionados(colunaDestino);

    } catch (error) {
        console.error("Erro ao carregar relacionamentos:", error);

        campoPrincipal.innerHTML = `
            <p class="pesquisa-erro">
                Não foi possível carregar os perfis.
            </p>
        `;
    }
}

// ==========================================
// CARREGAR PERFIS RELACIONADOS
// ==========================================

async function carregarPerfisRelacionados(colunaDestino) {
    campoPrincipal.innerHTML = "";
    perfisSelecionados.clear();

    if (relacionamentos.length === 0) {
        campoPrincipal.innerHTML = `
            <p class="lista-vazia">
                Nenhum perfil adicionado ainda
            </p>
        `;

        return;
    }

    const idsPerfis = relacionamentos.map(
        relacionamento => relacionamento[colunaDestino]
    );

    const { data: perfis, error } = await supabaseClient
        .from("profiles")
        .select("id, nome_completo, tipo_usuario, foto_perfil, biografia")
        .in("id", idsPerfis);

    if (error) {
        throw error;
    }

    const perfisPorId = new Map(
        perfis.map(perfil => [perfil.id, perfil])
    );

    relacionamentos.forEach(relacionamento => {
        const perfil = perfisPorId.get(
            relacionamento[colunaDestino]
        );

        if (perfil) {
            criarCardPerfil(perfil, relacionamento.id);
        }
    });
}

// ==========================================
// CRIAR CARD
// ==========================================

function criarCardPerfil(perfil, relacionamentoId) {
    const card = document.createElement("article");
    card.classList.add("card-relacionamento");

    card.dataset.relacionamentoId = relacionamentoId;

    const selecao = document.createElement("input");
    selecao.type = "checkbox";
    selecao.classList.add("selecao-relacionamento");
    selecao.setAttribute("aria-label", "Selecionar perfil");

    selecao.addEventListener("change", () => {
        if (selecao.checked) {
            perfisSelecionados.add(relacionamentoId);
        } else {
            perfisSelecionados.delete(relacionamentoId);
        }
    });

    const foto = document.createElement("img");
    foto.classList.add("foto-relacionamento");
    foto.alt = "Foto de perfil";
    foto.src = obterUrlFoto(perfil.foto_perfil);

    foto.onerror = () => {
        foto.src = "../../icons/user.png";
    };

    const informacoes = document.createElement("div");
    informacoes.classList.add("informacoes-relacionamento");

    const nome = document.createElement("h4");
    nome.textContent = perfil.nome_completo || "Usuário sem nome";

    const tipo = document.createElement("span");
    tipo.textContent = perfil.tipo_usuario === "professor"
        ? "Professor"
        : "Aluno";

    const biografia = document.createElement("p");
    biografia.textContent =
        perfil.biografia || "Nenhuma biografia disponível.";

    informacoes.append(nome, tipo, biografia);

    card.append(
        selecao,
        foto,
        informacoes
    );

    campoPrincipal.appendChild(card);
}

// ==========================================
// OBTER URL DA FOTO
// ==========================================

function obterUrlFoto(foto) {
    if (!foto) {
        return "../../icons/user.png";
    }

    if (
        foto.startsWith("http://") ||
        foto.startsWith("https://") ||
        foto.startsWith("data:") ||
        foto.startsWith("blob:")
    ) {
        return foto;
    }

    const { data } = supabaseClient
        .storage
        .from("profile-photos")
        .getPublicUrl(foto);

    return data.publicUrl;
}

// ==========================================
// SELECIONAR TUDO
// ==========================================

if (botaoSelecionar) {
    botaoSelecionar.addEventListener("click", () => {
        const selecoes = campoPrincipal.querySelectorAll(
            ".selecao-relacionamento"
        );

        const todosSelecionados =
            selecoes.length > 0 &&
            [...selecoes].every(selecao => selecao.checked);

        selecoes.forEach(selecao => {
            selecao.checked = !todosSelecionados;

            selecao.dispatchEvent(
                new Event("change")
            );
        });

        botaoSelecionar.textContent = todosSelecionados
            ? "Selecionar tudo"
            : "Desmarcar tudo";
    });
}

// ==========================================
// EXCLUIR RELACIONAMENTOS SELECIONADOS
// ==========================================

if (botaoExcluir) {
    botaoExcluir.addEventListener("click", async () => {
        const ids = [...perfisSelecionados];

        if (ids.length === 0) {
            alert("Selecione pelo menos um perfil.");
            return;
        }

        const confirmar = confirm(
            `Deseja remover ${ids.length} relacionamento(s)?`
        );

        if (!confirmar) {
            return;
        }

        botaoExcluir.disabled = true;

        try {
            const { error } = await supabaseClient
                .from("relacionamentos_professor_aluno")
                .delete()
                .in("id", ids);

            if (error) {
                throw error;
            }

            await carregarRelacionamentos();

            if (botaoSelecionar) {
                botaoSelecionar.textContent = "Selecionar tudo";
            }

        } catch (error) {
            console.error("Erro ao excluir relacionamentos:", error);

            alert("Não foi possível excluir os relacionamentos.");

        } finally {
            botaoExcluir.disabled = false;
        }
    });
}

// ==========================================
// ADICIONAR PERFIS
// ==========================================

if (botaoAdicionar) {
    botaoAdicionar.addEventListener("click", () => {
        window.location.href = "pesquisar.html";
    });
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    if (!campoPrincipal) {
        return;
    }

    try {
        await carregarUsuario();
        await carregarRelacionamentos();

    } catch (error) {
        console.error("Erro ao inicializar relacionamentos:", error);

        campoPrincipal.innerHTML = `
            <p class="pesquisa-erro">
                Não foi possível carregar os relacionamentos.
            </p>
        `;
    }
});
