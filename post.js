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
let primaryRead = false;
let foldTimer;

function renderCover() {
  const ready = unlocked();
  if (birthdayShown === ready) return;
  birthdayShown = ready;
  document.querySelector('.greeting').classList.toggle('is-birthday', ready);
  $('occasion').textContent = ready ? 'С днём рождения,' : 'С Новым годом,';
  $('moonDate').textContent = ready ? '1 января' : '7 января';
  $('moon').setAttribute('aria-label', ready ? 'Новогоднее письмо' : 'Письмо на 7 января');
  document.querySelector('.scene').classList.toggle('delivered', ready || primaryRead);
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

function show(name, origin = $('envelope')) {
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
  $('ps').hidden = birthday;
  modal.setAttribute('aria-labelledby', waiting ? 'waitingHeading' : 'letterHeading');
  $('letterHeading').textContent = birthday ? 'Вика, с днём рождения!' : 'Вика, с Новым годом!';
  $('postdate').textContent = birthday ? '7 января 2027' : '1 января 2027';
  $('postdate').dateTime = birthday ? '2027-01-07' : '2027-01-01';
  clearTimeout(foldTimer);
  modal.classList.remove('arriving','turn-page');
  if (modal.open) {
    if (!reduced()) modal.classList.add('turn-page');
    $('close').focus({preventScroll:true});
  } else {
    const rect = origin.getBoundingClientRect();
    modal.showModal();
    if (!reduced()) {
      const target = modal.getBoundingClientRect();
      modal.style.setProperty('--dx', (rect.left + rect.width/2 - target.left - target.width/2) + 'px');
      modal.style.setProperty('--dy', (rect.top + rect.height/2 - target.top - target.height/2) + 'px');
      modal.style.setProperty('--scale', String(Math.max(.18, Math.min(.82, rect.width / (target.width*.71)))));
      modal.classList.add('arriving');
      foldTimer = setTimeout(finishUnfold, 805);
    }
  }
  modal.scrollTop = 0;
  if (waiting) tick();
  else {
    primaryRead = true;
    document.querySelector('.scene').classList.add('delivered');
    $('hint').hidden = true;
  }
}

function finishUnfold() {
  clearTimeout(foldTimer);
  modal.classList.remove('arriving');
}

modal.addEventListener('animationend', e => {
  if (e.animationName === 'read-letter') finishUnfold();
  if (e.animationName === 'turn-page') modal.classList.remove('turn-page');
});
function primary(){show(unlocked() ? 'birthday' : 'newyear')}
for(const id of ['address','envelope','hint']) $(id).addEventListener('click',primary);
$('moon').addEventListener('click', () => show(unlocked() ? 'newyear' : 'birthday',$('moon')));
$('ps').addEventListener('click', () => show('birthday',$('moon')));
$('close').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
  if (modal.open) return;
  finishUnfold();
  clearTimeout(clockTimer);
  currentLetter = '';
  if (document.activeElement === document.body) $('envelope').focus({preventScroll:true});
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
  const colors = ['#4d87cc', '#f7be59', '#8ca4ed', '#ed5463'];
  for (let i=0; i<35; i++) {
    const bit = document.createElement('i');
    bit.style.cssText = '--x:'+(Math.random()-.5)*Math.min(modal.clientWidth,420)+'px;--y:-'+(50+Math.random()*180)+'px;--angle:'+Math.random()*600+'deg;animation-delay:'+Math.random()*.23+'s;background:'+colors[i%4];
    $('confetti').append(bit);
  }
  setTimeout(() => $('confetti').replaceChildren(), 1800);
});

// Some browsers only allow audible playback during a user gesture.
// Try immediately and retry inside the first genuine interaction they accept.
const piano = $('piano');
piano.volume = .64;
const gestures = ['pointerdown','pointerup','touchend','click','keydown'];
function tryMusic() {
  if (document.hidden || !piano.paused) return;
  const play = piano.play();
  if (play) play.catch(() => {}); // The card stays usable if audio is blocked or offline.
}
function armAudio() {
  for (const kind of gestures) {
    document.addEventListener(kind, tryMusic, {capture:true, passive:true});
  }
  tryMusic();
}
piano.addEventListener('playing', () => {
  for (const kind of gestures) document.removeEventListener(kind, tryMusic, true);
  if (document.hidden) piano.pause();
});
window.addEventListener('pagehide', () => piano.pause());

