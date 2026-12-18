const el = id => document.getElementById(id);
const basic = [
  ['빨간 점퍼선','+3','A3'], ['저항','C3','C8'],
  ['LED','B8','B10'], ['검은 점퍼선','E10','-10']
];
const transistor = [...basic.slice(0,3), ['NPN 트랜지스터','D10','D11','D12'],
  ['검은 점퍼선','E12','-12'], ['베이스 저항','A16','A11']];
let parts = basic, count = parts.length, pin = 0;
let power = true, reversed = false, high = true;
let reading, history = [];
try {history = JSON.parse(localStorage.getItem('arcadia-led-v1') || '[]')} catch {}
const point = id => [40+Number(id.slice(1))*40,[48,134,178,222,266,310,382]['+ABCDE-'.indexOf(id[0])]];
const label = (x,y,value,color='#354962') =>
  '<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+color+'">'+value+'</text>';
function line(path,color,width,flow=false){
  return '<path d="'+path+'" stroke="'+color+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+width+'" fill="none" '+(flow?'class="flow"':'')+'/>';
}
function resistor(x,y,bands){
  return '<g transform="translate('+x+' '+y+')"><rect x="-55" y="-14" width="110" height="28" rx="11" fill="#dec094" stroke="#855933" stroke-width="2"/>'+
    bands.map((color,i)=>'<rect x="'+[-41,-23,-5,32][i]+'" y="-13" width="9" height="26" fill="'+color+'"/>').join('')+
    '<path d="M-46 -8H44" stroke="white" opacity=".45" stroke-width="4"/></g>';
}
function draw(active,amps,base,resistance){
  const target = parts[count]?.[pin+1];
  let svg = '<rect width="800" height="430" fill="#182e45"/><rect x="17" y="19" width="766" height="399" rx="17" fill="#9aabbd"/><rect x="17" y="13" width="766" height="397" rx="17" fill="#eef2f6"/>';
  svg += line('M67 28H737','#c34342',3)+line('M67 400H737','#3664b6',3);
  svg += label(43,54,'+','#bb2836')+label(43,388,'−','#244997');
  for(let n=1;n<=17;n++){
    const x=40+n*40;
    svg+=label(n===3 && count>=1 ? x+15 : x,96,n);
    if(target && Number(target.slice(1))===n && 'ABCDE'.includes(target[0]))
      svg+='<rect x="'+(x-17)+'" y="114" width="34" height="215" rx="14" fill="#9adfd5"/>';
    for(const row of '+ABCDE-'){
      const id=row+n, [,y]=point(id);
      if(n===1 && 'ABCDE'.includes(row)) svg+=label(43,y+6,row);
      svg+='<g class="hole" role="button" tabindex="'+(id===target?0:-1)+'" aria-label="'+id+'" data-hole="'+id+'" transform="translate('+x+' '+y+')"><rect x="-19" y="-19" width="38" height="38" fill="transparent"/><circle r="10" fill="#b0bfcd" stroke="#fff" stroke-width="2"/><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#2b3949"/></g>';
    }
  }
  svg+='<g pointer-events="none">';
  const path='M160 48V222H360V178L388 142H412L440 178V'+(active?'266L459 234H501L520 266V382':'382');
  if(amps) svg+=line(path,'#e29728',5);
  if(count>=1) svg+=line('M160 48Q137 91 160 134','#862636',13)+line('M158 48Q135 91 158 134','#f05956',7);
  if(count>=2){
    const colors={220:['red','red','#824621'],470:['#ffdc33','purple','#824621'],1000:['#824621','black','red']};
    svg+=line('M160 222H360','#74818d',6)+resistor(260,222,[...colors[resistance],'#af852b'])+label(260,201,resistance+' Ω');
  }
  if(count>=3){
    svg+=line('M360 178L388 142M440 178L412 142','#798797',6);
    svg+='<path d="M373 144V113a27 27 0 0 1 54 0V144Z" fill="#821f30" stroke="#581827" stroke-width="2"/><rect x="368" y="138" width="64" height="10" rx="4" fill="#b22d3d"/>';
    if(amps) svg+='<circle cx="400" cy="118" r="26" fill="#ff4938" opacity="'+(.35+amps/22)+'"/><circle cx="400" cy="121" r="'+(4+amps)+'" fill="#ffed99"/>';
    svg+=line('M382 117Q381 103 394 98','#ffb6ad',5)+label(337,169,reversed?'−':'+')+label(462,169,reversed?'+':'−');
  }
  if(active && count>=4){
    svg+=line('M440 266L459 234M480 266V234M520 266L501 234','#667383',6);
    svg+='<path d="M431 238V204Q480 159 529 204V238Z" fill="#293447" stroke="#101929" stroke-width="3"/>';
    ['C','B','E'].forEach((v,i)=>svg+=label([440,480,534][i],291,v));
  }
  if(count>=(active?5:4)){
    const x=active?520:440;
    svg+=line('M'+x+' 310q24 36 0 72','#202b38',12);
  }
  if(active){
    svg+=label(680,115,'입력 '+(high?5:0)+' V','#146357');
    if(count===6){
      svg+=line('M680 134H480','#74818d',6)+resistor(580,134,['red','red','red','#af852b'])+label(580,164,'2.2 kΩ');
      if(base) svg+=line('M680 134H480V234H501L520 266V382','#078273',4,true);
    }
  }
  if(amps) svg+=line(path,'#ffad14',6,true);
  if(active && count>=4){
    svg+='<rect x="455" y="201" width="50" height="22" rx="3" fill="#293447"/>'+label(480,218,'NPN','#fff');
  }
  for(let i=0;i<=pin && target;i++){
    const [x,y]=point(parts[count][i+1]);
    svg+='<circle cx="'+x+'" cy="'+y+'" r="15" fill="none" stroke="'+(i===pin?'#174bd0':'#038568')+'" stroke-width="5"/>';
  }
  el('board').innerHTML=svg+'</g>';
}
function render(){
  const active=parts===transistor, complete=count===parts.length;
  const resistance=Number(el('ohms').value);
  const base=power && complete && active && high;
  const amps=power && complete && !reversed && (!active || high) ? (active?2.8:3)*1000/resistance : 0;
  const percent=Math.round(amps*220/30);
  draw(active,amps,base,resistance);
  for(const [id,on] of Object.entries({basic:!active,switchMode:active,high,low:!high,power}))
    el(id).setAttribute('aria-pressed',String(on));
  el('signal').hidden=!active;
  el('undo').disabled=!count && !pin;
  el('power').disabled=!complete;
  el('power').textContent=power?'5 V 전원 끄기':'5 V 전원 켜기';
  el('flip').textContent=reversed?'역방향 ↔ 뒤집기':'순방향 ↔ 뒤집기';
  el('flip').disabled=count<3;
  el('current').textContent=amps.toFixed(2)+' mA';
  el('state').textContent=amps?'밝기 '+percent+'%':'꺼짐';
  el('base').textContent=active?'베이스 전류 '+(base?'1.95':'0.00')+' mA':'';
  el('guide').textContent=complete?'연결 완료 · '+(active?'입력을 바꿔 LED의 변화를 확인하세요.':'LED를 뒤집거나 저항을 바꿔 보세요.') :
    (count+1)+' / '+parts.length+' · '+parts[count][0]+' 연결 — '+parts[count].slice(1).join(' → ')+' 중 '+parts[count][pin+1]+' 구멍을 선택하세요.';
  el('why').textContent=!complete?'파란 원을 따라 단자를 연결하세요. 초록색 띠는 내부에서 연결된 구멍입니다.':!power?'전원을 켜면 전류를 측정할 수 있습니다.':reversed?'LED가 역방향이라 LED 전류가 거의 흐르지 않습니다.':active?(high?'베이스 전류가 흘러 C와 E 사이로 전류가 흐릅니다.':'입력이 0 V여서 베이스 전류가 끊기고 LED가 꺼집니다.'):'저항에 걸리는 전압은 약 3 V입니다. 저항을 키우면 전류가 줄어듭니다.';
  el('record').disabled=!complete || !power;
  reading=[active?'NPN':'기본',resistance+' Ω',reversed?'역방향':'순방향',active?(high?'5 V':'0 V'):'—',amps.toFixed(2)+' mA',percent+'%'];
  if(!complete){
    const hole=el('board').querySelector('[tabindex="0"]');
    el('stage').scrollLeft=point(parts[count][pin+1])[0]*el('board').clientWidth/800-el('stage').clientWidth/2;
    hole.focus({preventScroll:true});
  }
}
function reset(assembled){
  count=assembled?parts.length:0;
  pin=0;
  reversed=false;
  high=true;
  power=assembled;
  render();
}
el('board').onclick=e=>{
  const id=e.target.closest('[data-hole]')?.dataset.hole;
  if(!id || !parts[count]) return;
  const target=parts[count][pin+1];
  if(id!==target){
    el('guide').textContent=id+' 선택 · 이번 배치에서는 '+target+'에 '+parts[count][0]+' 단자를 꽂으세요.';
    return;
  }
  if(++pin===parts[count].length-1){count++;pin=0}
  render();
};
el('board').onkeydown=e=>{
  if(['Enter',' '].includes(e.key)){
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
};
el('basic').onclick=()=>{parts=basic;reset(true)};
el('switchMode').onclick=()=>{parts=transistor;reset(true)};
el('sample').onclick=()=>reset(true);
el('build').onclick=()=>reset(false);
el('undo').onclick=()=>{
  power=false;
  if(pin) pin--; else count--;
  if(count<3) reversed=false;
  render();
};
el('flip').onclick=()=>{reversed=!reversed;render()};
el('power').onclick=()=>{power=!power;render()};
el('ohms').onchange=render;
el('high').onclick=()=>{high=true;render()};
el('low').onclick=()=>{high=false;render()};
el('theme').onclick=()=>{
  const dark=document.documentElement.dataset.theme!=='dark';
  document.documentElement.dataset.theme=dark?'dark':'light';
  el('theme').textContent=dark?'밝은 화면':'어두운 화면';
};
function records(){
  el('rows').replaceChildren();
  for(const row of history){
    const tr=el('rows').insertRow();
    for(const value of row) tr.insertCell().textContent=value;
  }
  el('empty').hidden=!!history.length;
  el('save').disabled=!history.length;
  document.querySelector('table').hidden=!history.length;
}
el('record').onclick=()=>{
  history.push(reading);
  try{localStorage.setItem('arcadia-led-v1',JSON.stringify(history))}catch{}
  records();
};
el('save').onclick=()=>{
  const csv=['회로,저항,LED 방향,입력,전류,상대 밝기',...history.map(row=>row.join(','))].join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  link.download='LED.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
render();
records();
