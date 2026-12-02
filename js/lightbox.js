// Снимки досок открываются крупно: нажатие, стрелки на клавиатуре, Esc или нажатие мимо картинки закрывает.
(function(){
  var shots=[].slice.call(document.querySelectorAll('button.shot.zoom'));
  if(!shots.length||!('HTMLDialogElement' in window)) return;
  var d=document.createElement('dialog');d.className='lb';d.setAttribute('aria-label','Снимок доски');d.setAttribute('data-lenis-prevent','');
  d.innerHTML='<div class="lb-top"><span class="lb-n"></span><button type="button" class="lb-x">Закрыть ✕</button></div><div class="lb-stage"><img alt=""></div><div class="lb-bot"><p class="lb-cap"></p><div class="lb-nav"><button type="button" class="lb-p" aria-label="Предыдущий снимок">←</button><button type="button" class="lb-f" aria-label="Следующий снимок">→</button></div></div>';
  document.body.appendChild(d);
  var img=d.querySelector('img'),cap=d.querySelector('.lb-cap'),num=d.querySelector('.lb-n'),stage=d.querySelector('.lb-stage'),i=0;
  function show(k){
    i=(k+shots.length)%shots.length;var b=shots[i];
    img.src=b.getAttribute('data-full');img.alt=b.querySelector('img').alt;
    cap.textContent=b.getAttribute('data-cap')||'';num.textContent=(i+1)+' / '+shots.length;stage.scrollLeft=0;
  }
  shots.forEach(function(b,k){b.addEventListener('click',function(){show(k);d.showModal();document.documentElement.style.overflow='hidden'})});
  d.querySelector('.lb-x').addEventListener('click',function(){d.close()});
  d.querySelector('.lb-p').addEventListener('click',function(){show(i-1)});
  d.querySelector('.lb-f').addEventListener('click',function(){show(i+1)});
  stage.addEventListener('click',function(e){if(e.target===stage)d.close()});
  d.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)});
  d.addEventListener('close',function(){document.documentElement.style.overflow='';shots[i].focus()});
})();
