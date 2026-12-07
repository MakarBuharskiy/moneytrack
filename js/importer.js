// MoneyTrack — js/importer.js
// Импорт выписки CSV: разбор файла, предпросмотр, сохранение (Ф4, Ф5, Ф6)

// ===================== ИМПОРТ ВЫПИСКИ (Ф4, Ф5, Ф6) =====================
let preview = null; // строки выписки до сохранения
function parseCSV(text){
  const first = text.split(/\r?\n/)[0] || '', d = (first.split(';').length >= first.split(',').length) ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for(let i=0;i<text.length;i++){
    const ch = text[i];
    if(q){ if(ch==='"'){ if(text[i+1]==='"'){ cell+='"'; i++; } else q=false; } else cell+=ch; }
    else if(ch==='"') q = true; else if(ch===d){ row.push(cell); cell=''; }
    else if(ch==='\n' || ch==='\r'){ if(ch==='\r' && text[i+1]==='\n') i++; row.push(cell); rows.push(row); row=[]; cell=''; }
    else cell += ch;
  }
  if(cell || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(r=>r.some(c=>c.trim()));
}
function toISODate(s){ s=s.trim(); let m=s.match(/^(\d{2})\.(\d{2})\.(\d{4})/); if(m) return `${m[3]}-${m[2]}-${m[1]}`; m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m?m[0]:null; }
function readStatement(text){
  const rows = parseCSV(text.replace(/^﻿/,''));
  if(rows.length < 2) throw new Error('В файле нет строк с операциями');
  const h = rows[0].map(x=>x.trim().toLowerCase()), find = (...names) => { for(const n of names){ const i=h.findIndex(x=>x===n); if(i>=0) return i; } for(const n of names){ const i=h.findIndex(x=>x.includes(n)); if(i>=0) return i; } return -1; };
  const iD = find('дата операции','дата'), iA = find('сумма операции','сумма'), iDesc = find('описание','назначение'), iSt = find('статус');
  if(iD<0||iA<0||iDesc<0) throw new Error('Не нашли столбцы «Дата операции», «Сумма операции» и «Описание». Сейчас поддерживается выписка Т-Банка в CSV.');
  const out = []; let incomes = 0, failed = 0, bad = 0, dups = 0;
  const have = new Set(U().tx.map(t=>t.date+'|'+t.amount+'|'+t.desc.toLowerCase()));
  for(const r of rows.slice(1)){
    if(iSt>=0 && r[iSt] && r[iSt].trim().toUpperCase()!=='OK'){ failed++; continue; }
    const date = toISODate(r[iD]||''), amount = parseFloat((r[iA]||'').replace(/[\s ]/g,'').replace(',','.')), desc = (r[iDesc]||'').trim();
    if(!date || isNaN(amount)){ bad++; continue; }
    if(amount >= 0){ incomes++; continue; } // доходы не учитываем (ограничение ТЗ)
    const a = Math.abs(amount), key = date+'|'+a+'|'+desc.toLowerCase();
    if(have.has(key)){ dups++; continue; }
    const c = categorize(desc);
    out.push({id:uid(), date, amount:a, desc:desc||'Без описания', cat:c, req:cat(c).req, source:'import', auto:c});
  }
  return {out, incomes, failed, bad, dups};
}
function sampleText(){ // подставляем в пример даты последних дней
  return SAMPLE_CSV.replace(/DAY(\d)/g, (_,k)=>{ const d=new Date(); d.setDate(d.getDate()-Number(k)+1); return ruDate(iso(d)); });
}
function viewImport(){
  $('#main').innerHTML = `
  <div class="head"><div><h1>Импорт выписки</h1><p class="mute" style="margin:6px 0 0">Выписка Т-Банка в формате CSV. Доходы и неуспешные операции пропускаются.</p></div></div>
  <div class="card"><div class="row"><label class="btn pri" style="margin:0;display:inline-flex;align-items:center">Выбрать файл CSV<input type="file" id="file" accept=".csv,text/csv" hidden></label>
  <button class="btn" id="sample">Загрузить пример выписки</button><span class="mute" id="fname"></span></div><p class="err" id="iErr"></p></div>
  <div id="pv" style="margin-top:22px"></div>`;
  $('#file').onchange = e => { const f=e.target.files[0]; if(!f) return; $('#fname').textContent=f.name;
    if(!/\.csv$/i.test(f.name)){ showErr('Нужен файл с расширением .csv'); return; }
    const rd = new FileReader(); rd.onload = () => { let txt = new TextDecoder('utf-8').decode(rd.result); if(txt.includes(String.fromCharCode(0xFFFD))) txt = new TextDecoder('windows-1251').decode(rd.result); runImport(txt); };
    rd.onerror = () => showErr('Не получилось прочитать файл'); rd.readAsArrayBuffer(f); };
  $('#sample').onclick = () => { $('#fname').textContent='пример_выписки_тбанк.csv'; runImport(sampleText()); };
  if(preview) drawPreview();
}
function showErr(t){ $('#iErr').textContent = t; preview = null; $('#pv').innerHTML=''; }
function runImport(text){
  $('#iErr').textContent = '';
  try{ preview = readStatement(text); }catch(e){ showErr(e.message); return; }
  drawPreview();
}
function drawPreview(){
  const p = preview, notes = [p.incomes&&`доходов: ${p.incomes}`, p.failed&&`неуспешных: ${p.failed}`, p.dups&&`уже загружено раньше: ${p.dups}`, p.bad&&`с ошибкой в строке: ${p.bad}`].filter(Boolean).join(', ');
  $('#pv').innerHTML = !p.out.length ? `<div class="empty">Новых трат в файле нет${notes?' (пропущено — '+notes+')':''}.</div>` : `
  <div class="head"><h2>Предпросмотр: ${p.out.length} трат на ${rub(sum(p.out))}</h2><div class="row"><button class="btn" id="pCancel">Отмена</button><button class="btn pri" id="pSave">Сохранить</button></div></div>
  ${notes?`<p class="mute">Пропущено — ${notes}.</p>`:''}<p class="mute">Проверьте категории. Если поменять категорию, приложение запомнит правило для этого магазина.</p>
  <table class="stack"><thead><tr><th>Дата</th><th>Описание</th><th class="num">Сумма</th><th>Категория</th></tr></thead><tbody>
  ${p.out.map((t,i)=>`<tr><td>${ruDate(t.date)}</td><td>${esc(t.desc)}${t.cat==='other'?' <span class="tag">магазин не знаком</span>':''}</td><td class="num">${rub(t.amount)}</td><td><select data-pi="${i}" aria-label="Категория">${catOptions(t.cat)}</select></td></tr>`).join('')}</tbody></table>`;
  document.querySelectorAll('[data-pi]').forEach(s=>s.onchange=()=>{ const t=p.out[s.dataset.pi]; t.cat=s.value; t.req=cat(s.value).req; t.manual=true;
    p.out.forEach(o=>{ if(!o.manual && o.desc.toLowerCase()===t.desc.toLowerCase()){ o.cat=t.cat; o.req=t.req; } }); drawPreview(); });
  if(!p.out.length) return;
  $('#pCancel').onclick = () => { preview=null; viewImport(); };
  $('#pSave').onclick = () => {
    let learned = 0;
    p.out.forEach(t=>{ if(t.manual && t.cat!==t.auto){ learnRule(t.desc, t.cat); learned++; } delete t.manual; delete t.auto; U().tx.push(t); });
    const n = p.out.length; preview = null; save(); toast(`Загружено трат: ${n}${learned?`, новых правил: ${learned}`:''}`); go('list');
  };
}
