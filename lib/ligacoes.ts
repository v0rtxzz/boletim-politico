import { supabase } from "./supabase";

/** Alvos de ligação automática no texto do boletim: políticos, partidos e termos do glossário. */
export type Alvo = { tipo: "pessoa" | "partido" | "termo"; texto: string; href: string; rotulo: string; definicao?: string; foto?: string | null };

// Siglas ambíguas demais para ligar sozinhas (DC = Washington DC; UP = comum em inglês).
const SIGLAS_FORA = new Set(["DC", "UP"]);
// Nomes por extenso que aparecem no texto corrido.
const APELIDOS: Record<string, string> = {
  "União Brasil": "UNIÃO", PCdoB: "PCDOB", Republicanos: "REPUBLICANOS", Cidadania: "CIDADANIA",
  Solidariedade: "SOLIDARIEDADE", Avante: "AVANTE", Podemos: "PODE", Mobiliza: "MOBILIZA", PSOL: "PSOL",
};

let cache: { quando: number; alvos: Alvo[] } | null = null;

export async function carregarAlvos(): Promise<Alvo[]> {
  if (cache && Date.now() - cache.quando < 3600_000) return cache.alvos;
  const [pol, par, glo] = await Promise.all([
    supabase.from("politicos").select("id, nome, casa, partido_sigla, uf, foto_url").eq("em_exercicio", true),
    supabase.from("partidos").select("slug, sigla, nome").eq("registrado", true),
    supabase.from("glossario").select("termo, definicao"),
  ]);
  const alvos: Alvo[] = [];
  for (const p of pol.data ?? []) {
    if (p.nome.trim().split(/\s+/).length < 2) continue; // nome de uma palavra só gera falso positivo
    const cargo = p.casa === "camara" ? "Deputado(a) federal" : "Senador(a)";
    alvos.push({ tipo: "pessoa", texto: p.nome, href: `/politicos/${p.id}`, rotulo: `${cargo}${p.partido_sigla ? `, ${p.partido_sigla}` : ""}${p.uf ? `-${p.uf}` : ""}`, foto: p.foto_url });
  }
  const porSigla = new Map((par.data ?? []).map((p) => [p.sigla, p]));
  for (const p of par.data ?? []) {
    if (SIGLAS_FORA.has(p.sigla)) continue;
    alvos.push({ tipo: "partido", texto: p.sigla, href: `/partidos/${p.slug}`, rotulo: p.nome });
  }
  for (const [apelido, sigla] of Object.entries(APELIDOS)) {
    const p = porSigla.get(sigla);
    if (p && apelido !== p.sigla) alvos.push({ tipo: "partido", texto: apelido, href: `/partidos/${p.slug}`, rotulo: p.nome });
  }
  for (const g of glo.data ?? []) {
    if (g.termo.length < 3) continue;
    alvos.push({ tipo: "termo", texto: g.termo, href: `/glossario?q=${encodeURIComponent(g.termo)}`, rotulo: g.termo, definicao: g.definicao });
  }
  cache = { quando: Date.now(), alvos };
  return alvos;
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type No = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: No[] };
const PULAR = new Set(["a", "h1", "h2", "h3", "h4", "code", "pre", "button"]);

/**
 * Plugin rehype: liga a 1ª ocorrência de cada alvo no boletim inteiro (o conjunto `usados`
 * é compartilhado entre as seções). Termos viram botões com definição; pessoas e partidos, links.
 */
export function criarLigador(alvos: Alvo[], usados: Map<string, Alvo>) {
  const porTexto = new Map<string, Alvo>();
  for (const a of alvos) {
    const k = a.tipo === "termo" ? a.texto.toLowerCase() : a.texto;
    if (!porTexto.has(k)) porTexto.set(k, a);
  }
  const textos = [...new Set(alvos.map((a) => a.texto))].sort((a, b) => b.length - a.length);
  if (!textos.length) return () => () => {};
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${textos.map(escapar).join("|")})(?![\\p{L}\\p{N}])`, "giu");

  const achar = (m: string, depois: string) => {
    const a = porTexto.get(m) ?? porTexto.get(m.toLowerCase());
    if (!a) return null;
    if (a.tipo !== "termo" && a.texto !== m) return null; // nomes e siglas: maiúsculas exatas
    if (a.texto === "PL" && /^\s*(n[º°o.]?\s*)?\d/i.test(depois)) return null; // "PL 1234" = projeto de lei
    if (usados.has(a.href)) return null;
    return a;
  };

  const dividir = (valor: string): No[] | null => {
    const out: No[] = [];
    let ult = 0;
    let mudou = false;
    for (const m of valor.matchAll(re)) {
      const a = achar(m[0], valor.slice(m.index! + m[0].length));
      if (!a) continue;
      usados.set(a.href, a);
      if (m.index! > ult) out.push({ type: "text", value: valor.slice(ult, m.index) });
      out.push(a.tipo === "termo"
        ? { type: "element", tagName: "button", properties: { type: "button", className: ["termo-ligado"], dataTermo: a.texto }, children: [{ type: "text", value: m[0] }] }
        : { type: "element", tagName: "a", properties: { href: a.href, className: ["ligacao", `ligacao-${a.tipo}`] }, children: [{ type: "text", value: m[0] }] });
      ult = m.index! + m[0].length;
      mudou = true;
    }
    if (!mudou) return null;
    if (ult < valor.length) out.push({ type: "text", value: valor.slice(ult) });
    return out;
  };

  const andar = (no: No) => {
    if (!no.children) return;
    const novos: No[] = [];
    for (const f of no.children) {
      if (f.type === "text" && f.value) { const d = dividir(f.value); if (d) { novos.push(...d); continue; } }
      if (f.type === "element" && !PULAR.has(f.tagName ?? "") && !(f.properties?.className as string[] | undefined)?.includes?.("rotulo")) andar(f);
      novos.push(f);
    }
    no.children = novos;
  };
  return () => (arvore: No) => andar(arvore);
}

/** Páginas temáticas sugeridas a partir de palavras do boletim. */
export function paginasRelacionadas(md: string) {
  const t = md.toLowerCase();
  const out: { href: string; titulo: string; texto: string }[] = [];
  if (/\bstf\b|supremo/.test(t)) out.push({ href: "/stf", titulo: "STF", texto: "Quem são os ministros e como o tribunal funciona" });
  if (/\bpec\b|constitui|emenda constitucional|impeachment|medida provisória/.test(t)) out.push({ href: "/politica/constituicao", titulo: "Constituição explicada", texto: "Como nasce uma lei, PEC, impeachment e direitos" });
  if (/elei[cç]|candidat|urna|\btse\b/.test(t)) out.push({ href: "/candidatos", titulo: "Candidatos", texto: "Candidaturas e votos desde 1994" });
  if (/esquerda|direita|centrão|centro-/.test(t)) out.push({ href: "/politica/conceitos", titulo: "Esquerda, centro e direita", texto: "O que significam os termos do espectro político" });
  out.push({ href: "/representantes", titulo: "Meus representantes", texto: "Quem representa você, do vereador ao presidente" });
  return out;
}