// The folded plane is one group in the same SVG as both endpoints.
// Its centre follows the curve in SVG coordinates, independent of screen size.
const course = $('course');
const lengthOfRoute = course.getTotalLength();
const jet = $('jet');
const route = $('route');
let journey = 0, returnFlight;
function movePlane(t) {
  const pos = course.getPointAtLength(lengthOfRoute * t);
  jet.setAttribute('transform', 'translate(' + pos.x + ' ' + pos.y + ') rotate(' + (t-.5)*34 + ')');
}
function land() {
  cancelAnimationFrame(journey);
  clearTimeout(returnFlight);
  movePlane(.5);
  jet.style.opacity = '1';
  route.classList.remove('flying');
}
function fly() {
  land();
  route.classList.add('flying');
  if (reduced()) {
    returnFlight = setTimeout(land, 700);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, Math.max(0, (now-start)/1850));
    const s = 1 - (1-t)**1.55;
    movePlane(.03 + .94*s);
    jet.style.opacity = String(Math.min(1, .6 + t*8, (1-t)*9));
    if (t < 1) journey = requestAnimationFrame(frame);
    else returnFlight = setTimeout(() => {
      land();
      jet.animate?.([{opacity:0},{opacity:1}], {duration:420});
    },380);
  }
  journey = requestAnimationFrame(frame);
}
route.addEventListener('click',fly);
motion.addEventListener('change',land);

// The courier responds to a tap or stroke with floating ice crystals.
const kitten = $('kitten');
let lastPet = -Infinity, endPet;
function pet() {
  const now = performance.now();
  if (now - lastPet < 700) return;
  lastPet = now;
  clearTimeout(endPet);
  kitten.classList.add('petted');
  $('reaction').textContent = 'Мур-р-р!';
  endPet = setTimeout(() => {
    kitten.classList.remove('petted');
    $('reaction').textContent = '';
  },1550);
  if (reduced() || !Element.prototype.animate) return;
  const box = kitten.getBoundingClientRect();
  const layer = $('dust').getBoundingClientRect();
  const extent = Math.min(box.height*.44,105);
  for (let n=0; n<9; n++) {
    const crystal = document.createElement('i');
    const unit = n/8;
    const angle = 72 * (unit - .5);
    const size = Math.max(4,Math.min(11,box.width*(.022 + .009*(n%3))));
    crystal.style.width = size+'px';
    crystal.style.left = (box.left-layer.left + box.width*(.09+unit*.83))+'px';
    crystal.style.top = (box.top-layer.top + box.height*(.21+.06*Math.cos(unit*Math.PI)))+'px';
    $('dust').append(crystal);
    const x=(unit-.5)*123, y=extent*(.7+Math.random()*.6);
    const effect = crystal.animate([
      {transform:'scale(.1)',opacity:0},
      {transform:'translate('+x*.32+'px,-20px) rotate('+angle+'deg) scale(1)',opacity:1,offset:.29},
      {transform:'translate('+x+'px,-'+y+'px) rotate('+(angle+32)+'deg) scale(.5)',opacity:0}
    ],{duration:1250,delay:35*(n%4),easing:'ease-out',fill:'both'});
    effect.onfinish = effect.oncancel = () => crystal.remove();
  }
}
let stroking = false;
let travel = 0;
let lastPoint;
function resetPet() {stroking = false;travel = 0;lastPoint = null}
kitten.addEventListener('click',pet);
kitten.addEventListener('pointerdown', e => {stroking = true; travel = 0;lastPoint = e});
kitten.addEventListener('pointermove',e => {
  if (!stroking && e.pointerType !== 'mouse') return;
  if (lastPoint) travel += Math.hypot(e.clientX-lastPoint.clientX, e.clientY-lastPoint.clientY);
  lastPoint = e;
  if (travel > 34) {travel=0;pet()}
});
for (const end of ['pointerup','pointerleave','pointercancel']) kitten.addEventListener(end,resetPet);

