"use client";
export default function ReverTour() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("abrir-tour"))}
      className="rounded-xl border border-[var(--fio)] px-4 py-2.5 text-sm font-medium cursor-pointer hover:bg-[var(--acento-fundo)]">
      Rever o tour do site
    </button>
  );
}
