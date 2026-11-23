import type { Metadata } from "next";
import Link from "next/link";
import ReverTour from "@/components/ReverTour";

export const metadata: Metadata = { title: "Sobre o boletim", description: "Como o boletim é feito, de onde vêm os dados e como a neutralidade é garantida." };

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-9" aria-label={titulo}>
      <h2 className="text-[1.25rem] font-semibold tracking-[-0.01em]">{titulo}</h2>
      <div className="mt-3 font-serif text-[calc(1.06rem*var(--escala))] leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

const ATUALIZACAO: [string, string, string][] = [
  ["Boletim", "Todo dia, por volta das 6h", "Imprensa e fontes oficiais citadas em cada notícia"],
  ["Deputados, senadores e partidos", "Diariamente", "Dados abertos da Câmara, do Senado e do TSE"],
  ["Candidaturas e votos", "Após cada eleição", "Portal de Dados Abertos do TSE"],
  ["STF", "Quando há mudança na composição", "Portal do STF"],
  ["Glossário", "Cresce a cada boletim", "Termos que aparecem nas notícias"],
  ["Constituição e conceitos", "Revisados quando há mudança relevante", "Texto oficial no Planalto e literatura de ciência política"],
];

export default function Sobre() {
  return (
    <div className="pt-4">
      <Link href="/politica" className="text-sm text-[var(--suave)] hover:text-[var(--tinta)]">Explorar</Link>
      <h1 className="mt-3 font-serif [font-variation-settings:'opsz'_60] text-[2.2rem] leading-none font-medium tracking-[-0.02em]">Sobre o boletim</h1>
      <p className="mt-3 font-serif text-[calc(1.1rem*var(--escala))] leading-relaxed">
        Um resumo diário e neutro da política no Brasil e no mundo, para quem quer se informar em poucos minutos sem precisar escolher um lado.
      </p>

      <Bloco titulo="Como o boletim é feito">
        <p>Todo dia de madrugada, um assistente de inteligência artificial pesquisa as notícias políticas das últimas 24 horas em veículos de imprensa de diferentes linhas e em fontes oficiais. Ele escreve o boletim seguindo regras editoriais fixas e o publica por volta das 6h.</p>
        <p>Cada notícia traz o link da fonte. Os fatos são separados da análise: cada item é marcado como <strong>Confirmado</strong>, <strong>Em apuração</strong> ou <strong>Análise</strong>. Se não houver informação suficiente, o boletim não é publicado incompleto.</p>
        <p>Por ser produzido de forma automática, pode conter erros. Na dúvida, confira sempre a fonte original indicada.</p>
      </Bloco>

      <Bloco titulo="Neutralidade">
        <ul className="space-y-2 list-disc pl-5">
          <li>Linguagem descritiva, sem adjetivos que julguem pessoas, partidos ou governos.</li>
          <li>Quando há disputa, os argumentos de cada lado aparecem lado a lado.</li>
          <li>Investigação ou acusação não é tratada como condenação.</li>
          <li>O site não classifica partidos nem políticos no espectro ideológico e não faz rankings.</li>
          <li>As cores do site são neutras de propósito, sem cores associadas a partidos.</li>
        </ul>
      </Bloco>

      <section className="mt-9" aria-label="De onde vêm os dados">
        <h2 className="text-[1.25rem] font-semibold tracking-[-0.01em]">De onde vêm os dados e quando são atualizados</h2>
        <dl className="mt-3 rounded-2xl bg-[var(--superficie)] shadow-[var(--sombra)] px-4 py-1">
          {ATUALIZACAO.map(([o, q, f]) => (
            <div key={o} className="py-3 border-t border-[var(--fio)] first:border-t-0">
              <dt className="font-medium">{o}</dt>
              <dd className="text-sm text-[var(--suave)]">{q} · {f}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Bloco titulo="Privacidade">
        <p>O site não pede cadastro. O ponto onde você parou de ler, o tamanho da letra e a sua cidade em “Meus representantes” ficam guardados só no seu aparelho. Para o aviso diário, guardamos apenas o endereço técnico de notificação do navegador, que você pode desligar no sino, no topo da página.</p>
      </Bloco>

      <Bloco titulo="Como aproveitar o site">
        <ul className="space-y-2 list-disc pl-5">
          <li><strong>Ouvir:</strong> o botão “Ouvir” no topo do boletim lê o texto em voz alta e mostra o trecho que está sendo lido.</li>
          <li><strong>Entender:</strong> palavras com sublinhado pontilhado mostram o significado num toque. Você também pode selecionar qualquer palavra.</li>
          <li><strong>Aprofundar:</strong> nomes de políticos e partidos levam à página de cada um. No fim do boletim, “Saiba mais” reúne quem apareceu no dia.</li>
          <li><strong>Buscar:</strong> em <Link href="/politica" className="underline underline-offset-4">Explorar</Link>, uma só busca procura em boletins, políticos, partidos, candidatos, Constituição e glossário.</li>
        </ul>
        <div className="pt-2"><ReverTour /></div>
      </Bloco>
    </div>
  );
}
