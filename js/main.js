// MoneyTrack — js/main.js
// Навигация между экранами и запуск приложения. Подключается последним

// ===================== НАВИГАЦИЯ =====================
const VIEWS = {home:viewHome, list:viewList, import:viewImport, reports:viewReports, cats:viewCats};
let view = 'home', lastAdded = null;
function go(v){
  if(!VIEWS[v]) v = 'home'; view = v;
  if(location.hash.slice(1)!==v) history.replaceState(null,'','#'+v);
  document.querySelectorAll('#nav button[data-v]').forEach(b=>b.classList.toggle('on', b.dataset.v===v));
  VIEWS[v](); window.scrollTo(0,0);
}
document.querySelectorAll('#nav button[data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v));
window.addEventListener('hashchange', ()=>{ if(me && location.hash.slice(1)!==view) go(location.hash.slice(1)); });
function toast(t){ const el=$('#toast'); el.textContent=t; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>el.hidden=true,2200); }

// ===================== ЗАПУСК =====================
(async () => {
  try{ localStorage.setItem('mt_test','1'); localStorage.removeItem('mt_test'); }catch(e){ canStore=false; $('#noStore').hidden=false; }
  await ensureDemo();
  let s = null; try{ s = sessionStorage.getItem('mt_me'); }catch(e){}
  if(s && DB.users[s]) enter(s); else showAuth();
})();

// подписи столбцов таблицы на телефоне (в узкой таблице каждая ячейка подписана названием столбца)
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})
