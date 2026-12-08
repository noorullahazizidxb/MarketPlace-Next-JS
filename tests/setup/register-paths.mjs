// Lets `node --test` load app modules the way the Next bundler does:
// resolves the `@/` alias to `src/` and extensionless imports to `.ts`/`.tsx`,
// and compiles `.tsx` (JSX) with the project's own TypeScript, so component
// tests can render with react-dom/server. Plain `.ts` is type-stripped by Node.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const SRC_DIR = fileURLToPath(new URL("../../src/", import.meta.url));
const CANDIDATE_SUFFIXES = [".ts", ".tsx", "/index.ts", "/index.tsx"];
const TSX_OPTIONS = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
  esModuleInterop: true,
};

/** react/jsx-runtime is CommonJS, so ESM can only take its default export reliably. */
function toDefaultJsxRuntimeImport(code) {
  return code.replace(/import \{([^}]*)\} from "react\/jsx-runtime";/, (_, names) => {
    const bindings = names.split(",").map((n) => n.trim().replace(/\s+as\s+/, ": ")).join(", ");
    return `import __jsxRuntime from "react/jsx-runtime";\nconst { ${bindings} } = __jsxRuntime;`;
  });
}

function withTsExtension(fileUrl) {
  const path = fileURLToPath(fileUrl);
  if (existsSync(path) && !path.endsWith("/")) return fileUrl;
  for (const suffix of CANDIDATE_SUFFIXES) {
    if (existsSync(path + suffix)) return pathToFileURL(path + suffix).href;
  }
  return fileUrl;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(withTsExtension(pathToFileURL(SRC_DIR + specifier.slice(2)).href), context);
    }
    const parent = context.parentURL ?? "";
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && parent.startsWith("file:") && !parent.includes("/node_modules/")) {
      const target = new URL(specifier, parent).href;
      const resolved = withTsExtension(target);
      if (resolved !== target) return nextResolve(resolved, context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const source = readFileSync(fileURLToPath(url), "utf8");
    const { outputText } = ts.transpileModule(source, { compilerOptions: TSX_OPTIONS, fileName: fileURLToPath(url) });
    return { format: "module", source: toDefaultJsxRuntimeImport(outputText), shortCircuit: true };
  },
});
