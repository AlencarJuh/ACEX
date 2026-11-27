
import { supabaseClient } from './supabase.js';

document.addEventListener("DOMContentLoaded", () => {

    // ==================================================
    // FORMULÁRIO E ETAPAS
    // ==================================================

    const form = document.querySelector("#form-cadastro");

    if (!form) {
        console.error("Formulário de cadastro não encontrado.");
        return;
    }

    const etapas = form.querySelectorAll("fieldset");
    const botaoCadastrar = form.querySelector(".botao-cadastrar");
    let etapaAtual = 0;

    form.noValidate = true;

    function mostrarEtapa(indice) {
        etapas.forEach((etapa, index) => {
            etapa.style.display = index === indice ? "" : "none";
        });

        etapaAtual = indice;
        form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    mostrarEtapa(0);

    // ==================================================
    // VALIDAÇÃO DOS CAMPOS
    // ==================================================

    function validarEtapa(indice) {
        const etapa = etapas[indice];
        const campos = etapa.querySelectorAll(
            "input:not(:disabled), select:not(:disabled), textarea:not(:disabled)"
        );

        for (const campo of campos) {
            if (!campo.checkValidity()) {
                mostrarEtapa(indice);
                campo.reportValidity();
                return false;
            }
        }

        return true;
    }

    // ==================================================
    // CONFIRMAR TIPO DE USUÁRIO
    // ==================================================

    const botaoConfirmar = document.querySelector("#confirmar-tipo-usuario");

    botaoConfirmar.addEventListener("click", () => {
        const tipoUsuario = form.querySelector('input[name="tipo-usuario"]:checked');

        if (!tipoUsuario) {
            alert("Selecione um tipo de usuário.");
            return;
        }

        mostrarEtapa(1);
    });

    // ==================================================
    // BOTÕES AVANÇAR
    // ==================================================

    const botoesAvancar = form.querySelectorAll(".botao-avancar");

    botoesAvancar.forEach(botao => {
        botao.addEventListener("click", () => {
            if (!validarEtapa(etapaAtual)) return;

            if (etapaAtual < etapas.length - 1) {
                mostrarEtapa(etapaAtual + 1);
            }
        });
    });

    // ==================================================
    // BOTÕES VOLTAR
    // ==================================================

    const botoesVoltar = form.querySelectorAll(".botao-voltar");

    botoesVoltar.forEach(botao => {
        botao.addEventListener("click", () => {
            if (etapaAtual > 0) {
                mostrarEtapa(etapaAtual - 1);
            }
        });
    });

    // ==================================================
    // ENDEREÇO: BLOCO, APARTAMENTO E N/A
    // ==================================================

    const campoBloco = document.querySelector("#input-bloco");
    const campoApartamento = document.querySelector("#input-apartamento");
    const campoNaoAplica = document.querySelector("#input-na");

    function atualizarEndereco() {
        const naoAplica = campoNaoAplica.checked;

        campoBloco.required = !naoAplica;
        campoApartamento.required = !naoAplica;
        campoBloco.disabled = naoAplica;
        campoApartamento.disabled = naoAplica;

        if (naoAplica) {
            campoBloco.value = "";
            campoApartamento.value = "";
        }
    }

    campoNaoAplica.addEventListener("change", atualizarEndereco);
    atualizarEndereco();

    // ==================================================
    // FORMAÇÃO ACADÊMICA: ADICIONAR CURSOS
    // ==================================================

    const listaCursos = document.querySelector("#lista-cursos");
    const botaoAdicionarCurso = document.querySelector("#adicionar-curso");

    function criarGrupoCurso() {
        const grupo = document.createElement("div");
        grupo.classList.add("grupo-curso");

        // Nível de formação
        const labelNivel = document.createElement("label");
        labelNivel.textContent = "Nível de formação";

        const selectNivel = document.createElement("select");
        selectNivel.name = "nivel-formacao[]";
        selectNivel.required = true;

        const opcaoInicial = document.createElement("option");
        opcaoInicial.value = "";
        opcaoInicial.textContent = "Selecione";
        opcaoInicial.disabled = true;
        opcaoInicial.selected = true;
        selectNivel.appendChild(opcaoInicial);

        const niveis = [
            ["fundamental-incompleto", "Ensino Fundamental Incompleto"],
            ["fundamental-completo", "Ensino Fundamental Completo"],
            ["medio-incompleto", "Ensino Médio Incompleto"],
            ["medio-completo", "Ensino Médio Completo"],
            ["superior-incompleto", "Ensino Superior Incompleto"],
            ["superior-completo", "Ensino Superior Completo"]
        ];

        niveis.forEach(([valor, texto]) => {
            const opcao = document.createElement("option");
            opcao.value = valor;
            opcao.textContent = texto;
            selectNivel.appendChild(opcao);
        });

        labelNivel.appendChild(selectNivel);

        // Universidade
        const labelUniversidade = document.createElement("label");
        labelUniversidade.textContent = "Universidade";

        const inputUniversidade = document.createElement("input");
        inputUniversidade.type = "text";
        inputUniversidade.name = "universidade[]";
        inputUniversidade.required = true;
        labelUniversidade.appendChild(inputUniversidade);

        // Curso
        const labelCurso = document.createElement("label");
        labelCurso.textContent = "Curso";

        const inputCurso = document.createElement("input");
        inputCurso.type = "text";
        inputCurso.name = "curso[]";
        inputCurso.required = true;
        labelCurso.appendChild(inputCurso);

        // Remover formação
        const botaoRemover = document.createElement("button");
        botaoRemover.type = "button";
        botaoRemover.classList.add("botao-remover-curso");
        botaoRemover.textContent = "Remover curso";
        botaoRemover.addEventListener("click", () => grupo.remove());

        grupo.append(labelNivel, labelUniversidade, labelCurso, botaoRemover);
        return grupo;
    }

    botaoAdicionarCurso.addEventListener("click", () => {
        const novoGrupo = criarGrupoCurso();
        listaCursos.appendChild(novoGrupo);
        novoGrupo.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    // ==================================================
    // SENHA: INDICADORES AUTOMÁTICOS
    // ==================================================

    const campoSenha = document.querySelector("#senha");
    const criterioCaracteres = document.querySelector("#criterio-senha-caracteres");
    const criterioLetras = document.querySelector("#criterio-senha-letras");
    const criterioNumeros = document.querySelector("#criterio-senha-numeros");
    const criterioEspeciais = document.querySelector("#criterio-senha-caracteres-especiais");

    function atualizarCriteriosSenha() {
        const senha = campoSenha.value;

        criterioCaracteres.checked = senha.length >= 8;
        criterioLetras.checked = /[A-Za-zÀ-ÿ]/.test(senha);
        criterioNumeros.checked = /\d/.test(senha);
        criterioEspeciais.checked = /[^A-Za-zÀ-ÿ0-9\s]/.test(senha);

        const senhaValida =
            criterioCaracteres.checked &&
            criterioLetras.checked &&
            criterioNumeros.checked &&
            criterioEspeciais.checked;

        if (senha.length > 0 && !senhaValida) {
            campoSenha.setCustomValidity(
                "A senha deve conter pelo menos 8 caracteres, letras, números e caracteres especiais."
            );
        } else {
            campoSenha.setCustomValidity("");
        }
    }

    campoSenha.addEventListener("input", atualizarCriteriosSenha);
    atualizarCriteriosSenha();

    // ==================================================
    // CONFIRMAR SENHA
    // ==================================================

    const campoConfirmarSenha = document.querySelector("#confirmar-senha");

    function validarConfirmacaoSenha() {
        if (
            campoConfirmarSenha.value.length > 0 &&
            campoSenha.value !== campoConfirmarSenha.value
        ) {
            campoConfirmarSenha.setCustomValidity("As senhas não coincidem.");
        } else {
            campoConfirmarSenha.setCustomValidity("");
        }
    }

    campoConfirmarSenha.addEventListener("input", validarConfirmacaoSenha);
    campoSenha.addEventListener("input", validarConfirmacaoSenha);

    // ==================================================
    // CPF: APENAS FORMATAÇÃO, SEM VALIDAÇÃO
    // ==================================================

    const campoCPF = document.querySelector("#cpf");

    campoCPF.addEventListener("input", () => {
        let valor = campoCPF.value.replace(/\D/g, "");
        valor = valor.slice(0, 11);

        if (valor.length > 9) {
            valor = valor.replace(
                /^(\d{3})(\d{3})(\d{3})(\d{0,2})$/,
                "$1.$2.$3-$4"
            );
        } else if (valor.length > 6) {
            valor = valor.replace(
                /^(\d{3})(\d{3})(\d{0,3})$/,
                "$1.$2.$3"
            );
        } else if (valor.length > 3) {
            valor = valor.replace(
                /^(\d{3})(\d{0,3})$/,
                "$1.$2"
            );
        }

        campoCPF.value = valor;
        campoCPF.setCustomValidity("");
    });

    // ==================================================
    // FUNÇÃO AUXILIAR: OBTER VALOR DE UM CAMPO
    // ==================================================

    function obterValor(seletor) {
        const campo = document.querySelector(seletor);

        if (!campo || campo.disabled) return null;
        return campo.value.trim() || null;
    }

    // ==================================================
    // FUNÇÃO AUXILIAR: EXIBIR ERROS DO SUPABASE
    // ==================================================

    function registrarErroSupabase(etapa, error) {
        console.error("====================================");
        console.error("ERRO NO CADASTRO");
        console.error("Etapa:", etapa);
        console.error("Código:", error.code);
        console.error("Mensagem:", error.message);
        console.error("Detalhes:", error.details);
        console.error("Dica:", error.hint);
        console.error("Erro completo:", error);
        console.error("====================================");
    }

    // ==================================================
    // FINALIZAÇÃO E SALVAMENTO NO SUPABASE
    // ==================================================

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        atualizarCriteriosSenha();
        validarConfirmacaoSenha();

        // Verifica todas as etapas
        for (let i = 0; i < etapas.length; i++) {
            if (!validarEtapa(i)) return;
        }

        // Verifica o tipo de usuário
        const tipoSelecionado = form.querySelector('input[name="tipo-usuario"]:checked');

        if (!tipoSelecionado) {
            mostrarEtapa(0);
            alert("Selecione um tipo de usuário.");
            return;
        }

        const tipoUsuario = tipoSelecionado.value.replace("tipo-", "");

        // Dados pessoais
        const nomeCompleto = obterValor("#nome-completo");
        const email = obterValor("#email");
        const cpf = obterValor("#cpf");
        const celular = obterValor("#celular");
        const senha = campoSenha.value;

        // Endereço
        const endereco = {
            pais: obterValor("#select-pais"),
            estado: obterValor("#estado"),
            cidade: obterValor("#cidade"),
            rua: obterValor("#input-rua"),
            numero: obterValor("#input-casa"),
            bloco: obterValor("#input-bloco"),
            apartamento: obterValor("#input-apartamento")
        };

        // Formações acadêmicas
        const gruposCurso = listaCursos.querySelectorAll(".grupo-curso");
        const formacoes = [];

        gruposCurso.forEach(grupo => {
            const nivel = grupo.querySelector('[name="nivel-formacao[]"]');
            const universidade = grupo.querySelector('[name="universidade[]"]');
            const curso = grupo.querySelector('[name="curso[]"]');

            if (nivel && universidade && curso) {
                formacoes.push({
                    nivel_formacao: nivel.value,
                    universidade: universidade.value.trim(),
                    curso: curso.value.trim()
                });
            }
        });

        // Bloqueia envio duplicado
        const textoOriginalBotao = botaoCadastrar.textContent;
        botaoCadastrar.disabled = true;
        botaoCadastrar.textContent = "Cadastrando...";

        let contaCriada = false;
        let etapaSalvamento = "criação da conta";

        try {
            // 1. Criar conta no Supabase Auth
            const { data: cadastroData, error: cadastroError } =
                await supabaseClient.auth.signUp({
                    email,
                    password: senha,
                    options: {
                        data: {
                            nome_completo: nomeCompleto,
                            tipo_usuario: tipoUsuario
                        }
                    }
                });

            if (cadastroError) throw cadastroError;

            const usuarioCriado = cadastroData.user;

            if (!usuarioCriado) {
                throw new Error("Não foi possível obter os dados da conta criada.");
            }

            contaCriada = true;
            const usuarioIdCriado = usuarioCriado.id;

            // 2. Verificar a sessão autenticada
            etapaSalvamento = "verificação da sessão autenticada";

            const { data: sessaoData, error: erroSessao } =
                await supabaseClient.auth.getSession();

            if (erroSessao) throw erroSessao;

            const sessaoAtual = sessaoData.session;

            if (!sessaoAtual) {
                throw new Error(
                    "A conta foi criada, mas não existe uma sessão autenticada. Verifique a configuração de confirmação de e-mail no Supabase."
                );
            }

            const usuarioIdAutenticado = sessaoAtual.user.id;

            // 3. Comparar os IDs
            console.log("===== DIAGNÓSTICO DE AUTENTICAÇÃO =====");
            console.log("ID da conta criada:", usuarioIdCriado);
            console.log("ID do usuário autenticado:", usuarioIdAutenticado);
            console.log("Sessão autenticada:", !!sessaoAtual);
            console.log("IDs correspondentes:", usuarioIdCriado === usuarioIdAutenticado);
            console.log("======================================");

            if (usuarioIdCriado !== usuarioIdAutenticado) {
                throw new Error(
                    "O ID da conta criada é diferente do ID da sessão autenticada. Não foi possível continuar o cadastro."
                );
            }

            const usuarioId = usuarioIdAutenticado;

            // 4. Salvar dados pessoais
            etapaSalvamento = "salvamento dos dados pessoais";

            const { error: erroPessoais } = await supabaseClient
                .from("dados_pessoais")
                .insert({
                    usuario_id: usuarioId,
                    cpf,
                    celular
                });

            if (erroPessoais) throw erroPessoais;

            // 5. Diagnosticar autenticação e salvar endereço
            etapaSalvamento = "salvamento do endereço";

            const { data: usuarioAtual, error: erroUsuario } =
                await supabaseClient.auth.getUser();

            console.log("===== DIAGNÓSTICO DO ENDEREÇO =====");
            console.log("Usuário autenticado:", usuarioAtual?.user?.id);
            console.log("ID enviado no endereço:", usuarioId);
            console.log(
                "IDs correspondentes:",
                usuarioAtual?.user?.id === usuarioId
            );
            console.log("Erro ao consultar usuário:", erroUsuario);
            console.log("Dados do endereço:", {
                usuario_id: usuarioId,
                pais: endereco.pais,
                estado: endereco.estado,
                cidade: endereco.cidade,
                rua: endereco.rua,
                numero: endereco.numero,
                bloco: endereco.bloco,
                apartamento: endereco.apartamento
            });
            console.log("===================================");

            if (erroUsuario) throw erroUsuario;

            const { error: erroEndereco } = await supabaseClient
                .from("enderecos")
                .insert({
                    usuario_id: usuarioId,
                    pais: endereco.pais,
                    estado: endereco.estado,
                    cidade: endereco.cidade,
                    rua: endereco.rua,
                    numero: endereco.numero,
                    bloco: endereco.bloco,
                    apartamento: endereco.apartamento
                });

            if (erroEndereco) throw erroEndereco;

            // 6. Salvar formações acadêmicas
            if (formacoes.length > 0) {
                etapaSalvamento = "salvamento das formações acadêmicas";

                const dadosFormacoes = formacoes.map(formacao => ({
                    usuario_id: usuarioId,
                    nivel_formacao: formacao.nivel_formacao,
                    universidade: formacao.universidade,
                    curso: formacao.curso
                }));

                const { error: erroFormacoes } = await supabaseClient
                    .from("formacoes_academicas")
                    .insert(dadosFormacoes);

                if (erroFormacoes) throw erroFormacoes;
            }

            // 7. Redirecionar conforme o tipo de usuário
            alert("Cadastro realizado com sucesso!");

            if (tipoUsuario === "professor") {
                window.location.href = "professor/inicio.html";
            } else if (tipoUsuario === "aluno") {
                window.location.href = "aluno/inicio.html";
            }

        } catch (error) {
            registrarErroSupabase(etapaSalvamento, error);

            let mensagem;

            if (contaCriada) {
                mensagem =
                    `A conta foi criada, mas ocorreu um erro no ${etapaSalvamento}. ` +
                    "Consulte o console do navegador para verificar os detalhes do erro.";
            } else if (
                error.message?.includes("already registered") ||
                error.message?.includes("User already registered")
            ) {
                mensagem = "Este e-mail já está cadastrado.";
            } else if (error.code === "23505") {
                mensagem = "Já existe um cadastro com um dos dados informados.";
            } else {
                mensagem = error.message ||
                    "Não foi possível realizar o cadastro. Tente novamente.";
            }

            alert(mensagem);
            botaoCadastrar.disabled = false;
            botaoCadastrar.textContent = textoOriginalBotao;
        }
    });
});
