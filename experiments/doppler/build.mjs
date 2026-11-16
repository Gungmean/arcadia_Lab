import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const stripModuleSyntax = (code) =>
  code
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    .replaceAll('export ', '');

const scenarios = [
  ['movingSource', '01', '음원 이동 (구급차)'],
  ['movingListener', '02', '청취자 이동 (관측자)'],
  ['bothMoving', '03', '쌍방 이동 & 바람'],
  ['supersonic', '04', '마하 콘 · 소닉 붐'],
  ['comparison', '05', '편이·음높이 비교']
];

const spriteDataUri = (filename) => {
  const svg = read(join('assets', filename));
  return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
};

const DOPPLER_SPRITES_LITERAL = JSON.stringify({
  ambulance: spriteDataUri('ambulance.svg'),
  listener: spriteDataUri('listener.svg'),
  jet: spriteDataUri('jet.svg')
});

const bundledScript = [
  `const DOPPLER_SPRITES = ${DOPPLER_SPRITES_LITERAL};`,
  stripModuleSyntax(read('physics.mjs')),
  stripModuleSyntax(read('lessons.mjs')),
  stripModuleSyntax(read('renderer.mjs')),
  stripModuleSyntax(read('app.js'))
].join('\n');

const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#1F1B8D">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231F1B8D'/%3E%3Ccircle cx='38' cy='32' r='18' fill='none' stroke='%2360A5DF' stroke-width='3'/%3E%3Ccircle cx='34' cy='32' r='11' fill='none' stroke='%2360A5DF' stroke-width='3'/%3E%3Ccircle cx='28' cy='32' r='4' fill='%2334d399'/%3E%3C/svg%3E">
  <title>도플러 효과 · 음원·청취자 이동 &amp; 마하 콘 실험실 | Arcadia Lab</title>
  <link rel="stylesheet" href="../../assets/arcadia.css">
  <link rel="stylesheet" href="../../assets/arcadia-instrument.css">
  <style>${read('style.css')}</style>
