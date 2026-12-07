// MoneyTrack — js/reports.js
// Отчёты за неделю и месяц, круговая диаграмма, сравнение (Ф8, Ф9)

// ===================== ПОМОЩНИКИ ДЛЯ ОТЧЁТОВ =====================
function periodOf(mode, anchor){ // [начало, конец] периода, в который попадает anchor
  const a = parseISO(anchor);
  if(mode==='week'){ const s=new Date(a); s.setDate(a.getDate()-((a.getDay()+6)%7)); const e=new Date(s); e.setDate(s.getDate()+6); return [iso(s),iso(e)]; }
  return [iso(new Date(a.getFullYear(),a.getMonth(),1)), iso(new Date(a.getFullYear(),a.getMonth()+1,0))];
}
function shift(mode, anchor, k){ const a=parseISO(anchor); if(mode==='week') a.setDate(a.getDate()+7*k); else { a.setDate(1); a.setMonth(a.getMonth()+k); } return iso(a); }
const inRange = (t,[s,e]) => t.date>=s && t.date<=e;
function byCat(list){ const m={}; list.forEach(t=>m[t.cat]=(m[t.cat]||0)+t.amount); return Object.entries(m).sort((a,b)=>b[1]-a[1]); }
const sum = list => list.reduce((s,t)=>s+t.amount,0);
const MONTHS = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
function periodName(mode,[s,e]){ if(mode==='month'){ const d=parseISO(s); return MONTHS[d.getMonth()]+' '+d.getFullYear(); } return ruDate(s).slice(0,5)+' – '+ruDate(e); }

// ===================== ОТЧЁТЫ (Ф8, Ф9) =====================
const R = {mode:'month', anchor:today()};
function viewReports(){
  const per = periodOf(R.mode,R.anchor), prevPer = periodOf(R.mode, shift(R.mode,R.anchor,-1));
  const list = U().tx.filter(t=>inRange(t,per)), total = sum(list), prev = sum(U().tx.filter(t=>inRange(t,prevPer)));
  const req = sum(list.filter(t=>t.req)), groups = byCat(list), diff = total-prev, isLast = per[1] >= today();
  $('#main').innerHTML = `
  <div class="head"><h1>Отчёты</h1><div class="seg"><button data-m="week" class="${R.mode==='week'?'on':''}">Неделя</button><button data-m="month" class="${R.mode==='month'?'on':''}">Месяц</button></div></div>
  <div class="row" style="margin-bottom:20px"><button class="btn sm" id="pPrev" aria-label="Предыдущий период">←</button><b style="font-size:18px">${esc(periodName(R.mode,per))}</b><button class="btn sm" id="pNext" aria-label="Следующий период"${isLast?' disabled':''}>→</button></div>
  <div class="cards">
    <div class="card"><div class="mute">Всего потрачено</div><div class="big">${rub(total)}</div></div>
    <div class="card"><div class="mute">По сравнению с прошлым периодом</div><div class="big" style="color:${diff>0?'var(--red)':'var(--green)'}">${prev? (diff>0?'+':'−')+rub(Math.abs(diff)) : '—'}</div><div class="mute">${prev?`${diff>0?'больше':'меньше'} на ${Math.abs(diff/prev*100).toFixed(0)}%, тогда было ${rub(prev)}`:'в прошлом периоде трат нет'}</div></div>
    <div class="card"><div class="mute">Обязательные / необязательные</div><div class="bar" style="margin:14px 0 10px;height:14px"><b style="width:${total?(req/total*100).toFixed(1):0}%;background:var(--blue)"></b></div>
      <div class="row" style="justify-content:space-between;font-size:14px"><span><span class="dot" style="background:var(--blue)"></span>обязательные ${rub(req)}</span><span><span class="dot" style="background:var(--bg2);border:1px solid var(--line)"></span>прочие ${rub(total-req)}</span></div></div>
  </div>
  <div class="card" style="margin-top:16px">${groups.length ? `<div class="pie">${pieSVG(groups,total)}<div class="leg">${groups.map(([c,v])=>`<div><span><span class="dot" style="background:${cat(c).color}"></span>${esc(cat(c).name)}</span><span class="num mute">${(v/total*100).toFixed(1)}%</span><span class="num">${rub(v)}</span></div>`).join('')}</div></div>` : '<div class="empty">За этот период трат нет</div>'}</div>`;
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ R.mode=b.dataset.m; R.anchor=today(); viewReports(); });
  $('#pPrev').onclick = () => { R.anchor = shift(R.mode,R.anchor,-1); viewReports(); };
  $('#pNext').onclick = () => { R.anchor = shift(R.mode,R.anchor,1); viewReports(); };
}
function pieSVG(groups,total){ // круговая диаграмма-кольцо
  let a = -Math.PI/2; const cx=100, cy=100, r=90, r2=56;
  const paths = groups.map(([c,v])=>{
    const f = v/total;
    if(f>=0.9999) return `<circle cx="100" cy="100" r="${(r+r2)/2}" fill="none" stroke="${cat(c).color}" stroke-width="${r-r2}"/>`;
    const b = a + f*2*Math.PI, big = f>0.5?1:0, P=(rad,ang)=>[cx+rad*Math.cos(ang), cy+rad*Math.sin(ang)].map(x=>x.toFixed(2)).join(' ');
    const d = `M${P(r,a)} A${r} ${r} 0 ${big} 1 ${P(r,b)} L${P(r2,b)} A${r2} ${r2} 0 ${big} 0 ${P(r2,a)}Z`; a = b;
    return `<path d="${d}" fill="${cat(c).color}" stroke="var(--bg)" stroke-width="1.5"><title>${esc(cat(c).name)}: ${rub(v)}</title></path>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Диаграмма трат по категориям">${paths}<text x="100" y="96" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">итого</text><text x="100" y="114" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${rub(total)}</text></svg>`;
}
