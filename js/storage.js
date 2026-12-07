// MoneyTrack — js/storage.js
// Хранение данных в браузере (localStorage), общие помощники, хеширование пароля

// ===================== ХРАНЕНИЕ ДАННЫХ =====================
// В браузере, ключ moneytrack_v1: { users: {логин: {salt, hash, created}}, data: {логин: {tx, cats, rules}} }
let mem = null, canStore = true;
function load(){ try{ const s = JSON.parse(localStorage.getItem(STORE_KEY)); if(s && s.users) return s; }catch(e){ canStore=false; } return {users:{},data:{}}; }
const DB = load();
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }catch(e){ canStore=false; $('#noStore').hidden=false; } }
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2,'0');
const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseISO = s => { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); };
const today = () => iso(new Date());
const rub = n => (Math.round(n*100)/100).toLocaleString('ru-RU',{minimumFractionDigits:0,maximumFractionDigits:2})+' ₽';
const ruDate = s => { const [y,m,d]=s.split('-'); return d+'.'+m+'.'+y; };
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// пароль храним как SHA-256(соль + пароль), а не открытым текстом
async function hashPw(salt, pw){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt+':'+pw));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
