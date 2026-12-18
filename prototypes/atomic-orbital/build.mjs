import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const stripModuleSyntax = (code) =>
  code
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    .replaceAll('export ', '');

const modes = [
  ['orbital3d', '01', '3D 오비탈 구름'],
  ['slice2d', '02', '2D 단면 · 마디'],
  ['spectrum', '03', '보어 준위·스펙트럼'],
  ['hybrid', '04', '혼성 오비탈'],
  ['aufbau', '05', '전자 배치·훈트']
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
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231F1B8D'/%3E%3Cellipse cx='32' cy='20' rx='11' ry='14' fill='%2338bdf8' fill-opacity='.85'/%3E%3Cellipse cx='32' cy='44' rx='11' ry='14' fill='%23f472b6' fill-opacity='.85'/%3E%3Ccircle cx='32' cy='32' r='4' fill='%23fde047'/%3E%3C/svg%3E">
  <title>원자 구조 &amp; 3D 양자 오비탈 실험실 | Arcadia Lab</title>
  <link rel="stylesheet" href="../../assets/arcadia.css">
  <link rel="stylesheet" href="../../assets/arcadia-instrument.css">
  <style>${read('style.css')}</style>
</head>
<body class="arcadia-instrument orbital-lab" data-theme="dark">
  <div class="wrap">
    <nav class="instrument-nav" aria-label="아르카디아 실험실">
      <a class="brand brand-lockup" href="../../index.html">
        <img class="club-logo" src="../../assets/images/arcadia-club-logo.png" alt="아르카디아 동아리 로고">
        <span>ARCADIA / LAB</span>
      </a>
      <div class="nav-actions">
        <a class="back-link" href="../../2d.html">실험 목록</a>
        <a class="back-link" href="#quantum-table-section">양자수 표</a>
        <a class="back-link" href="#notebook-section">관찰 노트</a>
        <button id="theme" type="button" aria-label="밝은 테마로 전환">밝은 테마</button>
      </div>
    </nav>

    <header>
      <h1>원자 속 전자는 어떤 3차원 양자 파동으로 분포할까?</h1>
      <p class="course">화학 I·II · 물리학 II · 슈뢰딩거 수소꼴 파동함수 ψₙₗₘ, 방사·각 마디, 보어 선스펙트럼, sp·sp²·sp³ 혼성화, 훈트 규칙</p>
      <p>1s부터 4f까지 30가지 실제 양자 오비탈 확률 구름을 3D로 회전·절개하고, 2D 단면 마디와 발머 선스펙트럼, 분자 혼성 오비탈까지 직접 탐구해 보세요.</p>
    </header>

    <main>
      <div class="tabs" role="group" aria-label="원자 오비탈 실험 모드 선택">
        ${modes
          .map(
            ([id, num, title], idx) =>
              `<button type="button" data-mode="${id}" aria-pressed="${idx === 0 ? 'true' : 'false'}"><small>${num}</small>${title}</button>`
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
      </section>

      <div class="layout">
        <section aria-label="3D 양자 오비탈 시뮬레이터">
          <div class="figure">
            <div class="frame-head">
              <span id="stage-title-bar">3D 오비탈 구름</span>
              <output id="camera-out">시야각 yaw=36° · pitch=21°</output>
            </div>
            <div class="stage" id="stage">
              <canvas id="orbital-canvas" width="900" height="540" aria-label="3D 양자 오비탈 전자 확률 구름 및 단면·스펙트럼 캔버스"></canvas>
            </div>
            <div class="stage-bar">
              <div class="stage-bar-group">
                <button id="rotate-btn" type="button" aria-pressed="true">Ⅱ 자동 회전</button>
                <button id="cutaway-btn" type="button" aria-pressed="false">✂ 단면 절개</button>
                <button id="reset-view-btn" type="button">시점 초기화</button>
              </div>
              <span class="caption">마우스 드래그: 3D 회전 · 스크롤: 확대/축소</span>
            </div>
            <p class="stage-note">2D 단면 모드에서는 캔버스 위에 마우스를 올리면 해당 좌표의 거리 r, 파동함수 ψ, 확률 밀도 |ψ|²가 실시간 표시됩니다.</p>
          </div>

          <div class="metrics">
            <div class="metric-box"><small id="m1-label">에너지 준위 Eₙ</small><output id="m1-val">-1.51 eV</output></div>
            <div class="metric-box"><small id="m2-label">평균 반지름 ⟨r⟩</small><output id="m2-val">10.50 a₀</output></div>
            <div class="metric-box"><small id="m3-label">마디 수 (방사 / 각)</small><output id="m3-val">0 / 2</output></div>
            <div class="metric-box"><small id="m4-label">최빈 반지름 rₘₐₓ</small><output id="m4-val">9.00 a₀</output></div>
          </div>

          <div class="plot-card">
            <div class="plot-head">
              <strong id="plot-title">방사 확률 분포 P(r) = r²|Rₙₗ(r)|² 및 파동함수 Rₙₗ(r)</strong>
              <span id="plot-sub">노란 점: 방사 마디 위치 · 녹색 점선: 기대값 ⟨r⟩</span>
            </div>
            <canvas id="radial-plot" width="840" height="175" aria-label="방사 확률 밀도와 방사 파동함수 그래프"></canvas>
          </div>
        </section>

        <aside class="rail" aria-label="양자수 및 실험 변수 제어 패널">
          <div class="controls-card">
            <h2>양자수 &amp; 실험 제어</h2>

            <div class="mode-group" id="grp-orbital">
              <div class="ctrl">
                <div class="ctrl-head"><label>주양자수 (n · 전자껍질)</label></div>
                <div class="seg-row" id="n-seg" role="group" aria-label="주양자수 선택">
                  <button type="button" data-n="1" aria-pressed="false">n = 1 (K)</button>
                  <button type="button" data-n="2" aria-pressed="false">n = 2 (L)</button>
                  <button type="button" data-n="3" aria-pressed="true">n = 3 (M)</button>
                  <button type="button" data-n="4" aria-pressed="false">n = 4 (N)</button>
                </div>
              </div>

              <div class="ctrl">
                <div class="ctrl-head"><label>방위양자수 (l · 오비탈 모양)</label></div>
                <div class="seg-row" id="l-seg" role="group" aria-label="방위양자수 선택">
                  <button type="button" data-l="0" aria-pressed="false">l = 0 (s)</button>
                  <button type="button" data-l="1" aria-pressed="false">l = 1 (p)</button>
                  <button type="button" data-l="2" aria-pressed="true">l = 2 (d)</button>
                  <button type="button" data-l="3" aria-pressed="false">l = 3 (f)</button>
                </div>
              </div>

              <div class="ctrl">
                <div class="ctrl-head"><label for="ctrl-sub">자기양자수 방향 (실수 오비탈)</label></div>
                <select id="ctrl-sub"></select>
              </div>
            </div>

            <div class="mode-group" id="grp-slice" hidden>
              <div class="ctrl">
                <div class="ctrl-head"><label>단면 절단 평면</label></div>
                <div class="seg-row" id="slice-seg" role="group" aria-label="단면 평면 선택">
                  <button type="button" data-plane="xz" aria-pressed="true">xz 평면 (y=0)</button>
                  <button type="button" data-plane="xy" aria-pressed="false">xy 평면 (z=0)</button>
                  <button type="button" data-plane="yz" aria-pressed="false">yz 평면 (x=0)</button>
                </div>
              </div>
            </div>

            <div class="mode-group" id="grp-spectrum" hidden>
              <div class="ctrl">
                <div class="ctrl-head"><label for="ctrl-n-init">초기 에너지 준위 (n₁)</label><output id="out-n-init">n = 3</output></div>
                <input id="ctrl-n-init" type="range" min="1" max="6" step="1" value="3">
              </div>
              <div class="ctrl">
                <div class="ctrl-head"><label for="ctrl-n-final">나중 에너지 준위 (n₂)</label><output id="out-n-final">n = 2</output></div>
                <input id="ctrl-n-final" type="range" min="1" max="6" step="1" value="2">
              </div>
              <div class="ctrl">
                <div class="ctrl-head"><label>대표 선스펙트럼 빠른 선택</label></div>
                <div class="preset-grid">
                  <button type="button" data-trans="3,2">발머 Hα (3→2, 빨강)</button>
                  <button type="button" data-trans="4,2">발머 Hβ (4→2, 청록)</button>
                  <button type="button" data-trans="5,2">발머 Hγ (5→2, 파랑)</button>
                  <button type="button" data-trans="6,2">발머 Hδ (6→2, 보라)</button>
                  <button type="button" data-trans="2,1">라이만 α (2→1, UV)</button>
                  <button type="button" data-trans="4,3">파셴 α (4→3, IR)</button>
                </div>
              </div>
            </div>

            <div class="mode-group" id="grp-hybrid" hidden>
              <div class="ctrl">
                <div class="ctrl-head"><label>혼성 오비탈 종류</label></div>
                <div class="seg-row" id="hybrid-seg" role="group" aria-label="혼성 오비탈 종류 선택">
                  <button type="button" data-hybrid="sp" aria-pressed="false">sp (180°)</button>
                  <button type="button" data-hybrid="sp2" aria-pressed="false">sp² (120°)</button>
                  <button type="button" data-hybrid="sp3" aria-pressed="true">sp³ (109.5°)</button>
                </div>
              </div>
              <div class="ctrl">
                <button id="btn-hybrid-mode" type="button" style="width:100%" aria-pressed="true">전체 기하 구조 (모든 로브)</button>
              </div>
            </div>

            <div class="mode-group" id="grp-aufbau" hidden>
              <div class="ctrl">
                <div class="ctrl-head"><label for="ctrl-element">원소 선택 (H~Ar · Cr · Cu)</label></div>
                <select id="ctrl-element"></select>
              </div>
              <div class="aufbau-panel">
                <div class="ctrl-head"><label>오비탈 전자 상자 (클릭 시 3D 오비탈 표시)</label></div>
                <div class="aufbau-boxes" id="aufbau-boxes"></div>
                <p class="subshell-note" id="aufbau-note"></p>
              </div>
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-z">핵전하 / 수소꼴 이온 (Z)</label></div>
              <select id="ctrl-z">
                <option value="1">Z = 1 · 수소 원자 (H)</option>
                <option value="2">Z = 2 · 헬륨 이온 (He⁺ · 반지름 ½)</option>
                <option value="3">Z = 3 · 리튬 이온 (Li²⁺ · 반지름 ⅓)</option>
              </select>
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-points">몬테카를로 입자 샘플 수</label><output id="out-points">4,200개</output></div>
              <input id="ctrl-points" type="range" min="1800" max="6000" step="300" value="4200">
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label for="ctrl-zoom">화면 배율 (줌)</label><output id="out-zoom">1.00×</output></div>
              <input id="ctrl-zoom" type="range" min="0.6" max="1.8" step="0.05" value="1.0">
            </div>

            <div class="check-grid">
              <label class="check-item"><input id="chk-cutaway" type="checkbox"> 단면 절개 (내부 마디)</label>
              <label class="check-item"><input id="chk-nodes" type="checkbox" checked> 마디면 가이드</label>
              <label class="check-item"><input id="chk-axes" type="checkbox" checked> 3D 좌표축</label>
              <label class="check-item"><input id="chk-rotate" type="checkbox" checked> 자동 회전</label>
            </div>

            <div class="ctrl">
              <div class="ctrl-head"><label>대표 오비탈 프리셋</label></div>
              <div class="preset-grid" id="preset-grid"></div>
            </div>
          </div>
        </aside>
      </div>

      <section class="data-section" id="quantum-table-section" aria-label="양자수 및 전이 정량 데이터 표">
        <div class="section-head">
          <h2>양자수 · 에너지 · 마디 정량 비교표</h2>
          <span id="table-subtitle"></span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>부껍질 / 전이</th>
                <th>에너지 E / ΔE</th>
                <th>평균 반지름 ⟨r⟩ / 파장 λ</th>
                <th>마디 수 (방사/각) / 진동수</th>
                <th>오비탈 수 / 계열</th>
                <th>방사 마디 위치 / 영역</th>
              </tr>
            </thead>
            <tbody id="quantum-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="notebook-section" id="notebook-section" aria-label="원자 오비탈 관찰 노트">
        <div class="section-head">
          <h2>관찰 노트 &amp; 데이터 기록</h2>
          <button id="csv-btn" type="button">CSV 내보내기</button>
        </div>
        <form class="note-form" id="note-form">
          <label for="note-input" class="sr-only">관찰 메모 입력</label>
          <input id="note-input" type="text" placeholder="예: 3s 단면 절개에서 위상 부호가 바뀌는 구형 방사 마디 2개를 확인함">
          <button type="submit">현재 오비탈 기록</button>
        </form>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>오비탈</th>
                <th>핵전하</th>
                <th>에너지</th>
                <th>방사/각 마디</th>
                <th>관찰 메모</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody id="note-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="quiz-section" aria-label="양자 오비탈 개념 확인 퀴즈">
        <div class="section-head">
          <h2>핵심 개념 확인 퀴즈</h2>
          <span id="quiz-progress">문제 1 / 5</span>
        </div>
        <p class="quiz-q" id="quiz-q"></p>
        <div class="quiz-options" id="quiz-options"></div>
        <p class="quiz-feedback" id="quiz-feedback"></p>
        <button id="quiz-next" type="button" hidden>다음 문제 →</button>
      </section>

      <details>
        <summary>물리·양자 모형 및 가정 안내</summary>
        <div class="notes">
          <p><strong>수소꼴 슈뢰딩거 해:</strong> 비상대론적·고정 원자핵 근사 아래 정확히 풀리는 수소꼴 원자(단전자 이온 H, He⁺, Li²⁺)의 정규화된 일반화 라게르 다항식 방사 파동함수 Rₙₗ(r)과 실수 구면 조화 함수 Yₗₘ(θ,φ)를 사용합니다.</p>
          <p><strong>다전자 원자의 쌓음 원리:</strong> 전자 배치 탭은 실제 중성 다전자 원자의 바닥상태 배치(1s &lt; 2s &lt; 2p &lt; 3s &lt; 3p &lt; 4s ≤ 3d 및 Cr·Cu 예외)를 보여주며, 선택한 부껍질의 3D 형상은 수소꼴 오비탈 기저 함수로 시각화합니다.</p>
          <p><strong>스펙트럼 전이 중첩:</strong> 보어 준위 탭의 좌측 3D 구름은 전이 도중 두 고유상태의 결맞은 양자 중첩 |ψ₁ + ψ₂ e⁻ⁱωᵗ|²이 만드는 쌍극자 밀도 진동을 시각적으로 감속해 표현한 것입니다.</p>
        </div>
      </details>
    </main>

    <footer class="lab-footer">
      <div class="footer-meta">
        <span>ARCADIA LAB · 원자 구조 &amp; 3D 양자 오비탈 실험실</span>
        <a href="../calorimetry/index.html">열량계·반응 엔탈피 →</a>
      </div>
      <img class="team-logo" src="../../assets/images/overflow-team-logo.png" alt="OVERFLOW 팀 로고">
    </footer>
  </div>

  <script>${bundledScript}</script>
</body>
</html>
`;

writeFileSync(join(root, 'index.html'), html, 'utf8');
console.log('Built atomic-orbital lab:', join(root, 'index.html'), html.length, 'bytes');
