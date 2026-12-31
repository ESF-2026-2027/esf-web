import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Pas de fichier AGENTS.md (consignes pour assistants IA) généré par next dev ou next build.
  agentRules: false,
  experimental: {
    agentUpgrade: false
  }
};

export default nextConfig;
