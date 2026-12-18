const get = id => document.getElementById(id);
const day = 86400;
const limit = 7 * day;
const lightSpeed = 299792458;
const rates = [-7.2, 45.8, 38.6, 0];
let elapsed = 0;
let corrected = false;
let running = false;
let lastTick = 0;
let frame;
let rows = [];
const storageKey = 'arcadia-gps-v1';
try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(data)) rows = data.filter(row => Array.isArray(row) && row.length === 5);
} catch {}

function clock(ns) {
  const seconds = Math.floor(ns / 1e9);
  const parts = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return parts.map(n => String(n).padStart(2,'0')).join(':') + '.' + String(ns % 1e9).padStart(9,'0');
}
function timeDifference(value) {
  const digits = Math.abs(value) < 0.01 && value !== 0 ? 7 : 3;
  return (value > 0 ? '+' : '') + value.toFixed(digits) + ' μs';
}
function distanceLabel(meters) {
  if (meters >= 1000) return (meters / 1000).toFixed(3) + ' km';
  if (meters > 0 && meters < 1) return (meters * 100).toFixed(2) + ' cm';
  return meters.toFixed(2) + ' m';
}
function model() {
  const days = elapsed / day;
  const raw = rates[2] * days;
  const difference = corrected ? 0 : raw;
  const meters = difference * lightSpeed / 1e6;
  return {days,raw,difference,meters};
}
function orbit() {
  const angle = elapsed / (11.967 * 3600) * 2 * Math.PI;
  const x = 278 * Math.cos(angle);
  const y = 135 * Math.sin(angle);
  const rotation = Math.atan2(y,x) * 180 / Math.PI - 90;
  get('craft').setAttribute('transform','translate('+x+' '+y+') rotate('+rotation+')');
  const start = angle - 0.85;
  get('trail').setAttribute('d','M'+278*Math.cos(start)+' '+135*Math.sin(start)+' A278 135 0 0 1 '+x+' '+y);
}
function plot(days) {
  const canvas = get('plot');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio)) {
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  const dark = document.documentElement.dataset.theme === 'dark';
  const colors = dark ? ['#ffad89','#6de3bc','#a4c8ff','#e3baff'] : ['#aa4015','#00715d','#244da9','#842798'];
  const span = Math.max(1,Math.ceil(days));
  const x = d => 49 + (w-68)*d/span;
  const y = us => 165 - 2.7*us/span;
  ctx.font = '14px sans-serif';
  ctx.fillStyle = dark ? '#c4d6ef' : '#405476';
  ctx.textAlign = 'right';
  for (const value of [-10,0,20,40]) {
    const top = y(value*span);
    ctx.fillText(value*span,42,top+4);
    ctx.strokeStyle = dark ? '#435674' : '#cfdaea';
    ctx.lineWidth = 1;
    ctx.beginPath();ctx.moveTo(49,top);ctx.lineTo(w-19,top);ctx.stroke();
  }
  ctx.fillText('μs',42,20);
  ctx.textAlign = 'center';
  for(let i=0;i<=span;i++) ctx.fillText(i+'일',x(i),215);
  rates.forEach((rate,i)=>{
    document.querySelectorAll('.legend span')[i].style.setProperty('--line',colors[i]);
    ctx.strokeStyle = ctx.fillStyle = colors[i];
    ctx.lineWidth = i === (corrected?3:2) ? 3.5 : 2;
    ctx.beginPath();ctx.moveTo(x(0),y(0));ctx.lineTo(x(days),y(rate*days));ctx.stroke();
    ctx.beginPath();ctx.arc(x(days),y(rate*days),4,0,2*Math.PI);ctx.fill();
  });
}
function render() {
  const {days,raw,difference,meters} = model();
  const ns = Math.round(elapsed*1e9);
  get('ground').textContent = clock(ns);
  get('sat').textContent = clock(ns+Math.round(difference*1000));
  get('satLabel').textContent = corrected ? '보정한 위성 시계' : '위성 시계';
  get('elapsed').textContent = Math.floor(days)+'일 '+clock(ns).slice(0,8);
  get('seek').value = Math.floor(elapsed);
  get('seek').setAttribute('aria-valuetext',get('elapsed').textContent);
  get('difference').textContent = timeDifference(difference);
  get('velocity').textContent = timeDifference(days*rates[0]);
  get('gravity').textContent = timeDifference(days*rates[1]);
  get('raw').textContent = timeDifference(raw);
  get('offset').textContent = timeDifference(corrected ? -raw : 0);
  get('distance').textContent = get('position').textContent = distanceLabel(meters);
  const scale = limit / day * 12000;
  const progress = 100*meters/scale+'%';
  get('marker').style.left = get('range').style.width = progress;
  get('scale').textContent = '오른쪽 끝은 '+scale/1000+' km입니다. 원형 표식이 추정 위치입니다.';
  orbit();
  plot(days);
}
function updateControls(){
  get('play').textContent = running ? '일시정지' : elapsed >= limit ? '다시 재생' : '재생';
  get('correct').setAttribute('aria-checked',String(corrected));
  get('correct').textContent = corrected ? '보정 켜짐' : '보정 꺼짐';
  get('result').textContent = corrected ? '누적된 시간 차이를 상쇄해 두 시계가 일치합니다.' : '위성 시계가 하루 38.6 μs 앞서면서 신호로 계산한 거리가 실제보다 짧아집니다.';
}
function tick(now){
  elapsed = Math.min(limit,elapsed + Math.max(0,now-lastTick)/1000*Number(get('speed').value));
  lastTick = now;
  render();
  if(elapsed >= limit) pause();
  else frame = requestAnimationFrame(tick);
}
function pause(){
  running = false;
  cancelAnimationFrame(frame);
  updateControls();
}
function seek(value){
  elapsed = value;
  pause();
  render();
}
get('play').onclick = ()=>{
  if(running) return pause();
  if(elapsed >= limit) elapsed = 0;
  running = true;
  lastTick = performance.now();
  updateControls();
  frame = requestAnimationFrame(tick);
};
get('reset').onclick = ()=>{corrected=false;seek(0)};
get('day').onclick = ()=>seek(day);
get('seek').oninput = event=>seek(Number(event.target.value));
get('correct').onclick = ()=>{corrected=!corrected;pause();render()};
get('theme').onclick = ()=>{
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark?'dark':'light';
  get('theme').textContent = dark?'밝은 화면':'어두운 화면';
  render();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
function showRecords(){
  get('records').replaceChildren();
  for(const row of rows){
    const tr = get('records').insertRow();
    for(const value of row) tr.insertCell().textContent = value;
  }
  get('csv').disabled = !rows.length;
}
get('record').onclick = ()=>{
  rows.push(['elapsed','correct','difference','distance','position'].map(id=>get(id).textContent));
  try {localStorage.setItem(storageKey,JSON.stringify(rows))} catch {}
  showRecords();
  get('record').textContent = '기록 완료 · '+rows.length+'건';
};
get('csv').onclick = ()=>{
  const csv = ['경과 시간,보정,시계 차이,거리 오차,모형 위치 오차',...rows.map(row=>row.join(','))].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  link.download = 'GPS-clock.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
for(let i=1;i<=150;i++){
  const dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('cx', (i*317.42)%760);
  dot.setAttribute('cy', (i*i*7.81)%370);
  dot.setAttribute('r',i%5===0?1.3:.75);
  dot.setAttribute('fill','#829cbd');
  get('stars').append(dot);
}
new ResizeObserver(()=>plot(model().days)).observe(get('plot'));
showRecords();
seek(0);
