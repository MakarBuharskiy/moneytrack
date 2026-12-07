// MoneyTrack — js/demo.js
// Тестовый аккаунт demo / demo123 с тратами за два месяца

// ===================== ДЕМО-АККАУНТ =====================
async function ensureDemo(){
  if(DB.users.demo) return;
  const salt = uid();
  DB.users.demo = {salt, hash: await hashPw(salt,'demo123'), created: today()};
  const tx = []; let seed = 7; const rnd = () => (seed = (seed*9301+49297)%233280)/233280;
  const plan = [['Пятёрочка','food',300,1400,9],['ВкусВилл','food',400,1600,4],['Метро Москва','transport',90,90,10],['Яндекс Go','taxi',250,900,5],
    ['Самокат','cafe',600,1800,4],['Шоколадница','cafe',350,900,3],['Аптека Горздрав','health',200,1200,2],['МТС','phone',650,650,1],
    ['Яндекс Плюс','subs',299,299,1],['Фитнес DDX','sport',2490,2490,1],['Wildberries','clothes',700,3500,2],['Кино Каро','fun',450,900,1],['Кофейня Зерно','other',180,420,3]];
  for(let back=0; back<2; back++){
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth()-back);
    const lastDay = back===0 ? new Date().getDate() : new Date(base.getFullYear(), base.getMonth()+1, 0).getDate();
    for(const [name,c,lo,hi,times] of plan){
      const k = back===0 ? Math.max(1, Math.round(times*lastDay/30)) : times;
      for(let i=0;i<k;i++){
        const d = new Date(base.getFullYear(), base.getMonth(), 1+Math.floor(rnd()*lastDay));
        tx.push({id:uid(), date:iso(d), amount:Math.round((lo+rnd()*(hi-lo))/10)*10, desc:name, cat:c, req:cat0(c).req, source:back? 'import':'manual'});
      }
    }
  }
  DB.data.demo = {tx, cats:[], rules:[{keyword:'кофейня зерно', cat:'cafe'}]};
  // траты из «Кофейня Зерно» были загружены до появления правила — их категорию поправим как будто вручную
  tx.forEach(t=>{ if(t.desc==='Кофейня Зерно'){ t.cat='cafe'; t.req=false; } });
  save();
}
function cat0(id){ return CATS.find(c=>c.id===id); }
