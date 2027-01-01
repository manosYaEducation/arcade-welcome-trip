import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {POST as replay} from '../api/replay.mjs';
import {GET as brisa} from '../api/brisa.mjs';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.woff2':'font/woff2','.bin':'application/octet-stream','.txt':'text/plain'};
types['.json']='application/json';
export async function serve(port=0) {
  const root=path.resolve('public');
  const headers=JSON.parse(await fs.readFile('vercel.json','utf8')).headers;
  const policy=path=>Object.fromEntries(headers.filter(h=>h.source==='/(.*)'||h.source===path)
    .flatMap(h=>h.headers.map(v=>[v.key.toLowerCase(),v.value])));
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://127.0.0.1');
      if(url.pathname==='/api/brisa'){
        const out=await brisa(new Request(url,{method:req.method,headers:req.headers,
          ...(['HEAD','GET'].includes(req.method)?{}:{body:req,duplex:'half'})}));
        return res.writeHead(out.status,Object.fromEntries(out.headers)).end(Buffer.from(await out.arrayBuffer()));
      }
      if(url.pathname==='/api/replay'){
        if(req.method!=='POST')return res.writeHead(405,{Allow:'POST'}).end();
        const out=await replay(new Request(url,{method:'POST',headers:req.headers,body:req,duplex:'half'}));
        return res.writeHead(out.status,Object.fromEntries(out.headers)).end(Buffer.from(await out.arrayBuffer()));
      }
      const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
      const mime=types[path.extname(file)];
      if(url.pathname==='/favicon.ico')return res.writeHead(204).end();
      if(!file.startsWith(root+path.sep)||!mime||!['GET','HEAD'].includes(req.method))throw Error();
      const data=await fs.readFile(file);
      res.writeHead(200,{'content-type':mime,'cache-control':'no-store','x-content-type-options':'nosniff',
        ...policy(url.pathname)});
      res.end(data);
    }catch{res.writeHead(404).end()}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',resolve));
  return {server,base:'http://127.0.0.1:'+server.address().port};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {base}=await serve(Number(process.env.PORT||4173));
  console.log('Welcome Trip · '+base+'/arcade.html');
}
