import type { Metadata } from "next";
import Link from "next/link";
import FotoPolitico from "@/components/FotoPolitico";
import EscolherLocal from "@/components/EscolherLocal";
import { UFS } from "@/lib/ufs";
import { supabase } from "@/lib/supabase";
import { CHEFES } from "@/lib/historia";
import { fotoWiki } from "@/lib/wiki";
import { municipioBonito, perfilDaFoto, type Candidatura } from "@/lib/candidaturas";
import type { Politico } from "@/lib/politicos";

export const metadata: Metadata = { title: "Meus representantes", description: "Quem representa você, do vereador ao presidente." };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ uf?: string; municipio?: string }> };
type Pessoa = { nome: string; sub: string; foto: string | null; href?: string | null };

const daCand = (c: Candidatura): Pessoa => ({ nome: c.nome_urna || c.nome, sub: c.partido_sigla ?? "", foto: c.foto_url ?? null, href: perfilDaFoto(c.foto_url) });
const daPol = (p: Politico): Pessoa => ({ nome: p.nome, sub: p.partido_sigla ?? "", foto: p.foto_url, href: `/politicos/${p.id}` });

function Grupo({ titulo, nota, pessoas, recolher = false }: { titulo: string; nota?: string; pessoas: Pessoa[]; recolher?: boolean }) {
  if (!pessoas.length) return null;
  const lista = (
    <ul className="mt-3 grid grid-cols-1 min-[440px]:grid-cols-2 gap-2.5">
      {pessoas.map((p, i) => {
        const dentro = (<>
          <FotoPolitico src={p.foto} nome={p.nome} tamanho={44} />
          <span className="min-w-0"><span className="block font-medium leading-snug">{p.nome}</span>{p.sub && <span className="block text-sm text-[var(--suave)]">{p.sub}</span>}</span>
        </>);
        const cls = "flex items-center gap-3 rounded-2xl bg-[var(--superficie)] shadow-[var(--sombra)] px-3 py-3 h-full";
        return <li key={i}>{p.href ? <Link href={p.href} className={`${cls} hover:bg-[var(--acento-fundo)]`}>{dentro}</Link> : <div className={cls}>{dentro}</div>}</li>;
      })}
    </ul>
  );
  const cab = <><span className="text-[1.1rem] font-semibold">{titulo}</span> <span className="num text-[var(--suave)]">({pessoas.length})</span></>;
  return (
    <section className="mt-8" aria-label={titulo}>
      {recolher ? (
        <details className="group">
          <summary className="cursor-pointer list-none flex items-center justify-between">{<h2>{cab}</h2>}<span aria-hidden className="text-[var(--suave)] text-xl transition-transform group-open:rotate-45">+</span></summary>
          {nota && <p className="mt-1 text-sm text-[var(--suave)]">{nota}</p>}
          {lista}
        </details>
      ) : (<><h2>{cab}</h2>{nota && <p className="mt-1 text-sm text-[var(--suave)]">{nota}</p>}{lista}</>)}
    </section>
  );
}

async function eleitos(ano: number, cargos: string[], uf: string, municipio?: string) {
  let q = supabase.from("candidaturas").select("*").eq("ano", ano).in("cargo", cargos).eq("uf", uf).ilike("situacao", "ELEIT%").order("nome_urna").limit(2000);
  if (municipio) q = q.eq("municipio", municipio);
  const { data } = await q;
  return (data ?? []) as Candidatura[];
}

