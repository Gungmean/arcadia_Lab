import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(join(root, p), 'utf8');
const stripModuleSyntax = code =>
  code
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    .replaceAll('export ', '');

const scenarios = [
  ['superposition', '01', '간섭·정상파 원리'],
  ['string', '02', '현의 공명·배음'],
  ['openPipe', '03', '열린 관 기주 공명'],
  ['closedPipe', '04', '닫힌 관(피스톤)'],
  ['chladni', '05', '2D 클라드니 도형'],
  ['fourier', '06', '푸리에 합성·맥놀이']
];

const bundledScript = [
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
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231F1B8D'/%3E%3Cpath d='M8 32 Q20 12 32 32 T56 32' fill='none' stroke='%2360A5DF' stroke-width='4'/%3E%3Cpath d='M8 32 Q20 52 32 32 T56 32' fill='none' stroke='%2334d399' stroke-width='3' stroke-dasharray='4 3'/%3E%3C/svg%3E">
  <title>정상파 · 현과 기주의 공명 &amp; 2D 클라드니 실험실 | Arcadia Lab</title>
  <link rel="stylesheet" href="../../assets/arcadia.css">
  <link rel="stylesheet" href="../../assets/arcadia-instrument.css">
  <style>${read('style.css')}</style>
</head>
<body class="arcadia-instrument sw-lab" data-theme="dark">
  <div class="wrap">
    <nav class="instrument-nav" aria-label="아르카디아 실험실">
      <a class="brand brand-lockup" href="../../index.html">
        <img class="club-logo" src="../../assets/images/arcadia-club-logo.png" alt="아르카디아 동아리 로고">
        <span>ARCADIA / LAB</span>
      </a>
      <div class="nav-actions">
        <a class="back-link" href="../../2d.html">실험 목록</a>
        <a class="back-link" href="#harmonic-table-section">배음표</a>
        <a class="back-link" href="#notebook-section">관찰 노트</a>
        <button id="theme" type="button" aria-label="밝은 테마로 전환">밝은 테마</button>
      </div>
    </nav>

    <header>
      <h1>정상파와 공명은 파동·소리를 어떻게 만들어 낼까?</h1>
      <p class="course">물리학 II · 파동과 물질 · 정상파, 현의 진동, 기주의 공명, 2D 클라드니 도형, 푸리에 중첩</p>
      <p>두 진행파의 간섭부터 줄의 장력·기주 피스톤 공명, 2차원 금속판 모래 무늬, 실제 소리 합성까지 정상파의 원리를 직접 조작해 보세요.</p>
    </header>

    <main>
      <div class="tabs" role="group" aria-label="정상파 실험 선택">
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
        <section aria-label="정상파 실시간 시뮬레이터">
          <div class="figure">
            <div class="frame-head">
              <span id="stage-title-bar">간섭·정상파 원리</span>
              <output id="clock-out">t = 0.00 s</output>
            </div>
            <div class="stage" id="stage">
              <canvas id="wave-canvas" width="900" height="520" aria-label="정상파 및 공명 파동 실시간 시뮬레이션 캔버스"></canvas>
            </div>
            <div class="stage-bar">
              <div class="stage-bar-group">
                <button id="play-btn" type="button" aria-pressed="true">Ⅱ 일시정지</button>
                <button id="step-btn" type="button">한 걸음</button>
                <button id="reset-btn" type="button">초기 상태</button>
              </div>
              <span class="caption" style="margin:0">배음 모드 또는 슬라이더로 공명 조건 탐색</span>
            </div>
            <div class="frame-foot">
              <span id="foot-hint">상단 버튼 또는 슬라이더로 공명 조건과 파형 변화를 탐구하세요</span>
              <span>소리 켜기 버튼으로 실제 공명 음높이 청취 가능</span>
            </div>
          </div>

          <section class="chart" aria-label="공명 스펙트럼 및 파형 분석 그래프">
            <div class="chart-title">
              <h2 id="plot-title">진동수별 공명 응답 스펙트럼</h2>
              <span id="plot-sub">마디와 배의 진폭 분포</span>
            </div>
            <canvas id="wave-plot" width="900" height="270" aria-label="공명 응답 스펙트럼 및 위치별 진폭 그래프"></canvas>
          </section>
        </section>

        <aside>
          <section class="panel" aria-label="실험 변수 제어">
            <h2>파동·경계 조건 조작</h2>

            <div id="grp-superposition" class="control-group">
              <p class="panel-subhead">오른쪽 끝 반사 경계</p>
              <div class="chip-grid" role="group" aria-label="반사 경계 조건">
                <button id="bound-fixed" type="button" aria-pressed="true">고정단 (마디)</button>
                <button id="bound-free" type="button" aria-pressed="false">자유단 (배)</button>
              </div>
              <div class="control">
                <label for="sup-lambda-slider">파장 λ <output id="sup-lambda-out">1.00 m</output></label>
                <input id="sup-lambda-slider" type="range" min="0.40" max="2.00" step="0.05" value="1.00">
              </div>
              <div class="control">
                <label for="sup-freq-slider">진동수 f <output id="sup-freq-out">1.8 Hz</output></label>
                <input id="sup-freq-slider" type="range" min="0.5" max="4.0" step="0.1" value="1.8">
              </div>
              <div class="checks-grid">
                <label class="check-item" for="opt-comp"><input id="opt-comp" type="checkbox" checked>입사·반사 진행파</label>
                <label class="check-item" for="opt-env"><input id="opt-env" type="checkbox" checked>진폭 포락선</label>
                <label class="check-item" for="opt-part"><input id="opt-part" type="checkbox" checked>매질 입자 표시</label>
              </div>
            </div>

            <div id="grp-string" class="control-group" hidden>
              <div class="control">
                <label for="str-len-slider">현의 길이 L <output id="str-len-out">0.80 m</output></label>
                <input id="str-len-slider" type="range" min="0.40" max="1.20" step="0.05" value="0.80">
              </div>
              <div class="control">
                <label for="str-ten-slider">장력 T <output id="str-ten-out">80 N</output></label>
                <input id="str-ten-slider" type="range" min="20" max="320" step="5" value="80">
              </div>
              <div class="control">
                <label for="str-mu-slider">선밀도 μ <output id="str-mu-out">1.0 g/m</output></label>
                <input id="str-mu-slider" type="range" min="0.5" max="4.0" step="0.5" value="1.0">
              </div>
              <div class="chip-grid" role="group" aria-label="현 튕기기 실험">
                <button id="pluck-center-btn" type="button">중앙(L/2) 튕기기</button>
                <button id="pluck-third-btn" type="button">1/4 지점 튕기기</button>
              </div>
            </div>

            <div id="grp-pipe" class="control-group" hidden>
              <div class="control">
                <label for="pipe-len-slider">관 길이 L <output id="pipe-len-out">0.80 m</output></label>
                <input id="pipe-len-slider" type="range" min="0.30" max="1.20" step="0.02" value="0.80">
              </div>
              <div class="control">
                <label for="pipe-temp-slider">공기 온도 T <output id="pipe-temp-out">20 °C</output></label>
                <input id="pipe-temp-slider" type="range" min="0" max="40" step="2" value="20">
              </div>
              <div class="checks-grid">
                <label class="check-item" for="opt-pressure"><input id="opt-pressure" type="checkbox" checked>압력 분포(ΔP)</label>
                <label class="check-item" for="opt-pipe-part"><input id="opt-pipe-part" type="checkbox" checked>공기 분자 종파</label>
              </div>
            </div>

            <div id="grp-resonance-freq" class="control-group" hidden>
              <div class="control">
                <label for="drive-freq-slider">구동 진동수 f <output id="drive-freq-out">176.8 Hz</output></label>
                <input id="drive-freq-slider" type="range" min="60" max="1500" step="1" value="177">
              </div>
              <p class="panel-subhead">공명 배음 바로 맞추기</p>
              <div id="harmonic-snap-chips" class="chip-grid" role="group" aria-label="허용 배음 진동수 선택"></div>
            </div>

            <div id="grp-chladni" class="control-group" hidden>
              <div class="control">
                <label for="chl-m-slider">x방향 파수 m <output id="chl-m-out">m = 2</output></label>
                <input id="chl-m-slider" type="range" min="1" max="6" step="1" value="2">
              </div>
              <div class="control">
                <label for="chl-n-slider">y방향 파수 n <output id="chl-n-out">n = 3</output></label>
                <input id="chl-n-slider" type="range" min="1" max="6" step="1" value="3">
              </div>
              <div class="chip-grid" role="group" aria-label="축퇴 모드 대칭 선택">
                <button id="chl-sign-minus" type="button" aria-pressed="true">반대칭 (−)</button>
                <button id="chl-sign-plus" type="button" aria-pressed="false">대칭 (+)</button>
                <button id="scatter-sand-btn" type="button">모래 새로 뿌리기</button>
              </div>
              <label class="check-item" for="opt-chl-contour"><input id="opt-chl-contour" type="checkbox" checked>진폭 등고선 배경 표시</label>
            </div>

            <div id="grp-fourier" class="control-group" hidden>
              <div class="chip-grid" role="group" aria-label="푸리에·맥놀이 모드 전환">
                <button id="sub-harmonics" type="button" aria-pressed="true">배음 푸리에 합성</button>
                <button id="sub-beats" type="button" aria-pressed="false">두 음의 맥놀이</button>
              </div>
              <div id="grp-fourier-harmonics">
                <div class="control">
                  <label for="fourier-f0-slider">기본 진동수 f₁ <output id="fourier-f0-out">220 Hz</output></label>
                  <input id="fourier-f0-slider" type="range" min="110" max="440" step="10" value="220">
                </div>
                <div id="fourier-presets" class="chip-grid" role="group" aria-label="음색 프리셋 선택">
                  <button type="button" data-preset="fundamental">기본음</button>
                  <button type="button" data-preset="violin">톱니파</button>
                  <button type="button" data-preset="clarinet">사각파</button>
                  <button type="button" data-preset="triangle">삼각파</button>
                </div>
                <div class="harmonic-sliders">
                  ${[1, 2, 3, 4, 5, 6]
                    .map(
                      n => `<div class="control"><label for="harm-${n}">c${n} (${n}배음) <output id="harm-${n}-out">0.00</output></label><input id="harm-${n}" type="range" min="-1" max="1" step="0.05" value="0"></div>`
                    )
                    .join('')}
                </div>
              </div>
              <div id="grp-fourier-beats" hidden>
                <div class="control">
                  <label for="beat-f1-slider">음원 1 진동수 f₁ <output id="beat-f1-out">220 Hz</output></label>
                  <input id="beat-f1-slider" type="range" min="200" max="240" step="1" value="220">
                </div>
                <div class="control">
                  <label for="beat-f2-slider">음원 2 진동수 f₂ <output id="beat-f2-out">224 Hz</output></label>
                  <input id="beat-f2-slider" type="range" min="200" max="240" step="1" value="224">
                </div>
              </div>
            </div>

            <div class="control" style="margin-top:12px">
              <label for="speed-slider">재생 속도 배율 <output id="speed-out">1.00×</output></label>
              <input id="speed-slider" type="range" min="0.25" max="2.5" step="0.25" value="1">
            </div>
          </section>

          <section class="panel" aria-label="실시간 정상파 측정값">
            <h2>실시간 물리량 측정기</h2>
            <div class="readouts">
              <div><span id="r1-label">파장 λ</span><strong id="r1-val">—</strong><small id="r1-unit"></small></div>
              <div><span id="r2-label">마디 간격</span><strong id="r2-val">—</strong><small id="r2-unit"></small></div>
              <div><span id="r3-label">마디 / 배</span><strong id="r3-val">—</strong><small id="r3-unit"></small></div>
              <div><span id="r4-label">속력 v</span><strong id="r4-val">—</strong><small id="r4-unit"></small></div>
            </div>
            <div><span id="res-badge" class="status-badge">—</span></div>
          </section>
        </aside>
      </div>

      <section id="harmonic-table-section" class="table-section" aria-label="배음별 고유 진동수 표" hidden>
        <h2>허용 배음(고유 모드) &amp; 파장 비교표</h2>
        <p class="caption">경계 조건(양단 고정, 양단 개방, 일단 폐쇄)에 따라 허용되는 파장과 고유 진동수 비율이 달라집니다.</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">모드</th>
                <th scope="col" class="num">파장 λₙ</th>
                <th scope="col" class="num">공명 진동수 fₙ</th>
                <th scope="col" class="num">변위 마디 수</th>
                <th scope="col" class="num">변위 배 수</th>
                <th scope="col">상태</th>
              </tr>
            </thead>
            <tbody id="harmonic-table-body"></tbody>
          </table>
        </div>
      </section>

      <section id="notebook-section" class="lower-grid" aria-label="탐구 관찰 노트 및 개념 퀴즈">
        <div class="panel">
          <div class="notebook-head">
            <h2>탐구 관찰 노트</h2>
            <div class="stage-bar-group">
              <button id="record-btn" type="button">＋ 현재 상태 기록</button>
              <button id="csv-btn" type="button">CSV 저장 ↓</button>
            </div>
          </div>
          <p class="caption">실험 중 발견한 공명 진동수, 장력 변화, 배음 조건을 기록하고 CSV로 내보낼 수 있습니다.</p>
          <div id="records-list" class="records"></div>
        </div>

        <div class="panel">
          <div class="quiz-head">
            <h2>핵심 개념 확인 퀴즈</h2>
            <span id="quiz-counter" class="caption">1 / 5</span>
          </div>
          <p id="quiz-question"></p>
          <div id="quiz-options" class="quiz-options"></div>
          <p id="quiz-feedback" class="quiz-feedback" role="status"></p>
          <button id="quiz-next" type="button" hidden>다음 문제 →</button>
        </div>
      </section>

      <details>
        <summary>물리 모형 및 근사 가정 안내</summary>
        <div class="notes">
          <p><strong>현의 진동과 공명 응답:</strong> 이상적인 1차원 유연 현(굽힘 강성 무시, 완전 고정단)을 가정하고, 구동 진동수에 따른 진폭은 품질 인자 Q ≈ 16~18인 로렌츠 공명 곡선 근사를 사용합니다. 화면 애니메이션은 수백 Hz 음파의 진동 형태를 눈으로 관찰할 수 있도록 시각 시간 축척을 감속하여 표시합니다.</p>
          <p><strong>기주 공명 근사:</strong> 공기 중 음속은 vₛ ≈ 331.5 + 0.606 T_C (m/s) 선형 근사를 적용하며, 실제 관의 굵기에 따른 열린 끝 말단 보정(ΔL ≈ 0.6 r)은 생략한 이상적 1차원 경계(열린 끝 압력=0, 막힌 끝 변위=0)를 따릅니다.</p>
          <p><strong>2차원 클라드니 도형:</strong> 정사각 중앙 지지 자유판의 축퇴 모드 중첩 근사식 cos(mπx/L)cos(nπy/L) ± cos(nπx/L)cos(mπy/L) = 0 으로 마디선을 표현하며, 모래 입자는 |z(x,y)| 진폭에 비례해 마디선 쪽으로 이동하도록 모델링한 교육용 표현입니다.</p>
          <p>참고 자료: <span id="sources-links"></span></p>
        </div>
      </details>
    </main>

    <footer class="lab-footer">
      <div class="footer-meta">
        <span>ARCADIA LAB / 정상파·공명과 음향 실험실</span>
        <a href="../gravity/index.html">시공간 곡률·만유인력 →</a>
      </div>
      <img class="team-logo" src="../../assets/images/overflow-team-logo.png" alt="OVERFLOW 팀 로고">
    </footer>
  </div>
  <script>${bundledScript}</script>
</body>
</html>
`;

writeFileSync(join(root, 'index.html'), html, 'utf8');
console.log('Built standing-wave lab:', html.length, 'bytes');
