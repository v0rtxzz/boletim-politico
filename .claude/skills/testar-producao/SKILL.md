---
name: testar-producao
description: Verifica páginas ou rotas do site publicado (boletim-politico.vercel.app) via pg_net no Supabase, já que o sandbox não alcança a Vercel. Use após cada deploy ou para checar se uma página carrega/contém um texto.
---
1. Dispare (uma chamada `execute_sql`, projeto `ppnwyhnpndabilxiojbl`), no máximo 5 caminhos:
   `select net.http_get('https://boletim-politico.vercel.app'||p) id, p from unnest(array['/rota1','/rota2']) p;`
   Rota protegida: acrescente `headers := jsonb_build_object('Authorization','Bearer '||(select valor from privado.config where chave='cron_segredo')), timeout_milliseconds := 295000`.
2. Espere em chamada SEPARADA: `select pg_sleep(30);` (máx. 58 s por chamada).
3. Leia só o necessário, nunca o HTML inteiro:
   `select id, status_code, (content ilike '%TEXTO%') ok, error_msg from net._http_response where id >= N order by id;`
   Para ver um trecho: `regexp_replace(substr(content, strpos(content,'ÂNCORA'), 800), '<[^>]+>', ' ', 'g')`.
4. Erro "HTTP2 framing" ou timeout: repita só aquele caminho. Status 500: veja `get_runtime_logs` da Vercel.
Dica: React insere `<!-- -->` entre textos; procure palavras soltas, não frases montadas por JSX.
