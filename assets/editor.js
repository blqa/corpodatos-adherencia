// =====================================================================
// Editor del panel (supervisor y team leader): registros de pausas y sesión del día. Todo queda firmado con quien lo cambió.
// Lo usan super/dash.html y super/logs.html.
// Al editar/borrar/agregar una pausa de HOY también se ajustan los
// tiempos acumulados del asesor (lo que se ve en el monitor).
// Una desconexión se puede quitar (no se desconectó), corregir de hora o volver a poner.
// Cada cambio le avisa al asesor (ajustes.js).
// =====================================================================
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, increment, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { firmaDe, quienAjusto, SUPERVISOR_ID } from "./cuentas.js?v=20270101tm";
import { isoDia, sesionDeHoy } from "./dia-sesion.js?v=20270101f";
import { anotarAjuste, delDia, durLetra, horaTxt, ponerAjuste } from "./ajustes.js?v=20270101tm";
import { catDe, desconexiones, enPausa } from "./panel-vivo.js?v=20270101tm";

const TIPOS = {
    bath:    { label: 'Baño',    key: 'bath' },
    food:    { label: 'Comida',  key: 'food' },
    quality: { label: 'Calidad', key: 'quality' }
};
const ALIAS = { 'Baño': 'bath', 'Comida': 'food', 'Calidad': 'quality', bath: 'bath', food: 'food', quality: 'quality' };

const pad = (n) => String(n).padStart(2, '0');
const mmss = (s) => `${pad(Math.floor((s || 0) / 60))}:${pad((s || 0) % 60)}`;
const parseMMSS = (t) => { const p = String(t || '').trim().split(':'); if (p.length === 1) return (parseInt(p[0]) || 0) * 60; return (parseInt(p[0]) || 0) * 60 + (parseInt(p[1]) || 0); };
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hoyA = (hm) => { const [h, m] = hm.split(':'); const d = new Date(); d.setHours(+h, +m, 0, 0); return d.getTime(); };
const isoLocal = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const esMismoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const msDe = (f) => f?.toDate ? f.toDate().getTime() : (f instanceof Date ? f.getTime() : f);

const esQuitada = (r) => r.tipo_evento === 'SALIDA_ANULADA';
/** "de 8:16 a 9:51, 1 h 35 min" */
const txtDesc = (d) => d.fin ? `de ${horaTxt(d.ini)} a ${horaTxt(d.fin)}, ${durLetra(d.seg)}` : d.sigue ? `desde las ${horaTxt(d.ini)}, sigue fuera` : `a las ${horaTxt(d.ini)}, sin hora de regreso`;
// ¿Este registro cuenta para los totales del día? (pausa real, no marcador)
const aporte = (r) => (ALIAS[r.estado] && !r.pausa_sigue) ? { key: ALIAS[r.estado], seg: r.duracion_segundos || 0, ms: r.fin || msDe(r.fecha) } : null;

