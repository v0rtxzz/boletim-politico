"use client";
import { useEffect, useState } from "react";

/**
 * Barra fina no topo, só para quem ainda não instalou: explica como colocar o boletim
 * na tela inicial (passo a passo no iPhone; botão direto no Android/Chrome).
 * Pode ser dispensada; volta a aparecer depois de 14 dias.
 */
type Instalacao = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };
const CHAVE = "barra-instalar-fechada";
const PRAZO = 14 * 864e5;

const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ehSafari = () => /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|Line|GSA/.test(navigator.userAgent);
const instalado = () => matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

const Compartilhar = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="ícone Compartilhar" className="inline -mt-1">
    <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
  </svg>
);

export default function BarraInstalar() {
  const [visivel, setVisivel] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [evento, setEvento] = useState<Instalacao | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (instalado()) return;
    try { if (Date.now() - Number(localStorage.getItem(CHAVE) ?? 0) < PRAZO) return; } catch {}
    setIos(ehIOS());
    setVisivel(true);
    const guardar = (e: Event) => { e.preventDefault(); setEvento(e as Instalacao); };
    const sumir = () => setVisivel(false);
    window.addEventListener("beforeinstallprompt", guardar);
    window.addEventListener("appinstalled", sumir);
    return () => { window.removeEventListener("beforeinstallprompt", guardar); window.removeEventListener("appinstalled", sumir); };
  }, []);

  if (!visivel) return null;
  const fechar = () => { try { localStorage.setItem(CHAVE, String(Date.now())); } catch {} setVisivel(false); };
  const instalar = async () => {
    if (!evento) { setAberta((v) => !v); return; }
    await evento.prompt();
    setEvento(null);
  };

  return (
    <div role="region" aria-label="Instalar o app" className="mx-auto max-w-[42rem] px-5 pt-2">
      <div className="rounded-2xl border border-[var(--fio)] bg-[var(--superficie)] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" width={32} height={32} className="rounded-lg shrink-0" />
          <p className="flex-1 min-w-0 text-sm leading-snug">
            <strong className="font-semibold">Tenha o boletim como app</strong>
            <span className="text-[var(--suave)]"> na tela inicial.</span>
          </p>
          <button type="button" onClick={instalar} aria-expanded={evento ? undefined : aberta}
            className="shrink-0 rounded-full bg-[var(--tinta)] text-[var(--papel)] px-3.5 py-1.5 text-sm font-medium cursor-pointer active:scale-[0.97] transition-transform">
            {evento ? "Instalar" : aberta ? "Ocultar" : "Como?"}
          </button>
          <button type="button" onClick={fechar} aria-label="Dispensar" className="shrink-0 -mr-1.5 w-8 h-8 grid place-items-center rounded-full text-[var(--suave)] hover:bg-[var(--acento-fundo)] cursor-pointer text-lg leading-none">×</button>
        </div>
        {aberta && (
          <ol className="mt-2.5 mb-1 ml-11 list-decimal pl-4 space-y-1 text-sm leading-relaxed">
            {ios ? (
              <>
                {!ehSafari() && <li>Abra este site no <strong>Safari</strong> (o app de navegador da Apple).</li>}
                <li>Toque em <strong>Compartilhar</strong> <Compartilhar /> na barra do Safari (embaixo ou no topo; se não aparecer, toque em <strong>⋯</strong>).</li>
                <li>Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                <li>Confirme em <strong>Adicionar</strong>. Depois, abra o boletim pelo novo ícone.</li>
              </>
            ) : (
              <>
                <li>Abra o menu do navegador (<strong>⋮</strong>, no canto de cima).</li>
                <li>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
                <li>Confirme. Depois, abra o boletim pelo novo ícone.</li>
              </>
            )}
          </ol>
        )}
      </div>
    </div>
  );
}
