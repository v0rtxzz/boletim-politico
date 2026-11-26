"use client";
import { useState } from "react";

/** Botão para pedir uma explicação curta por IA de um termo que não está no glossário. */
export default function ExplicarIA({ termo }: { termo: string }) {
  const [estado, setEstado] = useState<"parado" | "carregando" | "ok" | "nada">("parado");
  const [texto, setTexto] = useState("");
  if (termo.trim().length < 2) return null;
  const pedir = async () => {
    setEstado("carregando");
    try {
      const j = (await (await fetch(`/api/glossario/ia?q=${encodeURIComponent(termo)}`)).json()) as { definicao: string | null };
      if (j.definicao) { setTexto(j.definicao); setEstado("ok"); } else setEstado("nada");
    } catch { setEstado("nada"); }
  };
  if (estado === "ok") return (
    <div className="mt-4 rounded-2xl bg-[var(--superficie)] shadow-[var(--sombra)] px-4 py-4">
      <p className="font-serif text-[1.2rem] font-semibold">{termo}</p>
      <p className="mt-1 font-serif leading-relaxed">{texto}</p>
      <p className="mt-2 text-xs text-[var(--suave)]">Explicação gerada por IA, ainda não revisada. Pode conter imprecisões.</p>
    </div>
  );
  if (estado === "nada") return <p className="mt-4 text-sm text-[var(--suave)]">Não encontramos uma explicação para “{termo}”. Tente uma grafia mais curta.</p>;
  return (
    <button type="button" onClick={pedir} disabled={estado === "carregando"}
      className="mt-4 rounded-xl border border-[var(--fio)] px-4 py-2.5 text-sm font-medium cursor-pointer hover:bg-[var(--acento-fundo)] disabled:opacity-60">
      {estado === "carregando" ? "Gerando explicação…" : `Explicar “${termo}” com IA`}
    </button>
  );
}
