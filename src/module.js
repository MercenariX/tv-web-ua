/* TV Web UA. Bundled dependencies and notices in THIRD_PARTY.txt.
   A TizenBrew module for public pages. No local server, accounts or remote compiler.
   This file is invoked once in each new page. Keep the loader in ES5. */
(function () {
  var START = /*START_URL*/;
  var VERSION = /*VERSION*/;
  if (window !== window.top || window.__tvuaLoaded) return;
  var here = location.href.split('#')[0].split('?')[0];
  var home = here.replace(/%2f/ig, '%2F') === START;
  if (!home && location.protocol !== 'https:') return;
  // Never try to repair sign-in or payment screens.
  if (!home && /(^|[.\/-])(accounts?|login|signin|sign-in|auth|bank|payment|checkout|pay)([.\/-]|$)/i.test(location.host + location.pathname)) return;
  window.__tvuaLoaded = true;
  var before = samples(), repaired = 0, rejected = 0, compiler, fault = '';
  function samples() {
    return {
      flat: typeof Array.prototype.flat === 'function',
      entries: typeof Object.entries === 'function',
      params: typeof window.URLSearchParams === 'function',
      wasm: typeof window.WebAssembly === 'object',
      grid: !!(window.CSS && CSS.supports && CSS.supports('display', 'grid'))
    };
  }
  function fill(module, exports, define) {
    /*POLYFILLS*/
  }
  function observe(module, exports, define) {
    /*INTERSECTION*/
    if (!window.ResizeObserver) {
      /*RESIZE*/
    }
  }
  try { fill.call(window); if (window.document && window.Element) observe.call(window); } catch (e) { fault = 'Помилка доповнень'; }
  function unpack(data) {
    var codec = {};
    (function(self, module, exports, define) {
      /*INFLATER*/
    }(codec));
    var raw=atob(data), bytes=new Uint8Array(raw.length);
    for (var j=0;j<raw.length;j++) bytes[j]=raw.charCodeAt(j);
    return codec.fflate.strFromU8(codec.fflate.unzlibSync(bytes));
  }
  function loadCompiler(module, exports, define) {
    // Compile the pinned, local Babel library only on demand. Chromium 47
    // otherwise parses the entire compiler on every page. Script policy applies.
    var source = unpack(/*COMPILER*/);
    new Function('module','exports','define', source).call(window,module,exports,define);
  }
  function babel() {
    if (!compiler) {
      var local = {exports:{}};
      loadCompiler.call(window,local,local.exports,undefined);
      compiler = local.exports;
      if (compiler.disableScriptTags) compiler.disableScriptTags();
    }
    return compiler;
  }
  function translate(source) {
    if (!source || source.length > 131072) return '';
    var result = babel().transform(source, {
      presets: [['env', {targets: {ie:'11'}, modules:false, useBuiltIns:false}]],
      sourceType:'script', comments:false, compact:true, sourceMaps:false,
      parserOpts:{allowReturnOutsideFunction:false}
    }).code;
    // This is only a parse check. Never execute a site's code in a service.
    new Function(result);
    return result;
  }
  function probe() {
    var row = {}, examples = {
      modern:'var obj={x:2}; returnValue = (obj?.x ?? 1) === 2;',
      defaults:'function f(x=3){return x ** 2} returnValue=f()===9;',
      binding:'const {n}={n:9}; let k=n; returnValue=k===9;',
      async:'async function f(){return await 7} returnValue=typeof f().then === "function";'
    };
    Object.keys(examples).forEach(function(k) {
      var input = '(function(){var returnValue=false;'+examples[k]+'return returnValue})()';
      function ok(s) { return new Function('return '+s)()===true; }
      var native = false, adapted = false;
      try { native = ok(input); } catch(ignore) {}
      try {
        var out = translate('function sample(){var returnValue=false;'+examples[k]+'return returnValue}');
        adapted = new Function(out+';return sample()')()===true;
      } catch(ignore) {}
      row[k] = [native,adapted];
    });
    var now = samples();
    Object.keys(before).forEach(function(k) { row[k] = [before[k],now[k]]; });
    return row;
  }
  if (home) {
    window.TVUA = {version:VERSION, probe:probe, error:fault};
    window.dispatchEvent(new Event('tvua-ready'));
    return;
  }

  // Only retry an inline, classic script when this engine actually rejected
  // its syntax. No fetching script text, credentials or cross-origin resources.
  // Leave module scripts, integrity checks, nonces, and page CSP alone.
  var attempted=0, bytes=0, retrying=false;
  function onSyntax(ev) {
    if (retrying || attempted>=4 || fault || ev.isTrusted!==true || !/SyntaxError/.test(ev.message || '')) return;
    var original = document.currentScript;
    if (!original && ev.filename && ev.filename.split('#')[0]===hereWithQuery()) {
      var scripts=document.scripts;
      if (document.readyState==='loading' && scripts.length) original=scripts[scripts.length-1];
    }
    if (!original || !original.parentNode || original.ownerDocument!==document ||
        original.tagName!=='SCRIPT' || original.__uaTried ||
        original.hasAttribute('src') || original.hasAttribute('integrity') || original.hasAttribute('nonce') ||
        !/^(?:(?:text|application)\/(?:java|ecma)script)?$/i.test((original.type||'').trim())) return;
    if (document.querySelector('input[type="password"],meta[http-equiv="Content-Security-Policy"]')) return;
    var source=original.text || '';
    if (!source || source.length > 131072 || source.length + bytes > 262144) return;
    // Even if the site itself throws a SyntaxError, never rerun valid code.
    try { new Function(source); return; } catch(e) { if(e.name!=='SyntaxError')return; }
    original.__uaTried=true; attempted++; bytes+=source.length; retrying=true;
    try {
      var translated=translate(source);
      if (translated) {
        var tag=document.createElement('script');
        tag.__uaTried=true;
        tag.text=translated;
        original.parentNode.insertBefore(tag,original.nextSibling);
        if (tag.parentNode) tag.parentNode.removeChild(tag);
        repaired++;
      }
    } catch (e) { rejected++; }
    finally {retrying=false;}
  }
  function hereWithQuery(){ return location.href.split('#')[0]; }
  window.addEventListener('error',onSyntax,true);
  function status(){return fault || ('TV Web UA '+VERSION+'   ·   перетворено '+repaired+'   ·   відхилено '+rejected);}
  /*REMOTE*/
}());
