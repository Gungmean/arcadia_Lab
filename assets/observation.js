(() => {
  const guides = {
    magnet: ['자기장과 나침반',
      '막대자석의 양 끝과 가운데에 나침반을 옮겨 바늘 방향을 비교하세요.',
      '자석을 돌려 N극과 S극의 위치를 바꾸면 바늘은 어느 쪽으로 돌아가나요?',
      '두 자석의 같은 극과 다른 극을 마주 놓고 사이의 자기력선을 비교하세요.'],
    circuit: ['전압과 전류',
      '예시 회로에서 스위치를 열고 닫으며 전구와 전류계를 함께 보세요.',
      '전압을 유지한 채 저항을 키우면 주 회로 전류는 어떻게 달라지나요?',
      '저항을 그대로 두고 전압만 바꿔 이전 전류와 비교하세요.'],
    semiconductor: ['LED와 트랜지스터',
      '전원을 켜고 LED를 뒤집어 빛과 전류가 함께 변하는지 보세요.',
      '순방향에서 220 Ω, 470 Ω, 1 kΩ의 전류와 밝기를 각각 기록하세요.',
      '트랜지스터 회로에서 입력을 0 V와 5 V로 바꾸며 베이스 전류와 LED 전류를 비교하세요.'],
    piston: ['열과 일',
      '피스톤을 고정하고 열을 가해 온도와 부피 변화를 살펴보세요.',
      '초기화한 뒤 피스톤이 움직일 때 같은 열을 가하세요. 기체가 한 일은 얼마나 달라졌나요?',
      '공급한 열량을 내부 에너지 변화량과 기체가 한 일의 합과 비교하세요.'],
    wave: ['물결의 전파',
      '파장을 고정하고 진폭을 키우며 수면의 높낮이를 살펴보세요.',
      '진폭을 유지한 채 파장을 바꾸면 이웃한 마루 사이의 거리가 어떻게 달라지나요?',
      '같은 물체를 띄워 파동의 진행 방향과 물체가 움직이는 방향을 비교하세요.'],
    'standing-wave': ['마디와 배',
      '현의 양 끝과 가운데를 보며 거의 움직이지 않는 마디를 찾으세요.',
      '공명 진동수를 바꿔 가장 크게 진동하는 배의 개수를 세어 보세요.',
      '열린 관과 닫힌 관에서 끝부분의 공기 변위가 어떻게 다른지 비교하세요.'],
    'gps-clock': ['위성과 지상의 시간',
      '보정을 끄고 1일 후로 이동하세요. 속도와 중력 중 어느 효과가 더 큰가요?',
      '경과 시간을 이틀로 늘려 시계 차이와 신호 거리 오차가 각각 몇 배가 되는지 보세요.',
      '같은 시점에서 보정을 켜세요. 보정 전 합계와 현재 시계 차이, 위치 표식을 비교하세요.'],
    doppler: ['파면과 음높이',
      '음원이 움직일 때 앞쪽과 뒤쪽 파면의 간격을 비교하세요.',
      '음원이 청취자를 지나는 순간을 전후해 관측 진동수가 어떻게 바뀌나요?',
      '음원을 더 빠르게 움직여 접근할 때와 멀어질 때의 진동수 차이를 비교하세요.'],
    reflection: ['입사각과 반사각',
      '빛이 거울에 닿는 지점에서 거울에 수직인 법선을 찾으세요.',
      '광원을 위아래로 옮기며 법선 양쪽의 입사각과 반사각을 비교하세요.',
      '광원의 위치를 고정하고 밝기만 바꾸면 반사 방향도 달라지나요?'],
    pendulum_wave: ['진자의 재정렬',
      '처음에 나란히 출발한 진자 중 어느 쪽이 먼저 왕복하는지 보세요.',
      '이웃한 진자들의 방향이 어긋날 때 생기는 무늬를 관찰하세요.',
      '다시 정렬되는 시간을 바꾸고 처음 배열이 돌아오는 시점을 비교하세요.'],
    pendulum_decay: ['진폭의 감소',
      '한쪽 끝에서 방향을 바꿀 때마다 진자가 도달한 높이를 비교하세요.',
      '시작 각도를 같게 두고 분자 수를 늘려 진폭이 줄어드는 속도를 보세요.',
      '진자가 느려지는 동안 주변 분자들의 움직임이 어떻게 달라지는지 살펴보세요.'],
    pendulum_simple: ['진자의 주기',
      '한쪽 끝에서 출발해 같은 쪽 끝으로 돌아올 때까지 시간을 재세요.',
      '시작 각도를 작게 유지하고 줄의 길이만 바꿔 왕복 시간을 비교하세요.',
      '줄의 길이를 고정하고 중력 가속도를 키우면 주기는 어떻게 달라지나요?'],
    projectile: ['포물선 궤적',
      '초기 속도를 고정하고 발사 각도에 따른 최고 높이를 비교하세요.',
      '30°와 60°에서 착지 거리와 공중에 머무는 시간을 각각 비교하세요.',
      '같은 각도와 속도에서 중력 가속도를 키우면 궤적이 어떻게 달라지나요?'],
    calorimetry: ['열의 이동',
      '혼합 전 두 물질의 온도를 기록하고 최종 온도를 예상하세요.',
      '혼합 후 따뜻한 쪽과 차가운 쪽의 온도 변화량을 비교하세요.',
      '반응 실험에서 온도가 오르는지 내려가는지 보고 열이 이동한 방향을 판단하세요.'],
    le_chatelier: ['화학 평형의 이동',
      '평형에 도달한 뒤에도 두 종류의 분자 수가 조금씩 바뀌는지 보세요.',
      '부피를 줄인 직후의 농도 변화와 새 평형에 도달할 때까지의 변화를 구분하세요.',
      '온도를 바꾸고 NO₂의 개수와 기체의 갈색 농도가 함께 어떻게 달라지는지 보세요.'],
    diffusion: ['분자의 확산',
      '격벽을 열기 전 분자들이 어느 쪽에 모여 있는지 확인하세요.',
      '격벽을 연 뒤 양쪽에 분자가 고르게 퍼져도 경계를 계속 넘는지 보세요.',
      '분자 개수를 고정하고 상대 온도를 바꿔 퍼지는 속도를 비교하세요.'],
    microscopy: ['현미경의 영상',
      '광학 현미경에서 빛이 표본과 렌즈를 통과하는 순서를 따라가세요.',
      'TEM에서 절편 두께를 바꾸며 투과한 전자와 영상의 밝기를 비교하세요.',
      'SEM에서는 전자빔이 표면을 훑는 위치와 영상이 채워지는 순서를 보세요.'],
    'bio-energy': ['물질과 에너지의 변화',
      '해당 과정에서 포도당 한 분자가 몇 개의 피루브산으로 나뉘는지 세어 보세요.',
      '피루브산 산화와 TCA 회로에서 CO₂가 떨어져 나오는 순간을 찾으세요.',
      '산화적 인산화에서 H⁺가 ATP 합성효소를 통과하는 방향을 보세요.',
      '광합성에서는 ATP가 만들어지고 쓰이는 단계를, 발효에서는 NAD⁺가 재생되는 순간을 찾으세요.'],
    'membrane-transport': ['세포막을 지나는 물질',
      '단순 확산과 촉진 확산에서 분자가 막을 통과하는 경로를 비교하세요.',
      '같은 고장액에서 동물세포와 식물세포의 모양을 비교하세요. 세포벽은 어떻게 되나요?',
      '펌프 한 회전 동안 밖으로 나간 Na⁺와 안으로 들어온 K⁺의 개수를 세세요.'],
    cell_structure_3d: ['세포 소기관의 위치',
      '세포를 회전해 핵을 둘러싼 막과 소포체의 위치를 확인하세요.',
      '동물세포와 식물세포를 번갈아 보며 세포벽과 엽록체를 찾으세요.',
      '단백질 분비 경로에서 소낭이 골지체를 거쳐 세포막으로 이동하는 순서를 보세요.'],
    gravity: ['중력과 궤도',
      '타원 궤도에서 중심 천체에 가까울 때와 멀 때의 속도를 비교하세요.',
      '출발 위치를 고정하고 초기 속도를 바꿔 궤도의 모양을 관찰하세요.',
      '쌍성계에서 두 별이 함께 도는 중심이 어느 별에 가까운지 찾으세요.'],
    star_evolution: ['질량과 별의 진화',
      '초기 질량을 정하고 진화 단계를 넘기며 표면 온도와 반지름을 함께 보세요.',
      '별의 표면과 중심핵을 가리켜 원소 구성을 비교하세요.',
      '초기 질량이 다른 별을 끝까지 진화시켜 마지막에 남는 천체를 비교하세요.'],
    celestial_motion: ['관측 위치와 별의 이동',
      '한 별을 정해 시간이 흐르면서 지평선에 대해 어떻게 이동하는지 보세요.',
      '관측자 위도를 바꾸면 별들이 회전하는 중심의 높이가 어떻게 달라지나요?',
      '내행성의 공전 위치를 바꿔 지구에서 본 태양과 행성 사이의 각도를 비교하세요.']
  };
  const key = location.pathname.split('/experiments/').pop().split('/')[0].replace(/\.html$/, '');
  if (!Object.hasOwn(guides,key) || document.querySelector('lab-observation')) return;
  const [title,...points] = guides[key];
  const host = document.createElement('lab-observation');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host{position:fixed;left:0;top:46%;z-index:2147483600;width:0;height:0;pointer-events:none;--paper:var(--ar-surface,#fff);--ink:var(--ar-ink,#17243d);--accent:var(--ar-accent,#304e9c)}
      *{box-sizing:border-box}
      aside{position:absolute;left:0;top:0;width:min(332px,calc(100vw - 54px));transform:translate(-100%,-46%);transition:transform .26s cubic-bezier(.2,.8,.25,1);font:500 15px/1.7 'Gmarket Sans',sans-serif;color:var(--ink);text-align:left;word-break:keep-all;letter-spacing:normal}
      aside.open{transform:translate(0,-46%)}
      section{background:var(--paper);padding:22px;border:1px solid var(--ar-border,#c9d4e5);border-left:0;border-radius:0 14px 14px 0;max-height:82vh;max-height:82dvh;overflow:auto;overscroll-behavior:contain;pointer-events:auto}
      .open section{box-shadow:0 8px 28px #07153133}
      button{position:absolute;left:100%;top:46%;transform:translateY(-46%);width:40px;padding:13px 0;border:none;border-radius:0 10px 10px 0;display:grid;justify-items:center;gap:6px;background:#28478e;color:white;cursor:pointer;pointer-events:auto;box-shadow:2px 3px 9px #08194330;font:500 14px/1.15 'Gmarket Sans',sans-serif}
      button:hover{background:#19336e}
      button:focus-visible{outline:3px solid #efaa32;outline-offset:2px}
      button span{writing-mode:vertical-rl;letter-spacing:3px}
      .open svg{transform:rotate(180deg)}
      h2{font-size:19px;line-height:1.5;margin:4px 0 12px}
      b{color:var(--accent);font-size:14px}
      ol{padding:0 0 0 23px;margin:0}
      li{padding:10px 0 10px 3px}
      li+li{border-top:1px solid var(--ar-border,#c9d4e5)}
      li::marker{color:var(--accent);font-weight:700}
      @media(max-width:640px){button{width:32px;padding:10px 0}section{padding:16px}aside{font-size:14px}}
      @media(prefers-reduced-motion:reduce){aside{transition:none}}
    </style>
    <aside aria-label="실험 관측 포인트">
      <button aria-expanded="false" aria-controls="points" aria-label="실험 관측 포인트 열기">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2l6 6-6 6" stroke="currentColor" stroke-width="2" fill="none"/></svg>
        <span>관측</span>
      </button>
      <section id="points" inert><b>실험 관측 포인트</b><h2>${title}</h2>
        <ol>${points.map(point=>'<li>'+point+'</li>').join('')}</ol>
      </section>
    </aside>`;
  const aside = root.querySelector('aside');
  const button = root.querySelector('button');
  const section = root.querySelector('section');
  function toggle(open){
    aside.classList.toggle('open',open);
    section.inert = !open;
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label','실험 관측 포인트 '+(open?'닫기':'열기'));
    button.querySelector('span').textContent = open?'닫기':'관측';
  }
  button.addEventListener('click',()=>toggle(section.inert));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !section.inert) toggle(false);
  });
  for(const type of ['pointerdown','mousedown','click','touchstart','wheel','keydown']){
    host.addEventListener(type,event=>event.stopPropagation());
  }
  button.addEventListener('keydown',event=>{
    if(event.key==='Escape') toggle(false);
  });
  document.body.append(host);
})();
