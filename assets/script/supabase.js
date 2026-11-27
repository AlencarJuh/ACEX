import { createClient } from
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Dados do projeto Supabase
const SUPABASE_URL = 'https://hgukbzkyblrwycpqbujh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_emHQJZKKRoYnsE27jnYZ-A_EOc_I3WG';

// Inicializa a conexão
export const supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);