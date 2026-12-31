// Arma assets/rb/ con las piezas de React Bits (https://github.com/DavidHDev/react-bits) que usa omt.js.
//   git clone --depth 1 https://github.com/DavidHDev/react-bits ../react-bits
//   npm i preact esbuild --prefix <carpeta>
//   node armar.mjs <carpeta de react-bits> <carpeta con node_modules>
// Las piezas no se modifican, salvo que no piden letras de fuera y que los fondos usan un requestAnimationFrame a 30 cuadros por segundo.
import { createRequire } from 'node:module'; import { readFile, rm, writeFile, readdir } from 'node:fs/promises'; import path from 'node:path';
const [rb, nm] = process.argv.slice(2).map((p) => path.resolve(p)), aqui = import.meta.dirname, sale = path.join(aqui, '../../assets/rb'), pide = createRequire(path.join(nm, 'x.js')), { build } = pide('esbuild');
const plug = { name: 'omt', setup(b) {
    b.onResolve({ filter: /^rb\// }, (a) => ({ path: path.join(rb, 'src/content', a.path.slice(3)) }));
    b.onResolve({ filter: /^react(-dom)?$/ }, () => b.resolve('preact/compat', { kind: 'import-statement', resolveDir: nm }));
    b.onLoad({ filter: /\.css$/ }, async (a) => ({ loader: 'js', contents: `const s = document.createElement('style'); s.textContent = ${JSON.stringify((await b.esbuild.transform((await readFile(a.path, 'utf8')).replace(/@import[^;]*;(?=\s*\n)/g, ''), { loader: 'css', minify: true })).code)}; document.head.${a.path.includes('src/content') ? 'prepend' : 'append'}(s);` }));
    b.onLoad({ filter: /src\/content\/Backgrounds\/.*\.jsx$/ }, async (a) => ({ loader: 'jsx', contents: `import { rafLento as __raf, cafLento as __caf } from ${JSON.stringify(path.join(aqui, 'nucleo.js'))};\n` + (await readFile(a.path, 'utf8')).replace(/\brequestAnimationFrame\(/g, '__raf(').replace(/\bcancelAnimationFrame\(/g, '__caf(') }));
} };
await rm(sale, { recursive: true, force: true });
const lic = `/*! React Bits (reactbits.dev) · Copyright (c) 2026 David Haz · MIT + Commons Clause, ver assets/rb/LICENCIA.txt · Preact · Copyright (c) 2015-present Jason Miller · MIT */`;
await build({ entryPoints: [path.join(aqui, 'omt.js')], outdir: sale, bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', jsx: 'automatic', jsxImportSource: 'preact', nodePaths: [path.join(nm, 'node_modules')], banner: { js: lic }, chunkNames: '[name]-[hash]', plugins: [plug] });
await writeFile(path.join(sale, 'LICENCIA.txt'), `Las piezas de esta carpeta vienen de React Bits: https://github.com/DavidHDev/react-bits\nSe usan como parte de omt.godsplan.dev; no se venden ni se reparten por separado.\n\n${await readFile(path.join(rb, 'LICENSE.md'), 'utf8')}\n\n----------\nPreact\n\n${await readFile(path.join(nm, 'node_modules/preact/LICENSE'), 'utf8')}`);
for (const f of await readdir(sale)) console.log(f, (await readFile(path.join(sale, f))).length);
