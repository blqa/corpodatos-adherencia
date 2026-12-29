// Prepara la extensión para entregarla. Se corre cada vez que cambia algo de extension/ o de las cuentas de la página:
//   node herramientas/extension.mjs            → actualiza comun.js y lista.json
//   node herramientas/extension.mjs <carpeta>  → además deja ahí una copia lista para la carpeta de red
//
//   background.js: solo se le pone el número de versión del manifiesto
//   comun.js   = la cuenta de las 8 horas, los excedentes y los horarios, copiados de assets/, para que digan lo mismo que la página
//   lista.json = la versión y la huella de cada archivo; con eso cada PC sabe que la copia de la red ya está completa
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), X = path.join(R, 'extension');
const lee = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n');
const suelto = (s) => s.replace(/^import .*$/gm, '').replace(/^export (?=const|let|function|class|async)/gm, '').trim();
const trozo = (f, de, a) => { const t = lee(f), i = t.indexOf(de), j = t.indexOf(a, i + 1); if (i < 0 || j < 0) throw new Error(`No encuentro «${i < 0 ? de : a}» en ${f}`); return suelto(t.slice(i, j)); };

const comun = `// ARCHIVO GENERADO por herramientas/extension.mjs con lo que ya usa la página (assets/). No se edita a mano.
globalThis.OMT = (() => {
const pad = (n) => String(n).padStart(2, '0');
const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); return \`\${pad(Math.floor(s / 60))}:\${pad(s % 60)}\`; };
const hhmm = (ms) => { const d = new Date(ms); return \`\${pad(d.getHours())}:\${pad(d.getMinutes())}\`; };
const durTxt = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? \`\${h} h\${m ? \` \${m} min\` : ''}\` : \`\${m} min\`; };

// ---------- assets/horarios.js ----------
const horarios = (() => {
${suelto(lee('assets/horarios.js'))}
return { usarRol, horarioDe, datosDia, comidasPuestas, isoDe, deMin };
})();

// ---------- assets/panel-vivo.js: cuentas y desconexiones ----------
const Regresos = { ver: () => null, poner() {} }; // en la extensión la hora de regreso ya queda registrada
${trozo('assets/panel-vivo.js', 'export const enPausa', '/** Horario de hoy según el ROL')}
${trozo('assets/panel-vivo.js', 'const NORM = {', '// ---------- Letrero al pasar el mouse')}

// ---------- assets/jornada.js ----------
const jornada = (() => {
${suelto(lee('assets/jornada.js'))}
return { jornadaDe, renglonJornada, partes, extraTxt };
})();

/** Todo lo de hoy de un asesor a partir de lo que guarda la extensión en esta PC. dentro: se ve su sesión de Touchpoint */
const miDia = (m, dentro, ahora = Date.now()) => {
    const ses = m.ses || {}, c = cuentas(m.ag, ses, m.cfg, ahora), enP = enPausa(ses);
    const desc = ses.primeraConexion ? desconexiones(m.regs, { ses, hoy: true, ahora, dentro, salida: m.turno?.salida }) : [];
    const J = jornada.jornadaDe({ entro: ses.primeraConexion, h: m.turno, c, desc, ahora, sigue: dentro || enP, ultimo: Math.max(ses.ultimaDesconexion || 0, m.visto || 0) });
    return { ses, c, enP, desc, J };
};

/** Lo que hay ahora mismo en la carpeta de donde Chrome lee la extensión: { version, completa }. null si no se alcanza. */
const leerCarpeta = async (f) => { const r = await fetch(chrome.runtime.getURL(f), { cache: 'no-store' }); if (!r.ok) throw new Error(f); return new Uint8Array(await r.arrayBuffer()); };
const huella = async (f, b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', /\\.(js|json|html)$/.test(f) ? b.filter(x => x !== 13) : b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function carpeta() {
    const json = async (f) => JSON.parse(new TextDecoder().decode(await leerCarpeta(f))); let version;
    try { version = (await json('manifest.json')).version; } catch (e) { return null; }
    try {
        const l = await json('lista.json'); if (l.version !== version) return { version, completa: false };
        for (const [f, h] of Object.entries(l.archivos)) if (await huella(f, await leerCarpeta(f)) !== h) return { version, completa: false };
        return { version, completa: true };
    } catch (e) { return { version, completa: false }; } // se está copiando
}
return { carpeta, mmss, hhmm, durTxt, enPausa, cuentas, desconexiones, miDia, ...horarios, ...jornada };
})();
`;
fs.writeFileSync(path.join(X, 'comun.js'), comun);

// background.js lleva su versión escrita, para darse cuenta si Chrome se quedó corriendo uno anterior
const { version } = JSON.parse(lee('extension/manifest.json')), bg = path.join(X, 'background.js'), t = fs.readFileSync(bg, 'utf8'), con = t.replace(/^const VERSION = '[^']*';$/m, `const VERSION = '${version}';`);
if (!con.includes(`const VERSION = '${version}';`)) throw new Error('No encuentro VERSION en background.js'); if (con !== t) fs.writeFileSync(bg, con);

// La huella no toma en cuenta los finales de línea: Windows o Git los pueden cambiar al copiar
const TEXTO = /\.(js|json|html)$/;
const huella = (f) => { let b = fs.readFileSync(path.join(X, f)); if (TEXTO.test(f)) b = b.filter(x => x !== 13); return crypto.createHash('sha256').update(b).digest('hex'); };
const archivos = {}, anda = (d) => fs.readdirSync(path.join(X, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach(e => { const f = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) anda(f); else if (f !== 'lista.json') archivos[f] = huella(f); });
anda('');
fs.writeFileSync(path.join(X, 'lista.json'), JSON.stringify({ version, archivos }, null, 1) + '\n');
if (process.argv[2]) { fs.rmSync(process.argv[2], { recursive: true, force: true }); fs.cpSync(X, process.argv[2], { recursive: true }); }
console.log('Extensión', version, '·', Object.keys(archivos).length, 'archivos');
