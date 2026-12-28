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
      foldTimer = setTimeout(finishUnfold, 970);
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
for(const id of ['address','envelope','hint','trailHit']) $(id).addEventListener('click',primary);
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
  const colors = ['#e84342', '#ebb049', '#3a6e9a', '#76b4bb'];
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

// Draw to the actual edge of the envelope even when the picture is cropped.
function drawTrail() {
  const hint = $('hint');
  if (hint.hidden) return;
  const anchor = hint.getBoundingClientRect();
  const sceneBox = document.querySelector('.scene').getBoundingClientRect();
  const art = document.querySelector('.artwork').getBoundingClientRect();
  const tall = matchMedia('(max-aspect-ratio:7/10)').matches;
  const x = art.left - sceneBox.left + art.width * (tall ? .714 : .644);
  const y = art.top - sceneBox.top + art.height * (tall ? .798 : .663);
  const sx = anchor.left - sceneBox.left + anchor.width * (tall ? .94 : .38);
  const sy = anchor.top - sceneBox.top + anchor.height / 2 + anchor.width * (tall ? .08 : .145);
  const dx = x - sx, dy = y - sy;
  let path;
  if (tall) {
    // Loop through the sky and skirt the kitten's right ear.
    const r = Math.max(12, Math.min(art.width * .123, (sceneBox.width - sx - 5) / 1.65));
    path = 'M'+sx+' '+sy+
      ' c'+[r*.12,dy*.24,r*1.7,dy*.25,r*1.46,dy*.13]+
      ' c'+[-r*.21,-dy*.085,-r*.95,dy*.07,-r*.32,dy*.21]+
      ' C'+[sx+r*2,sy+dy*.53,x+r*1.38,y-10,x,y];
  } else {
    const bend = Math.max(12, Math.min(dx*.23, anchor.width*.29));
    path = 'M'+sx+' '+sy+
      ' C'+[sx+dx*.06,sy+bend*1.15,sx+dx*.6,sy+dy*.72+bend*.25,sx+dx*.56,sy+dy*.52-bend*.38]+
      ' c'+[-bend*.15,-bend*.84,-bend*1.2,-bend*.34,-bend*.38,bend*.77]+
      ' Q'+[x-dx*.29,y+bend*.41,x,y];
  }
  $('loop').setAttribute('d',path);
  $('trailHit').setAttribute('d',path);
  const size = Math.max(10, Math.min(18, anchor.width*.073));
  const tip = $('tip');
  tip.setAttribute('x',x-size/2);
  tip.setAttribute('y',y-size*.51);
  tip.setAttribute('width',size);
  tip.setAttribute('height',size*.91);
}
const trailLayout = new ResizeObserver(drawTrail);
for(const node of [$('hint'),document.querySelector('.artwork'),document.querySelector('.scene')]) trailLayout.observe(node);

// Petting the kitten releases a handful of little hearts just above its ears.
const kitten = $('kitten');
let lastPet = -Infinity;
let endPet;
function pet() {
  const now = performance.now();
  if (now - lastPet < 650) return;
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
  const scene = $('petals').getBoundingClientRect();
  const colors = ['#fa6462','#ffd398','#ff9481','#ef504f','#ffe0ac'];
  for (let n=0; n<5; n++) {
    const heart = document.createElementNS('http://www.w3.org/2000/svg','svg');
    heart.setAttribute('viewBox','0 0 42 38');
    const ink = document.createElementNS(heart.namespaceURI,'use');
    ink.setAttribute('href','#heart');
    heart.append(ink);
    heart.style.fill = colors[n];
    const radius = Math.max(12, Math.min(28,box.width*(.045 + .026*(n%3))));
    heart.style.width = radius+'px';
    heart.style.left = (box.left - scene.left + box.width*(.18+n*.097) - radius/2)+'px';
    heart.style.top = (box.top - scene.top + box.height*(.26-n*.023))+'px';
    $('petals').append(heart);
    const x = (n-2) * box.width * .047;
    const y = Math.min(118,box.height*(.34+Math.random()*.25));
    const effect = heart.animate([
      {transform:'translate(0,0) scale(.23)',opacity:0},
      {transform:'translate('+x*.5+'px,-20px) rotate(-12deg) scale(1)',opacity:1,offset:.29},
      {transform:'translate('+x+'px,-'+y+'px) rotate('+(n-2)*15+'deg) scale(.76)',opacity:0}
    ],{duration:1380,delay:90*n,easing:'ease-out',fill:'both'});
    effect.onfinish = effect.oncancel = () => heart.remove();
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
  const number=Math.min(190,Math.round(width*height/10300+34));
  flakes=Array.from({length:number},() => {
    const depth=Math.random()**2;
    return {
      x:Math.random()*width, y:Math.random()*height,
      dx:0,dy:0,phase:Math.random()*6.28,
      speed:11+depth*28, size:.62+depth*1.98,
      alpha:.28+Math.random()*.48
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
  ctx.fillStyle='#fffefa';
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
    f.x+=(Math.cos(now*.00077+f.phase)*9-3.8+f.dx)*step;
    f.y+=(f.speed+f.dy)*step;
    if (f.y>height+5) {f.y=-4;f.x=width*Math.random()}
    if (f.x< -5) f.x=width+3;
    if (f.x>width+5) f.x=-3;
    ctx.globalAlpha=f.alpha*(.81+.19*Math.sin(now*.0014+f.phase));
    ctx.beginPath();ctx.arc(f.x,f.y,f.size,0,Math.PI*2);ctx.fill();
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
  if (document.hidden) piano.pause();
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
