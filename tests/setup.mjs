// Позволяет запускать тесты встроенным `node --test` без сборщика и новых зависимостей:
// понимает пути "@/...", импорты без расширения и переводит TypeScript в JavaScript.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SRC = new URL('../src/', import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isAlias = specifier.startsWith('@/');
    const isRelative = specifier.startsWith('.') && !context.parentURL?.includes('/node_modules/');
    if (isAlias || isRelative) {
      const base = isAlias
        ? new URL(specifier.slice(2), SRC)
        : new URL(specifier, context.parentURL);
      const path = fileURLToPath(base);
      for (const candidate of [`${path}.ts`, `${path}.tsx`, `${path}/index.ts`]) {
        if (existsSync(candidate)) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (!/\.tsx?$/.test(url)) return nextLoad(url, context);
    const fileName = fileURLToPath(url);
    const { outputText } = ts.transpileModule(readFileSync(fileName, 'utf8'), {
      fileName,
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
