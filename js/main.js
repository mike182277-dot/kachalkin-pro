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

  // отправка заявки: на почту через Web3Forms, без своего сервера
  function send(subject,fields){
    if(!CFG.formKey) return Promise.reject(new Error('no key'));
    var data={access_key:CFG.formKey,subject:subject,from_name:'Сайт kachalkin.pro'};
    for(var k in fields) data[k]=fields[k];
    return fetch(CFG.formEndpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json()}).then(function(j){if(!j.success) throw new Error(j.message||'fail')});
  }
  // запасной путь: Telegram с готовым текстом
  function tgLink(text){return 'https://t.me/'+(CFG.telegram||'KachalkinPRO')+'?text='+encodeURIComponent(text)}
  function fail(box,text){
    box.textContent='Не получилось отправить заявку. ';
    var a=document.createElement('a');a.href=tgLink(text);a.target='_blank';a.rel='noopener';a.textContent='Напишите мне в Telegram, текст уже подставлен';
    box.appendChild(a);box.appendChild(document.createTextNode('. Или на почту mk@kachalkin.pro.'));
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
    var ok=$('#mOk'),thanks=ok.innerHTML;
    busy(mForm,true);
    send('Запрос примера отчёта с сайта',{'Имя':n||'не указано','Контакт':c}).then(function(){
      mForm.classList.remove('open');mBtn.style.display='none';ok.classList.add('show');
    }).catch(function(){
      busy(mForm,false);mForm.classList.remove('open');mBtn.style.display='none';
      fail(ok,'Здравствуйте! Пришлите, пожалуйста, пример отчёта по стратсессии.'+(n?' Меня зовут '+n+'.':''));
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
    var ok=$('#fOk');
    if($('#fHp').value){lead.style.display='none';ok.textContent='Спасибо.';ok.classList.add('show');return} // ловушка для ботов
    busy(lead,true);
    send('Заявка с сайта: '+n+(co?', '+co:''),{
      'Имя':n,'Компания':co||'не указана','Контакт':c,
      'Задача':pick.task||'не выбрана','Команда':pick.size||'не указана'
    }).then(function(){
      lead.style.display='none';
      ok.textContent='Спасибо, '+n+'. Заявка у меня, отвечу лично в течение рабочего дня.';
      ok.classList.add('show');
    }).catch(function(){
      busy(lead,false);
      fail(ok,'Здравствуйте! Меня зовут '+n+(co?', компания '+co:'')+'. Хочу обсудить стратсессию. Задача: '+(pick.task||'пока не определили')+'. Команда: '+(pick.size||'не указана')+'. Контакт: '+c+'.');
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
