import { build } from "esbuild";

build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  outfile: "build/main.js",
  target: "es2020",
  format: "esm",
  treeShaking: false,
}).catch(() => process.exit(1));
