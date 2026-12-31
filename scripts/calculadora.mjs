import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
let page=fs.readFileSync(path.join(root,'docs/calculadora.html'),'utf8');
for(const [href,mime] of [['plaza.png','image/png'],['../public/fonts/londrina.woff2','font/woff2'],['../public/fonts/space.woff2','font/woff2']]){
  if(!page.includes(href)) throw new Error('Falta el recurso '+href);
  const data=fs.readFileSync(path.resolve(root,'docs',href));
  page=page.replaceAll(href,'data:'+mime+';base64,'+data.toString('base64'));
}
const license=fs.readFileSync(path.join(root,'public/fonts/OFL.txt'),'utf8').replaceAll('--','–');
page=page.replace('</head>','<!-- Licencias de las fuentes\n'+license+'\n-->\n</head>');
const dest=path.join(root,'artifacts/Welcome-Trip-1.2-Calculadora.html');
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,page);
console.log('Calculadora portátil preparada.');