export default async function Representantes({ searchParams }: Props) {
  const sp = await searchParams;
  const uf = UFS.includes((sp.uf ?? "").toUpperCase()) ? sp.uf!.toUpperCase() : undefined;
  const municipio = uf && sp.municipio ? sp.municipio.toUpperCase() : undefined;
  const presidente = CHEFES[CHEFES.length - 1];
  const fotoPresidente = presidente.wiki ? await fotoWiki(presidente.wiki, 160).catch(() => null) : null;

  let municipios: string[] = [];
  let dados: null | { sen: Politico[]; dep: Politico[]; e22: Candidatura[]; e26: Candidatura[]; mun: Candidatura[] } = null;
  if (uf) {
    const [mu, sen, dep, e22, e26, mun] = await Promise.all([
      supabase.from("candidaturas").select("municipio").eq("ano", 2024).eq("cargo", "PREFEITO").eq("uf", uf).order("municipio").limit(1000),
      supabase.from("politicos").select("*").eq("casa", "senado").eq("em_exercicio", true).eq("uf", uf).order("nome"),
      supabase.from("politicos").select("*").eq("casa", "camara").eq("em_exercicio", true).eq("uf", uf).order("nome"),
      eleitos(2022, ["GOVERNADOR", "DEPUTADO ESTADUAL", "DEPUTADO DISTRITAL"], uf),
      eleitos(2026, ["GOVERNADOR", "SENADOR", "DEPUTADO FEDERAL", "DEPUTADO ESTADUAL", "DEPUTADO DISTRITAL"], uf),
      municipio ? eleitos(2024, ["PREFEITO", "VICE-PREFEITO", "VEREADOR"], uf, municipio) : Promise.resolve([] as Candidatura[]),
    ]);
    municipios = [...new Set((mu.data ?? []).map((m) => m.municipio as string).filter(Boolean))];
    dados = { sen: (sen.data ?? []) as Politico[], dep: (dep.data ?? []) as Politico[], e22, e26, mun };
  }
  const de = (l: Candidatura[], ...cargos: string[]) => l.filter((c) => cargos.includes(c.cargo)).map(daCand);
  const cidade = municipio ? municipioBonito(municipio) : "";
  const assembleia = uf === "DF" ? "Deputados distritais" : "Deputados estaduais";

  return (
    <div className="pt-4">
      <Link href="/politica" className="text-sm text-[var(--suave)] hover:text-[var(--tinta)]">Explorar</Link>
      <h1 className="mt-3 font-serif [font-variation-settings:'opsz'_60] text-[2.2rem] leading-none font-medium tracking-[-0.02em]">Meus representantes</h1>
      <p className="mt-3 text-[var(--suave)] max-w-[46ch]">Escolha seu estado e sua cidade para ver quem representa você hoje, do vereador ao presidente. A escolha fica guardada só neste aparelho.</p>
      <EscolherLocal uf={uf} municipio={municipio} municipios={municipios.map((m) => [m, municipioBonito(m)] as [string, string])} />

      <Grupo titulo="Presidente da República" pessoas={[{ nome: presidente.nome, sub: `${presidente.partido ?? ""} · ${presidente.periodo}`, foto: fotoPresidente, href: "/politica/historia" }]} />

      {dados && (
        <>
          {municipio && (
            <>
              <Grupo titulo={`Prefeitura de ${cidade}`} nota="Eleitos em 2024, mandato de 2025 a 2028." pessoas={[...de(dados.mun, "PREFEITO"), ...de(dados.mun, "VICE-PREFEITO").map((p) => ({ ...p, sub: `Vice · ${p.sub}` }))]} />
              <Grupo titulo={`Vereadores de ${cidade}`} pessoas={de(dados.mun, "VEREADOR")} recolher={de(dados.mun, "VEREADOR").length > 12} />
            </>
          )}
          <Grupo titulo={`Governo de ${uf}`} nota="Eleito em 2022, mandato até o fim de 2026." pessoas={de(dados.e22, "GOVERNADOR")} />
          <Grupo titulo={`Senadores por ${uf}`} nota="Em exercício, segundo o Senado." pessoas={dados.sen.map(daPol)} />
          <Grupo titulo={`Deputados federais por ${uf}`} nota="Em exercício, segundo a Câmara." pessoas={dados.dep.map(daPol)} recolher />
          <Grupo titulo={assembleia} nota="Eleitos em 2022, segundo o TSE." pessoas={de(dados.e22, "DEPUTADO ESTADUAL", "DEPUTADO DISTRITAL")} recolher />

          {dados.e26.length > 0 && (
            <section className="mt-12 pt-6 border-t border-[var(--fio)]" aria-label="Eleitos em 2026">
              <h2 className="font-serif [font-variation-settings:'opsz'_36] text-[1.5rem] font-semibold">Eleitos em 2026</h2>
              <p className="mt-1 text-sm text-[var(--suave)]">Assumem em 2027. Resultado segundo o TSE.</p>
              <Grupo titulo="Governador" pessoas={de(dados.e26, "GOVERNADOR")} />
              <Grupo titulo="Senado" pessoas={de(dados.e26, "SENADOR")} />
              <Grupo titulo="Câmara dos Deputados" pessoas={de(dados.e26, "DEPUTADO FEDERAL")} recolher />
              <Grupo titulo={assembleia} pessoas={de(dados.e26, "DEPUTADO ESTADUAL", "DEPUTADO DISTRITAL")} recolher />
            </section>
          )}
          {!municipio && <p className="mt-8 text-sm text-[var(--suave)]">{uf === "DF" ? "O Distrito Federal não tem prefeitura nem vereadores: é governado pelo governador e tem leis feitas pela Câmara Legislativa (deputados distritais)." : "Escolha a cidade para ver prefeito e vereadores."}</p>}
        </>
      )}

      <p className="mt-10 text-xs leading-relaxed text-[var(--suave)]">
        Fontes: dados abertos da Câmara, do Senado e do TSE. A lista mostra quem foi eleito; substituições durante o mandato (suplentes, licenças) podem não aparecer.
      </p>
    </div>
  );
}
