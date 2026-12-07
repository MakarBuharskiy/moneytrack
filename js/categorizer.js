// MoneyTrack — js/categorizer.js
// Текущий пользователь и автокатегории: Ф5 (категория по магазину) и Ф6 (запоминание правила)

// ===================== ТЕКУЩИЙ ПОЛЬЗОВАТЕЛЬ =====================
let me = null;              // логин вошедшего
const U = () => DB.data[me];
const allCats = () => [...CATS, ...U().cats];
const cat = id => allCats().find(c=>c.id===id) || CATS[CATS.length-1];
const allRules = () => [...U().rules, ...RULES0];

// Ф5: категория по названию магазина. Сначала правила пользователя, потом стандартные; длинное слово важнее короткого
function categorize(desc){
  const d = desc.toLowerCase();
  const mine = U().rules.filter(r=>d.includes(r.keyword)).sort((a,b)=>b.keyword.length-a.keyword.length);
  if(mine.length) return mine[0].cat;
  const std = RULES0.filter(r=>d.includes(r.keyword)).sort((a,b)=>b.keyword.length-a.keyword.length);
  return std.length ? std[0].cat : 'other';
}
// Ф6: ручная смена категории создаёт правило «магазин → категория»
function learnRule(desc, catId){
  const kw = desc.trim().toLowerCase(); if(!kw) return;
  const r = U().rules.find(r=>r.keyword===kw);
  if(r) r.cat = catId; else U().rules.unshift({keyword:kw, cat:catId});
}
