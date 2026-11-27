import { supabaseClient } from "./supabase.js";

// Elementos do menu de perfil
const fotoPerfilInput = document.getElementById("foto-perfil-input");
const fotoPerfilPreview = document.getElementById("foto-perfil-preview");
const nomePerfilInput = document.getElementById("nome-perfil");
const botaoSalvarPerfil = document.getElementById("botao-salvar-perfil");
const bioPerfilInput = document.getElementById("bio-perfil");
const emailAtualInput = document.getElementById("email-atual");

// Elementos da saudação
const fotoSaudacao = document.getElementById("profile-pic");
const nomeUsuario = document.getElementById("user-name");
const bioUsuario = document.getElementById("user-bio");

const FOTO_PADRAO = "../../icons/user.png";
const BUCKET_FOTOS = "profile-photos";

let usuarioAtual;

// Atualiza as imagens de perfil
function atualizarFoto(url) {
    const foto = url || FOTO_PADRAO;

    if (fotoPerfilPreview) {
        fotoPerfilPreview.src = foto;
    }

    if (fotoSaudacao) {
        fotoSaudacao.src = foto;
    }
}

// Carrega os dados do perfil
async function carregarFotoPerfil() {
    try {
        const {
            data: { user },
            error: erroUsuario
        } = await supabaseClient.auth.getUser();

        if (erroUsuario || !user) {
            console.error("Não foi possível identificar o usuário:", erroUsuario);
            return;
        }

        usuarioAtual = user;

        if (emailAtualInput) {
            emailAtualInput.value = user.email || "";
        }

        const { data, error } = await supabaseClient
            .from("profiles")
            .select("nome_completo, foto_perfil, biografia")
            .eq("id", user.id)
            .single();

        if (error) {
            console.error("Erro ao carregar os dados do perfil:", error);
            return;
        }

        if (nomePerfilInput) {
            nomePerfilInput.value = data.nome_completo || "";
        }

        if (nomeUsuario) {
            nomeUsuario.textContent = data.nome_completo || "Usuário";
        }

        if (bioPerfilInput) {
            bioPerfilInput.value = data.biografia || "";
        }

        if (bioUsuario) {
            bioUsuario.textContent = data.biografia || "";
        }

        if (data.foto_perfil) {
            const { data: imagem } = supabaseClient.storage
                .from(BUCKET_FOTOS)
                .getPublicUrl(data.foto_perfil);

            atualizarFoto(imagem.publicUrl);
        } else {
            atualizarFoto(FOTO_PADRAO);
        }
    } catch (erro) {
        console.error("Erro ao carregar o perfil:", erro);
    }
}

// Altera a foto de perfil
async function alterarFotoPerfil(arquivo) {
    if (!usuarioAtual) {
        alert("Não foi possível identificar o usuário.");
        return;
    }

    if (!arquivo.type.startsWith("image/")) {
        alert("Selecione um arquivo de imagem válido.");
        return;
    }

    if (arquivo.size > 5 * 1024 * 1024) {
        alert("A imagem deve ter no máximo 5 MB.");
        return;
    }

    const caminhoFoto = `${usuarioAtual.id}/avatar`;

    try {
        const { error: erroUpload } = await supabaseClient.storage
            .from(BUCKET_FOTOS)
            .upload(caminhoFoto, arquivo, {
                cacheControl: "3600",
                upsert: true,
                contentType: arquivo.type
            });

        if (erroUpload) {
            console.error("Erro ao enviar a foto:", erroUpload);
            alert("Não foi possível enviar a foto de perfil.");
            return;
        }

        const { error: erroAtualizacao } = await supabaseClient
            .from("profiles")
            .update({ foto_perfil: caminhoFoto })
            .eq("id", usuarioAtual.id);

        if (erroAtualizacao) {
            console.error("Erro ao atualizar o perfil:", erroAtualizacao);
            alert("A foto foi enviada, mas não foi possível atualizar o perfil.");
            return;
        }

        const { data: imagem } = supabaseClient.storage
            .from(BUCKET_FOTOS)
            .getPublicUrl(caminhoFoto);

        const urlAtualizada = `${imagem.publicUrl}?t=${Date.now()}`;
        atualizarFoto(urlAtualizada);
    } catch (erro) {
        console.error("Erro inesperado ao alterar a foto:", erro);
        alert("Ocorreu um erro ao alterar a foto de perfil.");
    }
}

// Seleciona uma nova foto
if (fotoPerfilInput) {
    fotoPerfilInput.addEventListener("change", async () => {
        const arquivo = fotoPerfilInput.files[0];

        if (!arquivo) return;

        await alterarFotoPerfil(arquivo);
        fotoPerfilInput.value = "";
    });
}

// Salva o nome e a biografia
async function salvarNomePerfil() {
    if (!usuarioAtual) {
        alert("Não foi possível identificar o usuário.");
        return;
    }

    const novoNome = nomePerfilInput.value.trim();
    const novaBio = bioPerfilInput.value.trim();

    if (!novoNome) {
        alert("Informe um nome válido.");
        nomePerfilInput.focus();
        return;
    }

    botaoSalvarPerfil.disabled = true;
    botaoSalvarPerfil.textContent = "Salvando...";

    try {
        const { error } = await supabaseClient
            .from("profiles")
            .update({
                nome_completo: novoNome,
                biografia: novaBio || null
            })
            .eq("id", usuarioAtual.id);

        if (error) {
            console.error("Erro ao atualizar os dados do perfil:", error);
            alert("Não foi possível atualizar os dados do perfil.");
        } else {
            if (nomeUsuario) {
                nomeUsuario.textContent = novoNome;
            }

            if (bioUsuario) {
                bioUsuario.textContent = novaBio;
            }
        }
    } catch (erro) {
        console.error("Erro inesperado ao salvar o perfil:", erro);
        alert("Ocorreu um erro ao salvar os dados do perfil.");
    } finally {
        botaoSalvarPerfil.disabled = false;
        botaoSalvarPerfil.textContent = "Salvar alterações";
    }
}

// Evento do botão salvar
if (botaoSalvarPerfil) {
    botaoSalvarPerfil.addEventListener("click", salvarNomePerfil);
}

// Inicialização
carregarFotoPerfil();