// Flakes drift in three depths. A passing fingertip leaves a small wake.
const sky = $('snow');
const ctx = sky.getContext('2d');
const breeze = {x:-300,y:-300,vx:0,vy:0,at:-Infinity};
let width=0, height=0, lastFrame=0, animation=0;
let flakes=[];
function stir(event) {
  if (reduced() || modal.open) return;
  const area = sky.getBoundingClientRect();
  const x = event.clientX-area.left, y = event.clientY-area.top;
  const now = performance.now();
  const elapsed = now-breeze.at;
  const moving = elapsed < 125 && elapsed > 0;
  breeze.vx = moving ? Math.max(-100,Math.min(100,(x-breeze.x)*140/elapsed)) : 0;
  breeze.vy = moving ? Math.max(-75,Math.min(75,(y-breeze.y)*140/elapsed)) : -33;
  breeze.at=now;breeze.x=x;breeze.y=y;
}
function setSky() {
  if (!ctx) return;
  width=sky.clientWidth;
  height=sky.clientHeight;
  const scale=Math.min(window.devicePixelRatio || 1,1.65);
  sky.width=Math.round(width*scale);
  sky.height=Math.round(height*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  const number=Math.min(190,Math.round(width*height/16500+17));
  flakes=Array.from({length:number},() => {
    const depth=Math.random()**2;
    return {
      x:Math.random()*width, y:Math.random()*height,
      dx:0,dy:0,phase:Math.random()*6.28,
      speed:14+depth*42, size:.65+depth*1.82,
      alpha:.25+Math.random()*.5
    };
  });
}
function snowfall(now) {
  animation=requestAnimationFrame(snowfall);
  if (now-lastFrame<32) return;
  const step=Math.min((now-lastFrame)/1000,.067);
  lastFrame=now;
  const force=Math.max(0,1-(now-breeze.at)/430);
  const radius=Math.min(125,width*.24);
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle='#f3f6ff';
  const friction=Math.exp(-step*3.1);
  for (const f of flakes) {
    if (force>0 && radius>0) {
      const x=f.x-breeze.x,y=f.y-breeze.y;
      const distance=Math.hypot(x,y);
      if (distance<radius) {
        const influence=(1-distance/radius)*force*step*8;
        f.dx+=(x*2.7 + breeze.vx)*influence;
        f.dy+=(y*2.7 + breeze.vy)*influence;
      }
    }
    f.dx*=friction;
    f.dy*=friction;
    f.x+=(Math.cos(now*.00077+f.phase)*11-f.speed*.82+f.dx)*step;
    f.y+=(f.speed+f.dy)*step;
    if (f.y>height+5) {f.y=-4;f.x=width*Math.random()}
    if (f.x< -5) f.x=width+3;
    if (f.x>width+5) f.x=-3;
    ctx.globalAlpha=f.alpha*(.81+.19*Math.sin(now*.0014+f.phase));
    // Tapered, windblown flecks in the foreground and fine snow further away.
    ctx.beginPath();
    if (f.size > 1.58) {
      const w=f.size*1.6;
      const drift=Math.sin(f.phase+now*.0016);
      ctx.moveTo(f.x-w,f.y+w*.69);
      ctx.quadraticCurveTo(f.x-w*.24,f.y-w*(.82+.46*drift),f.x+w,f.y-w*.69);
      ctx.quadraticCurveTo(f.x+w*.38,f.y+w*(.57+.32*drift),f.x-w,f.y+w*.69);
    } else {
      ctx.arc(f.x,f.y,f.size,0,Math.PI*2);
    }
    ctx.fill();
  }
}
function syncSky() {
  cancelAnimationFrame(animation);
  if (!ctx) return;
  if (reduced()) ctx.clearRect(0,0,width,height);
  else if (!document.hidden) animation=requestAnimationFrame(snowfall);
}
function resume() {
  refresh();
  syncSky();
  if (document.hidden) {piano.pause();land()}
  else armAudio();
}
const scene=document.querySelector('.scene');
scene.addEventListener('pointermove',stir,{passive:true});
scene.addEventListener('pointerdown',stir,{passive:true});
motion.addEventListener('change',syncSky);
window.addEventListener('resize',setSky);
document.addEventListener('visibilitychange',resume);
window.addEventListener('pageshow',resume);
setSky();
resume();
