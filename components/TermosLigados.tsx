"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Def = Record<string, string>;

/** Mostra a definição quando a pessoa toca num termo sublinhado (pontilhado) do boletim. */
export default function TermosLigados({ defs }: { defs: Def }) {
  const [termo, setTermo] = useState<string | null>(null);

  useEffect(() => {
    const clique = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".termo-ligado");
      if (!b) return;
      document.querySelectorAll(".termo-ligado[aria-expanded]").forEach((x) => x.removeAttribute("aria-expanded"));
      b.setAttribute("aria-expanded", "true");
      setTermo(b.dataset.termo ?? null);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setTermo(null); };
    document.addEventListener("click", clique);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", clique); document.removeEventListener("keydown", esc); };
  }, []);

  useEffect(() => {
    if (!termo) document.querySelectorAll(".termo-ligado[aria-expanded]").forEach((x) => x.removeAttribute("aria-expanded"));
  }, [termo]);

  if (!termo || !defs[termo]) return null;
  return (
    <div role="dialog" aria-label={`Significado de ${termo}`} data-sem-glossario
      className="fixed z-50 inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] sm:bottom-6 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[32rem] max-h-[60vh] overflow-y-auto rounded-2xl bg-[var(--superficie)] border border-[var(--fio)] shadow-[0_12px_40px_-8px_rgb(0_0_0/0.4)] p-4 player-entrada">
      <div className="flex items-start justify-between gap-3">
        <p className="font-serif text-[1.2rem] font-semibold">{termo}</p>
        <button type="button" onClick={() => setTermo(null)} aria-label="Fechar" className="-mr-2 -mt-2 w-10 h-10 grid place-items-center rounded-full hover:bg-[var(--acento-fundo)] cursor-pointer">✕</button>
      </div>
      <p className="mt-1 font-serif leading-relaxed">{defs[termo]}</p>
      <Link href={`/glossario?q=${encodeURIComponent(termo)}`} onClick={() => setTermo(null)} className="mt-3 inline-block text-sm underline underline-offset-4">Ver no glossário</Link>
    </div>
  );
}
