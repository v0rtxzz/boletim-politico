import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getVercelOidcToken } from "@vercel/oidc";
import { supabase } from "@/lib/supabase";
import { semAcento } from "@/lib/texto";

export const dynamic = "force-dynamic";

/*
 * Explicação curta por IA para termos que não estão no glossário.
 * Economia: (1) cada termo é gerado uma única vez e guardado em glossario_ia, servindo a todos;
 * (2) modelo mais barato (Claude Haiku 5.5), sem raciocínio estendido e resposta limitada;
 * (3) limite de 300 termos novos por dia e de pedidos por visitante.
 * Credencial: ANTHROPIC_API_KEY (direto na Anthropic) ou AI Gateway da Vercel (OIDC do projeto).
 */
const SISTEMA =
  "Você explica termos de política, direito, economia e administração pública para leitores brasileiros leigos. " +
  "Responda em português do Brasil, em no máximo 2 frases curtas (até 45 palavras), em linguagem simples e neutra, sem opinião, " +
  "sem citar políticos ou partidos atuais e sem inventar números. " +
  "Se o texto não for um termo dessas áreas (nome de pessoa, frase comum, palavra sem sentido ou ofensiva), responda exatamente: NAO_E_TERMO";

const visitas = new Map<string, number[]>();
function excesso(ip: string) {
  const agora = Date.now();
  const lista = (visitas.get(ip) ?? []).filter((t) => agora - t < 60_000);
  lista.push(agora);
  visitas.set(ip, lista);
  return lista.length > 8;
}

async function cliente() {
  if (process.env.ANTHROPIC_API_KEY) return { c: new Anthropic(), modelo: "claude-haiku-5-5" };
  const authToken = process.env.AI_GATEWAY_API_KEY ?? (await getVercelOidcToken());
  return { c: new Anthropic({ authToken, apiKey: null, baseURL: "https://ai-gateway.vercel.sh" }), modelo: "anthropic/claude-haiku-5.5" };
}

export async function GET(req: Request) {
  const termo = (new URL(req.url).searchParams.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const norm = semAcento(termo).replace(/[^a-z0-9 -]/g, "").trim();
  if (norm.length < 2 || norm.split(" ").length > 6) return NextResponse.json({ definicao: null, motivo: "invalido" });

  const { data: guardado } = await supabase.from("glossario_ia").select("termo, definicao").eq("termo_norm", norm).maybeSingle();
  if (guardado) return NextResponse.json({ ...guardado, ia: true, cache: true }, { headers: { "Cache-Control": "public, max-age=86400" } });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  if (excesso(ip)) return NextResponse.json({ definicao: null, motivo: "muitos-pedidos" }, { status: 429 });
  const { data: limite } = await supabase.rpc("limite_ia_atingido");
  if (limite) return NextResponse.json({ definicao: null, motivo: "limite-diario" });

  try {
    const { c, modelo } = await cliente();
    const r = await c.messages.create({
      model: modelo,
      max_tokens: 160,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: SISTEMA,
      messages: [{ role: "user", content: `Termo: ${termo}` }],
    });
    if (r.stop_reason === "refusal") return NextResponse.json({ definicao: null, motivo: "recusado" });
    const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(" ").trim();
    const definicao = !texto || texto.includes("NAO_E_TERMO") ? null : texto;
    await supabase.rpc("salvar_termo_ia", { p_segredo: process.env.CRON_SECRET, p_norm: norm, p_termo: termo, p_definicao: definicao, p_modelo: modelo });
    return NextResponse.json({ termo, definicao, ia: true });
  } catch (e) {
    console.error("glossario-ia", e);
    return NextResponse.json({ definicao: null, motivo: "erro" }, { status: 502 });
  }
}
