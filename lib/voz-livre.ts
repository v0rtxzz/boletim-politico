import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
// @ts-expect-error sem tipos publicados
import bz from "unbzip2-stream";
import * as tar from "tar-stream";
import { createRequire } from "node:module";

/**
 * Voz gratuita, gerada no próprio servidor: Piper (voz "faber", pt-BR, licença CC0)
 * rodando com sherpa-onnx. Não depende de chave de API. O modelo (~60 MB) é baixado
 * do GitHub na primeira vez e fica em /tmp enquanto a função estiver "quente".
 */

const URL_MODELO = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-pt_BR-faber-medium.tar.bz2";
const DIR = "/tmp/piper-faber";
const ONNX = "pt_BR-faber-medium.onnx";
export const ID_VOZ_LIVRE = "piper/pt_BR-faber-medium";

type Tts = { sampleRate: number; generate(o: { text: string; sid: number; speed: number }): { samples: Float32Array; sampleRate: number } };
let tts: Tts | null = null;
let baixando: Promise<void> | null = null;

/** Mantém só o necessário: o modelo, os tokens e os dados de pronúncia do português. */
function manter(rel: string) {
  if (rel === ONNX || rel === "tokens.txt") return true;
  if (!rel.startsWith("espeak-ng-data/") || rel.startsWith("espeak-ng-data/voices")) return false;
  return !rel.endsWith("_dict") || rel.endsWith("/pt_dict");
}

async function baixarModelo() {
  if (fs.existsSync(path.join(DIR, "pronto"))) return;
  const r = await fetch(URL_MODELO);
  if (!r.ok || !r.body) throw new Error(`modelo de voz indisponível (${r.status})`);
  const ex = tar.extract();
  ex.on("entry", (h, st, next) => {
    const rel = h.name.split("/").slice(1).join("/");
    if (h.type !== "file" || !manter(rel)) { st.on("end", next); st.resume(); return; }
    const f = path.join(DIR, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    st.pipe(fs.createWriteStream(f)).on("finish", next).on("error", next);
  });
  await new Promise<void>((ok, erro) => {
    Readable.fromWeb(r.body as import("node:stream/web").ReadableStream).pipe(bz()).on("error", erro).pipe(ex).on("finish", ok).on("error", erro);
  });
  fs.writeFileSync(path.join(DIR, "pronto"), "1");
}

async function carregar(): Promise<Tts> {
  if (tts) return tts;
  baixando ??= baixarModelo().catch((e) => { baixando = null; throw e; });
  await baixando;
  const require = createRequire(import.meta.url);
  const sherpa = require("sherpa-onnx-node") as { OfflineTts: new (c: unknown) => Tts };
  tts = new sherpa.OfflineTts({
    model: {
      vits: { model: path.join(DIR, ONNX), tokens: path.join(DIR, "tokens.txt"), dataDir: path.join(DIR, "espeak-ng-data") },
      numThreads: 2, provider: "cpu", debug: false,
    },
    maxNumSentences: 1,
  });
  return tts;
}

export const TAXA_LIVRE = 22050;

/** Sintetiza o texto e devolve PCM 16 bits mono a 22 050 Hz. */
export async function sintetizarLivre(texto: string): Promise<Int16Array> {
  const motor = await carregar();
  const { samples } = motor.generate({ text: texto, sid: 0, speed: 1.0 });
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}
