import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const arg=(key,fallback)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:fallback;
const port=Number(arg('--port',process.env.PORT||3000));
const host=arg('--host','127.0.0.1');
const file=new URL('../dist/index.html',import.meta.url);
const server=createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  if(!['/','/index.html'].includes(req.url.split('?')[0])){res.writeHead(404).end();return;}
  try{
    const page=await readFile(file);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='GET'?page:undefined);
  }catch{
    res.writeHead(503,{'Content-Type':'text/plain'}).end('The station is being prepared. Run npm run build first.');
  }
});
server.listen(port,host,()=>console.log('Below the Floodline is running at http://'+host+':'+port));
