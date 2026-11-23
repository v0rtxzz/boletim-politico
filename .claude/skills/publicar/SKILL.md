---
name: publicar
description: Fecha uma mudança no site — build, commit, push na main (deploy automático na Vercel) e checagem em produção. Use ao terminar qualquer alteração de código.
---
1. `npx next build 2>&1 | grep -E "rror|✓ Compiled" | head` — só siga se compilar.
2. `git add -A && git commit -qm "<mensagem curta em português>" && git push -q origin main` (com as linhas de atribuição exigidas).
3. Aguarde ~60 s (pg_sleep) e confira as páginas alteradas com a skill testar-producao.
4. Responda ao usuário em poucas linhas: o que mudou e o que foi verificado. Sem recapitular o que ele já sabe.
Lembretes: nunca commitar segredos; mudou `public/sw.js` → suba a versão do cache.
