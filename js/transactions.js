// MoneyTrack — js/transactions.js
// Главная, добавление/изменение/удаление трат, список с фильтрами (Ф2, Ф3, Ф7)

// ===================== ГЛАВНАЯ =====================
function viewHome(){
  const per = periodOf('month', today()), list = U().tx.filter(t=>inRange(t,per)), total = sum(list), top = byCat(list).slice(0,3);
  const last = [...U().tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  $('#main').innerHTML = `
  <div class="head"><div><p class="mute" style="margin:0 0 4px">Привет, ${esc(me)}</p><h1>Главная</h1></div><div class="row"><button class="btn sm mshow" id="outBtn">Выйти</button><button class="btn pri" id="addBtn">+ Добавить трату</button></div></div>
  <div class="cards">
    <div class="card"><div class="mute">Потрачено за ${esc(periodName('month',per))}</div><div class="big" style="margin-top:6px">${rub(total)}</div><div class="mute" style="margin-top:6px">${list.length} трат</div></div>
    <div class="card" style="grid-column:span 2"><div class="mute" style="margin-bottom:10px">Топ-3 категории</div>
      ${top.length ? top.map(([c,v])=>`<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span><span class="dot" style="background:${cat(c).color}"></span>${esc(cat(c).name)}</span><span class="num">${rub(v)}</span></div><div class="bar" style="margin-top:6px"><b style="width:${(v/total*100).toFixed(1)}%;background:${cat(c).color}"></b></div></div>`).join('') : '<p class="mute">В этом месяце трат пока нет</p>'}
    </div>
  </div>
  <div class="head" style="margin-top:32px"><h2>Последние траты</h2><button class="btn sm" id="allBtn">Все траты →</button></div>
  ${last.length ? txTable(last,false) : '<div class="empty">Трат пока нет. Добавьте первую вручную или загрузите выписку на экране «Импорт».</div>'}`;
  $('#addBtn').onclick = () => txModal(); $('#allBtn').onclick = () => go('list'); $('#outBtn').onclick = () => $('#logout').click();
  bindRows();
}

// таблица трат (используется на главной и в списке)
function txTable(list, actions){
  return `<table class="stack"><thead><tr><th>Дата</th><th>Описание</th><th>Категория</th><th class="mhide">Тип</th><th class="num">Сумма</th>${actions?'<th></th>':''}</tr></thead><tbody>
  ${list.map(t=>`<tr class="${t.id===lastAdded?'new':''}"><td>${ruDate(t.date)}</td><td>${esc(t.desc)}${t.source==='import'?' <span class="tag">из выписки</span>':''}</td>
  <td><span class="dot" style="background:${cat(t.cat).color}"></span>${esc(cat(t.cat).name)}</td><td class="mhide">${t.req?'обязательная':'<span class="mute">необязательная</span>'}</td>
  <td class="num">${rub(t.amount)}</td>${actions?`<td class="num"><button class="btn sm" data-ed="${t.id}">Изменить</button> <button class="btn sm dang" data-del="${t.id}">Удалить</button></td>`:''}</tr>`).join('')}</tbody></table>`;
}
function bindRows(){
  document.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>txModal(U().tx.find(t=>t.id===b.dataset.ed)));
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>confirmBox('Удалить трату?', 'Это действие нельзя отменить.', ()=>{ U().tx=U().tx.filter(t=>t.id!==b.dataset.del); save(); toast('Трата удалена'); go(view); }));
}

