import type { NextConfig } from "next";

// Voz gratuita do leitor (sherpa-onnx): biblioteca nativa, fica fora do empacotamento
// e seus arquivos .so vão junto das rotas de áudio.
const nativos = ["./node_modules/sherpa-onnx-node/**", "./node_modules/sherpa-onnx-linux-x64/**"];
const nextConfig: NextConfig = {
  serverExternalPackages: ["sherpa-onnx-node"],
  outputFileTracingIncludes: { "/api/audio/[data]": nativos, "/api/cron/audio": nativos },
};
export default nextConfig;
