// Ventanita de la extensión (al picarle al icono): lo mismo que la barrita, el estado de la extensión y el botón para actualizar
const L = chrome.storage.local, B = TrackerBarra, VERSION = chrome.runtime.getManifest().version, $ = (id) => document.getElementById(id);
const enviar = async (m) => { try { return await chrome.runtime.sendMessage(m); } catch (e) { return null; } };
let r = {}, carpeta, atrasado = false; // atrasado: los archivos ya son los nuevos, pero Chrome sigue corriendo el background.js anterior
const esNueva = () => atrasado || (!!carpeta && carpeta.version !== VERSION);

B.montar({
    ocupacion: () => enviar({ action: 'OCUPACION', agenteId: r.agenteId }),
    avisame: async (cat) => { await enviar({ action: 'ESPERAR', cat }); },
    async guardarId(id) { const x = await enviar({ action: 'VALIDAR', id }); if (x === 'no') return 'Ese ID no está registrado. Revísalo con tu supervisor.'; await L.set({ agenteId: id }); return ''; }
}, $('dia'));

const fresco = () => !!r.diag && Date.now() - r.diag.ts < 75000 && (!r.diag.agenteId || r.diag.agenteId === r.agenteId);
function pintar() {
    const m = r.mia, ahora = Date.now(), dentro = fresco() && r.diag.touchpoint, vale = m && m.id === r.agenteId && m.dia === OMT.isoDe(new Date());
    const hay = vale && m.ses?.primeraConexion, vieja = !m && esNueva();
    B.poner(!r.agenteId && !vieja ? { sinId: true } : hay ? { m, dentro, ahora, dia: OMT.miDia(m, dentro, ahora), espera: r.espera, red: r.sync?.ok !== false, act: r.actualizacion, version: VERSION } : null);
    $('espera').hidden = !r.agenteId || !!hay || vieja; $('espera').textContent = 'Hoy todavía no te conectas a Touchpoint. En cuanto entres, aquí ves tus tiempos.';
    $('sub').textContent = r.agenteId ? [vale && m.ag?.nombre, 'ID ' + r.agenteId].filter(Boolean).join(' · ') : 'Touchpoint'; $('cambiar').hidden = !r.agenteId; $('version').textContent = 'Versión ' + VERSION;
}

const hace = (ms) => { const s = Math.round((Date.now() - ms) / 1000), m = Math.round(s / 60); return s < 60 ? `hace ${s} s` : m < 60 ? `hace ${m} min` : `hace ${Math.round(m / 60)} h`; };
function revisar() {
    const { agenteId, diag, sync, mia } = r, f = fresco(), pend = mia?.pend || 0, L2 = [
        [!!agenteId, 'ID configurado', agenteId ? 'ID ' + agenteId : 'Escribe tu ID arriba'],
        [f, 'Touchpoint abierto en Chrome', f ? 'Visto ' + hace(diag.ts) : diag ? `Última vez ${hace(diag.ts)}. Abre o recarga Touchpoint.` : 'Abre Touchpoint en esta ventana de Chrome.'],
        [f && diag.touchpoint, 'Sesión de Touchpoint', f && diag.touchpoint ? 'Estado: ' + (diag.estadoTP || '—') : 'Inicia sesión en Touchpoint.'],
        [f && diag.botonSalida, 'Botón de cerrar sesión', f && diag.botonSalida ? 'La desconexión automática puede funcionar' : 'Sin esto no se puede desconectar por tiempo. Avisa a tu supervisor.'],
        [sync ? sync.ok && !pend : null, 'Conexión con la base de datos', !sync ? 'Aún no se ha enviado nada' : pend ? `${pend === 1 ? '1 cambio guardado' : `${pend} cambios guardados`} en esta PC. Se ${pend === 1 ? 'manda solo' : 'mandan solos'} al volver la conexión.` : sync.ok ? 'Último envío ' + hace(sync.ts) : `${sync.detalle || 'Error'} · ${hace(sync.ts)}`],
        ...(carpeta === undefined ? [] : [[carpeta ? !esNueva() : null, 'Versión', !carpeta ? 'No alcanzo la carpeta de red para buscar versiones nuevas' : esNueva() ? `Falta un paso para tener la ${carpeta.version}: pícale a Actualizar` : `Tienes la más nueva (${VERSION})`]])];
    $('lista').innerHTML = L2.map(([ok, t, s]) => `<div class="rev"><span class="${ok ? 'ok' : ok === null ? 'warn' : 'bad'}">${ok ? '✓' : ok === null ? '…' : '!'}</span><p>${t}<small>${B.esc(s)}</small></p></div>`).join('');
    const mal = L2.filter(x => x[0] === false), grave = !f || !diag.touchpoint, c = $('chip'); c.hidden = !agenteId;
    c.className = 'chip ' + (!mal.length ? 'ok' : grave ? 'bad' : 'warn'); c.textContent = !mal.length ? 'Conectada' : grave ? 'Desconectada' : 'Revisar';
}

// Con una versión anterior todavía corriendo no hay quien conteste: aquí mismo se recarga
const DICE = { recargando: 'Actualizando…', en_pausa: 'Se pone sola en cuanto regreses de tu pausa.', copiando: 'Todavía se está copiando a la carpeta. Intenta en un minuto.', sin_carpeta: 'No alcanzo la carpeta de red.', fallo: 'No se pudo. Cierra y abre Chrome.' };
function pintarNueva() {
    $('nueva').hidden = !esNueva(); if (!esNueva()) return;
    $('nueva-t').textContent = `Ya está la versión ${carpeta?.version || VERSION}`; $('nueva-s').textContent = atrasado || carpeta.completa ? 'Tarda un segundo y no cierra Touchpoint.' : DICE.copiando; $('btn-nueva').disabled = !atrasado && !carpeta.completa;
}
$('btn-nueva').addEventListener('click', async () => { $('btn-nueva').disabled = true; $('nueva-s').textContent = DICE.recargando; const x = atrasado ? null : await enviar({ action: 'ACTUALIZAR' }); if (!x) return chrome.runtime.reload(); $('nueva-s').textContent = DICE[x.estado] || ''; });
$('cambiar').addEventListener('click', () => L.remove('agenteId'));

const todo = async () => { r = await L.get(['agenteId', 'mia', 'diag', 'sync', 'espera', 'actualizacion']); pintar(); revisar(); };
L.onChanged.addListener(todo); setInterval(pintar, 1000); setInterval(revisar, 5000);
const hola = async () => await enviar({ action: 'HOLA' }) === VERSION;
todo().then(async () => { atrasado = !await hola() && !await new Promise(x => setTimeout(() => x(hola()), 600)); if (!atrasado) enviar({ action: 'REFRESCAR' }); return OMT.carpeta(); }).then(x => { carpeta = x; pintarNueva(); pintar(); revisar(); });
