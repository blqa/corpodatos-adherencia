// Arma assets/vendor/tailwind.css y assets/vendor/iconos.css, para que el Monitor no tenga que fabricarlos cada vez que se abre.
// Hay que correrlo cuando una página del panel use una clase de Tailwind que antes no usaba nadie. Uso:
//   npm i tailwindcss@3.4.17 @phosphor-icons/web@2.1.2   (en otra carpeta)
//   node herramientas/rapido/armar.mjs <esa carpeta>
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url)), sale = resolve(aqui, '../../assets/vendor'), mod = resolve(process.argv[2], 'node_modules');
execFileSync('node', [`${mod}/tailwindcss/lib/cli.js`, '-c', `${aqui}/tailwind.config.cjs`, '-i', `${aqui}/entrada.css`, '-o', `${sale}/tailwind.css`, '--minify'], { stdio: 'inherit' });
// Solo los tres grosores de icono que se usan: normal, ph-bold y ph-fill. Con todos sus iconos, para poder usar cualquiera.
mkdirSync(`${sale}/iconos`, { recursive: true });
let css = '/* Phosphor Icons 2.1.2, licencia MIT (ver LICENCIAS.txt) */\n';
for (const [peso, letra] of [['regular', 'Phosphor'], ['bold', 'Phosphor-Bold'], ['fill', 'Phosphor-Fill']]) {
    copyFileSync(`${mod}/@phosphor-icons/web/src/${peso}/${letra}.woff2`, `${sale}/iconos/${letra}.woff2`);
    css += readFileSync(`${mod}/@phosphor-icons/web/src/${peso}/style.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/src:[\s\S]*?;/, `src: url("iconos/${letra}.woff2") format("woff2");`).replace(/\s+/g, ' ').replace(/ ?([{}:;,]) ?/g, (m, c) => c === ':' ? m.trim() : c).replace(/;}/g, '}') + '\n';
}
writeFileSync(`${sale}/iconos.css`, css);
