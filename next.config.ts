import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1];
// NEXT_PUBLIC_BASE_PATH wins (e.g. "/cdr" for jnuhpsy.com/cdr); otherwise fall
// back to the repository name used by <owner>.github.io/<repo>.
const basePath = isGitHubPages
  ? (process.env.NEXT_PUBLIC_BASE_PATH ??
    (repositoryName ? `/${repositoryName}` : ""))
  : "";

const nextConfig: NextConfig = {
  ...(isGitHubPages
    ? {
        output: "export",
        basePath,
        assetPrefix: basePath,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
