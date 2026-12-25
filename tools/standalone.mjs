// Pack the same page for browsers that open a single local HTML document.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const from = name => readFile(new URL('../docs/' + name, import.meta.url), 'utf8');
const data = async name => 'data:image/svg+xml;base64,' + Buffer.from(await from(name)).toString('base64');
let html = await from('index.html');
html = html.replace(/^.*<link rel="(?:manifest|apple-touch-icon)".*\n/gm, '')
  .replace('./mark.svg', await data('mark.svg'))
  .replace('./specimen.svg', await data('specimen.svg'))
  .replace('<link rel="stylesheet" href="./style.css">', '<style>\n' + await from('style.css') + '\n</style>')
  .replace(/  <script defer src=.*<\/script>\n/g, '');
const scripts = await Promise.all(['protocol.js','patterns.js','study.js','align.js','preview.js','app.js'].map(from));
const license = await from('THIRD-PARTY-NOTICES.txt');
html = html.replace('</body>', () => '<!--\n' + license + '\n-->\n' +
  scripts.map(js => '<script>\n' + js + '\n</script>').join('\n') + '\n</body>');
await mkdir(new URL('../dist/', import.meta.url), {recursive:true});
await writeFile(new URL('../dist/Roach-Response.html', import.meta.url), html);
console.log('Created dist/Roach-Response.html');