</head>
<body class="arcadia-instrument doppler-lab" data-theme="dark">
  <div class="wrap">
    <nav class="instrument-nav" aria-label="아르카디아 실험실">
      <a class="brand brand-lockup" href="../../index.html">
        <img class="club-logo" src="../../assets/images/arcadia-club-logo.png" alt="아르카디아 동아리 로고">
        <span>ARCADIA / LAB</span>
      </a>
      <div class="nav-actions">
        <a class="back-link" href="../../2d.html">실험 목록</a>
        <a class="back-link" href="#compare-section">수치 비교</a>
        <a class="back-link" href="#notebook-section">관찰 노트</a>
        <button id="theme" type="button" aria-label="밝은 테마로 전환">밝은 테마</button>
      </div>
    </nav>

    <header>
      <h1>음원과 청취자가 움직일 때 소리의 높낮이는 왜 바뀔까?</h1>
      <p class="course">물리학 II · 파동의 전파와 도플러 효과 · 음원 이동, 청취자 이동, 바람 매질 효과, 초음속 마하 콘과 실시간 소리 합성</p>
      <p>움직이는 구급차와 달리는 청취자, 바람이 부는 공기, 음속 돌파 충격파까지 파면의 압축·팽창과 실제 도플러 사운드를 함께 체험해 보세요.</p>
    </header>

    <main>
      <div class="tabs" role="group" aria-label="도플러 효과 시나리오 선택">
        ${scenarios
          .map(
            ([id, num, title], idx) =>
              `<button type="button" data-scenario="${id}" aria-pressed="${idx === 0 ? 'true' : 'false'}"><small>${num}</small>${title}</button>`
          )
          .join('')}
      </div>

      <section class="principle" aria-live="polite">
        <div>
          <span class="eyebrow" id="principle-kicker"></span>
          <h2 id="principle-title"></h2>
          <p id="principle-caption"></p>
        </div>
        <div>
          <div class="formula" id="main-formula"></div>
          <p id="story" class="story"></p>
        </div>
        <div class="principle-actions">
          <button id="sound-btn" type="button" aria-pressed="false">🔇 소리 꺼짐</button>
        </div>
      </section>

      <div class="layout">
        <section aria-label="도플러 효과 실시간 시뮬레이터">
          <div class="figure">
            <div class="frame-head">
              <span id="stage-title-bar">음원 이동 (구급차)</span>
              <output id="clock-out">t = 0.00 s</output>
            </div>
            <div class="stage" id="stage">
              <canvas id="doppler-canvas" width="900" height="500" aria-label="도플러 효과 파면 및 음원·청취자 이동 캔버스"></canvas>
            </div>
            <div class="stage-bar">
              <div class="stage-bar-group">
                <button id="play-btn" type="button" aria-pressed="true">Ⅱ 일시정지</button>
                <button id="step-btn" type="button">한 걸음</button>
                <button id="reset-btn" type="button">초기 위치</button>
              </div>
              <span id="shift-badge" class="status-badge">기준 진동수</span>
            </div>
            <p class="stage-note">캔버스 위 청취자(녹색 수신기)나 음원을 직접 드래그해 거리와 수직 오프셋을 즉시 바꿀 수 있습니다.</p>
          </div>

          <div class="metrics">
            <div class="metric-box"><small>청취자 관측 진동수 f′</small><output id="m-fobs">440.0 Hz</output></div>
            <div class="metric-box"><small>진동수 편이 Δf</small><output id="m-shift">+0.0 Hz</output></div>
            <div class="metric-box"><small>앞쪽 / 뒤쪽 파장 λ</small><output id="m-lambda">0.77 / 0.77 m</output></div>
            <div class="metric-box"><small>상대 마하수 M</small><output id="m-mach">M 0.28</output></div>
          </div>

          <div class="plot-card">
            <div class="plot-head">
              <strong>실시간 관측 진동수 f′(t) 변화 그래프</strong>
              <span>점선: 음원 본래 진동수 f₀ · 실선: 청취자가 듣는 진동수 f′</span>
            </div>
            <canvas id="doppler-plot" width="840" height="170" aria-label="시간에 따른 관측 진동수 f' 그래프"></canvas>
          </div>
        </section>

        <aside class="rail" aria-label="실험 변수 제어 패널">
          <div class="controls-card">
            <h2>실험 매개변수 조작</h2>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-f0">음원 본래 진동수 (f₀)</label><output id="out-f0">440 Hz</output></div>
              <input id="ctrl-f0" type="range" min="180" max="900" step="10" value="440">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-vs">음원 속도 (v_s, +오른쪽)</label><output id="out-vs">95 m/s</output></div>
              <input id="ctrl-vs" type="range" min="-280" max="620" step="5" value="95">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-vo">청취자 속도 (v_o, +오른쪽)</label><output id="out-vo">0 m/s</output></div>
              <input id="ctrl-vo" type="range" min="-250" max="250" step="5" value="0">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-vw">바람(매질) 속도 (v_w)</label><output id="out-vw">0 m/s</output></div>
              <input id="ctrl-vw" type="range" min="-120" max="120" step="5" value="0">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-c">매질 음속 (v)</label><output id="out-c">340 m/s</output></div>
              <input id="ctrl-c" type="range" min="160" max="500" step="5" value="340">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-y">도로 수직 거리 (y 오프셋)</label><output id="out-y">22 m</output></div>
              <input id="ctrl-y" type="range" min="-60" max="60" step="2" value="22">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-rate">시간 배속 (슬로모션)</label><output id="out-rate">0.28×</output></div>
              <input id="ctrl-rate" type="range" min="0.08" max="0.8" step="0.02" value="0.28">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-timbre">소리 음색 (Web Audio)</label></div>
              <select id="ctrl-timbre">
                <option value="siren">구급차 전자 사이렌 (피치 워블)</option>
                <option value="sine">순수 사인파 (정밀 음높이)</option>
                <option value="horn">저역 경적·제트 배음</option>
              </select>
            </div>

            <div class="check-grid">
              <label class="check-item"><input id="chk-vectors" type="checkbox" checked> 속도 벡터 화살표</label>
              <label class="check-item"><input id="chk-rays" type="checkbox" checked> 지연 도달 음선</label>
              <label class="check-item"><input id="chk-mach" type="checkbox" checked> 마하 콘 경계선</label>
              <button id="temp-btn" type="button">20°C 음속 (343 m/s)</button>
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label>빠른 실험 프리셋</label></div>
              <div class="preset-grid" id="preset-grid"></div>
            </div>

            <div class="sound-callout">
              상단 <strong>🔇 소리 꺼짐</strong> 버튼을 누르면 실제 거리 감쇠·좌우 스테레오 패닝·소닉 붐 충격음이 실시간 합성됩니다.
            </div>
          </div>
        </aside>
      </div>

      <section class="data-section" id="compare-section" aria-label="음원 이동과 청취자 이동 비교표">
        <div class="section-head">
          <h2>음원 이동 vs 청취자 이동 정량 비교</h2>
          <span>같은 상대 속력에서도 공기 중 파장 λ 변화 여부가 다릅니다</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>조건</th>
                <th>음원 속도 v_s</th>
                <th>청취자 속도 v_o</th>
                <th>전방 파장 λ</th>
                <th>관측 진동수 f′</th>
                <th>비율 f′ / f₀</th>
              </tr>
            </thead>
            <tbody id="compare-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="notebook-section" id="notebook-section" aria-label="도플러 효과 관찰 노트">
        <div class="section-head">
          <h2>관찰 노트 &amp; 측정 기록</h2>
          <button id="csv-btn" type="button">CSV 내보내기</button>
        </div>
        <form class="note-form" id="note-form">
          <label for="note-input" class="sr-only">관찰 메모 입력</label>
          <input id="note-input" type="text" placeholder="예: y=0 일직선에서 음원 통과 직후 음높이가 급강하함">
          <button type="submit">현재 수치 기록</button>
        </form>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시나리오</th>
                <th>f₀</th>
                <th>v_s / v_o</th>
                <th>관측 f′</th>
                <th>메모</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody id="note-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="quiz-section" aria-label="도플러 효과 개념 확인 퀴즈">
        <div class="section-head">
          <h2>핵심 개념 확인 퀴즈</h2>
          <span id="quiz-progress">문제 1 / 5</span>
        </div>
        <p class="quiz-q" id="quiz-q"></p>
        <div class="quiz-options" id="quiz-options"></div>
        <p class="quiz-feedback" id="quiz-feedback"></p>
        <button id="quiz-next" type="button" hidden>다음 문제 →</button>
      </section>
    </main>

    <footer class="lab-footer">
      <div class="footer-meta">
        <span>ARCADIA LAB · 도플러 효과 &amp; 충격파 음향 실험실</span>
        <a href="../standing-wave/index.html">정상파·공명과 음향 →</a>
      </div>
      <img class="team-logo" src="../../assets/images/overflow-team-logo.png" alt="OVERFLOW 팀 로고">
    </footer>
  </div>

  <script>${bundledScript}</script>
</body>
</html>
`;

writeFileSync(join(root, 'index.html'), html, 'utf8');
console.log('Built', join(root, 'index.html'), html.length, 'bytes');
