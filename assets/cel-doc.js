// =====================================================================
// DOCUMENTO OMT EN TELÉFONO: las tablas se vuelven tarjetas que caben en la pantalla.
// Solo dibuja; el contenido es el mismo de la vista de computadora. Mientras editas se usa la vista normal.
// =====================================================================
import { SECCIONES_ASESOR, SECCIONES_SUPER, barra, colorBarra, esCel, esc, iniciales, mq, vibrar } from "./cel.js?v=20261225d";
import { comidasPuestas, datosDia, deMin, esCatalogo, fechasRol, isoDe, nombreDeRol, turnoDe, usarRol } from "./horarios.js?v=20261225d";
import { htmlHorariosCel, htmlLibresCel } from "./cel-horarios.js?v=20261225d";

const plano = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
const SECC = [['scripts', 'Scripts', 'ph-chat-text'], ['autenticacion', 'Autenticación', 'ph-shield-check'], ['directorio', 'Directorio', 'ph-address-book'], ['rol', 'Rol', 'ph-calendar-dots'],
    ['adherencia', 'Adherencia', 'ph-calendar-check'], ['productividad', 'Productividad', 'ph-trophy'], ['aplicativos', 'Aplicativos', 'ph-app-window']];
const nada = (t) => `<p class="empty">${t}</p>`;
const corta = (m) => deMin(m).replace(/^0/, '');
const propio = (t) => String(t || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());

