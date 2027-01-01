// Remote control for the top-level document only. No reading of text fields.
(function(){
  var pointer, note, timer, hint, last=0, count=0, x=0, y=0;
  function ui() {
    if (!document.body) return false;
    if(pointer && pointer.parentNode)return true;
    pointer=document.createElement('div');
    pointer.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:21px;height:21px;margin:-12px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 5px 2px #102032;background:#00a58d;display:none;';
    note=document.createElement('div');
    note.style.cssText='position:fixed;left:4vw;bottom:5vh;max-width:90vw;z-index:2147483647;pointer-events:none;background:#0c202e;color:#fff;font:bold 2vw/1.5 sans-serif;padding:1vw 2vw;border-radius:1vw;display:none;';
    document.body.appendChild(pointer);document.body.appendChild(note);
    x=innerWidth/2;y=innerHeight/2;
    return true;
  }
  function show(t){if(!ui())return;note.textContent=t;note.style.display='block';clearTimeout(hint);hint=setTimeout(function(){note.style.display='none';},3100);}
  function draw(){
    pointer.style.left=x+'px';pointer.style.top=y+'px';pointer.style.display='block';
    clearTimeout(timer);timer=setTimeout(function(){pointer.style.display='none';},4700);
  }
  function eat(e){e.stopImmediatePropagation();e.preventDefault();}
  function scroll(delta){
    var a=document.elementFromPoint(x,y);
    while (a && a!==document.body && a!==document.documentElement) {
      if(a.scrollHeight>a.clientHeight && /auto|scroll/.test(getComputedStyle(a).overflowY)){
        var prev=a.scrollTop;a.scrollTop+=delta;if(prev!==a.scrollTop)return;
      }
      a=a.parentElement;
    }
    window.scrollBy(0,delta);
  }
  function click(){
    var a=document.elementFromPoint(x,y);
    if(!a||a.tagName==='IFRAME')return;
    var link=a.closest && a.closest('a[href]');
    if(link){
      if(link.protocol!=='https:'||link.username||link.password){show('Доступні посилання HTTPS');return;}
      if(link.target==='_blank'){ location.assign(link.href);return; }
    }
    if(a.focus) a.focus();
    if(a.click)a.click();
  }
  /*READER*/
  window.addEventListener('keydown',function(e){
    var k=e.keyCode, a=document.activeElement, edit=a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable);
    if(e.isTrusted!==true || !ui())return;
    if(k===405||k===428){eat(e);location.replace(START);return;}
    if(k===403){eat(e);closeView();show(status());return;}
    if(k===427||k===404||k===406){
      eat(e);if(e.repeat)return;
      var links=k!==406;
      if(overlay&&kind===(links?'links':'reader'))closeView();else openView(links);
      return;
    }
    if(overlay){eat(e);viewKey(k);return;}
    if(k===10009||k===27||(!edit&&k===8)){
      eat(e);if(edit){a.blur();return;}
      if(history.length>1)history.back();else location.replace(START);return;
    }
    if(edit)return;
    if(k===13){eat(e);if(pointer.style.display!=='none')click();draw();return;}
    if(k<37||k>40)return;
    eat(e);
    var now=Date.now(); count=(now-last<160)?Math.min(count+1,18):0;last=now;
    var d=Math.max(9,Math.round(innerWidth/105)) + count*3;
    if(k===37||k===39)x=Math.max(5,Math.min(innerWidth-5,x+(k===37?-1:1)*d));
    if(k===38||k===40){y+=(k===38?-1:1)*d;if(y<6||y>innerHeight-6){scroll((k===38?-1:1)*d*3);y=Math.max(6,Math.min(innerHeight-6,y));}}
    draw();
  },true);
  function ready(){if(ui()){draw();show('CH+ — посилання   ·   Синя — читати   ·   CH− — пошук');}}
  if(document.body)ready();else document.addEventListener('DOMContentLoaded',ready);
}());
