"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { listarLeituras } from "@/lib/leitura";

const VISTO = "tour-visto";
const CONVITE = "convite-app-visto";

type Instalacao = Event & { prompt: () => Promise<void> };

const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const instalado = () => matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const ler = (k: string) => { try { return localStorage.getItem(k); } catch { return "1"; } };
const marcar = (k: string) => { try { localStorage.setItem(k, "1"); } catch {} };

const PASSOS = [
  { titulo: "Um boletim por dia, às 6h", texto: "Os fatos políticos do Brasil e do mundo, com fonte, em linguagem simples e sem tomar partido." },
  { titulo: "Ouça enquanto faz outra coisa", texto: "Toque em “Ouvir” no topo do boletim. Dá para pausar, voltar e ver o trecho que está sendo lido. O “Aa” no topo muda o tamanho da letra." },
  { titulo: "Toque para entender", texto: "Palavras com sublinhado pontilhado mostram o significado. Nomes de políticos e partidos levam à página de cada um. Você também pode selecionar qualquer palavra." },
  { titulo: "Descubra quem representa você", texto: "Em “Meus representantes”, escolha sua cidade e veja prefeito, vereadores, deputados, senadores e governador." },
];

function Instalar({ evento, aoFim }: { evento: Instalacao | null; aoFim: () => void }) {
  const ios = ehIOS();
  return (
    <div className="mt-3 space-y-3 text-[0.95rem] leading-relaxed">
      {!instalado() && (ios ? (
        <p>Para instalar no iPhone: abra no <strong>Safari</strong>, toque em <strong>Compartilhar</strong> (quadrado com seta) e depois em <strong>Adicionar à Tela de Início</strong>. Depois, abra o app pelo ícone para ativar o aviso diário.</p>
      ) : evento ? (
        <button type="button" onClick={async () => { await evento.prompt(); aoFim(); }} className="w-full rounded-xl bg-[var(--tinta)] text-[var(--papel)] px-4 py-3 font-medium cursor-pointer">Instalar o app</button>
      ) : (
        <p>Para instalar: no menu do navegador, escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</p>
      ))}
      {(!ios || instalado()) && (
        <button type="button" onClick={() => { aoFim(); window.dispatchEvent(new Event("abrir-notificacoes")); }}
          className="w-full rounded-xl border border-[var(--fio)] px-4 py-3 font-medium cursor-pointer hover:bg-[var(--acento-fundo)]">Receber aviso quando sair o boletim</button>
      )}
    </div>
  );
}

/** Tour no primeiro acesso e, depois de alguns boletins lidos, convite para instalar e ativar o aviso. */
export default function BoasVindas() {
  const caminho = usePathname();
  const [modo, setModo] = useState<"tour" | "convite" | null>(null);
  const [passo, setPasso] = useState(0);
  const [evento, setEvento] = useState<Instalacao | null>(null);

  useEffect(() => {
    const guardar = (e: Event) => { e.preventDefault(); setEvento(e as Instalacao); };
    const abrirTour = () => { setPasso(0); setModo("tour"); };
    window.addEventListener("beforeinstallprompt", guardar);
    window.addEventListener("abrir-tour", abrirTour);
    return () => { window.removeEventListener("beforeinstallprompt", guardar); window.removeEventListener("abrir-tour", abrirTour); };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!ler(VISTO)) { setModo("tour"); return; }
      if (!ler(CONVITE) && !instalado() && listarLeituras().length >= 2) setModo("convite");
    }, 1200);
    return () => clearTimeout(t);
  }, [caminho]);

  if (!modo) return null;
  const fechar = () => { marcar(VISTO); if (modo === "convite") marcar(CONVITE); setModo(null); };
  const ultimo = passo === PASSOS.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/35 backdrop-blur-[2px] p-3" onClick={fechar}>
      <div role="dialog" aria-modal="true" aria-label={modo === "tour" ? "Boas-vindas" : "Instalar o app"} onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[28rem] rounded-3xl bg-[var(--superficie)] shadow-[0_20px_60px_-10px_rgb(0_0_0/0.5)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] player-entrada">
        {modo === "convite" ? (
          <>
            <p className="font-serif text-[1.4rem] font-semibold leading-tight">Tenha o boletim na tela inicial</p>
            <p className="mt-2 text-[var(--suave)]">Você já leu alguns boletins. Instale o app e receba um aviso quando sair a edição do dia.</p>
            <Instalar evento={evento} aoFim={fechar} />
            <button type="button" onClick={fechar} className="mt-3 w-full py-2 text-sm text-[var(--suave)] cursor-pointer">Agora não</button>
          </>
        ) : (
          <>
            <div className="flex gap-1.5" aria-hidden>{[...PASSOS, null].map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= passo ? "bg-[var(--tinta)]" : "bg-[var(--fio)]"}`} />)}</div>
            {ultimo ? (
              <>
                <p className="mt-5 font-serif text-[1.4rem] font-semibold leading-tight">Receba todo dia</p>
                <p className="mt-2 text-[var(--suave)]">Instale como app e ative o aviso. É grátis e você pode desligar quando quiser.</p>
                <Instalar evento={evento} aoFim={fechar} />
              </>
            ) : (
              <>
                <p className="mt-5 font-serif text-[1.4rem] font-semibold leading-tight">{PASSOS[passo].titulo}</p>
                <p className="mt-2 leading-relaxed">{PASSOS[passo].texto}</p>
                {passo === 3 && <Link href="/representantes" onClick={fechar} className="mt-3 inline-block text-sm underline underline-offset-4">Ver meus representantes agora</Link>}
              </>
            )}
            <div className="mt-6 flex items-center justify-between">
              <button type="button" onClick={fechar} className="text-sm text-[var(--suave)] py-2 cursor-pointer">{ultimo ? "Fechar" : "Pular"}</button>
              {!ultimo && <button type="button" onClick={() => setPasso((p) => p + 1)} className="rounded-xl bg-[var(--tinta)] text-[var(--papel)] px-5 py-2.5 font-medium cursor-pointer">{passo === 0 ? "Começar" : "Próximo"}</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
