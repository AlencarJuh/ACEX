
import { supabaseClient } from "./supabase.js";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const numeroAlunos = document.getElementById("num-alunos");

const mensagemVazia = document.querySelector(
    ".total-alunos .vazio"
);

// ==========================================
// CONTAR ALUNOS DO PROFESSOR
// ==========================================

async function carregarTotalAlunos() {
    try {
        // Recuperar usuário autenticado
        const {
            data: { user },
            error: erroUsuario
        } = await supabaseClient.auth.getUser();

        if (erroUsuario || !user) {
            throw new Error("Usuário não autenticado.");
        }

        // Consultar quantidade de relacionamentos ativos
        const { count, error } = await supabaseClient
            .from("relacionamentos_professor_aluno")
            .select("id", {
                count: "exact",
                head: true
            })
            .eq("professor_id", user.id)
            .eq("status", "ativo");

        if (error) {
            throw error;
        }

        // Exibir quantidade
        numeroAlunos.textContent = count ?? 0;

        // Controlar mensagem de lista vazia
        if (count > 0) {
            mensagemVazia.style.display = "none";
            numeroAlunos.style.display = "";
        } else {
            mensagemVazia.style.display = "";
            numeroAlunos.style.display = "none";
        }

    } catch (erro) {
        console.error("Erro ao carregar total de alunos:", erro);

        numeroAlunos.textContent = "—";
        numeroAlunos.style.display = "block";

        mensagemVazia.style.display = "none";
    }
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

carregarTotalAlunos();
