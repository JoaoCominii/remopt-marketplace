import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera build standalone para otimizar o tamanho da imagem Docker em produção
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