// ===================== ДОБАВЛЕНИЕ / ИЗМЕНЕНИЕ ТРАТЫ (Ф2, Ф3) =====================
function openModal(html){ $('#mbox').innerHTML = html; $('#modal').hidden = false; const f=$('#mbox input,#mbox select'); if(f) f.focus(); }
function closeModal(){ $('#modal').hidden = true; $('#mbox').innerHTML=''; }
$('#modal').addEventListener('click', e=>{ if(e.target.id==='modal') closeModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#modal').hidden) closeModal(); });
const catOptions = sel => allCats().map(c=>`<option value="${esc(c.id)}"${c.id===sel?' selected':''}>${esc(c.name)}</option>`).join('');

function txModal(t){
  const edit = !!t; t = t || {date:today(), amount:'', desc:'', cat:'food', req:true};
  openModal(`<h2>${edit?'Изменить трату':'Новая трата'}</h2><form id="txf" novalidate>
    <label for="fAm">Сумма, ₽</label><input id="fAm" inputmode="decimal" value="${esc(t.amount)}" placeholder="например, 450">
    <label for="fDate">Дата</label><input id="fDate" type="date" value="${esc(t.date)}" max="${today()}">
    <label for="fDesc">Описание</label><input id="fDesc" value="${esc(t.desc)}" placeholder="магазин или на что потратили">
    <label for="fCat">Категория</label><select id="fCat">${catOptions(t.cat)}</select>
    <label class="chk"><input type="checkbox" id="fReq"${t.req?' checked':''}> Обязательная трата</label>
    <p class="err" id="fErr"></p>
    <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="fCancel">Отмена</button><button class="btn pri">Сохранить</button></div></form>`);
  $('#fCat').onchange = () => { $('#fReq').checked = cat($('#fCat').value).req; }; // галочка ставится сама по категории (замечание к прототипу)
  $('#fCancel').onclick = closeModal;
  $('#txf').onsubmit = e => {
    e.preventDefault();
    const amount = parseFloat($('#fAm').value.replace(/\s/g,'').replace(',','.')), date = $('#fDate').value, desc = $('#fDesc').value.trim();
    if(!(amount>0)){ $('#fErr').textContent='Введите сумму больше нуля'; return; }
    if(!date){ $('#fErr').textContent='Выберите дату'; return; }
    if(date>today()){ $('#fErr').textContent='Дата не может быть в будущем'; return; }
    const c = $('#fCat').value, req = $('#fReq').checked;
    if(edit){ if(t.source==='import' && t.cat!==c) learnRule(t.desc, c); Object.assign(t,{amount,date,desc:desc||cat(c).name,cat:c,req}); lastAdded=t.id; }
    else { const n={id:uid(),amount,date,desc:desc||cat(c).name,cat:c,req,source:'manual'}; U().tx.push(n); lastAdded=n.id; }
    save(); closeModal(); toast(edit?'Изменения сохранены':'Трата добавлена'); go('list');
  };
}
function confirmBox(title, text, ok){
  openModal(`<h2>${esc(title)}</h2><p class="mute">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" id="cNo">Отмена</button><button class="btn pri" id="cYes" style="background:var(--red);border-color:var(--red)">Удалить</button></div>`);
  $('#cNo').onclick = closeModal; $('#cYes').onclick = () => { closeModal(); ok(); };
}

// ===================== СПИСОК ТРАТ (Ф7) =====================
const F = {from:'', to:'', cat:''};
function viewList(){
  $('#main').innerHTML = `
  <div class="head"><h1>Траты</h1><button class="btn pri" id="addBtn">+ Добавить трату</button></div>
  <div class="filters"><div><label for="ff">С даты</label><input type="date" id="ff" value="${F.from}"></div><div><label for="ft">По дату</label><input type="date" id="ft" value="${F.to}"></div>
  <div><label for="fc">Категория</label><select id="fc"><option value="">Все категории</option>${catOptions(F.cat)}</select></div><button class="btn" id="fr">Сбросить</button></div>
  <div id="listBox"></div>`;
  const draw = () => {
    const list = U().tx.filter(t=>(!F.from||t.date>=F.from)&&(!F.to||t.date<=F.to)&&(!F.cat||t.cat===F.cat)).sort((a,b)=>b.date.localeCompare(a.date)||(b.id===lastAdded)-(a.id===lastAdded));
    $('#listBox').innerHTML = list.length ? `<p class="mute">Найдено: ${list.length}, на сумму ${rub(sum(list))}</p>${txTable(list,true)}` : '<div class="empty">Ничего не найдено. Измените фильтры или добавьте трату.</div>';
    bindRows();
  };
  $('#ff').onchange = e => { F.from=e.target.value; draw(); }; $('#ft').onchange = e => { F.to=e.target.value; draw(); };
  $('#fc').onchange = e => { F.cat=e.target.value; draw(); };
  $('#fr').onclick = () => { F.from=F.to=F.cat=''; viewList(); };
  $('#addBtn').onclick = () => txModal(); draw();
}
