import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  typescript: {
    // TODO: Remove after fixing visual-flow-builder type errors
    ignoreBuildErrors: true,
  },
  reactCompiler: false,
  turbopack: {},
  webpack: (config) => {
    // Windows case-insensitive FS can load duplicate React copies if paths differ only by casing
    // (e.g. `RPlus.Apps` vs `rplus.apps`). Force a single resolved instance.
    const baseDir =
      typeof __dirname === "string"
        ? __dirname
        : path.dirname(fileURLToPath(import.meta.url));
    const reactRoot = path.join(baseDir, "node_modules", "react");
    const reactDomRoot = path.join(baseDir, "node_modules", "react-dom");

    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      react: reactRoot,
      "react/jsx-runtime": path.join(reactRoot, "jsx-runtime.js"),
      "react/jsx-dev-runtime": path.join(reactRoot, "jsx-dev-runtime.js"),
      "react/compiler-runtime": path.join(reactRoot, "compiler-runtime.js"),
      "react-dom": reactDomRoot,
      "react-dom/client": path.join(reactDomRoot, "client.js"),
      "react-dom/server": path.join(reactDomRoot, "server.node.js"),
      "react-dom/server.browser": path.join(reactDomRoot, "server.browser.js"),
      "react-dom/server.edge": path.join(reactDomRoot, "server.edge.js"),
    };

    // If the repo is opened via junction/symlink, avoid resolving symlinked paths as separate modules.
    config.resolve.symlinks = false;

    return config;
  },
};

export default nextConfig;
