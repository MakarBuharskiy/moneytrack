// MoneyTrack — js/auth.js
// Экран входа и регистрации (Ф1)

// ===================== ВХОД И РЕГИСТРАЦИЯ (Ф1) =====================
let regMode = false;
function showAuth(){
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#authTitle').textContent = regMode ? 'Регистрация' : 'Вход';
  $('#aSubmit').textContent = regMode ? 'Создать аккаунт' : 'Войти';
  $('#aSwitch').textContent = regMode ? 'Уже есть аккаунт? Войти' : 'Регистрация';
  $('#aRepWrap').hidden = !regMode; $('#aErr').textContent = '';
}
$('#aSwitch').onclick = () => { regMode = !regMode; showAuth(); };
$('#authForm').onsubmit = async e => {
  e.preventDefault();
  const login = $('#aLogin').value.trim().toLowerCase(), pw = $('#aPass').value, err = $('#aErr');
  if(!login || !pw){ err.textContent = 'Заполните логин и пароль'; return; }
  if(regMode){
    if(!/^[a-zа-яё0-9_.-]{3,30}$/i.test(login)){ err.textContent = 'Логин: от 3 до 30 букв или цифр'; return; }
    if(pw.length < 6){ err.textContent = 'Пароль должен быть не короче 6 символов'; return; }
    if(pw !== $('#aRep').value){ err.textContent = 'Пароли не совпадают'; return; }
    if(DB.users[login]){ err.textContent = 'Такой логин уже занят'; return; }
    const salt = uid();
    DB.users[login] = {salt, hash: await hashPw(salt,pw), created: today()};
    DB.data[login] = {tx:[], cats:[], rules:[]}; save();
  } else {
    const u = DB.users[login];
    if(!u || u.hash !== await hashPw(u.salt,pw)){ err.textContent = 'Неверный логин или пароль'; return; }
  }
  $('#aPass').value = $('#aRep').value = '';
  enter(login);
};
function enter(login){
  me = login; try{ sessionStorage.setItem('mt_me', login); }catch(e){}
  $('#auth').hidden = true; $('#app').hidden = false; $('#whoName').textContent = login;
  go(location.hash.slice(1) || 'home');
}
$('#logout').onclick = () => { me = null; try{ sessionStorage.removeItem('mt_me'); }catch(e){} history.replaceState(null,'',location.pathname); regMode=false; showAuth(); };
