
import { supabaseClient } from "./supabase.js";
import { criarNotificacao } from "./notificacoes.js";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const emailInput = document.getElementById("email-atual");
const botaoAlterarEmail = document.getElementById("botao-alterar-email");

const novaSenhaInput = document.getElementById("nova-senha");
const confirmarSenhaInput = document.getElementById("confirmar-nova-senha");
const botaoAlterarSenha = document.getElementById("botao-alterar-senha");

// ==========================================
// CARREGAR E-MAIL ATUAL
// ==========================================

async function carregarEmail() {
    if (!emailInput) {
        console.error("Campo de e-mail não encontrado.");
        return;
    }

    try {
        const {
            data: { user },
            error
        } = await supabaseClient.auth.getUser();

        if (error || !user) {
            console.error("Erro ao identificar usuário:", error);
            alert("Não foi possível carregar o e-mail da conta.");
            return;
        }

        emailInput.value = user.email || "";

    } catch (erro) {
        console.error("Erro ao carregar e-mail:", erro);
        alert("Ocorreu um erro ao carregar o e-mail da conta.");
    }
}

// ==========================================
// ALTERAR E-MAIL
// ==========================================

async function alterarEmail(event) {
    event?.preventDefault();

    if (!emailInput || !botaoAlterarEmail) {
        console.error("Elementos de alteração de e-mail não encontrados.");
        return;
    }

    const novoEmail = emailInput.value.trim();

    if (!novoEmail) {
        alert("Informe um e-mail válido.");
        emailInput.focus();
        return;
    }

    // Permite endereços não convencionais, como abc@aa.
    // A validação definitiva também depende das regras do Supabase Auth.
    const emailValido = /^[^\s@]+@[^\s@]+$/.test(novoEmail);

    if (!emailValido) {
        alert("Informe um endereço de e-mail válido.");
        emailInput.focus();
        return;
    }

    botaoAlterarEmail.disabled = true;
    botaoAlterarEmail.textContent = "Atualizando...";

    try {
        // Identifica o usuário autenticado
        const {
            data: { user },
            error: erroUsuario
        } = await supabaseClient.auth.getUser();

        if (erroUsuario || !user) {
            console.error("Erro ao identificar usuário:", erroUsuario);
            alert("Não foi possível identificar a conta autenticada.");
            return;
        }

        // Verifica se o e-mail informado é diferente do atual
        if (novoEmail.toLowerCase() === user.email?.toLowerCase()) {
            alert("O novo e-mail deve ser diferente do e-mail atual.");
            return;
        }

        // Solicita a alteração ao Supabase
        const { data, error } = await supabaseClient.auth.updateUser({
            email: novoEmail
        });

        if (error) {
            console.error("Erro detalhado ao alterar e-mail:", error);

            alert(
                "Não foi possível alterar o e-mail.\n\n" +
                "Motivo: " + error.message
            );

            return;
        }

        // Atualiza o campo caso o Supabase retorne o novo endereço
        if (data.user?.email) {
            emailInput.value = data.user.email;
        }

        // Registra a notificação sem interferir na alteração
        try {
            await criarNotificacao(
                "E-mail atualizado",
                "Seu e-mail foi atualizado com sucesso",
                "alteracao_email"
            );
        } catch (erro) {
            console.error(
                "Erro ao registrar notificação de alteração de e-mail:",
                erro
            );
        }

        alert(
            "Solicitação de alteração de e-mail realizada com sucesso!\n\n" +
            "Caso seja solicitada confirmação, verifique sua caixa de entrada."
        );

    } catch (erro) {
        console.error("Erro inesperado ao alterar e-mail:", erro);

        alert(
            "Ocorreu um erro inesperado ao alterar o e-mail.\n\n" +
            "Motivo: " + erro.message
        );

    } finally {
        botaoAlterarEmail.disabled = false;
        botaoAlterarEmail.textContent = "Alterar e-mail";
    }
}

// ==========================================
// ALTERAR SENHA
// ==========================================

async function alterarSenha(event) {
    event?.preventDefault();

    if (!novaSenhaInput || !confirmarSenhaInput || !botaoAlterarSenha) {
        console.error("Elementos de alteração de senha não encontrados.");
        return;
    }

    const novaSenha = novaSenhaInput.value;
    const confirmarSenha = confirmarSenhaInput.value;

    if (!novaSenha || !confirmarSenha) {
        alert("Preencha os dois campos de senha.");
        return;
    }

    // Mínimo de 8 caracteres, letras, números e caracteres especiais
    const senhaValida =
        /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(novaSenha);

    if (!senhaValida) {
        alert(
            "A senha deve ter pelo menos 8 caracteres, " +
            "incluindo letras, números e caracteres especiais."
        );

        novaSenhaInput.focus();
        return;
    }

    if (novaSenha !== confirmarSenha) {
        alert("As senhas informadas não coincidem.");
        confirmarSenhaInput.focus();
        return;
    }

    botaoAlterarSenha.disabled = true;
    botaoAlterarSenha.textContent = "Atualizando...";

    try {
        // Verifica se existe uma sessão autenticada
        const {
            data: { user },
            error: erroUsuario
        } = await supabaseClient.auth.getUser();

        if (erroUsuario || !user) {
            console.error("Erro ao identificar usuário:", erroUsuario);
            alert("Não foi possível identificar a conta autenticada.");
            return;
        }

        // Solicita a alteração da senha ao Supabase
        const { error } = await supabaseClient.auth.updateUser({
            password: novaSenha
        });

        if (error) {
            console.error("Erro ao alterar senha:", error);

            alert(
                "Não foi possível alterar a senha.\n\n" +
                "Motivo: " + error.message
            );

            return;
        }

        // Limpa os campos após a alteração
        novaSenhaInput.value = "";
        confirmarSenhaInput.value = "";

        // Registra a notificação sem interferir na alteração
        try {
            await criarNotificacao(
                "Senha atualizada",
                "Sua senha de acesso foi alterada com sucesso.",
                "alteracao_senha"
            );
        } catch (erro) {
            console.error(
                "Erro ao registrar notificação de alteração de senha:",
                erro
            );
        }

        alert("Senha alterada com sucesso!");

    } catch (erro) {
        console.error("Erro inesperado ao alterar senha:", erro);

        alert(
            "Ocorreu um erro ao tentar alterar a senha.\n\n" +
            "Motivo: " + erro.message
        );

    } finally {
        botaoAlterarSenha.disabled = false;
        botaoAlterarSenha.textContent = "Alterar senha";
    }
}

// ==========================================
// EVENTOS
// ==========================================

botaoAlterarEmail?.addEventListener("click", alterarEmail);
botaoAlterarSenha?.addEventListener("click", alterarSenha);

// ==========================================
// INICIALIZAÇÃO
// ==========================================

carregarEmail();
