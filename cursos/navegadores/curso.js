// Curso de Chrome y Edge: temas, pestañas de prueba y examen. Todo se queda en este navegador; no se manda nada.
(() => {
const $ = (i) => document.getElementById(i), K = (t) => `<kbd>${t}</kbd>`;
const L=[
{t:'Pasar tus contraseñas',d:'Se hace en dos partes: las sacas del navegador viejo y las metes en el nuevo. Arriba eliges Chrome o Edge para ver los pasos de cada uno.',
ojo:['El archivo de contraseñas es peligroso','Cualquiera que lo abra ve todas tus contraseñas escritas, sin candado. No lo mandes por WhatsApp ni por correo, y no lo dejes en una computadora compartida. En cuanto termines, selecciónalo y bórralo con '+K('Shift')+' '+K('Supr')+' para que ni siquiera quede en la papelera. Las claves de los sistemas del trabajo no se sacan de la empresa.'],
chrome:{u:'chrome://password-manager/settings',a:['Sacarlas de Chrome (exportar)',['Pulsa los tres puntos, arriba a la derecha.','Entra a <b>Contraseñas y autocompletar</b> y luego a <b>Administrador de contraseñas de Google</b>.','A la izquierda, pulsa <b>Configuración</b>.','En "Exportar contraseñas", pulsa <b>Descargar archivo</b>.','Escribe tu contraseña o PIN de Windows y guarda el archivo. Termina en <b>.csv</b>.']],b:['Meterlas en Chrome (importar)',['Entra al mismo lugar: <b>Administrador de contraseñas de Google</b> y <b>Configuración</b>.','En "Importar contraseñas", pulsa <b>Seleccionar archivo</b>.','Elige el archivo .csv que sacaste del otro navegador.','Prueba entrar a una página para confirmar que ya están.','Borra el archivo .csv.']]},
edge:{u:'edge://settings/passwords',a:['Sacarlas de Edge (exportar)',['Pulsa los tres puntos y entra a <b>Configuración</b>.','Entra a <b>Contraseñas y autocompletar</b> y luego a <b>Administrador de contraseñas de Microsoft</b>.','Junto a "Contraseñas", pulsa los tres puntitos y elige <b>Exportar contraseñas</b>.','Pulsa <b>Exportar</b> y escribe tu contraseña o PIN de Windows.','Guarda el archivo. Termina en <b>.csv</b>.']],b:['Meterlas en Edge (importar)',['Pulsa los tres puntos y entra a <b>Configuración</b>. En tu perfil, elige <b>Importar datos del explorador</b>.','Baja a "Otras ubicaciones de importación" y pulsa <b>Importar</b> junto a "Importar contraseñas ahora".','Elige <b>Archivo CSV de contraseñas</b>, pulsa <b>Elegir archivo</b> y selecciona el tuyo.','Prueba entrar a una página para confirmar que ya están.','Borra el archivo .csv.']]}},
{t:'Pasar tus favoritos',d:'Es la misma idea, pero más tranquila: este archivo solo trae direcciones de páginas, no contraseñas. Termina en .html.',
chrome:{u:'chrome://bookmarks',a:['Sacarlos de Chrome (exportar)',['Pulsa los tres puntos y entra a <b>Favoritos y listas</b>.','Elige <b>Administrador de favoritos</b>.','Arriba de esa página, junto al buscador, pulsa los otros tres puntitos.','Elige <b>Exportar favoritos</b> y guarda el archivo.']],b:['Meterlos en Chrome (importar)',['Pulsa los tres puntos y entra a <b>Favoritos y listas</b>.','Elige <b>Importar favoritos y configuración</b>.','Pulsa <b>Seleccionar archivo</b>, elige el .html y pulsa <b>Abrir</b> y <b>Listo</b>.','Si ya tenías favoritos, los nuevos quedan en una carpeta al final de la barra.']]},
edge:{u:'edge://favorites',a:['Sacarlos de Edge (exportar)',['Presiona '+K('Ctrl')+' '+K('Shift')+' '+K('O')+' para abrir tus favoritos.','Pulsa los tres puntitos de esa ventana.','Elige <b>Exportar favoritos</b>.','Escoge dónde guardarlo y pulsa <b>Guardar</b>.']],b:['Meterlos en Edge (importar)',['Pulsa los tres puntos y entra a <b>Configuración</b>. En tu perfil, elige <b>Importar datos del explorador</b>.','Baja a "Otras ubicaciones de importación" y pulsa <b>Importar</b> junto a "Importar datos del explorador ahora".','Elige <b>Favoritos o archivo HTML de marcadores</b> y selecciona tu archivo.','Aparecen en una carpeta nueva dentro de la barra de favoritos.']]}},
{t:'Que no se duerman tus pestañas',d:'Cuando dejas una pestaña sin tocar, el navegador la duerme para que la computadora no se trabe. Al regresar, puede tardar o recargarse. Lo mejor es dejar despiertas solo las del trabajo: Neko, Touchpoint y la página de adherencia.',
ojo:['¿Lo apago todo o solo protejo mis páginas?','Protege solo tus páginas. Si apagas el ahorro completo y abres 30 pestañas, la computadora se va a poner lenta.'],
chrome:{u:'chrome://settings/performance',x:'En Chrome se llama Ahorro de memoria. No duerme las pestañas con audio o video, las que descargan algo, las que tienen un formulario a medias ni las que están fijas. Para fijar una, dale clic derecho y elige Fijar.',a:['Proteger tus páginas (recomendado)',['Deja abiertas las páginas que quieres proteger.','Pulsa los tres puntos, <b>Configuración</b> y, a la izquierda, <b>Rendimiento</b>.','Junto a "Mantener estos sitios siempre activos", pulsa <b>Agregar</b>.','En <b>Agregar sitios actuales</b>, marca tus páginas y pulsa <b>Agregar</b>.']],b:['Apagarlo por completo',['Pulsa los tres puntos, <b>Configuración</b> y <b>Rendimiento</b>.','Apaga el interruptor <b>Ahorro de memoria</b>.','Si prefieres dejarlo encendido, elige <b>Moderado</b>: es el que más tarda en dormirlas.']]},
edge:{u:'edge://settings/system',x:'En Edge se llaman pestañas en suspensión. De fábrica se duermen a las 2 horas sin usarse, y ese tiempo se puede cambiar desde 30 segundos hasta 12 horas.',a:['Proteger tus páginas (recomendado)',['Pulsa los tres puntos, <b>Configuración</b>, <b>Sistema y rendimiento</b> y <b>Rendimiento</b>.','Busca <b>No poner nunca en suspensión estos sitios</b> y pulsa <b>Agregar</b>.','Copia la dirección de la página, desde https, pégala y pulsa <b>Agregar</b>.','Repite con cada página. Al final cierra Edge y ábrelo otra vez.']],b:['Apagarlo por completo',['Entra al mismo lugar: <b>Sistema y rendimiento</b> y <b>Rendimiento</b>.','Apaga <b>Ahorrar recursos con pestañas en suspensión</b>.','Cierra Edge y ábrelo otra vez.']]}}];

const Q=[['Guardaste una contraseña en Chrome. ¿Aparece sola en Edge?',['Sí, siempre','No, hay que pasarla','Solo si es la misma computadora'],1,'Son navegadores distintos: se exporta en uno y se importa en el otro.'],
['¿Qué es exportar?',['Sacar tus cosas a un archivo','Borrar tus cosas','Meter un archivo al navegador'],0,'Exportar es sacar. Importar es meter.'],
['¿Qué trae el archivo .csv de contraseñas?',['Tus contraseñas protegidas','Solo los nombres de las páginas','Tus contraseñas a la vista de cualquiera'],2,'No tiene candado: quien lo abra las ve todas.'],
['Ya importaste tus contraseñas. ¿Qué haces con el archivo?',['Lo borro con Shift y Supr','Lo dejo en Descargas','Me lo mando por WhatsApp'],0,'Así se borra sin pasar por la papelera.'],
['¿En qué termina el archivo de favoritos?',['.csv','.html','.mp3'],1,'Los favoritos van en .html; las contraseñas, en .csv.'],
['¿Por qué se duermen las pestañas?',['Porque se fue el internet','Porque la página tiene virus','Para que la computadora no se trabe'],2,'El navegador ahorra memoria con las que no estás usando.'],
['Neko se recarga cada que regresas. ¿Qué es lo mejor?',['Agregarlo a los sitios siempre activos','Apagar todo el ahorro y abrir más pestañas','Cambiar de computadora'],0,'Proteges lo del trabajo y lo demás sigue ahorrando memoria.'],
['¿Dónde se cambia lo de las pestañas en Chrome?',['En Favoritos','En Configuración, Rendimiento','En el escritorio de Windows'],1,'En Edge está en Configuración, Sistema y rendimiento.'],
['Cerraste una pestaña sin querer. ¿Cómo la regresas?',['Ctrl F','Ctrl 0','Ctrl Shift T'],2,'Puedes repetirlo para regresar varias.'],
['El botón de exportar sale gris. ¿Qué haces?',['Bajo un programa para desbloquearlo','Aviso a mi supervisor','Le sigo picando'],1,'La empresa lo bloqueó en esa computadora.']];

const T = [['inicio', 'Empieza aquí', 'ph-flag'], ['contrasenas', 'Contraseñas', 'ph-key'], ['favoritos', 'Favoritos', 'ph-star'], ['pestanas', 'Pestañas', 'ph-moon-stars'], ['atajos', 'Atajos', 'ph-keyboard'], ['ayuda', 'Si algo falla', 'ph-lifebuoy'], ['examen', 'Examen', 'ph-exam']];
let S = { n: /Edg\//.test(navigator.userAgent) ? 'edge' : 'chrome', r: [] }, aqui = 'inicio', viendo = 0;
try { const g = JSON.parse(localStorage.getItem('cursoNavegadores')); if (g && L[0][g.n] && Array.isArray(g.r)) S = g; } catch (e) {}
const guardar = () => { try { localStorage.setItem('cursoNavegadores', JSON.stringify(S)); } catch (e) {} };
const sec = (t, x) => `<section class="sec"><h3>${t}</h3>${x}</section>`, pasos = ([t, p]) => sec(t, `<ol class="pasos">${p.map((x) => `<li><span>${x}</span></li>`).join('')}</ol>`);

// ---------- Pestañas de prueba ----------
const P = [['Neko', 'Tu ticket a medias está como lo dejaste.'], ['Correo', 'Tu bandeja está como la dejaste.'], ['Manual', 'Sigues en la misma página del manual.']];
let on = 2, zz = [false, false, false], rec = false, cuida = false;
const prueba = () => {
    if (!$('pr')) return; const c = $('pr').closest('.campo'); c.dataset.e = rec ? 'warn' : 'ok';
    $('pr-t').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', i === on); b.classList.toggle('zz', zz[i]); b.querySelector('small').textContent = zz[i] ? 'Dormida' : 'Despierta'; });
    $('pr-d').innerHTML = rec ? `<b>${P[on][0]} se está recargando</b>Estaba dormida. Te toca esperar y puedes perder lo que no guardaste.` : `<b>${P[on][0]} abre al instante</b>${P[on][1]}`;
    $('pr-r').querySelectorAll('i').forEach((e, i) => e.classList.toggle('no', rec && i > 8));
};
const inicio = () => `<div class="campo" data-e="ok"><h2>Chrome y Edge sin sufrir</h2><p>En 15 minutos aprendes a llevarte tus contraseñas y favoritos, y a que no se te duerman las pestañas del trabajo.</p>
<div class="pr" id="pr"><div class="pr-tabs" id="pr-t">${P.map((p, i) => `<button type="button" data-p="${i}"><span class="pr-m" aria-hidden="true"><i></i><i></i><i></i></span><span>${p[0]}<small></small></span></button>`).join('')}</div><div class="pr-d" id="pr-d" aria-live="polite"></div><div class="rayas" id="pr-r" aria-hidden="true">${'<i></i>'.repeat(61)}</div><div class="pr-c"><button type="button" class="bt bt-1" id="pasa">Dejar pasar 2 horas</button><label><input type="checkbox" id="cuida" ${cuida ? 'checked' : ''}>Neko siempre activo</label></div></div></div>
<div class="cu-cont"><div class="dos">${[['Navegador', 'El programa con el que abres páginas. Chrome y Edge son distintos: lo que guardas en uno no aparece solo en el otro.'], ['Pestaña', 'Cada página abierta, arriba de la ventana. Como tener varias hojas en el escritorio.'], ['Favorito o marcador', `Es lo mismo: una página guardada para no volver a escribir su dirección. Se guarda con la estrella o con ${K('Ctrl')} ${K('D')}.`], ['Los tres puntos', 'El menú de arriba a la derecha. Casi todo este curso empieza ahí.'], ['Exportar', 'Sacar tus cosas a un archivo, como meterlas en una caja de mudanza.'], ['Importar', 'Abrir esa caja en el otro navegador y acomodar todo ahí.']].map((x) => sec(x[0], `<p>${x[1]}</p>`)).join('')}</div>`;

const leccion = (l) => { const x = l[S.n]; return `<div class="campo"><h2>${l.t}</h2><p>${l.d}</p></div><div class="cu-cont">${x.x ? `<p style="max-width:70ch;margin-top:26px">${x.x}</p>` : ''}<div class="liga"><span>Atajo: pega esto en la barra de direcciones</span><code>${x.u}</code><button type="button" class="bt" data-c="${x.u}"><i class="ph-bold ph-copy"></i><span>Copiar</span></button></div><div class="dos">${pasos(x.a)}${pasos(x.b)}</div>${l.ojo ? `<div class="aviso ${l === L[0] ? '' : 'w'}"><h3>${l.ojo[0]}</h3><p>${l.ojo[1]}</p></div>` : ''}`; };

const atajos = () => `<div class="campo"><h2>Atajos que sí vas a usar</h2><p>Presiona las teclas al mismo tiempo. Funcionan igual en Chrome y en Edge.</p></div><div class="cu-cont"><ul class="at">${[['Ctrl Shift T', 'Regresa la pestaña que cerraste sin querer'], ['Ctrl T', 'Abre una pestaña nueva'], ['Ctrl Tab', 'Pasa a la siguiente pestaña'], ['Ctrl F', 'Busca una palabra en la página'], ['Ctrl Shift B', 'Muestra u oculta la barra de favoritos'], ['Ctrl 0', 'Regresa el tamaño normal si todo se ve gigante o chiquito'], ['Ctrl Shift R', 'Recarga la página desde cero cuando se ve rara o vieja'], ['Ctrl Shift N', S.n === 'edge' ? 'Ventana InPrivate: al cerrarla no guarda la sesión ni el historial' : 'Ventana de incógnito: al cerrarla no guarda la sesión ni el historial']].map((a) => `<li><span>${a[0].split(' ').map(K).join(' ')}</span><span>${a[1]}</span></li>`).join('')}</ul>`;

const ayuda = () => `<div class="campo"><h2>Si algo no sale</h2><p>Busca aquí lo que te pasó antes de moverle a otra cosa.</p></div><div class="cu-cont"><div class="dos">${[['No encuentro el botón', 'Abre Configuración con los tres puntos y escribe en su buscador una palabra: "contraseñas" o "rendimiento". A veces cambia un poco el nombre.'], ['Me pide una contraseña o PIN', 'Es la de Windows, la misma con la que prendes la computadora.'], ['El botón está gris', 'La empresa lo tiene bloqueado en esa computadora. No le busques la vuelta: avisa a tu supervisor.'], ['No veo mis favoritos importados', 'Búscalos en una carpeta nueva dentro de la barra de favoritos, como "Otros favoritos" o "Importado".'], ['Una página se quedó pasmada', `Copia lo que ibas escribiendo y recárgala con ${K('F5')}. Si sigue igual, cierra la pestaña y ábrela otra vez.`], ['No sé dónde quedó el archivo', `Casi siempre en Descargas. Con ${K('Ctrl')} ${K('J')} ves lo último que bajaste.`]].map((x) => sec(x[0], `<p>${x[1]}</p>`)).join('')}</div>`;

// ---------- Examen: una pregunta a la vez ----------
const hechas = () => S.r.length, buenas = () => S.r.filter((r, i) => r === Q[i][2]).length;
const examen = () => {
    const fin = viendo >= Q.length, b = buenas(), raya = `<div class="av" aria-hidden="true">${Q.map((q, i) => `<i class="${i < hechas() ? (S.r[i] === q[2] ? 'bien' : 'mal') : i === viendo ? 'hoy' : ''}"></i>`).join('')}</div>`;
    if (fin) { const mal = Q.filter((q, i) => S.r[i] !== q[2]), ok = b >= 8; return `<div class="campo" data-e="${ok ? 'ok' : 'warn'}"><h2 class="num">${b} de 10</h2><p><b>${ok ? 'Aprobado.' : 'Todavía no.'}</b> ${ok ? 'Enséñale esta pantalla a tu supervisor.' : 'Se pasa con 8. Repasa lo de abajo y vuelve a intentarlo.'}</p>${raya}</div><div class="cu-cont">${mal.length ? `<div class="ex">${sec('Lo que fallaste', `<ul class="falla">${mal.map((q) => `<li><b>${q[0]}</b>${q[1][q[2]]}. ${q[3]}</li>`).join('')}</ul>`)}</div>` : ''}<div class="ex"><button type="button" class="bt bt-1" id="otra">Hacer el examen de nuevo</button></div>`; }
    const q = Q[viendo], r = S.r[viendo], h = r !== undefined;
    return `<div class="campo"><h2 class="num">${viendo + 1} de 10</h2><p>Se pasa con 8. Contesta con calma: no hay tiempo límite.</p>${raya}</div><div class="cu-cont"><div class="ex"><h3>${q[0]}</h3><div class="ex-o">${q[1].map((o, j) => `<button type="button" data-o="${j}" ${h ? 'disabled' : ''} class="${h && j === q[2] ? 'b' : h && j === r ? 'm' : ''}"><span>${o}</span>${h && j === q[2] ? '<small>Correcta</small>' : h && j === r ? '<small>Elegiste esta</small>' : ''}</button>`).join('')}</div>${h ? `<div class="ex-r" role="status"><p><b>${r === q[2] ? 'Bien.' : 'No era esa.'}</b> ${q[3]}</p><button type="button" class="bt bt-1" id="sigue">${viendo === 9 ? 'Ver mi resultado' : 'Siguiente pregunta'}</button></div>` : ''}</div>`;
};

// ---------- Pintar ----------
const HOJAS = { inicio, contrasenas: () => leccion(L[0]), favoritos: () => leccion(L[1]), pestanas: () => leccion(L[2]), atajos, ayuda, examen };
const CON_NAV = ['contrasenas', 'favoritos', 'pestanas'];
$('menu').innerHTML = T.map((t) => `<a href="#${t[0]}"><i class="ph-bold ${t[2]}"></i><span>${t[1]}</span></a>`).join('');
const pintar = () => {
    const i = T.findIndex((t) => t[0] === aqui), s = T[i + 1];
    $('hoja').innerHTML = HOJAS[aqui]() + (s ? `<p class="sig"><a class="bt bt-1" href="#${s[0]}">Sigue: ${s[1]}<i class="ph-bold ph-arrow-right"></i></a></p>` : '') + '</div>';
    $('titulo').textContent = T[i][1]; $('elige').hidden = !CON_NAV.includes(aqui);
    document.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === S.n)); prueba();
};
const ir = () => {
    const h = location.hash.slice(1); aqui = HOJAS[h] ? h : 'inicio'; if (aqui === 'examen') viendo = hechas();
    document.querySelectorAll('#menu a').forEach((a) => { const si = a.hash === '#' + aqui; if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); if (si) { const m = $('menu'); m.scrollLeft = a.offsetLeft - m.offsetLeft - (m.clientWidth - a.offsetWidth) / 2; } });
    pintar(); window.scrollTo(0, 0);
};
window.addEventListener('hashchange', ir);
$('elige').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; S.n = b.dataset.n; guardar(); pintar(); });
$('hoja').addEventListener('change', (e) => { if (e.target.id === 'cuida') { cuida = e.target.checked; if (cuida) zz[0] = false; prueba(); } });
$('hoja').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { on = +b.dataset.p; rec = zz[on]; zz[on] = false; prueba(); }
    else if (b.id === 'pasa') { zz = P.map((_, i) => i !== on && !(i === 0 && cuida)); rec = false; prueba(); }
    else if (b.dataset.c) { const t = b.querySelector('span'); try { await navigator.clipboard.writeText(b.dataset.c); t.textContent = 'Copiado'; } catch (x) { t.textContent = 'Cópialo a mano'; } setTimeout(() => { t.textContent = 'Copiar'; }, 2000); }
    else if (b.dataset.o) { S.r[viendo] = +b.dataset.o; guardar(); pintar(); $('sigue').focus({ preventScroll: true }); }
    else if (b.id === 'sigue') { viendo++; pintar(); window.scrollTo(0, 0); $('hoja').focus({ preventScroll: true }); }
    else if (b.id === 'otra') { S.r = []; viendo = 0; guardar(); pintar(); window.scrollTo(0, 0); }
});
ir();
})();
