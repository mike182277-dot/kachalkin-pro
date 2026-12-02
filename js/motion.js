// Движение: проявление текста при прокрутке и плавная прокрутка.
// Если в системе включено «уменьшение движения» или браузер старый, скрипт ничего не делает и страница остаётся обычной.
(function(){
  var root=document.documentElement;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||!('IntersectionObserver' in window)) return;

  // 1. Заголовки: слова проявляются по очереди
  function words(el){
    var i=0,nodes=[],tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),n;
    while((n=tw.nextNode())) nodes.push(n);
    nodes.forEach(function(t){
      if(!t.nodeValue.trim()) return;
      var f=document.createDocumentFragment();
      t.nodeValue.split(/([ \n\t]+)/).forEach(function(p){
        if(!p) return;
        if(/^[ \n\t]+$/.test(p)){f.appendChild(document.createTextNode(' '));return}
        var s=document.createElement('span');s.className='wd';s.style.setProperty('--i',i++);s.textContent=p;f.appendChild(s);
      });
      t.parentNode.replaceChild(f,t);
    });
  }
  var heads=document.querySelectorAll('.hero h1,.site h2,.punch,.pull');
  heads.forEach(words);

  // 2. Блоки: мягко поднимаются, соседи по очереди
  var groups=['.hero .label','.hero-b>div','.photo-cap','.nums>div','.sec .label','.sec .lead','.list li','.cols3>div','.two>div','.grid6>div','.steps3>figure','.more3>figure','.docs','.magnet','.case','.story','.empty','.host .txt','.faq details','.logos li','.reels','.pgrid figure','.film','.r23 .f23','.lead-sec .lead','.lead-sec .direct','.form>*','.fin>*','.quote cite','.count'];
  var blocks=[];
  document.querySelectorAll(groups.join(',')).forEach(function(el){ if(!el.closest('.menu')) blocks.push(el); });
  blocks.forEach(function(el){
    var d=0,p=el.previousElementSibling;
    while(p&&d<5){ if(blocks.indexOf(p)>-1) d++; p=p.previousElementSibling; }
    el.classList.add('rv');el.style.setProperty('--d',d);
  });
  // фото: лёгкое приближение при появлении
  var zooms=document.querySelectorAll('.hero-img,.stage,.host figure,.f23');
  zooms.forEach(function(z){z.classList.add('zm')});

  root.classList.add('anim');
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)} });
  },{rootMargin:'0px 0px -8% 0px',threshold:.12});
  heads.forEach(function(h){io.observe(h)});
  blocks.forEach(function(b){io.observe(b)});
  zooms.forEach(function(z){io.observe(z)});
  // страховка: если что-то не сработало, через 4 секунды после загрузки показываем всё, что уже на экране или выше
  window.addEventListener('load',function(){setTimeout(function(){
    document.querySelectorAll('.anim .rv:not(.in),.anim h1:not(.in),.anim h2:not(.in)').forEach(function(el){
      if(el.getBoundingClientRect().top<window.innerHeight) el.classList.add('in');
    });
  },4000)});

  // 3. Плавная прокрутка: только мышь и тачпад, на телефоне остаётся родная
  var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(!fine||typeof Lenis==='undefined') return;
  var lenis=new Lenis({lerp:.11,wheelMultiplier:1,smoothWheel:true});
  function raf(t){lenis.raf(t);requestAnimationFrame(raf)}
  requestAnimationFrame(raf);
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#"]');if(!a) return;
    var id=a.getAttribute('href');if(id.length<2) return;
    var t=document.querySelector(id);if(!t) return;
    e.preventDefault();lenis.start();lenis.scrollTo(t,{offset:-24,duration:1.1});
    history.replaceState(null,'',id);
  });
  // пока открыто меню, страница под ним не прокручивается
  var menu=document.getElementById('menu');
  if(menu&&'MutationObserver' in window){
    menu.setAttribute('data-lenis-prevent','');
    new MutationObserver(function(){menu.classList.contains('open')?lenis.stop():lenis.start()}).observe(menu,{attributes:true,attributeFilter:['class']});
  }
})();