export function crearCelDoc(d) {
    let cont = null, chips = null, nav = null, navPanel = null, dia = null, abiertas = new Set(), ultimo = null;

    // ---------- Texto: enlaces, teléfonos y lo que buscaste ----------
    const marca = (html) => { const t = d.busca().trim(); if (!t) return html; return html.replace(new RegExp('(>[^<]*?|^[^<]*?)(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '$1<mark>$2</mark>'); };
    const texto = (s) => marca(esc(s)).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    /** Convierte "55 2581 3344", "800 227 7700" o "*264" en algo que se toca para llamar */
    const llamar = (s) => esc(s).replace(/\*\d{2,4}(?!\d)|\(?\d{2,3}\)?[ \d]{7,12}\d/g, (n) => {
        const num = n.startsWith('*') ? n : n.replace(/\D/g, ''); if (!n.startsWith('*') && num.length !== 10) return n;
        return `<a class="cel-tel" href="tel:${num}"><i class="ph-fill ph-phone"></i>${n.trim()}</a>`;
    });
    const coincide = (f) => { const t = plano(d.busca()); return !t || plano(f.join(' ')).includes(t); };
    const det = (id, cab, cuerpo, abierta, cls = '') => `<details class="cel-det ${cls}" data-id="${esc(id)}" ${abierta ? 'open' : ''}><summary>${cab}<i class="ph-bold ph-caret-down cel-flecha"></i></summary><div class="cel-det-c">${cuerpo}</div></details>`;
    const abre = (id, def = false) => d.busca().trim() ? true : (abiertas.has(id) || (def && !abiertas.has('!' + id)));

    // ---------- Contenido fijo ----------
    const scripts = (D) => {
        const L = D.scripts.map((s, i) => ({ s, i })).filter(({ s }) => coincide(s));
        return L.map(({ s, i }) => det('s' + i, `<b class="min-w-0 flex-1">${marca(esc(s[0]))}</b>`, `<p class="script-txt">${texto(s[1])}</p>${s[2] ? `<p class="cel-aviso"><i class="ph-fill ph-warning"></i>${esc(s[2])}</p>` : ''}
            <button type="button" class="btn btn-secondary w-full" data-copiar="${i}"><i class="ph-bold ph-copy"></i> Copiar</button>`, abre('s' + i))).join('') || nada('Nada coincide con tu búsqueda.');
    };
    const autenticacion = (D) => {
        const canal = (D2, f) => D2.slice(1).map((c, j) => f[j + 1] ? `<div class="cel-dato"><p>${esc(c)}</p><div>${texto(f[j + 1])}</div></div>` : '').join('');
        const a = D.aut.map((f, i) => ({ f, i })).filter(({ f }) => coincide(f)).map(({ f, i }) => det('a' + i, `<b class="min-w-0 flex-1">${marca(esc(f[0]))}</b>`, canal(D.autCab, f), abre('a' + i))).join('');
        const b = D.tipo.filter(coincide).map(f => `<div class="cel-caja cel-fila"><div class="flex items-start gap-3"><b class="min-w-0 flex-1">${marca(esc(f[0]))}</b><span class="chip ${plano(f[1]).startsWith('SUSP') ? 'chip-warn' : 'chip-brand'}">${esc(f[1])}</span></div><p>${texto(f[2])}</p></div>`).join('');
        return (a ? `<h2 class="cel-sub-t">Qué validar en cada trámite</h2>${a}` : '') + (b ? `<h2 class="cel-sub-t">Por tipo de línea corporativa</h2>${b}` : '') || nada('Nada coincide con tu búsqueda.');
    };
    const aplicativos = (D) => D.apps.filter(coincide).map(a => {
        const dentro = /^https?:\/\/(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(a[1] || '');
        return `<div class="cel-caja cel-fila"><div class="flex items-center gap-3"><span class="cel-ico" style="--k:var(--brand-text);--ks:var(--brand-soft)"><i class="ph-bold ph-${a[1] ? 'globe' : 'file-text'}"></i></span><b class="min-w-0 flex-1">${marca(esc(a[0]))}</b>
            ${a[1] ? `<a href="${esc(a[1])}" target="_blank" rel="noopener" class="btn ${dentro ? 'btn-secondary' : 'btn-primary'} btn-sm">Abrir</a>` : ''}</div>
            <p>${texto(a[2])}</p>${dentro ? '<p class="cel-chiquito"><i class="ph-bold ph-buildings"></i>Solo abre en la red de la oficina</p>' : ''}${a[3] ? `<p class="cel-chiquito"><i class="ph-bold ph-lock-key"></i>${esc(a[3])}</p>` : ''}</div>`;
    }).join('') || nada('Nada coincide con tu búsqueda.');
    const directorio = (D) => {
        const util = (v) => v && v !== '-' && v !== '–';
        // Un número solo es un botón; lo demás va en su renglón, con su encabezado
        const tarjeta = (cab, f) => {
            const solos = [], lineas = [];
            cab.slice(1).forEach((c, j) => {
                const v = String(f[j + 1] || '').trim(); if (!util(v)) return;
                if (/^(\*\d{2,4}|\(?\d{2,3}\)?[ \d]{7,12}\d)$/.test(v) && llamar(v).startsWith('<a')) solos.push(llamar(v));
                else lineas.push(`<p><span>${esc(c.replace(/\s*\/.*$/, ''))}</span> ${llamar(v).replace(/[\w.]+@[\w.]+\w/g, (m) => `<a href="mailto:${m.toLowerCase()}">${m.toLowerCase()}</a>`)}</p>`);
            });
            return `<div class="cel-caja cel-fila cel-dir"><b>${marca(esc(f[0]))}</b>${solos.length ? `<div class="flex flex-wrap gap-2">${solos.join('')}</div>` : ''}${lineas.join('')}</div>`;
        };
        const bloque = (t, cab, filas) => { const L = filas.filter(coincide); return L.length ? `<h2 class="cel-sub-t">${t}</h2>${L.map(f => tarjeta(cab, f)).join('')}` : ''; };
        return bloque('Áreas y servicios', D.dirCab, D.dir) + bloque('Regiones', D.regCab, D.reg) + bloque('Interregionales · ciclo 31 y 32', D.interCab, D.inter) || nada('Nada coincide con tu búsqueda.');
    };

    // ---------- Lo que llega de la hoja ----------
    const esMia = (f) => { const t = plano(f.join(' | ')); return d.claves.some(k => t.includes(plano(k))); };
    function rol(filas) {
        if (!usarRol(filas)) return null;
        const hoy = isoDe(new Date()), F = fechasRol(); if (!F.length) return null; if (!F.includes(dia)) dia = F.includes(hoy) ? hoy : F[0];
        const ids = filas.filter(f => f[0] && /\d/.test(f[0]) && f[1]).map(f => ({ id: String(f[0]).trim(), nombre: nombreDeRol(String(f[0]).trim()) || f[1] })), vistos = new Set();
        const equipo = ids.filter(p => !vistos.has(p.id) && vistos.add(p.id)), yo = equipo.find(p => p.id === String(d.claves[0] || ''))?.id || null, t = plano(d.busca());
        const f = new Date(dia + 'T12:00:00'), { gente, libres } = datosDia(equipo.filter(p => !t || plano(p.nombre).includes(t)), f, { limites: { comida: 30 }, nombre: (o) => o.nombre }), plan = comidasPuestas(gente, d.comidas(), dia).puestas;
        const tira = F.map(k => { const x = new Date(k + 'T12:00:00'), m = yo && turnoDe({ id: yo }, x); return `<button type="button" class="cel-d" data-dia="${k}" aria-pressed="${k === dia}" ${k === hoy ? 'data-hoy' : ''}><small>${k === hoy ? 'hoy' : x.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').slice(0, 3)}</small><b>${x.getDate()}</b><em>${m ? (m.libre ? 'Libre' : `${corta(m.ini).replace(':00', '')}–${corta(m.fin).replace(':00', '')}`) : ''}</em></button>`; }).join('');
        const i = filas.findIndex(esCatalogo), cat = i >= 0 ? filas.slice(i + 1).filter(f => f.some(Boolean) && coincide(f)) : [], cab = i >= 0 ? filas[i].map(plano) : [], col = (n) => cab.indexOf(n);
        const base = cat.map(f => `<div class="cel-base ${esMia(f) ? 'cel-p-mia' : ''}"><b>${esc(propio(nombreDeRol(String(f[col('ID')] || '').trim()) || f[col('NOMBRE')]))}</b><p class="tnum">${esc(f[col('ENTRADA')] || '')} a ${esc(f[col('SALIDA')] || '')} · descansa ${esc(String(f[col('DESCANSO')] || '').toLowerCase())}</p><span class="tnum"><i class="ph-fill ph-fork-knife"></i>${esc(f[col('COMIDA')] || '')}</span></div>`).join('');
        return `<div class="cel-chips cel-dias">${tira}</div>${gente.length ? htmlHorariosCel({ gente, plan, yo, hoy: dia === hoy }) : nada('Nadie trabaja este día según el rol.')}${htmlLibresCel(libres)}
            ${base ? `<h2 class="cel-sub-t">Horario base y comidas</h2><section class="cel-caja overflow-hidden">${base}</section>` : ''}`;
    }
    const COD = { A: 'Asistió', R: 'Retardo', F: 'Falta', D: 'Descanso', V: 'Vacaciones', J: 'Justificada', I: 'Incapacidad' }, DS = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'];
    function adherencia(filas, cuando) {
        const cab = filas[0] || [], esDia = cab.map(c => /^(?:(lun|mar|mie|jue|vie|sab|dom)\w*\.?\s+)?(\d{1,2})$/i.exec(plano(c))), dias = esDia.map((m, i) => m && i ? { i, n: +m[2], ds: m[1] ? DS.indexOf(m[1].slice(0, 3)) : -1 } : null).filter(Boolean);
        if (dias.length < 5) return null;
        const base = cuando ? new Date(cuando) : new Date(); dias.forEach(x => { if (x.ds < 0) x.ds = (new Date(base.getFullYear(), base.getMonth(), x.n).getDay() + 6) % 7; });
        const otros = cab.map((c, i) => ({ c, i })).filter(({ c, i }) => i && c && !esDia[i]), usados = new Set();
        const gente = filas.slice(1).filter(f => f[0] && dias.some(x => f[x.i]) && coincide([f[0]])); if (!gente.length) return nada('Nadie coincide con tu búsqueda.');
        gente.sort((a, b) => esMia(b) - esMia(a));
        const cal = (f) => `<div class="cel-cal"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${'<i></i>'.repeat(dias[0].ds)}${dias.map(x => { const v = plano(f[x.i]); if (COD[v]) usados.add(v); return `<div class="${v ? 'cod-' + (COD[v] ? v : 'D') : 'cel-cal-0'}" ${v ? `aria-label="${x.n}: ${COD[v] || v}"` : ''}><small>${x.n}</small>${esc(v)}</div>`; }).join('')}</div>`;
        const L = gente.map((f, n) => { const mia = esMia(f), id = 'h' + f[0]; return det(id, `<span class="avatar avatar-sm">${esc(iniciales(nombreCorto(f[0])))}</span><span class="min-w-0 flex-1"><b class="block truncate">${mia ? 'Tú' : esc(nombreCorto(f[0]))}</b><small class="tnum">${otros.map(({ c, i }) => `${esc(f[i] || '0')} ${esc(f[i] === '1' ? c.toLowerCase().replace(/s$/, '') : c.toLowerCase())}`).join(' · ')}</small></span>`, cal(f), abre(id, mia || (n === 0 && !d.claves.length)), mia ? 'cel-p-mia' : ''); }).join('');
        return L + `<div class="cel-leyenda">${Object.entries(COD).filter(([k]) => usados.has(k)).map(([k, t]) => `<span><b class="cod cod-${k}">${k}</b>${t}</span>`).join('')}</div>`;
    }
    /** "TORRES AVILA ALEJANDRA" → "Alejandra Torres" (los nombres de la hoja vienen por apellidos) */
    const nombreCorto = (t) => { const p = String(t).trim().split(/\s+/); return p.length >= 3 && t === t.toUpperCase() ? propio(`${p[2]} ${p[0]}`) : propio(t); };
    function productividad(filas) {
        const cab = filas[0] || [], P = cab.map(plano), iN = P.findIndex(c => c === 'ASESOR' || c === 'NOMBRE'), iP = P.findIndex(c => c.includes('PUNTAJE') || c === 'TOTAL'), iL = P.findIndex(c => c === 'LUGAR'), iS = P.findIndex(c => c.startsWith('SANCION'));
        if (iN < 0) return null;
        const sc = cab.map((c, i) => ({ c, i, m: /^score\s+(.+?)\s*\((\d+)\s*%\)$/i.exec(c.trim()) })).filter(x => x.m), resto = cab.map((c, i) => ({ c, i })).filter(({ c, i }) => c && ![iN, iP, iL, iS].includes(i) && !sc.some(x => x.i === i));
        const L = filas.slice(1).filter(f => f[iN] && f.some((v, i) => v && i !== iN) && coincide([f[iN]])); if (!L.length) return nada('Nadie coincide con tu búsqueda.');
        return L.map((f, n) => {
            const mia = esMia(f), id = 'p' + f[iN], sancion = iS >= 0 && f[iS] && !/^NO$/.test(plano(f[iS]));
            const cabeza = `<span class="cel-lugar-n" data-n="${esc(f[iL] || '')}">${esc(iL >= 0 ? f[iL] : n + 1)}</span><span class="min-w-0 flex-1"><b class="block truncate">${mia ? 'Tú' : esc(nombreCorto(f[iN]))}</b>${sancion ? '<small class="c-danger font-semibold">Con sanción</small>' : `<small class="tnum">${resto.slice(0, 1).map(({ c, i }) => `${esc(f[i] || '0')} ${esc(c.toLowerCase())}`).join('')}</small>`}</span>${iP >= 0 ? `<b class="cel-pts tnum">${esc(f[iP] || '—')}</b>` : ''}`;
            const cuerpo = `<div class="cel-datos">${resto.map(({ c, i }) => `<div><p>${esc(c)}</p><b class="tnum">${esc(f[i] || '—')}</b></div>`).join('')}</div>${sc.length ? `<div class="cel-barras">${sc.map(x => { const v = Math.max(0, Math.min(100, parseFloat(f[x.i]) || 0)); return `<div><p><span>${esc(x.m[1])} <small>vale ${x.m[2]}%</small></span><b class="tnum">${esc(f[x.i] || '—')}</b></p><span class="cel-f-barra"><i style="width:${v}%"></i></span></div>`; }).join('')}</div>` : ''}`;
            return det(id, cabeza, cuerpo, abre(id, mia), mia ? 'cel-p-mia' : '');
        }).join('');
    }
    /** Si la hoja cambia de columnas y no se reconoce, cada fila sale como tarjeta con sus encabezados */
    const generica = (filas) => { const cab = filas[0] || []; return filas.slice(1).filter(f => f.some(Boolean) && coincide(f)).map(f => `<div class="cel-caja cel-fila ${esMia(f) ? 'cel-p-mia' : ''}"><b>${esc(f.find(v => /[a-z]{3}/i.test(v)) || f[0])}</b><div class="cel-datos">${f.map((v, i) => v && cab[i] ? `<div><p>${esc(cab[i])}</p><b class="tnum">${esc(v)}</b></div>` : '').join('')}</div></div>`).join('') || nada('Nada coincide con tu búsqueda.'); };
    function diaria(sec) {
        const x = d.diarios[sec]; if (x === undefined) return '<div class="empty"><span class="spinner spinner-lg"></span></div>';
        let filas = []; try { filas = JSON.parse(x?.filas || '[]'); } catch (e) {} if (!x || !filas.length) return `<div class="empty"><i class="ph ph-cloud-slash"></i>Todavía no se ha copiado desde la hoja.<br><span class="text-[13px]">Se copia todos los días a las 12:00.</span></div>`;
        return (sec === 'rol' ? rol(filas) : (sec === 'adherencia' ? adherencia(filas, x.actualizado) : productividad(filas))) || generica(filas);
    }

    // ---------- Armado ----------
    function armar() {
        const donde = document.querySelector('.page-inner');
        chips = document.createElement('nav'); chips.className = 'cel-chips cel-doc-menu'; chips.setAttribute('aria-label', 'Secciones del documento');
        chips.innerHTML = SECC.map(([id, t, ic]) => `<button type="button" class="cel-chip" data-sec="${id}"><i class="ph-bold ${ic}"></i>${t}</button>`).join('');
        document.querySelector('.topbar').after(chips);
        cont = document.createElement('div'); cont.id = 'cel-doc'; donde.append(cont);
        chips.addEventListener('click', (e) => { const b = e.target.closest('[data-sec]'); if (!b) return; vibrar(); d.mostrar(b.dataset.sec); scrollTo(0, 0); });
        cont.addEventListener('click', (e) => {
            const c = e.target.closest('[data-copiar]'); if (c) { vibrar(); window.copiar(+c.dataset.copiar); return; }
            const x = e.target.closest('[data-dia]'); if (x) { vibrar(); dia = x.dataset.dia; pintar(ultimo); }
        });
        cont.addEventListener('toggle', (e) => { const id = e.target.dataset?.id; if (!id || d.busca().trim()) return; if (e.target.open) { abiertas.add(id); abiertas.delete('!' + id); } else { abiertas.delete(id); abiertas.add('!' + id); } }, true);
        document.documentElement.classList.add('cel-doc-listo');
    }
    // El supervisor y el asesor tienen barras distintas; la del supervisor aparece cuando se confirma su sesión
    function barraDe() {
        const panel = d.esPanel(); if (nav && panel === navPanel) return; if (nav) nav.quitar(); navPanel = panel;
        nav = barra({ items: panel ? SECCIONES_SUPER('super/') : SECCIONES_ASESOR, activo: 'documento', alTocar: (id) => { if (id !== 'documento') return false; scrollTo({ top: 0, behavior: 'smooth' }); return true; } });
    }
    function pintar(sec, editando = false) {
        ultimo = sec; if (!cont) return; const cel = esCel(); barraDe(); nav.ver(cel && !editando);
        cont.hidden = chips.hidden = !cel; document.documentElement.classList.toggle('cel-doc-listo', cel && !editando); if (!cel) return;
        chips.querySelectorAll('[data-sec]').forEach(b => { const si = b.dataset.sec === sec; if (si !== (b.getAttribute('aria-pressed') === 'true')) { b.setAttribute('aria-pressed', si); if (si) chips.scrollTo({ left: b.offsetLeft - (chips.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); } });
        if (editando) { cont.innerHTML = ''; cont.__h = ''; return; }
        colorBarra(); const D = d.datos(), html = `<div class="cel-pila cel-doc">${{ scripts, autenticacion, aplicativos, directorio }[sec]?.(D) ?? diaria(sec)}</div>`;
        if (cont.__h === html) return; const izq = cont.querySelector('.cel-dias')?.scrollLeft; cont.innerHTML = html; cont.__h = html;
        const t = cont.querySelector('.cel-dias'); if (t) { if (izq !== undefined) t.scrollLeft = izq; else { const p = t.querySelector('[aria-pressed="true"]'); if (p) t.scrollLeft = p.offsetLeft - 16; } }
    }
    const acomodar = () => { if (esCel() && !cont) armar(); if (ultimo) pintar(ultimo, d.editando()); };
    return { iniciar() { acomodar(); mq.addEventListener('change', acomodar); }, pintar };
}
