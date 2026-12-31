// Lo mismo que assets/theme.js le decía al Tailwind del CDN. Mira todas las páginas y scripts para que no falte ninguna clase.
const r = require('path').resolve(__dirname, '../..');
module.exports = { darkMode: 'class', content: [`${r}/*.html`, `${r}/{super,operaciones,chat,cursos,OMT2027}/**/*.html`, `${r}/assets/*.js`, `${r}/{operaciones,chat,cursos,OMT2027}/**/*.js`], theme: { extend: { fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] } } } };
