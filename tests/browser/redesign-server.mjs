// Local-only preview of the real built routing rules; optionally proxies the
// native disposable PHP runtime. No fixtures are bundled into the application.
import http from 'node:http'
import {readFileSync,createReadStream,existsSync} from 'node:fs'
import path from 'node:path'
import {parseHtaccess,resolveRequest} from '../../scripts/lib/htaccess-resolver.mjs'
const root=path.resolve(process.env.CSSV_CLIENT_DIR||'dist').replaceAll('\\','/')
const rules=parseHtaccess(readFileSync(root+'/.htaccess','utf8'))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.pdf':'application/pdf'}
const port=Number(process.env.CSSV_TEST_BROWSER_PORT||3018)
http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{res.writeHead(400);res.end();return}
 const protectedFile=/^\/(?:mcq\/cat-(?:general-ability|current-affairs)-[0-9]+\.json|one-liner-gk\/(?:general-ability|current-affairs-archive|pakistan-current-affairs)\.json|css-subject-mcqs\/(?:general-science-and-ability|current-affairs)\.json|study-material\/essay-themes\.json|recent-affairs\/[^/]+\.json|magazines\/[^/]+\.pdf)$/.test(pathname)
 if(pathname.startsWith('/api/')||protectedFile){
  if(pathname.startsWith('/api/_')){res.writeHead(404);res.end();return}
  const proxy=http.request({hostname:'127.0.0.1',port:4173,path:protectedFile?'/api/student/premium-content.php?file='+encodeURIComponent(pathname.slice(1)):req.url,method:req.method,headers:{...req.headers,host:'localhost:4173',...(req.headers.origin?{origin:'http://localhost:4173'}:{})}},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res)})
  proxy.on('error',()=>{res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'local_runtime_unavailable',message:'Start the disposable local PHP runtime to use account services.'}))});req.pipe(proxy);return
 }
 const route=resolveRequest(rules,root,pathname)
 if(route.redirect){
  const destination=new URL(route.redirect,'http://127.0.0.1')
  const local=['www.css-vista.com','css-vista.com','127.0.0.1'].includes(destination.hostname)
  res.writeHead(route.status,{Location:local ? destination.pathname+destination.search+destination.hash : route.redirect})
  res.end();return
 }
 const file=route.file&&path.resolve(root,route.file)
 if(!file||!file.replaceAll('\\','/').startsWith(root+'/')||path.extname(file)==='.php'||!existsSync(file)){res.writeHead(404);res.end();return}
 res.writeHead(route.status,{'Content-Type':types[path.extname(file)]||'application/octet-stream'})
 createReadStream(file).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('Built CSS Vista preview: http://127.0.0.1:'+port))
