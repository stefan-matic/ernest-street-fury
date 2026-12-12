import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const source = (file) => readFileSync(file, 'utf8');
const dataURL = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64');
const art = {};
for (const file of readdirSync('assets')) {
  if (file.endsWith('.webp')) art[file.slice(0, -5)] = dataURL('assets/' + file, 'image/webp');
}
const html = source('index.html')
  .replace('assets/inter.ttf', () => dataURL('assets/inter.ttf', 'font/ttf'))
  .replace('</head>', () => '<!--\n' + source('LICENSE') + '\n' + source('assets/OFL.txt') + '\n-->\n</head>')
  .replace(/<script src="(src\/\w+\.js)"><\/script>/g, (_, file) => {
    const data = file === 'src/main.js' ? 'window.GAME_ART=' + JSON.stringify(art) + ';\n' : '';
    return '<script>\n' + data + source(file) + '\n</script>';
  });
mkdirSync('dist/assets', { recursive: true });
writeFileSync('dist/index.html', html);
for (const file of readdirSync('assets')) {
  if (file.endsWith('.mp3')) copyFileSync('assets/' + file, 'dist/assets/' + file);
}
console.log(
  'Built dist/index.html with ' +
    Object.keys(art).length +
    ' illustrations, ' +
    (Buffer.byteLength(html) / 1048576).toFixed(2) +
    ' MiB'
);
