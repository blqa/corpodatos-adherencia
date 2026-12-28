// Lista de cursos. Para agregar uno: copia la carpeta llamada/ (usa motor.js), agrégalo en LISTOS y quítalo de IDEAS.
// guarda = nombre con el que ese curso guarda su avance en el navegador ({ r: [respuestas] }); buenas = la respuesta correcta de cada pregunta.
const LISTOS = [
    { liga: 'llamada/', icono: 'ph-phone-call', nombre: 'Control de la llamada', que: 'Lleva tú la conversación: qué preguntar, qué decir y cómo tratar a cada cliente.', dura: '20 minutos', guarda: 'cursoLlamada', buenas: [1, 0, 2, 0, 1, 2, 0, 1, 2, 1], pasa: 8 },
    { liga: 'navegadores/', icono: 'ph-browser', nombre: 'Chrome y Edge', que: 'Cámbiate de computadora sin perder contraseñas ni favoritos, y que tus aplicativos no se recarguen solos.', dura: '15 minutos', guarda: 'cursoNavegadores2', buenas: [1, 0, 2, 0, 1, 2, 0, 1, 2, 1], pasa: 8 },
];
const IDEAS = [
    ['ph-ticket', 'Tickets de Neko sin errores', 'Elegir bien la categoría y escribir un comentario que se entienda.'],
    ['ph-clock-countdown', 'Touchpoint y tus estados', 'Cuándo usar cada estado y cómo cuidar tu adherencia.'],
    ['ph-shield-warning', 'Que no te engañen', 'Reconocer correos, enlaces y llamadas falsas, y cuidar los datos del cliente.'],
    ['ph-windows-logo', 'Windows más rápido', 'Capturas de pantalla, dos ventanas a la vez y copiar varias cosas.'],
    ['ph-headset', 'Diadema y audio', 'Qué revisar cuando no te escuchan o no escuchas al cliente.'],
    ['ph-microsoft-excel-logo', 'Excel desde cero', 'Filtrar, ordenar, sumar y llenar un archivo sin descomponerlo.'],
    ['ph-wifi-high', 'Internet en palabras simples', 'Módem, señal, datos y velocidad, para explicárselos al cliente.'],
];
const avance = (c) => {
    let r = []; try { const g = JSON.parse(localStorage.getItem(c.guarda)); if (g && Array.isArray(g.r)) r = g.r; } catch (e) {}
    const n = c.buenas.length, b = r.filter((x, i) => x === c.buenas[i]).length, fin = r.length >= n;
    return { rayas: c.buenas.map((x, i) => `<i class="${i < r.length ? (r[i] === x ? 'bien' : 'mal') : ''}"></i>`).join(''), txt: !r.length ? 'Examen sin empezar' : !fin ? `Examen: vas en la ${r.length + 1} de ${n}` : b >= c.pasa ? `Aprobado con ${b} de ${n}` : `Sacaste ${b} de ${n}. Se pasa con ${c.pasa}`, bt: !r.length ? 'Entrar' : fin ? 'Repasar' : 'Continuar' };
};
const pintar = () => { document.getElementById('listos').innerHTML = LISTOS.map((c) => { const a = avance(c); return `<li class="ca"><div><h4>${c.nombre}</h4><p>${c.que}</p><p class="ca-d">${c.dura}</p></div><div class="ca-a"><div class="av" aria-hidden="true">${a.rayas}</div><p>${a.txt}</p></div><a class="bt bt-1" href="${c.liga}" aria-label="${a.bt}: ${c.nombre}">${a.bt}<i class="ph-bold ph-arrow-right"></i></a></li>`; }).join(''); };
document.getElementById('menu').innerHTML = `<a href="./" aria-current="page"><i class="ph-bold ph-graduation-cap"></i><span>Todos los cursos</span></a>${LISTOS.map((c) => `<a href="${c.liga}"><i class="ph-bold ${c.icono}"></i><span>${c.nombre}</span></a>`).join('')}<a href="../"><i class="ph-bold ph-arrow-left"></i><span>Mi adherencia</span></a>`;
document.getElementById('ideas').innerHTML = IDEAS.map((x) => `<li><i class="ph-bold ${x[0]}"></i><span><b>${x[1]}</b>${x[2]}</span></li>`).join('');
pintar(); window.addEventListener('pageshow', pintar);
