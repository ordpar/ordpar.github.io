(function(){var E=document.documentElement,c=E.classList;c.add('ordpar-js');try{var W=window,T={"theme":["system","light","dark"],"look":["standard","paper"],"colour":["wine","burnt-orange","ordbokene"],"lang":["en"],"layout":["ordpar","ordbokene"],"nbonly":["off","on"],"nbequiv":["hidden","shown"],"nbrows":["nbdef","none"],"nbhover":["none","nbdef"],"nbicon":["off","on"],"defs":["both","en","no"],"examples":["both","no"],"exeye":["off","on"],"exeyewhat":["examples","all"],"levels":["on","off"],"phraseorder":["level","alpha"],"senseorder":["book","usage"],"exlimit":["all","1","2","3","4","5","6","7","8","9","10"],"exmore":["on","off"],"emph":["no","en"],"subsenses":["defs","en"],"formulas":["both","en","no"],"ety":["en","no","both"],"labels":["en","no"],"infl":["button","open"],"pframes":["on","off"],"glossnums":["order","every","off"],"glossmany":["cut","all"],"glosslight":["on","off"],"glossscroll":["offscreen","never"],"xref":["mini","page"],"peek":["on","nb","off"],"mini":["article","both","en"],"minicontent":["full","slim"],"nestminis":["inplace","second","stacked","off"],"minispacing":["article","compact"],"minitext":["article","smaller"],"miniscroll":["on","off"],"minihw":["link","article"],"audio":["on","off"],"audiospeed":["recorded","90"],"listview":["forms","multi","on","off"],"suggestrows":["standard","roomy"],"minifetch":["point","click","page"],"stats":["on","off"]},K="ordpar-visit",Q="ordpar-popup",V=null,P=null,O=Object.prototype.hasOwnProperty;try{var H=location.hash.slice(1).split('&'),o={},n=0,r=0,k=[],i,p;for(i=0;i<H.length;i++){p=H[i].split('=');if(p[0]==='popup'&&p.length>1){r=1;if(p[1]==='on'||p[1]==='off')P=p[1]}else if(O.call(T,p[0])){n=1;if(T[p[0]].indexOf(p[1])>=0)o[p[0]]=p[1]}else if(H[i])k.push(H[i])}if(n){V=o;try{sessionStorage.setItem(K,JSON.stringify(o))}catch(x){}}if(P)try{P==='on'?sessionStorage.setItem(Q,P):sessionStorage.removeItem(Q)}catch(x){}if(n||r)try{history.replaceState(history.state,'',location.pathname+location.search+(k.length?'#'+k.join('&'):''))}catch(x){}}catch(x){}if(!V)try{V=JSON.parse(sessionStorage.getItem(K))}catch(x){}if(V&&typeof V==='object'){p={};for(i in V)if(O.call(V,i)&&O.call(T,i)&&T[i].indexOf(V[i])>=0)p[i]=V[i];V=p}else V=null;if(!P)try{P=sessionStorage.getItem(Q)}catch(x){}try{if(/\/settings\/(?:index\.html)?$/.test(location.pathname))V=P=null}catch(x){}P==='on'&&c.add('ordpar-compact');W.ordparVisit={table:T,colour:"wine",settings:V};W.ordparRead=function(y){var v=W.ordparVisit.settings;if(v&&O.call(v,y))return v[y];try{return localStorage.getItem(y)}catch(x){return null}};var s={getItem:W.ordparRead},t=s.getItem('theme')||'system';if(t==='dark'||(t==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches))c.add('nightMode');s.getItem('look')==='paper'&&E.setAttribute('data-look','paper');var a=s.getItem('colour');if(a&&/^[a-z][a-z0-9-]*$/.test(a))E.setAttribute('data-accent',a);var L=s.getItem('nbonly')==='on',H=L&&s.getItem('nbequiv')!=='shown',v=L?'no':s.getItem('defs'),m=L?'no':s.getItem('mini');v=v==='en'||v==='no'?v:'';m=m==='en'||m==='both'?m:v;v&&c.add('ordpar-defs-'+v);m==='en'&&c.add('ordpar-mini-en');(H?s.getItem('nbhover')!=='nbdef':s.getItem('peek')==='off')&&c.add('ordpar-peek-off');L&&c.add('ordpar-nbo');H&&c.add('ordpar-nbo-noeq');H&&s.getItem('nbrows')==='none'&&c.add('ordpar-nbo-rows0');(H?s.getItem('nbhover')==='nbdef':s.getItem('peek')==='nb')&&c.add('ordpar-nbo-hovnb');s.getItem('nbicon')!=='on'&&c.add('ordpar-nbicon-off');s.getItem('labels')==='no'&&c.add('ordpar-labels-no');s.getItem('pframes')==='off'&&c.add('ordpar-pframes-off');s.getItem('minihw')==='article'&&c.add('ordpar-minihw-article');s.getItem('minicontent')==='slim'&&c.add('ordpar-minicontent-slim');s.getItem('minispacing')==='compact'&&c.add('ordpar-minispacing-compact');s.getItem('minitext')==='smaller'&&c.add('ordpar-minitext-smaller');s.getItem('miniscroll')==='off'&&c.add('ordpar-miniscroll-off');var f=s.getItem('minifetch');(f==='click'||f==='page')&&c.add('ordpar-minifetch-'+f);f=L?'no':s.getItem('formulas');f!=='en'&&c.add('ordpar-formulas-'+(f==='no'?'no':'both'));f=L?'no':s.getItem('ety');(f==='no'||f==='both')&&c.add('ordpar-ety-'+f);s.getItem('suggestrows')==='roomy'&&c.add('ordpar-suggestrows-roomy');s.getItem('emph')!=='en'&&c.add('ordpar-emph-no');!L&&s.getItem('subsenses')==='en'&&c.add('ordpar-subsen-en');s.getItem('layout')==='ordbokene'&&c.add('ordpar-layout-ordbokene');(L||s.getItem('examples')==='no')&&c.add('ordpar-examples-no');s.getItem('exeye')==='on'&&c.add('ordpar-exeye-on');s.getItem('exeyewhat')==='all'&&c.add('ordpar-exeye-all');s.getItem('levels')!=='off'&&c.add('ordpar-levels-on');s.getItem('phraseorder')!=='alpha'&&c.add('ordpar-phraseorder-level');f=s.getItem('exlimit');f!=='all'&&c.add('ordpar-exlimit-'+(/^(?:[1-9]|10)$/.test(f)?f:3));f=s.getItem('glossnums');(f==='every'||f==='off')&&E.setAttribute('data-ordpar-glossnums',f);s.getItem('glossmany')==='all'&&E.setAttribute('data-ordpar-glossmany','all');s.getItem('exmore')==='off'&&c.add('ordpar-exmore-off')}catch(x){}var D=document;D.addEventListener&&D.addEventListener('submit',function(e){var f=e.target,i;if(e.defaultPrevented||!f.classList||!f.classList.contains('ordpar-search'))return;e.preventDefault();i=D.getElementById('ordpar-q');i=i?i.value.trim():'';if(i)location.href=f.action.split(/[?#]/)[0]+'#q='+encodeURIComponent(i)})})();
(function(W){
var D=W.document,E=D&&D.documentElement,LINE={"href":"https://ordbokene.no/nob/bm/","link":["Bokmålsordboka's article on ordbokene.no","Bokmålsordbokas artikkel på ordbokene.no"],"order":["The senses are in our order, mainly by how common they are.","Betydningene står i vår rekkefølge, hovedsakelig etter hvor vanlige de er."]};
if(!E||!E.getAttribute)return;
function want(){
 var v=null;try{v=W.ordparRead?W.ordparRead('senseorder'):W.localStorage.getItem('senseorder');}catch(x){}
 return v==='usage';}
function each(root,sel,fn){
 if(root.matches&&root.matches(sel))fn(root);
 var a=root.querySelectorAll(sel);for(var i=0;i<a.length;i++)fn(a[i]);}
function part(el,w){return el.getAttribute('data-so').split('.')[w?1:0];}
function moved(el){return el.hasAttribute('data-sn');}
function isList(el){return el.tagName==='OL'||el.tagName==='DIV';}
function perm(el){return el.getAttribute('data-so').split('').map(function(c){return parseInt(c,36);});}
function isBullet(n){return n.tagName==='DIV'&&n.classList.contains('ordbok-sub')&&!n.classList.contains('ordpar-comp');}
function isRun(n){return n.tagName==='OL'&&n.classList.contains('ordbok-subsenses');}
function units(el){
 var out=[],c,i;
 for(c=el.firstElementChild;c;c=c.nextElementSibling){
  if(el.tagName==='OL'||isBullet(c))out.push(c);
  else if(isRun(c))for(i=c.firstElementChild;i;i=i.nextElementSibling)out.push(i);}
 return out;}
function built(el,us){
 var p=perm(el),m=moved(el),out=[],i;
 if(p.length!==us.length)return null;
 for(i=0;i<us.length;i++)out[m?p[i]:i]=us[i];
 for(i=0;i<us.length;i++)if(!out[i])return null;
 return out;}
function list(el,w){
 var us=units(el),b=built(el,us),to,i,k=0,done=[],bullets;
 if(!b)return false;
 to=w?perm(el).map(function(n){return b[n];}):b;
 bullets=us.filter(isBullet).length;
 if(el.tagName==='DIV'&&bullets&&bullets<us.length){runs(el,us,to);return true;}
 for(i=0;i<to.length;i++){
  while(k<us.length&&done.indexOf(us[k])>=0)k++;
  if(us[k]!==to[i])us[k].parentNode.insertBefore(to[i],us[k]);
  done.push(to[i]);}
 return true;}
function runs(el,us,to){
 var d=el.ownerDocument,f=d.createDocumentFragment(),old=[],c,run=null,n=0,i,first=null;
 for(c=el.firstElementChild;c;c=c.nextElementSibling){if(isRun(c))old.push(c);if(!first&&(isRun(c)||isBullet(c)))first=c;}
 var at=el.insertBefore(d.createTextNode(''),first);
 for(i=0;i<to.length;i++){
  if(isBullet(to[i])){run=null;f.appendChild(to[i]);continue;}
  if(!run){run=old[0].cloneNode(false);run.removeAttribute('start');if(n)run.setAttribute('start',String(n+1));f.appendChild(run);}
  n++;run.appendChild(to[i]);}
 for(i=0;i<old.length;i++)el.removeChild(old[i]);
 el.replaceChild(f,at);}
function number(el,w){
 var t=el,v=part(el,w);
 while(t&&t.nodeType===1)t=t.lastChild;
 if(!t||t.nodeType!==3)return false;
 t.data=t.data.replace(/\d+(?=\)\s*$)/,v);return true;}
function mark(el,w){
 var v=part(el,w),d=el.ownerDocument,c,s,q;
 for(c=el.lastElementChild;c;c=c.previousElementSibling)if(c.tagName==='SUP'&&c.hasAttribute('data-gm')){el.removeChild(c);break;}
 if(!v)return true;
 s=d.createElement('sup');s.setAttribute('data-gm',v.charAt(0)==='o'?'o e':'e');
 q=s.appendChild(d.createElement('span'));q.setAttribute('data-nosnippet','');
 v=v.slice(1).split('/');
 if(v.length<2)q.textContent=v[0];
 else['data-gcut','data-gall'].forEach(function(a,i){
  var x=q.appendChild(d.createElement('span'));x.setAttribute(a,'');x.textContent=v[i];});
 el.appendChild(s);return true;}
function one(el,w){
 if(moved(el)===w)return 0;
 if(!(el.hasAttribute('data-gs')?mark:isList(el)?list:number)(el,w))return 0;
 if(w)el.setAttribute('data-sn','');else el.removeAttribute('data-sn');
 return 1;}
function order(root){
 var w=want(),n=0,d=root.ownerDocument||root,f=d.activeElement;
 each(root,'[data-so]',function(el){n+=one(el,w);});
 if(n&&f&&f!==d.body&&f.isConnected&&d.activeElement!==f)try{f.focus({preventScroll:true});}catch(x){}
 return n;}
function inBook(root,els){
 var out=[].slice.call(els);
 each(root,'[data-so][data-sn]',function(el){
  if(!isList(el))return;
  var b=built(el,units(el)),at=-1,some=[];
  if(!b)return;
  b.forEach(function(u){out.forEach(function(e){if(u.contains(e))some.push(e);});});
  out.some(function(e,i){if(some.indexOf(e)>=0){at=i;return true;}});
  if(some.length)out.splice.apply(out,[at,some.length].concat(some));});
 return out;}
function own(a){
 var ls=a.querySelectorAll('ol[data-sn],div[data-sn]');
 for(var i=0;i<ls.length;i++)if(!ls[i].closest('.ordbok-expr,.ordbok-xmini'))return true;
 return false;}
function footOf(a){
 for(var c=a.parentNode&&a.parentNode.firstElementChild;c;c=c.nextElementSibling){
  if(c.classList.contains('ordpar-card-foot'))return c;
  if(c.classList.contains('ordpar-result-controls'))return a.parentNode;}
 return null;}
function kid(n,c){for(var k=n&&n.firstElementChild;k;k=k.nextElementSibling)if(k.classList.contains(c))return k;return null;}
function pair(p,en,nb){
 var a=D.createElement('span'),b=D.createElement('span');
 a.className='ordpar-l-en';a.textContent=en;b.className='ordpar-l-nb';b.lang='nb';b.setAttribute('data-nosnippet','');b.textContent=nb;
 p.appendChild(a);p.appendChild(b);}
function link(id,words){
 var a=D.createElement('a'),s=D.createElement('span');a.href=LINE.href+id;a.rel='noopener';a.textContent=words;
 s.setAttribute('aria-hidden','true');s.textContent=' \u2197';a.appendChild(s);return a;}
function foot(a){
 var h=footOf(a),w=own(a),old=h&&h.querySelector('[data-sl]'),p,s,r,id,l;
 if(!h||!!old===w)return;
 if(old){old.parentNode.removeChild(old);return;}
 p=kid(h,'ordpar-change');
 if(p){
  s=D.createElement('span');s.setAttribute('data-sl','');
  pair(s,LINE.order[0],LINE.order[1]);s.appendChild(D.createTextNode(' '));
  p.insertBefore(s,p.querySelector('a'));return;}
 r=h.closest('[data-id]');id=r?r.getAttribute('data-id'):E.getAttribute('data-article-id');
 if(!/^\d+$/.test(id||''))return;
 p=D.createElement('p');p.className='ordpar-change';p.setAttribute('data-sl','');
 pair(p,LINE.order[0],LINE.order[1]);p.appendChild(D.createTextNode(' '));
 l=link(id,LINE.link[0]);l.className='ordpar-l-en';p.appendChild(l);
 l=D.createElement('span');l.className='ordpar-l-nb';l.lang='nb';l.setAttribute('data-nosnippet','');
 l.appendChild(link(id,LINE.link[1]));p.appendChild(l);h.appendChild(p);}
function feet(root){each(root,'.ordpar-article',function(a){if(!a.closest('.ordbok-xmini'))foot(a);});}
function sync(root){var n=order(root||D);feet(root||D);return n;}
W.ordparSenses={order:order,sync:sync,inBook:inBook};

var wait=[],seen=null;
function whole(n){
 for(;n&&n!==E;n=n.parentNode)if(n.nextSibling)return true;
 return D.readyState!=='loading';}
function show(el){el.style.visibility='';if(!el.getAttribute('style'))el.removeAttribute('style');}
function stop(){if(seen)seen.disconnect();seen=null;wait.forEach(show);wait=[];}
function look(){
 var w=want(),f;
 wait=wait.filter(function(el){
  if(!whole(el)){el.style.visibility='hidden';return true;}
  one(el,w);show(el);return false;});
 f=D.querySelector('.ordpar-card-foot');
 if(f&&whole(f)&&!f._so){f._so=1;feet(D);}}
if(W.MutationObserver&&D.readyState==='loading'&&want()){
 seen=new W.MutationObserver(function(rs){
  try{
   rs.forEach(function(r){[].forEach.call(r.addedNodes,function(n){
    if(n.nodeType===1)each(n,'[data-so]',function(el){if(!el._so){el._so=1;wait.push(el);}});});});
   look();
  }catch(x){stop();}});
 seen.observe(E,{childList:true,subtree:true});
 D.addEventListener('readystatechange',function(){
  if(!seen)return;
  try{look();}catch(x){}
  stop();});}
if(W.addEventListener)W.addEventListener('pageshow',function(e){
 if(!e.persisted)return;
 var V=W.ordparVisit&&W.ordparVisit.settings,v=null,M=W.ordparMinis;
 if(V){try{v=JSON.parse(W.sessionStorage.getItem('ordpar-visit'));}catch(x){}
  if(v&&v.senseorder)V.senseorder=v.senseorder;else delete V.senseorder;}
 if(sync(D)&&M&&M.close)M.close();});
})(window);
