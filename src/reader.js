// The two views below use the visible text in this document only.
// They never load another copy of the page or insert site-provided HTML.
var overlay, pane, kind, selected, items;
function closeView(){
  if(overlay && overlay.parentNode)overlay.parentNode.removeChild(overlay);
  overlay=null;pane=null;items=null;
}
function visible(el){
  if(!el || !el.getClientRects().length)return false;
  var box=el.getBoundingClientRect();
  if(box.width<2||box.height<2||box.right<=0||box.left>=innerWidth)return false;
  if(el.closest && el.closest('nav[hidden], [aria-hidden="true"], [hidden], form, [inert]'))return false;
  var style=getComputedStyle(el);
  return style.visibility==='visible' && style.opacity!=='0';
}
function part(root, text, css){
  var el=document.createElement('div');
  el.style.cssText=css;el.textContent=text;root.appendChild(el);return el;
}
function collect(links){
  var root=links?document:(document.querySelector('article,main,[role="main"]')||document);
  var nodes=root.querySelectorAll(links?'a[href]':'h1,h2,h3,p,blockquote,li'), seen=Object.create(null), found=[];
  var limit=links?120:260,size=0;
  for(var i=0;i<nodes.length && i<1500 && found.length<limit && size<60000;i++){
    var el=nodes[i];
    if(links && (el.protocol!=='https:'||!el.hostname||el.username||el.password||el.hasAttribute('download')||seen[el.href]))continue;
    if(!links && (el.closest && el.closest('header nav,nav,aside,footer,form,button,script,style') || el.querySelector('p,h1,h2,h3,ul,ol')))continue;
    if(!visible(el))continue;
    var text=(el.innerText||'').replace(/\s+/g,' ').trim();
    if(!text || (!links && text.length<3))continue;
    if(links)seen[el.href]=true;
    size+=text.length;
    found.push({text:text.slice(0,links?220:5000), heading:/^H/.test(el.tagName), link:links?el.href:'', host:links?el.hostname:''});
  }
  return found;
}
function point(index){
  if(!items || !items.length)return;
  items[selected].row.style.background='transparent';items[selected].row.style.color='white';
  selected=Math.min(items.length-1,Math.max(0,index));
  var active=items[selected].row;
  active.style.background='#9af4da';active.style.color='#0b1928';
  var y=active.offsetTop;
  if(y<pane.scrollTop)pane.scrollTop=y;
  if(y+active.offsetHeight>pane.scrollTop+pane.clientHeight)pane.scrollTop=y+active.offsetHeight-pane.clientHeight;
}
function openView(links){
  closeView();
  var data=collect(links);
  if(!data.length){show(links?'Видимих посилань HTTPS немає':'На сторінці немає доступних абзаців');return;}
  pointer.style.display=note.style.display='none';
  overlay=document.createElement('div');
  overlay.style.cssText='position:fixed;z-index:2147483647;top:0;left:0;width:100vw;height:100vh;box-sizing:border-box;padding:5vh 7vw;background:#0b1321;color:white;text-align:left;font:normal 2.1vw/1.42 Arial,sans-serif;direction:ltr;';
  kind=links?'links':'reader';selected=0;items=data;
  part(overlay,(links?'Посилання':'Читання')+'   ·   '+location.hostname,
       'font:bold 2.1vw/1.3 Arial,sans-serif;color:#99f2db;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;');
  part(overlay,links?'↑ ↓ — вибір     OK — відкрити     → — читати     Назад — на сайт':'↑ ↓ — гортати     ← — посилання     Назад — на сайт',
       'font:normal 1.55vw/1.6 Arial,sans-serif;color:#c5d6ea;margin:1vh 0 2.3vh;');
  pane=part(overlay,'','display:block;position:relative;overflow:auto;height:75vh;overflow-wrap:break-word;white-space:normal;');
  data.forEach(function(item){
    if(links){
      item.row=part(pane,item.text,'color:white;border-radius:.7vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:1vh 1.4vw;margin-bottom:.3vh;font:normal 2vw/1.4 Arial,sans-serif;');
      part(item.row,item.host,'color:inherit;opacity:.8;font:normal 1.38vw/1.4 Arial,sans-serif;');
    } else {
      part(pane,item.text,'padding:.45em 0;white-space:normal;overflow-wrap:break-word;font:'+(item.heading?'bold 2.55vw':'normal 2.15vw')+'/1.5 Arial,sans-serif;color:'+(item.heading?'#9af4da':'white')+';');
    }
  });
  document.body.appendChild(overlay);
  if(links)point(0);
}
function viewKey(k){
  var links=kind==='links';
  if(k===10009||k===27||k===8||k===13&&!links){closeView();return;}
  if(links&&k===13){var url=items[selected].link;closeView();location.assign(url);return;}
  if(links&&k===39||!links&&k===37){openView(!links);return;}
  if(k!==38&&k!==40)return;
  var dir=k===38?-1:1;
  if(links)point(selected+dir);else pane.scrollTop+=dir*Math.round(pane.clientHeight*.76);
}
