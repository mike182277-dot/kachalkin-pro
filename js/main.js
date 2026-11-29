(function(){
  var $=function(s){return document.querySelector(s)};
  var CFG=window.SITE||{};

  // цитата: слова проявляются по очереди, но читаются и без анимации
  var q=$('#qt');
  if(q){
    q.innerHTML=q.textContent.trim().split(/\s+/).map(function(w,i){return '<span style="transition-delay:'+(i*55)+'ms">'+w+'</span>'}).join(' ');
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(e,o){e.forEach(function(x){if(x.isIntersecting){q.classList.add('on');o.disconnect()}})},{threshold:.35}).observe(q);
    } else q.classList.add('on');
  }

  // отправка заявки: в Telegram через общий воркер заявок (worker/leads-worker.js)
  function send(subject,fields){
    if(!CFG.formEndpoint) return Promise.reject(new Error('no endpoint'));
    // без заголовка Content-Type: так браузер шлёт простой запрос без предварительной проверки
    return fetch(CFG.formEndpoint,{method:'POST',body:JSON.stringify({subject:subject,fields:fields,page:location.href})})
      .then(function(r){return r.json()}).then(function(j){if(!j.success) throw new Error(j.message||'fail')});
  }
  // если заявка не ушла: предлагаем рабочий Telegram
  function fail(box){
    box.textContent='Не получилось отправить заявку. Попробуйте ещё раз или ';
    var a=document.createElement('a');a.href='https://t.me/'+(CFG.telegram||'KachalkinPRO');a.target='_blank';a.rel='noopener';a.textContent='напишите мне в Telegram';
    box.appendChild(a);box.appendChild(document.createTextNode('.'));
    box.classList.add('show');
  }
  function busy(form,on){var b=form.querySelector('[type=submit]');if(b)b.disabled=on}

  // пример отчёта
  var mBtn=$('#mBtn'),mForm=$('#mForm');
  mBtn.addEventListener('click',function(){mForm.classList.add('open');mForm.querySelector('input').focus()});
  mForm.addEventListener('submit',function(e){
    e.preventDefault();
    var c=$('#mC').value.trim(),n=$('#mN').value.trim();
    if(!c){$('#mC').focus();return}
    if(!$('#mA').checked){$('#mA').focus();$('#mA').parentNode.classList.add('need');return}
    $('#mA').parentNode.classList.remove('need');
    var ok=$('#mOk'),thanks=ok.innerHTML,er=$('#mErr');er.classList.remove('show');
    busy(mForm,true);
    send('Запрос примера отчёта с сайта',{'Имя':n||'не указано','Контакт':c,'Согласие':'да'}).then(function(){
      mForm.classList.remove('open');mBtn.style.display='none';ok.classList.add('show');
    }).catch(function(){
      busy(mForm,false);fail(er);
    });
  });

  // заявка
  var pick={};
  document.querySelectorAll('.chips').forEach(function(g){
    g.addEventListener('click',function(e){
      var b=e.target.closest('.chip');if(!b)return;
      g.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed','false')});
      b.setAttribute('aria-pressed','true');pick[g.dataset.g]=b.textContent;
    });
  });
  var lead=$('#lead');
  lead.addEventListener('submit',function(e){
    e.preventDefault();
    var n=$('#fN').value.trim(),c=$('#fC').value.trim(),co=$('#fCo').value.trim();
    if(!n||!c){$('#fErr').classList.add('show');return}
    $('#fErr').classList.remove('show');
    if(!$('#fA').checked){$('#fAErr').classList.add('show');$('#fA').focus();return}
    $('#fAErr').classList.remove('show');
    var ok=$('#fOk');
    if($('#fHp').value){lead.style.display='none';ok.textContent='Спасибо.';ok.classList.add('show');return} // ловушка для ботов
    ok.classList.remove('show');busy(lead,true);
    send('Заявка с сайта: '+n+(co?', '+co:''),{
      'Имя':n,'Компания':co||'не указана','Контакт':c,
      'Задача':pick.task||'не выбрана','Участников':pick.size||'не указано','Сроки':pick.when||'не указаны','Согласие':'да'
    }).then(function(){
      lead.style.display='none';
      ok.textContent='Спасибо, '+n+'. Заявка у меня, отвечу лично в течение рабочего дня.';
      ok.classList.add('show');
    }).catch(function(){
      busy(lead,false);
      fail(ok);
    });
  });

  // меню
  var menu=$('#menu'),mo=$('#mOpen');
  function setM(o){menu.classList.toggle('open',o);mo.setAttribute('aria-expanded',o);document.documentElement.style.overflow=o?'hidden':'';if(o)$('#mClose').focus();}
  mo.addEventListener('click',function(){setM(true)});$('#mClose').addEventListener('click',function(){setM(false)});
  menu.addEventListener('click',function(e){if(e.target.closest('a'))setM(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setM(false)});
  var al=$('#aboutLink');if(al)al.addEventListener('click',function(e){e.preventDefault();$('#aboutNote').style.display='inline'});

  // видео: играют только когда видны
  var vs=document.querySelectorAll('.reel video');
  if(!('IntersectionObserver' in window)){vs.forEach(function(v){v.preload='auto';v.play().catch(function(){})});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){v.play().catch(function(){})}else{v.pause()}})},{threshold:.35});
  vs.forEach(function(v){io.observe(v)});
})();
