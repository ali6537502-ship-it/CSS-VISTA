/** TLS loopback bridge: secure native cookies must stay secure in browser tests. */
import https from 'node:https'
import http from 'node:http'
import { readFileSync } from 'node:fs'
import path from 'node:path'
if(process.env.CI!=='true'||process.env.CSSV_DB_NAME!=='cssvista_briefing_test'||!process.env.CSSV_TLS_DIR)throw Error('Disposable TLS runtime required')
const tls=process.env.CSSV_TLS_DIR,upstream=Number(process.env.CSSV_UPSTREAM_PORT||3019),port=Number(process.env.CSSV_TEST_BROWSER_PORT||3445)
https.createServer({key:readFileSync(path.join(tls,'key.pem')),cert:readFileSync(path.join(tls,'cert.pem'))},(req,res)=>{
 const proxy=http.request({hostname:'127.0.0.1',port:upstream,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+upstream}},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res)})
 proxy.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end('Local preview unavailable')});req.pipe(proxy)
}).listen(port,'127.0.0.1',()=>console.log('Secure local preview https://127.0.0.1:'+port))
