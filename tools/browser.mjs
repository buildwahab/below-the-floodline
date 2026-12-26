import {chromium} from 'playwright-core';
import {existsSync} from 'node:fs';
export async function openBrowser({software=process.env.FLOODLINE_SWIFTSHADER==='1'}={}){
  const roots=[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean);
  const detected=['/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...roots.map(root=>root+'\\Google\\Chrome\\Application\\chrome.exe'),
    ...roots.map(root=>root+'\\Microsoft\\Edge\\Application\\msedge.exe')].find(p=>existsSync(p));
  const executablePath=process.env.CHROME||detected;
  return chromium.launch({headless:true,executablePath,args:['--disable-dev-shm-usage',...(software?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:[])]});
}
export function watch(page){
  const errors=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push('Page error: '+String(e)));
  page.on('console',e=>{if(e.type()==='error'||/WebGL: INVALID_|THREE.WebGLProgram: Shader Error/.test(e.text()))errors.push(e.text());});
  page.on('requestfailed',req=>errors.push('Request failed: '+req.url().slice(0,140)));
  return errors;
}
