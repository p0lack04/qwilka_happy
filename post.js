'use strict';

const $ = id => document.getElementById(id);
const release = Date.parse('2027-01-07T00:00:00+07:00');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const unlocked = () => Date.now() >= release;
const modal = $('letter');
const reduced = () => motion.matches;
let birthdayShown;
let pageTimer;
let clockTimer;
let currentLetter = '';

function renderCover() {
  const ready = unlocked();
  if (birthdayShown === ready) return;
  birthdayShown = ready;
  document.querySelector('.greeting').classList.toggle('is-birthday', ready);
  $('occasion').textContent = ready ? 'С днём рождения,' : 'С Новым годом,';
  $('otherLabel').hidden = ready;
  $('reread').hidden = !ready;
  $('otherIcon').setAttribute('href', ready ? '#i-mail' : '#i-lock');
  $('lead').hidden = ready;
  $('bdayLead').hidden = !ready;
  document.title = ready ? 'Вика, с днём рождения!' : 'Для qwilka · Письмо из Оренбурга';
}

function refresh() {
  clearTimeout(pageTimer);
  renderCover();
  if (birthdayShown) {
    if (modal.open && currentLetter === 'waiting') show('birthday');
  } else {
    // Limit the timeout and re-evaluate the clock whenever the tab returns.
    pageTimer = setTimeout(refresh, Math.min(86400000, Math.max(release - Date.now(), 50)));
  }
}

function form(n, one, few, many) {
  if (n % 100 >= 11 && n % 100 <= 14) return many;
  return n % 10 === 1 ? one : n % 10 >= 2 && n % 10 <= 4 ? few : many;
}
function tick() {
  const left = Math.ceil((release - Date.now()) / 1000);
  if (left <= 0) {refresh();return;}
  const values = [
    ['days', Math.floor(left / 86400), 'день', 'дня', 'дней'],
    ['hours', Math.floor(left / 3600) % 24, 'час', 'часа', 'часов'],
    ['minutes', Math.floor(left / 60) % 60, 'минута', 'минуты', 'минут'],
    ['seconds', left % 60, 'секунда', 'секунды', 'секунд']
  ];
  for (const [id, n, ...words] of values) {
    $(id).textContent = String(n).padStart(2,'0');
    $(id).nextElementSibling.textContent = form(n, ...words);
  }
  clockTimer = setTimeout(tick, 1000 - Date.now() % 1000 + 5);
}

function show(name) {
  clearTimeout(clockTimer);
  if (name === 'birthday' && !unlocked()) name = 'waiting';
  currentLetter = name;
  const waiting = name === 'waiting';
  const birthday = name === 'birthday';
  $('message').hidden = waiting;
  $('waiting').hidden = !waiting;
  $('newyear').hidden = birthday;
  $('birthday').hidden = !birthday;
  $('wish').hidden = !birthday;
  modal.setAttribute('aria-labelledby', waiting ? 'waitingHeading' : 'letterHeading');
  $('letterHeading').textContent = birthday ? 'Вика, с днём рождения!' : 'Вика, с Новым годом!';
  $('postdate').textContent = birthday ? '7 января 2027' : '1 января 2027';
  $('postdate').dateTime = birthday ? '2027-01-07' : '2027-01-01';
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  if (waiting) tick();
}

function primary() {show(unlocked() ? 'birthday' : 'newyear')}
$('open').addEventListener('click', primary);
$('envelope').addEventListener('click', primary);
$('other').addEventListener('click', () => show(unlocked() ? 'newyear' : 'birthday'));
$('close').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
  clearTimeout(clockTimer);
  currentLetter = '';
});
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const b = modal.getBoundingClientRect();
  if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) modal.close();
});

$('candle').addEventListener('click', () => {
  $('candle').disabled = true;
  $('wishText').textContent = 'Пусть сбудется, Вика!';
  $('wishText').setAttribute('role','status');
  if (reduced()) return;
  const colors = ['#e84342', '#ebb049', '#3a6e9a', '#76b4bb'];
  for (let i=0; i<35; i++) {
    const bit = document.createElement('i');
    bit.style.cssText = '--x:'+(Math.random()-.5)*Math.min(modal.clientWidth,420)+'px;--y:-'+(50+Math.random()*180)+'px;--angle:'+Math.random()*600+'deg;animation-delay:'+Math.random()*.23+'s;background:'+colors[i%4];
    $('confetti').append(bit);
  }
  setTimeout(() => $('confetti').replaceChildren(), 1800);
});

// Audio is opt-in. The browser does not need to fetch it before a tap.
const piano = $('piano');
piano.volume = .7;
function displaySound() {
  $('sound').setAttribute('aria-pressed', String(!piano.paused));
  $('sound').title = piano.paused ? 'Включить музыку' : 'Выключить музыку';
}
piano.addEventListener('play',displaySound);
piano.addEventListener('pause',displaySound);
$('sound').addEventListener('click', async () => {
  if (!piano.paused) {piano.pause();return;}
  try {
    await piano.play();
  } catch (e) {
    displaySound();
    if (e.name !== 'AbortError') {
      $('status').textContent = 'Не удалось включить музыку. Попробуй ещё раз.';
      setTimeout(() => $('status').textContent = '', 3500);
    }
  }
});

// Falling flakes only in the sky layer. A still scene for reduced motion.
const sky = $('snow');
const ctx = sky.getContext('2d');
let flakes = [];
let animation = 0;
let last = 0;
let snowEnabled = !reduced();
let width, height;

function setSky() {
  width = sky.clientWidth;
  height = sky.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 1.65);
  sky.width = Math.round(width * scale);
  sky.height = Math.round(height * scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  const number = Math.min(178, Math.round(width * height / 10600 + 24));
  flakes = Array.from({length: number}, () => {
    const z = Math.random() ** 2;
    return {
      x: Math.random() * width, y: Math.random() * height,
      phase: Math.random() * 6.28, speed: 9 + z * 26, size: .65 + z * 1.85,
      alpha:.24 + Math.random()*.52
    };
  });
}
function snowfall(now) {
  animation = requestAnimationFrame(snowfall);
  if (now - last < 32) return;
  const scale = Math.min((now-last)/1000,.067);
  last = now;
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle = '#fffefa';
  for (const flake of flakes) {
    flake.y += flake.speed * scale;
    flake.x += (Math.cos(now*.00077 + flake.phase)*8 - 3.8) * scale;
    if (flake.y > height + 5) {flake.y = -4;flake.x = width * Math.random()}
    if (flake.x < -5) flake.x = width+3;
    ctx.globalAlpha = flake.alpha * (.8 + .2*Math.sin(now*.0014+flake.phase));
    ctx.beginPath();
    ctx.arc(flake.x,flake.y,flake.size,0,Math.PI*2);
    ctx.fill();
  }
}
function toggleSnow() {
  cancelAnimationFrame(animation);
  $('flakes').setAttribute('aria-pressed',String(snowEnabled));
  $('flakes').title = snowEnabled ? 'Остановить снег' : 'Включить снег';
  if (snowEnabled && !document.hidden) animation=requestAnimationFrame(snowfall);
  else ctx.clearRect(0,0,width,height);
}
$('flakes').addEventListener('click', () => {snowEnabled = !snowEnabled;toggleSnow()});
motion.addEventListener('change', () => {snowEnabled = !reduced();toggleSnow()});
window.addEventListener('resize', setSky);
document.addEventListener('visibilitychange', () => {refresh();toggleSnow()});
window.addEventListener('pageshow', refresh);
refresh();
setSky();
toggleSnow();
