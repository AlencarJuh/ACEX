
import { supabaseClient } from "./supabase.js";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const campoPesquisa = document.getElementById("nav-pesquisar");
const resultados = document.querySelector(".resultados");

// ==========================================
// CONFIGURAÇÕES
// ==========================================

let temporizadorPesquisa = null;
let usuarioAtual = null;
let tipoUsuarioAtual = null;
let perfisAdicionados = new Set();

// ==========================================
// CARREGAR USUÁRIO E RELACIONAMENTOS
// ==========================================

async function carregarUsuario() {
    const { data: { user }, error: erroUsuario } =
        await supabaseClient.auth.getUser();

    if (erroUsuario || !user) {
        throw new Error("Usuário não autenticado.");
    }

    usuarioAtual = user;

    const { data: perfil, error } = await supabaseClient
        .from("profiles")
        .select("tipo_usuario")
        .eq("id", user.id)
        .single();

    if (error) {
        throw error;
    }

    tipoUsuarioAtual = perfil.tipo_usuario;

    await carregarRelacionamentos();
}

async function carregarRelacionamentos() {
    perfisAdicionados.clear();

    const coluna = tipoUsuarioAtual === "aluno"
        ? "aluno_id"
        : "professor_id";

    const { data, error } = await supabaseClient
        .from("relacionamentos_professor_aluno")
        .select("professor_id, aluno_id, status")
        .eq(coluna, usuarioAtual.id)
        .eq("status", "ativo");

    if (error) {
        throw error;
    }

    data.forEach(relacionamento => {
        const idPerfil = tipoUsuarioAtual === "aluno"
            ? relacionamento.professor_id
            : relacionamento.aluno_id;

        perfisAdicionados.add(idPerfil);
    });
}

// ==========================================
// CARREGAR PERFIS
// ==========================================

async function carregarPerfis(termo = "") {
    resultados.innerHTML = "<p>Carregando perfis...</p>";

    try {
        const { data, error } = await supabaseClient
            .rpc("pesquisar_perfis", {
                termo_pesquisa: termo
            });

        if (error) {
            throw error;
        }

        resultados.innerHTML = "";

        if (!data || data.length === 0) {
            resultados.innerHTML = `
                <p class="pesquisa-vazia">
                    Nenhum perfil encontrado.
                </p>
            `;

            return;
        }

        data.forEach(perfil => {
            criarCardPerfil(perfil);
        });

    } catch (error) {
        console.error("Erro ao pesquisar perfis:", error);

        resultados.innerHTML = `
            <p class="pesquisa-erro">
                Não foi possível carregar os perfis.
            </p>
        `;
    }
}

// ==========================================
// CRIAR CARD DE PERFIL
// ==========================================

function criarCardPerfil(perfil) {
    const card = document.createElement("article");
    card.classList.add("card-perfil-pesquisa");

    // Foto
    const foto = document.createElement("img");
    foto.classList.add("foto-perfil-pesquisa");
    foto.alt = "Foto de perfil";
    foto.src = obterUrlFoto(perfil.foto_perfil);

    foto.onerror = () => {
        foto.src = "../../icons/user.png";
    };

    // Informações
    const informacoes = document.createElement("div");
    informacoes.classList.add("informacoes-perfil-pesquisa");

    const nome = document.createElement("h4");
    nome.textContent = perfil.nome_completo || "Usuário sem nome";

    const cargo = document.createElement("span");
    cargo.classList.add("cargo-perfil-pesquisa");

    cargo.textContent =
        perfil.tipo_usuario === "professor"
            ? "Professor"
            : "Aluno";

    const biografia = document.createElement("p");
    biografia.classList.add("bio-perfil-pesquisa");

    biografia.textContent =
        perfil.biografia || "Nenhuma biografia disponível.";

    const localizacao = document.createElement("p");
    localizacao.classList.add("localizacao-perfil-pesquisa");

    const cidade = perfil.cidade || "Cidade não informada";
    const estado = perfil.estado || "Estado não informado";

    localizacao.textContent = `${cidade} - ${estado}`;

    informacoes.append(
        nome,
        cargo,
        biografia,
        localizacao
    );

    card.append(foto, informacoes);

    // ======================================
    // BOTÃO DE ADICIONAR
    // ======================================

    const tipoPermitido =
        (tipoUsuarioAtual === "aluno" &&
            perfil.tipo_usuario === "professor") ||
        (tipoUsuarioAtual === "professor" &&
            perfil.tipo_usuario === "aluno");

    if (tipoPermitido) {
        const botaoAdicionar = document.createElement("button");

        botaoAdicionar.type = "button";
        botaoAdicionar.classList.add("botao-adicionar-perfil");

        if (perfisAdicionados.has(perfil.perfil_id)) {
            botaoAdicionar.textContent = "✓";
            botaoAdicionar.classList.add("perfil-adicionado");
            botaoAdicionar.disabled = true;
            botaoAdicionar.title = "Perfil já adicionado";
        } else {
            botaoAdicionar.textContent = "+";
            botaoAdicionar.title = "Adicionar perfil";

            botaoAdicionar.addEventListener("click", () => {
                adicionarPerfil(perfil.perfil_id, botaoAdicionar);
            });
        }

        card.appendChild(botaoAdicionar);
    }

    resultados.appendChild(card);
}

// ==========================================
// ADICIONAR PERFIL
// ==========================================

async function adicionarPerfil(perfilId, botao) {
    botao.disabled = true;
    botao.textContent = "...";

    try {
        const { error } = await supabaseClient
            .rpc("adicionar_relacionamento", {
                perfil_destino: perfilId
            });

        if (error) {
            throw error;
        }

        perfisAdicionados.add(perfilId);

        botao.textContent = "✓";
        botao.classList.add("perfil-adicionado");
        botao.title = "Perfil já adicionado";

    } catch (error) {
        console.error("Erro ao adicionar perfil:", error);

        alert("Não foi possível adicionar este perfil.");

        botao.disabled = false;
        botao.textContent = "+";
    }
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
// PESQUISA
// ==========================================

if (campoPesquisa && resultados) {
    campoPesquisa.addEventListener("input", () => {
        clearTimeout(temporizadorPesquisa);

        const termo = campoPesquisa.value.trim();

        temporizadorPesquisa = setTimeout(() => {
            carregarPerfis(termo);
        }, 300);
    });
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    if (!campoPesquisa || !resultados) {
        return;
    }

    try {
        await carregarUsuario();
        await carregarPerfis();
    } catch (error) {
        console.error("Erro ao inicializar pesquisa:", error);

        resultados.innerHTML = `
            <p class="pesquisa-erro">
                Não foi possível identificar o usuário conectado.
            </p>
        `;
    }
});
