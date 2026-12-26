import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
export async function testHost(){
  if(process.env.GAME_URL)return {url:process.env.GAME_URL,close(){}};
  const bytes=await readFile(new URL('../dist/index.html',import.meta.url));
  const server=createServer((req,res)=>{
    if(req.url.split('?')[0]!=='/'){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length});
    res.end(bytes);
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()};
}
