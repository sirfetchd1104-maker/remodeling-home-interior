// Node 16+, no dependencies or network access. Serve only preview/.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const http = require('node:http');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'preview');
const scratch = path.resolve(__dirname, '..', '.preview-edit');
const action = process.argv[2] || 'check';
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const pages = ['simulator','compare'];
const supported = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.txt':'text/plain; charset=utf-8'};
const assets = ['index.html','motion.js','motion.css','simulator.html','compare.html','pretendard.woff2','OFL.txt','images/main_before.jpg','images/main_after.jpg','images/kv_object_01.png','images/kv_man_01.png','images/kv_man_02.png'];
function check(content, label) {
  assert(!/price-guide-section|price-range|시공\s*비용\s*참고|만원|estUnitPrice|totalCost|emailjs\.send/i.test(content), 'Price or live submit in '+label);
}
function modules(page) {
  const html = read(page+'.html');
  const json = html.match(/<script type="importmap">([^]*?)<\/script>/)[1];
  return {html,json,map:JSON.parse(json)};
}
function modulePath(page,key) {
  assert(/^[A-Za-z0-9._/-]+$/.test(key) && !key.split('/').includes('..') && !key.startsWith('/'));
  return path.join(scratch,page,key.endsWith('.js')?key:key+'.mjs');
}
const prefix='data:text/javascript;base64,';
function decode(uri) {
  assert(uri.startsWith(prefix));
  return Buffer.from(uri.slice(prefix.length),'base64').toString('utf8');
}
function verify() {
  for(const f of assets) assert(fs.statSync(path.join(root,f)).size>0,f);
  const home=read('index.html');
  check(home,'index');check(read('motion.js'),'motion');
  new vm.Script(read('motion.js'));
  for(const [,id] of home.matchAll(/href="#([^"]+)"/g)) assert(home.includes('id="'+id+'"'),id);
  for(const [,url] of home.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) if(!url.startsWith('https:')) assert(assets.includes(url),url);
  for(const page of pages) {
    const {html,map}=modules(page);
    check(html,page);
    for(const [key,uri] of Object.entries(map.imports)){
      const src=decode(uri);
      if(!key.startsWith('three')) check(src,key);
      if(vm.SourceTextModule) new vm.SourceTextModule(src);
    }
  }
  console.log('Preview OK: '+assets.length+' assets, both 3D import maps, page links, price and submission checks.');
}
if(action==='check') verify();
else if(action==='serve'){
  verify();
  http.createServer((req,res)=>{
    const name=req.url.split('?')[0].slice(1)||'index.html';
    if(!assets.includes(name)){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':supported[path.extname(name)],'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
    fs.createReadStream(path.join(root,name)).pipe(res);
  }).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'));
} else if(action==='unpack'||action==='pack'){
  for(const page of pages){
    const {html,json,map}=modules(page);
    for(const [key,uri] of Object.entries(map.imports)){
      const file=modulePath(page,key);
      if(action==='unpack'){
        fs.mkdirSync(path.dirname(file),{recursive:true});
        fs.writeFileSync(file,decode(uri),{flag:'wx'});
      }else{
        const src=fs.readFileSync(file,'utf8');
        if(!key.startsWith('three')) check(src,key);
        map.imports[key]=prefix+Buffer.from(src).toString('base64');
      }
    }
    if(action==='pack') fs.writeFileSync(path.join(root,page+'.html'),html.replace(json,()=>JSON.stringify(map)));
  }
  verify();
} else throw Error('Use check, serve, unpack or pack');
