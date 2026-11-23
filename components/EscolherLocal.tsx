"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const CHAVE = "meu-local";

/** Escolha de estado e cidade, lembrada no aparelho. */
export default function EscolherLocal({ uf, municipio, municipios }: { uf?: string; municipio?: string; municipios: [string, string][] }) {
  const router = useRouter();
  const [u, setU] = useState(uf ?? "");

  useEffect(() => {
    if (uf) { try { localStorage.setItem(CHAVE, JSON.stringify({ uf, municipio: municipio ?? "" })); } catch {} return; }
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { uf: string; municipio: string } | null;
      if (s?.uf) router.replace(`/representantes?uf=${s.uf}${s.municipio ? `&municipio=${encodeURIComponent(s.municipio)}` : ""}`);
    } catch {}
  }, [uf, municipio, router]);

  const ir = (nu: string, nm = "") => router.push(`/representantes?uf=${nu}${nm ? `&municipio=${encodeURIComponent(nm)}` : ""}`);
  const sel = "rounded-xl border border-[var(--fio)] bg-[var(--superficie)] px-3.5 py-3 text-base w-full";
  return (
    <div className="mt-5 grid grid-cols-[6.5rem_1fr] gap-2">
      <select aria-label="Estado" className={sel} value={u} onChange={(e) => { setU(e.target.value); if (e.target.value) ir(e.target.value); }}>
        <option value="">Estado</option>
        {UFS.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <select aria-label="Cidade" className={sel} disabled={!uf || !municipios.length} value={municipio ?? ""} onChange={(e) => ir(uf!, e.target.value)}>
        <option value="">{uf ? "Escolha a cidade" : "Escolha o estado primeiro"}</option>
        {municipios.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
    </div>
  );
}
