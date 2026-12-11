# Boletim Político — guia rápido para o Claude

Responda ao usuário em português, de forma curta e objetiva. Não peça permissão para mexer no Supabase, fazer commit ou push na `main` (o usuário já autorizou). Sempre suba as mudanças no GitHub.

## Regras que não mudam
- Linguagem SEMPRE neutra: não rotular partidos/políticos no espectro, não ranquear, investigação ≠ condenação.
- Nunca commitar segredos (repo público). Filiados comuns não entram (privacidade). Não contornar bloqueio anti-robô de sites.

## Stack
Next.js 16 (App Router, Turbopack) + React 19 + Tailwind 4 + TS, na Vercel (deploy automático ao dar push na `main`). Banco: Supabase projeto `ppnwyhnpndabilxiojbl`. Build: `npx next build`.

## Onde está cada coisa
- Boletim: `components/BoletimView.tsx` (markdown → seções; `data-bloco` p/ leitura em voz), `lib/blocos.ts`, `lib/ligacoes.ts` (liga nomes/partidos/termos no texto + "Saiba mais").
- Voz: `components/LeitorVoz.tsx` (MP3 gerado no servidor; Web Speech só de reserva), `lib/audio.ts` (OpenAI se `OPENAI_API_KEY`, senão voz grátis Piper em `lib/voz-livre.ts`), cron `/api/cron/audio` 06:10 BRT.
- Push/PWA: `components/Notificacoes.tsx`, `lib/push.ts`, `public/sw.js` (troque a versão do cache ao mudar o SW).
- Tour/convite de instalação: `components/BoasVindas.tsx` (eventos `abrir-tour`, `abrir-notificacoes`).
- Áreas (menu "Explorar" = `/politica`): partidos, políticos, candidatos, representantes, stf, retrospectiva, glossario, `/politica/{constituicao,conceitos,historia}`, `/sobre`. Busca unificada: `lib/busca.ts`.
- Conteúdo estático: `lib/conteudo-civico.ts` (Constituição/conceitos), `lib/historia.ts` (chefes de Estado).
- Importadores: `lib/importar-politicos.ts`, `lib/importar-tse.ts`; rotas `/api/politicos/importar`, `/api/candidatos/importar` (`?ano=`, `&votos=1&ufs=SP,RJ`, `?corte=1`), `/api/partidos/atualizar` (cron diário).
- Agente diário: `agente/prompt-tarefa-diaria.md` (manter em sincronia com a tarefa agendada "Boletim Político Diário", 05:36 America/Sao_Paulo).

## Skills do projeto (.claude/skills)
`publicar` (build→push→checagem), `testar-producao` (pg_net), `importar-tse` (candidaturas/votos). Use-as em vez de redescobrir os passos.

## Testar em produção sem acesso direto
O sandbox não alcança o Supabase/Vercel por HTTP. Use `net.http_get` (pg_net) via SQL e leia `net._http_response` em outra chamada (a requisição só sai após o commit). Rotas protegidas: header `Authorization: Bearer` + `(select valor from privado.config where chave='cron_segredo')`. Rode poucas por vez (timeouts/“HTTP2 framing”: repita).

## Dados (Supabase)
Tabelas: boletins, glossario, noticias, noticias_partidos, partidos, politicos, stf_ministros, candidaturas (com votos/municipio; 2024 só eleitos; corte de não eleitos com votação muito baixa via `aplicar_corte_candidaturas`), mandatos_partido, push_inscricoes. Escrita só por RPC SECURITY DEFINER checando segredo em `privado.config`.
