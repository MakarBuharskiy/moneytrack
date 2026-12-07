// MoneyTrack — js/categories.js
// Экран категорий и правил (Ф10, Ф6)

// ===================== КАТЕГОРИИ И ПРАВИЛА (Ф10, Ф6) =====================
function viewCats(){
  const rules = allRules();
  $('#main').innerHTML = `
  <div class="head"><h1>Категории и правила</h1><div class="row"><button class="btn" id="addCat">+ Категория</button><button class="btn pri" id="addRule">+ Правило</button></div></div>
  <div class="cards" style="align-items:start">
   <div class="card"><h2 style="margin-bottom:10px">Категории</h2><table><tbody>${allCats().map(c=>`<tr><td><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</td><td class="mute" style="font-size:14px">${c.req?'обязательная':'необязательная'}</td><td class="num">${c.std?'<span class="tag">стандартная</span>':`<button class="btn sm dang" data-dc="${esc(c.id)}">Удалить</button>`}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h2 style="margin-bottom:4px">Правила «магазин → категория»</h2><p class="mute" style="margin:0 0 10px;font-size:14px">Если в описании траты есть слово — ставится категория. Ваши правила важнее стандартных.</p>
   <table><tbody>${rules.map((r,i)=>`<tr><td>${esc(r.keyword)}</td><td>→ ${esc(cat(r.cat).name)}</td><td class="num">${r.std?'<span class="tag">стандартное</span>':`<button class="btn sm dang" data-dr="${i}">Удалить</button>`}</td></tr>`).join('')}</tbody></table></div>
  </div>`;
  $('#addCat').onclick = catModal; $('#addRule').onclick = ruleModal;
  document.querySelectorAll('[data-dr]').forEach(b=>b.onclick=()=>{ const r=rules[b.dataset.dr]; U().rules=U().rules.filter(x=>x!==r); save(); toast('Правило удалено'); viewCats(); });
  document.querySelectorAll('[data-dc]').forEach(b=>b.onclick=()=>confirmBox('Удалить категорию?','Траты из неё перейдут в «Прочее», правила с ней удалятся.',()=>{
    const id=b.dataset.dc; U().cats=U().cats.filter(c=>c.id!==id); U().rules=U().rules.filter(r=>r.cat!==id); U().tx.forEach(t=>{ if(t.cat===id) t.cat='other'; }); save(); viewCats(); }));
}
const COLORS = ['#0a5cff','#e6261f','#ffb400','#00a05a','#8c6cff','#ff7a00','#2bb3c0','#d63aa0'];
function catModal(){
  openModal(`<h2>Новая категория</h2><form id="cf" novalidate><label for="cName">Название</label><input id="cName" maxlength="30">
  <label class="chk"><input type="checkbox" id="cReq"> Обязательная по умолчанию</label><p class="err" id="cErr"></p>
  <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="cCancel">Отмена</button><button class="btn pri">Сохранить</button></div></form>`);
  $('#cCancel').onclick = closeModal;
  $('#cf').onsubmit = e => { e.preventDefault(); const name=$('#cName').value.trim();
    if(!name){ $('#cErr').textContent='Введите название'; return; }
    if(allCats().some(c=>c.name.toLowerCase()===name.toLowerCase())){ $('#cErr').textContent='Такая категория уже есть'; return; }
    U().cats.push({id:'u'+uid(), name, req:$('#cReq').checked, color:COLORS[U().cats.length%COLORS.length]}); save(); closeModal(); toast('Категория добавлена'); viewCats(); };
}
function ruleModal(){
  openModal(`<h2>Новое правило</h2><form id="rf" novalidate><label for="rKw">Слово из названия магазина</label><input id="rKw" placeholder="например, Самокат" maxlength="40">
  <label for="rCat">Категория</label><select id="rCat">${catOptions('food')}</select><p class="err" id="rErr"></p>
  <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="rCancel">Отмена</button><button class="btn pri">Сохранить</button></div></form>`);
  $('#rCancel').onclick = closeModal;
  $('#rf').onsubmit = e => { e.preventDefault(); const kw=$('#rKw').value.trim();
    if(kw.length<2){ $('#rErr').textContent='Введите хотя бы 2 буквы'; return; }
    learnRule(kw, $('#rCat').value); save(); closeModal(); toast('Правило сохранено'); viewCats(); };
}
