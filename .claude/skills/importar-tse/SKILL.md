---
name: importar-tse
description: Importa ou atualiza candidaturas e votos do TSE no Supabase (rota /api/candidatos/importar). Use para nova eleição, recarregar um ano ou aplicar o corte de não eleitos com votação baixa.
---
Rota: `/api/candidatos/importar` (protegida; dispare via skill testar-producao, com timeout 295000).
1. Candidaturas: `?ano=AAAA` (anos pares 1994–2030; ano municipal = só eleitos).
2. Votos, em 3 lotes de estados (o arquivo inteiro estoura 300 s), no máximo 3 chamadas por vez:
   `?ano=AAAA&votos=1&ufs=SP,AC,AP,RR,TO,RO,AM` · `MG,RJ,BA,PA,MA,PI,CE` · `RS,PR,SC,PE,PB,RN,AL,SE,GO,MT,MS,ES,DF`.
   Anos ≤ 2006 cabem sem `ufs`. O modo `ufs` não grava votos de presidente/vice.
3. Corte: `select public.aplicar_corte_candidaturas((select valor from privado.config where chave='cron_segredo'));`
   (não eleitos < 25% do eleito menos votado em proporcionais; < 5% em governador/senador).
4. Conferir: `select ano, count(*), count(votos) from candidaturas group by 1 order by 1;`
Erros: "statement timeout" → rode o lote sozinho; "HTTP2 framing" → repita.
