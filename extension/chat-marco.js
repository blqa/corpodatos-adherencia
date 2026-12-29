// Pasa los mensajes entre el chat (omt.godsplan.dev) y la burbuja de Touchpoint (chat.js), por el canal privado que manda la burbuja
const SITIO = 'https://omt.godsplan.dev', f = document.getElementById('chat'), id = new URLSearchParams(location.search).get('id') || '';
let puerto = null, pendientes = [];
f.src = `${SITIO}/chat/?embed=1&ext=1&id=${encodeURIComponent(id)}`;
window.addEventListener('message', (e) => {
    if (e.source === window.parent && e.data?.omtChat && e.data.tipo === 'puerto' && e.ports[0] && !puerto) {
        puerto = e.ports[0];
        puerto.onmessage = (m) => { if (m.data?.omtChat) f.contentWindow.postMessage(m.data, SITIO); }; // de la burbuja al chat
        pendientes.forEach(x => puerto.postMessage(x)); pendientes = [];
        return;
    }
    if (e.source === f.contentWindow && e.origin === SITIO && e.data?.omtChat) puerto ? puerto.postMessage(e.data) : pendientes.push(e.data); // del chat a la burbuja
});
