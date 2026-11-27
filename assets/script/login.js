
import { supabaseClient } from './supabase.js';

document.addEventListener('DOMContentLoaded', () => {

    const formLogin = document.querySelector('#form-login');
    const campoEmail = document.querySelector('#email');
    const campoSenha = document.querySelector('#senha');
    const botaoEntrar = document.querySelector('.botao-entrar');

    formLogin.addEventListener('submit', async (event) => {

        event.preventDefault();

        const email = campoEmail.value.trim();
        const senha = campoSenha.value;

        if (!email || !senha) {
            alert('Preencha todos os campos.');
            return;
        }

        botaoEntrar.disabled = true;
        botaoEntrar.textContent = 'Entrando...';

        let autenticado = false;

        try {

            // Autenticação
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password: senha
                });

            if (error) {
                throw error;
            }

            autenticado = true;

            const usuario = data.user;

            if (!usuario) {
                throw new Error('Usuário não encontrado.');
            }

            // Consulta o perfil
            const { data: perfil, error: perfilError } =
                await supabaseClient
                    .from('profiles')
                    .select('tipo_usuario')
                    .eq('id', usuario.id)
                    .single();

            if (perfilError) {
                throw perfilError;
            }

            // Verifica o tipo de usuário
            if (
                perfil.tipo_usuario !== 'aluno' &&
                perfil.tipo_usuario !== 'professor'
            ) {
                throw new Error('Tipo de usuário não reconhecido.');
            }

            // Redirecionamento
            if (perfil.tipo_usuario === 'aluno') {

                window.location.href = 'aluno/inicio.html';

            } else if (perfil.tipo_usuario === 'professor') {

                window.location.href = 'professor/inicio.html';

            }

        } catch (error) {

            console.error('Erro ao realizar login:', error);

            // Encerra a sessão se a autenticação ocorreu,
            // mas o restante do processo apresentou falha.
            if (autenticado) {
                await supabaseClient.auth.signOut();
            }

            if (error.message === 'Invalid login credentials') {

                alert('E-mail ou senha incorretos.');

            } else {

                alert(
                    'Não foi possível realizar o login. ' +
                    'Verifique sua conexão ou tente novamente.'
                );
            }

            botaoEntrar.disabled = false;
            botaoEntrar.textContent = 'Entrar';
        }

    });

});