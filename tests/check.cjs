'use strict';
// Offline smoke tests. No browser, TV, real search requests or personal data.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const meta = require('../package.json');
const html = fs.readFileSync('start.html','utf8');
const moduleText = fs.readFileSync(meta.main,'utf8');
const main = new vm.Script(moduleText, {filename:'browser.js'});
const page = new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1],{filename:'start.html'});
function context(url,subframe=false) {
  let id=0, last=null;
  const handlers = {}, opened = [], byId={}, tags=[];
  const location=new URL(url);
  location.assign=u=>opened.push(u);
  location.replace=u=>opened.push(u);
  const listen=(type,fn)=>{(handlers[type] ||= []).push(fn)};
  function send(type,ev={}){for(const fn of handlers[type]||[])fn(ev);}
  function node(tag) {
    const item = {tagName:tag.toUpperCase(),id:'',children:[],style:{},textContent:'',className:'',
      appendChild(n){this.children.push(n);n.parentNode=this;return n;},
      removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parentNode=null;},
      get lastChild(){return this.children.at(-1);},
      set innerHTML(s){if(s==='')this.children=[];},
      setAttribute(){},hasAttribute(){return false;},
      focus(){document.activeElement=this;if(this.onfocus)this.onfocus();},
      click(){if(this.onclick)this.onclick();},
      getBoundingClientRect(){return {left:this.uid*2,right:this.uid*2+1,top:2,bottom:3,width:8,height:8};},
      uid:++id};
    return item;
  }
  const document={body:node('body'),createElement:node,activeElement:null,addEventListener:listen,
    getElementById:k=>byId[k],querySelector:()=>null,querySelectorAll:()=>tags};
  for(const m of html.matchAll(/id="([a-z-]+)"/g)){const el=node('div');el.id=m[1];byId[el.id]=el;}
  byId.tools.appendChild(byId.query);
  const ctx=vm.createContext({URL,atob,location,addEventListener:listen,removeEventListener(){},document,
    innerWidth:1280,innerHeight:720,history:{length:1},Event:class {constructor(type){this.type=type;}},
    dispatchEvent:e=>send(e.type,e),setTimeout:fn=>(last=fn,1),clearTimeout(){},
    getComputedStyle(){return {visibility:'visible', opacity:'1'};}});
  vm.runInContext('window=self=globalThis;top='+(subframe?'{}':'window'),ctx);
  const press=(keyCode,key)=>send('keydown',{keyCode,key,isTrusted:true,preventDefault(){},stopImmediatePropagation(){}});
  return {ctx,opened,handlers,press,byId,document,send,tags,node,tick:()=>last()};
}
test('TizenBrew resolves the module and the matching start URL',()=>{
  const name='gh/MercenariX/tv-web-ua';
  assert.equal(meta.packageType,'mods');
  assert.equal(meta.websiteURL,'http://127.0.0.1:8081/module/'+encodeURIComponent(name)+'/start.html');
  assert.equal(meta.evaluateScriptOnDocumentStart,false);
  assert.equal(meta.serviceFile,undefined);
  assert.equal(meta.main,'browser.js');
  assert(!/\/\*(REMOTE|READER|COMPILER|INFLATER|VERSION|POLYFILLS)\*\//.test(moduleText));
  assert(!/<script[^>]+src=/.test(html));
});
test('local diagnostics work even after late injection, and only once',()=>{
  const c=context(meta.websiteURL);
  page.runInContext(c.ctx);main.runInContext(c.ctx);
  assert(c.byId.module.textContent.includes(meta.version));
  assert.equal(c.ctx.TVUA.error,'');
  const original=c.ctx.TVUA; main.runInContext(c.ctx);
  assert.equal(c.ctx.TVUA,original);
  const r=original.probe();
  for(const key of ['modern','defaults','binding','async','flat','entries','params'])assert.equal(r[key][1],true,key);
  assert.equal(r.wasm[0],r.wasm[1]);assert.equal(r.grid[0],r.grid[1]);
  assert.equal(c.ctx.Babel,undefined);assert.equal(c.ctx.fflate,undefined);
  assert.deepEqual(c.opened,[]);
});
test('remote input, search, back, keyboard and an offline start',()=>{
  const c=context(meta.websiteURL);
  page.runInContext(c.ctx);
  const {byId,press}=c;
  assert.equal(c.document.activeElement.textContent,'й');
  press(13);press(39);press(13);
  assert.equal(byId.query.textContent,'йц');
  press(403);press(32,' ');press(406);press(13);
  assert.equal(byId.query.textContent,'й q');
  press(427);press(13);press(39);press(13);byId.links.children[0].click();
  assert.deepEqual(c.opened,[
    'https://lite.duckduckgo.com/lite/?q=%D0%B9%20q',
    'https://www.google.com/search?hl=uk&q=%D0%B9%20q',
    'https://uk.wikipedia.org/w/index.php?search=%D0%B9%20q']);
  press(405);c.tick();assert.match(byId.about.textContent,/ще не запустився/);
  press(10009);assert.equal(byId.panel.style.display,'none');
  press(10009);assert.equal(byId.query.className,'idle');
});
test('direct address field accepts HTTPS domains, rejects suspicious entries',()=>{
  const c=context(meta.websiteURL);page.runInContext(c.ctx);
  for(const q of ['javascript:alert(1)','http://example.org','file:///tmp/index','example.org:8888','a@b.example.com','localhost','router.local','127.0.0.1','[::1]','a b','site.internal','example.org','https://example.org/page?q=abc']){
    c.byId.tools.lastChild.click();
    for (const letter of q)c.press(0,letter);
    c.byId.commands.lastChild.click();
  }
  assert.deepEqual(c.opened,['https://example.org/','https://example.org/page?q=abc']);
});
test('ignored scopes and sensitive URL patterns stay untouched',()=>{
  for(const [url,sub] of [['https://example.org/',true],['http://example.org/'],['https://accounts.example.org/'],['https://example.org/sign-in'],['https://example.org/checkout'],['https://example.org/payment']]){
    const c=context(url,sub);main.runInContext(c.ctx);
    assert.equal(c.ctx.__tvuaLoaded,undefined,url);
    assert.equal(c.handlers.error,undefined,url);
  }
});
test('ignore synthetic errors and never repeat valid scripts',()=>{
  const c=context('https://example.org/');main.runInContext(c.ctx);
  let calls=0;
  const d=c.document;d.currentScript={ownerDocument:d,parentNode:{insertBefore(){calls++}},tagName:'SCRIPT',text:'throw new SyntaxError("no")',hasAttribute:()=>false};
  c.send('error',{isTrusted:true,message:'SyntaxError'});
  d.currentScript.text='var =';c.send('error',{isTrusted:false,message:'SyntaxError'});
  for(const attr of ['nonce','src','integrity']){
    d.currentScript.hasAttribute=k=>k===attr;c.send('error',{isTrusted:true,message:'SyntaxError'});
  }
  assert.equal(calls,0);assert.equal(d.currentScript.__uaTried,undefined);
});
test('link view skips insecure, hidden, and duplicate links and supports OK',()=>{
  const c=context('https://example.org/');
  function anchor(url,hidden=false){
    const link=Object.assign(c.node('a'),new URL(url));
    Object.assign(link,{href:url,protocol:new URL(url).protocol,hostname:new URL(url).hostname,innerText:'Приклад',getClientRects:()=>hidden?[]:[{}]});
    return link;
  }
  c.tags.push(anchor('http://example.org/'),anchor('https://example.org/1',true),anchor('https://example.org/2'),anchor('https://example.org/2'),anchor('https://example.org/3'));
  main.runInContext(c.ctx);c.press(427);c.press(40);c.press(13);
  assert.deepEqual(c.opened,['https://example.org/3']);
  c.press(428);assert.equal(c.opened.at(-1),meta.websiteURL);
});
test('published bundle and third party notices match source',()=>{
  execFileSync(process.execPath,['build.cjs','--check']);
});