export function instalarEditor({ db, toast, operadores, alGuardar, quien = () => null }) {
    const firma = () => firmaDe(quien());
    const asesorDe = (id, nombre) => ({ id, nombre: operadores()[id]?.nombre || nombre || '' });
    /** Le avisa al asesor qué cambió. El cambio ya quedó: si el aviso falla, se dice y ya. Devuelve cómo termina el letrero de "listo" */
    async function avisar(id, nombre, que, texto, mas = {}) {
        try { return await anotarAjuste(db, quien(), { asesor: asesorDe(id, nombre), que, texto, ...mas }) ? ` Ya se le avisa a ${nombreDe(id, nombre)}.` : ''; }
        catch (e) { console.error('ajuste', e); return ' No se le pudo avisar.'; }
    }
    const TU = { bath: 'Tu tiempo de baño', food: 'Tu tiempo de comida', quality: 'Tu tiempo de calidad' }, tuDe = (r) => TU[ALIAS[r.estado]] || 'Tu registro';
    /** "de 11:25 a 11:32 (7 min 10 s)" */
    const rato = (r) => { const f = r.fin || msDe(r.fecha), s = r.duracion_segundos || 0; return `de ${horaTxt(f - s * 1000)} a ${horaTxt(f)} (${durLetra(s)})`; };
    /** El team leader deja una copia firmada de lo que borra: van juntas o no se borra (las reglas lo piden) */
    async function borrarRegistro(r) {
        const c = quien(), ref = doc(db, 'registros_tiempos', r.id); if (!c || c.id === SUPERVISOR_ID) return deleteDoc(ref);
        const s = await getDoc(ref); if (!s.exists()) return; const b = writeBatch(db);
        b.set(doc(db, 'registros_borrados', r.id), { ...s.data(), borrado_por_id: c.id, borrado_por_nombre: c.nombre, borrado_por_puesto: c.puesto, borrado_en: serverTimestamp() }); b.delete(ref); return b.commit();
    }
    // ---------- Modal ----------
    const wrap = document.createElement('div');
    wrap.innerHTML = `
    <div id="ed-overlay" class="backdrop hidden opacity-0 flex items-center justify-center p-4 overflow-y-auto" style="z-index:80">
        <div id="ed-modal" class="modal w-full max-w-md p-6 scale-95 m-auto">
            <div class="flex items-start justify-between gap-3 mb-5">
                <div class="min-w-0"><h3 id="ed-title">Editar</h3><p class="mt-1 text-[14px] muted" id="ed-sub"></p></div>
                <button class="btn btn-ghost btn-icon -mt-2 -mr-2" data-ed="cerrar" aria-label="Cerrar"><i class="ph-bold ph-x"></i></button>
            </div>
            <div id="ed-body" class="flex flex-col gap-4"></div>
            <p id="ed-nota" class="hint"></p>
            <div class="flex items-center gap-2.5 mt-5">
                <button id="ed-borrar" class="btn btn-danger hidden"><i class="ph-bold ph-trash"></i> Borrar</button>
                <button id="ed-extra" class="btn btn-secondary hidden"></button>
                <div class="flex-1"></div>
                <button class="btn btn-secondary" data-ed="cerrar">Cancelar</button>
                <button id="ed-guardar" class="btn btn-primary"><i class="ph-bold ph-check"></i> Guardar</button>
            </div>
        </div>
    </div>`;
    document.body.appendChild(wrap.firstElementChild);
    const $ = (id) => document.getElementById(id);
    const overlay = $('ed-overlay'), modal = $('ed-modal');

    function abrir() { overlay.classList.remove('hidden'); setTimeout(() => { overlay.classList.remove('opacity-0'); modal.classList.remove('scale-95'); }, 10); }
    function cerrar() { overlay.classList.add('opacity-0'); modal.classList.add('scale-95'); setTimeout(() => overlay.classList.add('hidden'), 180); }
    overlay.addEventListener('click', (e) => { if (e.target === overlay || e.target.closest('[data-ed="cerrar"]')) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.classList.contains('hidden')) cerrar(); });

    // MM:SS automático mientras escribe
    function mascaraMMSS(el) {
        el.addEventListener('input', () => {
            let v = el.value.replace(/\D/g, '').slice(0, 5);
            el.value = v.length >= 3 ? v.slice(0, v.length - 2) + ':' + v.slice(-2) : v;
        });
    }
    function botones({ borrar = null, extra = null, guardar }) {
        const b = $('ed-borrar'), x = $('ed-extra'), g = $('ed-guardar');
        b.classList.toggle('hidden', !borrar); x.classList.toggle('hidden', !extra); g.classList.remove('hidden'); g.innerHTML = '<i class="ph-bold ph-check"></i> Guardar';
        b.onclick = borrar; g.onclick = guardar;
        if (extra) { x.innerHTML = extra.html; x.onclick = extra.fn; }
    }
    async function ocupado(btn, fn) {
        const html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
        try { await fn(); } finally { btn.disabled = false; btn.innerHTML = html; }
    }

    // Ajusta los acumulados de hoy si la sesión existe y es de hoy
    async function ajustarSesion(asesorId, key, delta) {
        if (!asesorId || !key || !delta) return;
        const ref = doc(db, 'sesiones_activas', asesorId);
        const snap = await getDoc(ref);
        if (!snap.exists() || !sesionDeHoy(snap.data())) return;
        await updateDoc(ref, { [`tiemposAcumulados.${key}`]: increment(delta) });
    }
    async function aplicarDiferencia(asesorId, antes, despues) {
        const hoy = Date.now();
        const a = antes && esMismoDia(antes.ms, hoy) ? antes : null;
        const d = despues && esMismoDia(despues.ms, hoy) ? despues : null;
        if (a && d && a.key === d.key) return ajustarSesion(asesorId, a.key, d.seg - a.seg);
        if (a) await ajustarSesion(asesorId, a.key, -a.seg);
        if (d) await ajustarSesion(asesorId, d.key, d.seg);
    }

    const nombreDe = (id, fallback) => { const o = operadores()[id]; return o ? (o.nombreCorto || o.nombre) : (fallback || 'ID ' + id); };
    const selectTipos = (sel, extraOpt) => Object.values(TIPOS).map(t => `<option value="${t.key}" ${sel === t.key ? 'selected' : ''}>${t.label}</option>`).join('') + (extraOpt || '');

    // =================================================================
    // 1) Registro de la bitácora (editar / borrar / nuevo)
    // =================================================================
    function editarRegistro(reg) {
        const nuevo = !reg;
        const r = reg || { estado: 'bath', duracion_segundos: 0, fin: Date.now() };
        const finMs = r.fin || msDe(r.fecha) || Date.now();
        const tipo = ALIAS[r.estado];
        const esLogin = !nuevo && r.tipo_evento === 'LOGIN';
        const opsAsesores = Object.values(operadores()).sort((a, b) => (a.nombreCorto || a.nombre || '').localeCompare(b.nombreCorto || b.nombre || ''))
            .map(o => `<option value="${esc(o.id)}">${esc(o.nombreCorto || o.nombre)} (${esc(o.id)})</option>`).join('');

        $('ed-title').textContent = nuevo ? 'Agregar pausa' : (esLogin ? 'Primera conexión' : 'Editar registro');
        $('ed-sub').textContent = nuevo ? 'Se suma a la bitácora y a los tiempos del día' : `${nombreDe(r.asesor_id, r.asesor_nombre)}, ${esLogin ? 'primera conexión del día' : (r.tipo_evento ? r.tipo_evento.replace('_', ' ').toLowerCase() : 'registro web')}`;
        $('ed-body').innerHTML = esLogin
            ? `<div><label class="label">Se conectó a las</label><input id="ed-fin" type="datetime-local" class="input" value="${isoLocal(finMs)}"></div>`
            : `
            ${nuevo ? `<div><label class="label">Asesor</label><select id="ed-asesor" class="input">${opsAsesores}</select></div>` : ''}
            <div class="grid grid-cols-2 gap-3">
                <div><label class="label">Tipo</label>
                    <select id="ed-tipo" class="input" ${!tipo && !nuevo ? 'disabled' : ''}>${tipo || nuevo ? selectTipos(tipo || 'bath') : `<option>${esc(r.estado || '—')}</option>`}</select></div>
                <div><label class="label">Duración (MM:SS)</label><input id="ed-dur" class="input tnum text-center font-semibold" value="${mmss(r.duracion_segundos)}"></div>
            </div>
            <div><label class="label">Terminó</label><input id="ed-fin" type="datetime-local" class="input" value="${isoLocal(finMs)}"></div>
            ${r.pausa_sigue ? '<p class="ed-aviso">Este es el marcador de una desconexión; no suma a los totales.</p>' : ''}`;
        if (!esLogin) mascaraMMSS($('ed-dur'));
        $('ed-nota').textContent = esLogin ? 'Es la primera conexión del día: solo tiene hora, no duración ni tipo.' : 'Si la pausa es de hoy, el tiempo del asesor en el monitor se ajusta solo.';

        botones({
            borrar: nuevo ? null : () => ocupado($('ed-borrar'), async () => {
                if (!confirm('¿Borrar este registro? No se puede deshacer.')) return;
                try {
                    await borrarRegistro(r);
                    await aplicarDiferencia(r.asesor_id, aporte(r), null);
                    const av = await avisar(r.asesor_id, r.asesor_nombre, esLogin ? 'Tu hora de entrada' : tuDe(r), esLogin ? `Se borró la entrada de las ${horaTxt(finMs)}${delDia(finMs)}.` : tipo ? `Se borró el ${rato(r)}${delDia(finMs)}: ya no cuenta.` : `Se borró el de las ${horaTxt(finMs)}${delDia(finMs)}.`, { dia: finMs, ...(esLogin ? { verbo: 'ajustada' } : {}) });
                    toast('Registro borrado.' + av); cerrar(); alGuardar && alGuardar();
                } catch (e) { console.error(e); toast('No se pudo borrar (¿sigue abierta tu sesión?).', 'error'); }
            }),
            guardar: () => ocupado($('ed-guardar'), async () => {
                const finNuevo = new Date($('ed-fin').value).getTime();
                if (!finNuevo) { toast('Revisa la fecha y hora.', 'error'); return; }
                try {
                    if (esLogin) {
                        const cambios = { inicio: finNuevo, fin: finNuevo, duracion_segundos: 0, fecha: new Date(finNuevo), editado_por_supervisor: true, editado_en: Date.now(), ...firma() };
                        await updateDoc(doc(db, 'registros_tiempos', r.id), cambios);
                        toast('Hora de conexión actualizada.' + await avisar(r.asesor_id, r.asesor_nombre, 'Tu hora de entrada', `Quedó a las ${horaTxt(finNuevo)}${delDia(finNuevo)}; antes decía ${horaTxt(finMs)}.`, { dia: finNuevo, verbo: 'ajustada' }));
                    } else if (nuevo) {
                        const seg = parseMMSS($('ed-dur').value);
                        const tipoNuevo = $('ed-tipo').value;
                        const id = $('ed-asesor').value;
                        const op = operadores()[id] || {};
                        const data = { asesor_id: id, asesor_nombre: op.nombre || '', estado: tipoNuevo, duracion_segundos: seg,
                            tipo_evento: 'FIN_BREAK', inicio: finNuevo - seg * 1000, fin: finNuevo, fecha: new Date(finNuevo),
                            agregado_por_supervisor: true, ...firma() };
                        await addDoc(collection(db, 'registros_tiempos'), data);
                        await aplicarDiferencia(id, null, aporte(data));
                        toast('Pausa agregada.' + await avisar(id, op.nombre, tuDe(data), `Se agregó uno ${rato(data)}${delDia(finNuevo)}.`, { dia: finNuevo }));
                    } else {
                        const seg = parseMMSS($('ed-dur').value);
                        const tipoNuevo = $('ed-tipo').disabled ? r.estado : $('ed-tipo').value;
                        const cambios = { estado: tipoNuevo, duracion_segundos: seg, fin: finNuevo, inicio: finNuevo - seg * 1000,
                            fecha: new Date(finNuevo), editado_por_supervisor: true, editado_en: Date.now(), ...firma() };
                        await updateDoc(doc(db, 'registros_tiempos', r.id), cambios);
                        await aplicarDiferencia(r.asesor_id, aporte(r), aporte({ ...r, ...cambios }));
                        const ahora = { ...r, ...cambios }, cual = (x) => ALIAS[x.estado] !== ALIAS[r.estado] || ALIAS[cambios.estado] !== ALIAS[r.estado] ? ` como ${TIPOS[ALIAS[x.estado]]?.label.toLowerCase() || x.estado}` : '';
                        toast('Registro actualizado.' + (rato(ahora) === rato(r) && !cual(ahora) ? '' : await avisar(r.asesor_id, r.asesor_nombre, tuDe(r), `Quedó ${rato(ahora)}${cual(ahora)}${delDia(finNuevo)}; antes decía ${rato(r)}${cual(r)}.`, { dia: finNuevo })));
                    }
                    cerrar(); alGuardar && alGuardar();
                } catch (e) { console.error(e); toast('No se pudo guardar (¿sigue abierta tu sesión?).', 'error'); }
            })
        });
        abrir();
        setTimeout(() => (nuevo ? $('ed-asesor') : (esLogin ? $('ed-fin') : $('ed-dur'))).focus(), 60);
    }

    // =================================================================
    // 2) Sesión del día de un asesor
    // =================================================================
    function editarSesion(ag, sesActual, regs = [], dentro = true) {
        const D = desconexiones(regs, { ses: sesActual, hoy: true, dentro }).filter(d => !d.salida), Q = regs.filter(esQuitada);
        const ses = sesActual || { tiemposAcumulados: { bath: 0, food: 0, quality: 0 }, estadoActivo: null };
        const t = ses.tiemposAcumulados || {};
        const activo = ALIAS[ses.estadoActivo] || '';
        $('ed-title').textContent = 'Editar día de ' + (ag.nombreCorto || ag.nombre);
        $('ed-sub').textContent = 'ID ' + ag.id + ', los cambios se aplican directo a hoy';
        $('ed-body').innerHTML = `
            <div class="grid grid-cols-2 gap-3">
                <div><label class="label">Hora de entrada</label><input id="es-entrada" type="time" class="input tnum" value="${ses.primeraConexion ? hhmm(ses.primeraConexion) : ''}"></div>
                <div><label class="label">Estado actual</label>
                    <select id="es-estado" class="input"><option value="">Trabajando</option>${selectTipos(activo)}</select></div>
            </div>
            <div id="es-inicio-box" class="${activo ? '' : 'hidden'}"><label class="label">La pausa actual empezó a las</label>
                <input id="es-inicio" type="time" class="input tnum" value="${ses.tiempoInicioEstado ? hhmm(ses.tiempoInicioEstado) : hhmm(Date.now())}"></div>
            <div>
                <p class="label">Tiempo usado hoy (sin contar la pausa en curso)</p>
                <div class="grid grid-cols-3 gap-3">
                    <div><label for="es-bath" class="pn-que mb-1.5"><i class="rg-k rg-k-bath"></i>Baño</label><input id="es-bath" class="input tnum text-center font-semibold" value="${mmss(t.bath)}"></div>
                    <div><label for="es-food" class="pn-que mb-1.5"><i class="rg-k rg-k-food"></i>Comida</label><input id="es-food" class="input tnum text-center font-semibold" value="${mmss(t.food)}"></div>
                    <div><label for="es-quality" class="pn-que mb-1.5"><i class="rg-k rg-k-quality"></i>Calidad</label><input id="es-quality" class="input tnum text-center font-semibold" value="${mmss(t.quality)}"></div>
                </div>
            </div>
            ${D.length || Q.length ? `<div><p class="label">Fuera de Touchpoint hoy</p><ul class="dx-l">${[...D.map(d => ({ id: d.id, ms: d.ini, t: txtDesc(d), s: `${d.tipo === 'expulsion' ? 'Lo sacó el sistema' : d.cat ? `Salió en ${TIPOS[d.cat].label.toLowerCase()}` : 'Salió de Touchpoint'}${d.dudosa ? '. Puede ser falsa' : ''}`, b: 'Ajustar' })),
                ...Q.map(r => ({ id: r.id, ms: r.fin, t: `${horaTxt(r.fin)}, ya no cuenta`, s: quienAjusto(r)?.id === quien()?.id ? 'La quitaste' : `La quitó ${esc(quienAjusto(r)?.nombre || 'alguien del panel')}`, b: 'Ver' }))].sort((a, b) => a.ms - b.ms).map(x => `<li><div><b>${x.t[0].toUpperCase() + x.t.slice(1)}</b><small>${x.s}</small></div><button type="button" class="btn btn-secondary btn-sm" data-dx="${esc(x.id)}">${x.b}</button></li>`).join('')}</ul></div>` : ''}
            ${ses.desconectadoEn ? `<label class="aj-si ed-aviso">
                <input type="checkbox" id="es-fuera" class="checkbox">
                <span><b>Fuera de Touchpoint desde las ${hhmm(ses.desconectadoEn)}</b><small>Palomea para quitar esa marca. El cronómetro de la pausa sigue igual.</small></span></label>` : ''}`;
        ['es-bath', 'es-food', 'es-quality'].forEach(id => mascaraMMSS($(id)));
        $('ed-body').querySelectorAll('[data-dx]').forEach(b => b.addEventListener('click', () => editarDesconexion(b.dataset.dx, { regs, ses: sesActual, dentro })));
        $('es-estado').addEventListener('change', () => $('es-inicio-box').classList.toggle('hidden', !$('es-estado').value));
        $('ed-nota').textContent = 'Para cerrar la pausa y que quede en la bitácora, usa "Terminar pausa".';

        const ref = doc(db, 'sesiones_activas', ag.id);
        botones({
            extra: activo ? { html: '<i class="ph-bold ph-stop-circle"></i> Terminar pausa', fn: () => ocupado($('ed-extra'), async () => {
                const ahora = Date.now();
                const seg = Math.max(0, Math.floor((ahora - (ses.tiempoInicioEstado || ahora)) / 1000));
                const acumulados = { ...{ bath: 0, food: 0, quality: 0 }, ...t };
                acumulados[activo] = (acumulados[activo] || 0) + seg;
                try {
                    await setDoc(ref, { estadoActivo: null, tiempoInicioEstado: ahora, desconectadoEn: null, motivoDesconexion: null,
                        tiemposAcumulados: acumulados, fecha: isoDia() }, { merge: true });
                    await addDoc(collection(db, 'registros_tiempos'), { asesor_id: ag.id, asesor_nombre: ag.nombre || '', tipo_evento: 'FIN_BREAK',
                        estado: activo, duracion_segundos: seg, inicio: ses.tiempoInicioEstado || ahora, fin: ahora, fecha: new Date(ahora),
                        cerrado_por_supervisor: true, ...firma(),
                        ...(ses.desconectadoEn ? { tras_desconexion: ses.motivoDesconexion || 'manual', seg_fuera_touchpoint: Math.floor((ahora - ses.desconectadoEn) / 1000) } : {}) });
                    toast(`Pausa terminada (${mmss(seg)}).` + await avisar(ag.id, ag.nombre, TU[activo], `Se terminó la pausa que tenías abierta: quedó de ${horaTxt(ses.tiempoInicioEstado || ahora)} a ${horaTxt(ahora)} (${durLetra(seg)}).`)); cerrar(); alGuardar && alGuardar();
                } catch (e) { console.error(e); toast('No se pudo terminar la pausa.', 'error'); }
            }) } : null,
            guardar: () => ocupado($('ed-guardar'), async () => {
                const estado = $('es-estado').value || null;
                const datos = {
                    fecha: isoDia(),
                    primeraConexion: $('es-entrada').value ? hoyA($('es-entrada').value) : null,
                    tiemposAcumulados: { bath: parseMMSS($('es-bath').value), food: parseMMSS($('es-food').value), quality: parseMMSS($('es-quality').value) },
                    estadoActivo: estado,
                    tiempoInicioEstado: estado ? hoyA($('es-inicio').value || hhmm(Date.now())) : (ses.tiempoInicioEstado || Date.now()),
                    editado_por_supervisor: Date.now(), ...firma()
                };
                if (!estado || ($('es-fuera') && $('es-fuera').checked)) { datos.desconectadoEn = null; datos.motivoDesconexion = null; }
                const L = [], ta = datos.tiemposAcumulados, hm = (ms) => ms ? horaTxt(ms) : 'sin hora'; // qué cambió, para decírselo
                if (hm(datos.primeraConexion) !== hm(ses.primeraConexion)) L.push(`Entrada: ${hm(datos.primeraConexion)}, antes ${hm(ses.primeraConexion)}`);
                Object.values(TIPOS).forEach(({ key, label }) => { if (ta[key] !== (t[key] || 0)) L.push(`${label}: ${durLetra(ta[key])}, antes ${durLetra(t[key] || 0)}`); });
                if ((estado || '') !== activo) L.push(estado ? `Ahora estás en ${TIPOS[estado].label.toLowerCase()} desde las ${hm(datos.tiempoInicioEstado)}` : `Ya no estás en ${TIPOS[activo].label.toLowerCase()}`);
                else if (estado && hm(datos.tiempoInicioEstado) !== hm(ses.tiempoInicioEstado)) L.push(`Tu pausa empezó a las ${hm(datos.tiempoInicioEstado)}, antes ${hm(ses.tiempoInicioEstado)}`);
                if (ses.desconectadoEn && estado && datos.desconectadoEn === null) L.push('Se quitó la marca de que estabas fuera de Touchpoint');
                try { await setDoc(ref, datos, { merge: true }); toast('Día actualizado.' + (L.length ? await avisar(ag.id, ag.nombre, 'Tus tiempos de hoy', L.join('. ') + '.', { verbo: 'ajustados' }) : '')); cerrar(); alGuardar && alGuardar(); }
                catch (e) { console.error(e); toast('No se pudo guardar.', 'error'); }
            })
        });
        abrir();
    }

    // =================================================================
    // 3) Desconexión: quitarla, corregir sus horas o volver a ponerla
    //    Quitarla no borra nada: el registro cambia de nombre (SALIDA_ANULADA) y guarda en `antes` lo que decía, así ya no cuenta en
    //    ningún lado (tampoco en las PCs con una extensión vieja) y se puede regresar.
    // =================================================================
    const finDe = (r) => r.fin || msDe(r.fecha), ORIGEN = { boton: 'le picó a Cerrar sesión', pestana: 'cerró la pestaña de Touchpoint', chrome: 'se cerró Chrome o se apagó la computadora' };
    function editarDesconexion(regId, { regs, ses = null, dentro = true }) {
        let r = regs.find(x => x.id === regId); if (!r) return; const hoy = isoDia(finDe(r)) === isoDia(), s0 = hoy && ses && sesionDeHoy(ses) ? ses : null, quitada = esQuitada(r);
        const d = quitada ? null : desconexiones(regs, { ses: s0, hoy, dentro }).find(x => x.id === regId || x.regreso === regId); if (!quitada && !d) return editarRegistro(r); // una salida de segundos, por ejemplo: no cuenta
        if (d) r = regs.find(x => x.id === d.id); const v = d?.regreso ? regs.find(x => x.id === d.regreso) : null, ini = finDe(r), id = r.asesor_id, nombre = nombreDe(id, r.asesor_nombre), dia = delDia(ini), ref = doc(db, 'sesiones_activas', id);
        const R = (x) => doc(db, 'registros_tiempos', x.id), marca = () => ({ editado_por_supervisor: true, editado_en: Date.now(), ...firma() });
        /** Todo junto: los registros, su sesión de hoy y el aviso. O queda todo o no queda nada */
        const guardar = (btn, hecho, texto, fn) => ocupado(btn, async () => {
            try {
                const b = writeBatch(db); let sh = null; if (hoy) { const q = await getDoc(ref), x = q.exists() ? q.data() : null; sh = x && sesionDeHoy(x) ? x : null; }
                const va = ponerAjuste(b, db, quien(), { asesor: asesorDe(id, r.asesor_nombre), que: d?.salida ? 'Tu hora de salida' : 'Tu tiempo de desconexión', ...(d?.salida ? { verbo: 'ajustada' } : {}), texto, dia: ini, ses: fn(b, sh) || {} });
                await b.commit(); toast(hecho + (va ? ` Ya se le avisa a ${nombre}.` : '')); cerrar(); alGuardar && alGuardar();
            } catch (e) { console.error(e); toast('No se pudo guardar (¿sigue abierta tu sesión?).', 'error'); }
        });
        $('ed-nota').textContent = id === quien()?.id ? '' : `A ${nombre} le sale un aviso en su página y en Touchpoint con lo que cambiaste.`;

        if (quitada) {
            const a = r.antes || {}, vq = a.regreso && regs.find(x => x.id === a.regreso), pq = a.pausa && regs.find(x => x.id === a.pausa), c = quienAjusto(r), era = vq ? `de ${horaTxt(ini)} a ${horaTxt(finDe(vq))} (${durLetra((finDe(vq) - ini) / 1000)})` : `de las ${horaTxt(ini)}`;
            $('ed-title').textContent = 'Desconexión quitada'; $('ed-sub').textContent = `${nombre}, ${era}${dia}`;
            $('ed-body').innerHTML = `<p class="dx-t">${c ? `La quitó ${esc(c.id === quien()?.id ? 'tu cuenta' : c.nombre)}. ` : ''}Ya no cuenta en sus tiempos. Si fue un error, la puedes volver a poner.</p>`;
            botones({ guardar: () => guardar($('ed-guardar'), 'Listo, vuelve a contar.', `Se volvió a poner la ${era}${dia}.`, (b) => {
                b.update(R(r), { tipo_evento: a.tipo_evento || 'LOGOUT_MANUAL', estado: a.estado || 'Trabajando (Disponible)', pausa_sigue: !!a.pausa_sigue, ...marca() });
                if (vq) b.update(R(vq), { tipo_evento: 'REGRESO', ...marca() });
                if (pq) b.update(R(pq), { tras_desconexion: pq.antes?.tras_desconexion || 'manual', seg_fuera_touchpoint: pq.antes?.seg_fuera_touchpoint || 0, ...marca() });
            }) });
            $('ed-guardar').innerHTML = '<i class="ph-bold ph-arrow-counter-clockwise"></i> Volver a contarla'; return abrir();
        }

        const pausa = d.cat ? regs.filter(x => !x.pausa_sigue && x.tras_desconexion && catDe(x) === d.cat && finDe(x) > ini).sort((a, b) => finDe(a) - finDe(b))[0] : null; // la pausa en la que se salió
        const hora = (ms) => { const q = new Date(ms); return `${pad(q.getHours())}:${pad(q.getMinutes())}:${pad(q.getSeconds())}`; }, de = (txt) => { const [h, m, s = 0] = txt.split(':').map(Number); return new Date(ini).setHours(h, m, s, 0); };
        $('ed-title').textContent = d.salida ? 'Ajustar salida' : 'Ajustar desconexión'; $('ed-sub').textContent = `${nombre}, ${d.salida ? `salió a las ${horaTxt(ini)}` : txtDesc(d)}${dia}`;
        const porque = d.tipo === 'expulsion' ? 'Lo sacó el sistema porque se le acabó el tiempo.' : ORIGEN[d.origen] ? `Se marcó porque ${ORIGEN[d.origen]}.` : '';
        $('ed-body').innerHTML = `${d.dudosa ? '<p class="ed-aviso"><b>Puede ser falsa.</b> Lo primero que marcó al volver fue una pausa, sin pasar por Disponible. Así se ve cuando su Touchpoint nunca se cerró.</p>' : ''}${porque ? `<p class="dx-t">${porque}</p>` : ''}
            <button type="button" id="dx-quitar" class="btn btn-secondary btn-lg w-full"><i class="ph-bold ph-plugs-connected"></i> ${d.salida ? 'No había salido, quitarla' : 'No se desconectó, quitarla'}</button>
            ${d.cat ? `<p class="dx-t">Fue en plena pausa: el tiempo ya contó como ${TIPOS[d.cat].label.toLowerCase()}. Para cambiar cuánto duró, edita esa pausa.</p>` : `<div class="dx-o"><span>o corrige ${d.salida ? 'la hora' : 'las horas'}</span></div>
            <div class="grid grid-cols-2 gap-3"><div><label class="label" for="dx-ini">Salió a las</label><input id="dx-ini" type="time" step="1" class="input tnum" value="${hora(ini)}"></div>
                ${d.salida ? '' : `<div><label class="label" for="dx-fin">Volvió a las</label><input id="dx-fin" type="time" step="1" class="input tnum" value="${d.fin ? hora(d.fin) : ''}"></div>`}</div>
            <p class="dx-t" id="dx-queda" role="status"></p>`}`;
        const texto = d.salida ? `de las ${horaTxt(ini)}` : d.fin ? `de ${horaTxt(ini)} a ${horaTxt(d.fin)} (${durLetra(d.seg)})` : `de las ${horaTxt(ini)}`;
        $('dx-quitar').addEventListener('click', () => guardar($('dx-quitar'), 'Listo, ya no cuenta.', `Se quitó la ${texto}${dia}: ya no cuenta.`, (b, s) => {
            b.update(R(r), { tipo_evento: 'SALIDA_ANULADA', estado: 'No se desconectó', pausa_sigue: false, antes: { ...(r.antes || {}), tipo_evento: r.tipo_evento, estado: r.estado || '', pausa_sigue: !!r.pausa_sigue, regreso: v?.id || null, pausa: pausa?.id || null }, ...marca() });
            if (v) b.update(R(v), { tipo_evento: 'REGRESO_ANULADO', ...marca() });
            if (pausa) b.update(R(pausa), { antes: { ...(pausa.antes || {}), tras_desconexion: pausa.tras_desconexion, seg_fuera_touchpoint: pausa.seg_fuera_touchpoint || 0 }, tras_desconexion: null, seg_fuera_touchpoint: null, ...firma(), ajuste_de_salida: true });
            const c = {}; if (!s) return c; // si según su sesión sigue fuera por esta salida, regresa a estar dentro
            if (d.cat) { if (s.desconectadoEn === ini) c.desconectadoEn = c.motivoDesconexion = null; }
            else if (!s.tiempoInicioEstado && !enPausa(s) && s.ultimaDesconexion === ini) c.tiempoInicioEstado = r.inicio || s.primeraConexion || ini;
            if (s.ultimaDesconexion === ini) c.ultimaDesconexion = null; return c;
        }));
        const P = regs.filter(x => catDe(x) && !x.pausa_sigue && x.tipo_evento !== 'PAUSA_NO_PERMITIDA' && x.duracion_segundos).map(x => ({ b: finDe(x), a: finDe(x) - x.duracion_segundos * 1000, n: TIPOS[catDe(x)].label.toLowerCase() }));
        /** Lo que quedaría: { a, b, mal } */
        const leer = () => {
            const a = $('dx-ini').value === hora(ini) ? ini : de($('dx-ini').value || 'x'), f = $('dx-fin'), b = !f || !f.value ? null : f.value === (d.fin ? hora(d.fin) : null) ? d.fin : de(f.value);
            const choca = b && P.find(p => p.a < b - 1000 && p.b > a + 1000); let mal = '';
            if (!a || Number.isNaN(a)) mal = 'Pon a qué hora salió.'; else if (a > Date.now() || b > Date.now()) mal = 'Esa hora todavía no llega.'; else if (b !== null && b <= a) mal = 'Tiene que volver después de salir.';
            else if (choca) mal = `Se encima con su ${choca.n} de ${horaTxt(choca.a)} a ${horaTxt(choca.b)}.`; else if (!d.salida && b === null && d.fin) mal = 'Pon a qué hora volvió.';
            return { a, b, mal };
        };
        if (!d.cat) {
            const queda = () => { const { a, b, mal } = leer(), q = $('dx-queda'); q.textContent = mal || (b ? `Queda de ${durLetra((b - a) / 1000)} fuera de Touchpoint.` : ''); q.classList.toggle('c-danger', !!mal); };
            ['dx-ini', 'dx-fin'].forEach(k => $(k)?.addEventListener('input', queda)); queda();
        }
        botones({ guardar: () => {
            const { a, b: f, mal } = leer(); if (mal) { toast(mal, 'error'); return; } if (a === ini && f === (d.fin || null)) { toast('No cambiaste nada.'); cerrar(); return; }
            guardar($('ed-guardar'), d.salida ? 'Salida ajustada.' : 'Desconexión ajustada.', d.salida ? `Quedó a las ${horaTxt(a)}${dia}; antes decía ${horaTxt(ini)}.` : `Quedó ${f ? `de ${horaTxt(a)} a ${horaTxt(f)} (${durLetra((f - a) / 1000)})` : `a las ${horaTxt(a)}`}${dia}; antes decía ${texto}.`, (b, s) => {
                if (a !== ini) b.update(R(r), { fin: a, fecha: new Date(a), duracion_segundos: Math.max(3, Math.round((a - Math.min(r.inicio || a, a)) / 1000)), antes: r.antes || { fin: ini, duracion_segundos: r.duracion_segundos || 0 }, ...marca() });
                if (v) b.update(R(v), { inicio: f, fin: f, fecha: new Date(f), duracion_segundos: Math.round((f - a) / 1000), antes: v.antes || { fin: finDe(v), duracion_segundos: v.duracion_segundos || 0 }, ...marca() });
                else if (f) b.set(doc(db, 'registros_tiempos', `${id}-${f}-sup${Math.random().toString(36).slice(2, 5).padEnd(3, '0')}-0`), { asesor_id: id, asesor_nombre: r.asesor_nombre || '', tipo_evento: 'REGRESO', estado: 'Regresó a Touchpoint', duracion_segundos: Math.round((f - a) / 1000), inicio: f, fin: f, fecha: new Date(f), agregado_por_supervisor: true, ...firma() });
                const c = {}; if (!s) return c; if (s.ultimaDesconexion === ini && a !== ini) c.ultimaDesconexion = a;
                if (f && !s.tiempoInicioEstado && !enPausa(s) && s.ultimaDesconexion === ini) c.tiempoInicioEstado = f; return c;
            });
        } });
        if (d.cat) $('ed-guardar').classList.add('hidden');
        abrir();
    }

    /** El lápiz de un registro: las salidas y los regresos abren la desconexión completa */
    const editar = (r, { regs = [], ses = null, dentro = true } = {}) => /^(LOGOUT_MANUAL|EXPULSION_SISTEMA|REGRESO|SALIDA_ANULADA)$/.test(r.tipo_evento) && !r.sin_salir && regs.length ? editarDesconexion(r.id, { regs, ses, dentro }) : editarRegistro(r);
    return { editarRegistro: editar, editarSesion, editarDesconexion, nuevoRegistro: () => editarRegistro(null) };
}
