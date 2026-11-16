# 🧪 인터랙티브 가상 과학 실험실 (Virtual Science Lab)

> **수업 중 배우는 과학 개념을 눈으로 보고 직접 조작하며 이해하는 웹 기반 가상 실험실 플랫폼**

<br>

### 🌐 **[👉 공식 가상 실험실 웹사이트 바로가기 (Vercel)](https://arcadia-lab.vercel.app/)**
### 📝 **[👉 사용자 만족도 평가 & 피드백 남기기 (Google Forms)](https://docs.google.com/forms/d/e/1FAIpQLSdRpS65k_rRiENkOXQtqERFZpdIhjpSssaQSaVSrIKf-ynJyw/viewform?usp=header)**
*(별도 설치 없이 웹 브라우저에서 바로 모든 2D/3D 실험을 체험하고 평가할 수 있습니다.)*

---

## 🌟 프로젝트 소개
학생들이 교과서 속 추상적인 물리/화학 법칙과 수식을 보다 직관적으로 이해할 수 있도록 제작된 인터랙티브 시뮬레이션 플랫폼입니다.  
별도의 프로그램 설치 없이 웹 브라우저에서 바로 다양한 변수(각도, 속도, 주기, 자석 극성, 분자 밀도 등)를 실시간으로 조절하며 시뮬레이션 결과를 관찰할 수 있습니다.

---

## 🔬 구현된 실험실 목록

### 🪐 시공간 곡률 · 만유인력과 궤도 역학 실험실
- `experiments/gravity/index.html` — 4차 심플렉틱 요시다(Yoshida) 적분기와 3D 시공간 중력 우물 위에서 6가지 궤도 실험(케플러 타원, 블랙홀 일반상대론 세차, 쌍성계·로슈 엽, 3체 8자 카오스, 로슈 한계 조석 분열 고리, 호만 전이·스윙바이)을 실행합니다.
- 캔버스 슬링샷 발사 및 실시간 원뿔곡선 예측, 순/역추진 `Δv` 조작, 역학적 에너지(`K + U = E`) 그래프, 케플러 제3법칙(`T²/a³`) 비교표, 관찰 노트·CSV 저장, 핵심 개념 퀴즈를 제공합니다.
- 재생성: `node experiments/gravity/build.mjs`. 물리 검증: `node --test experiments/gravity/physics.test.mjs`.

### 🎻 정상파 · 현과 기주의 공명 & 2D 클라드니 실험실
- `experiments/standing-wave/index.html` — 두 진행파의 중첩(고정단·자유단 반사), 장력·선밀도에 따른 현의 공명, 열린 관·닫힌 관의 기주 공명(변위·압력파), 2D 클라드니 진동판 모래 패턴, 퓨리에 뜯기·맥놀이까지 6가지 파동·음향 실험을 실행합니다.
- 실시간 로렌츠 공명 곡선과 스펙트럼, 배음 프리셋, 캔버스 직접 현 뜯기, Web Audio API 공명음 듣기, 관찰 노트·CSV 저장, 핵심 개념 퀴즈를 제공합니다.
- 재생성: `node experiments/standing-wave/build.mjs`. 물리 검증: `node --test experiments/standing-wave/physics.test.mjs`.

### 🚨 도플러 효과 · 음원·청취자 이동 & 마하 콘 실험실
- `experiments/doppler/index.html` — 2차원 지연시간(Retarded-time) 파면 해석기를 기반으로 음원 이동(구급차 통과), 청취자 이동(관측자 달리기), 쌍방 이동 & 바람 효과, 초음속 마하 콘·소닉 붐, 접근·후퇴 편이 비교 5가지 시나리오를 실행합니다.
- Web Audio API 기반 실시간 도플러 피치 변화·구급차 사이렌·거리 감쇠·스테레오 패닝·소닉 붐 충격음 합성과 실시간 `f′(t)` 그래프, 정량 비교표, 관찰 노트·CSV 저장, 핵심 개념 퀴즈를 제공합니다.
- 재생성: `node experiments/doppler/build.mjs`. 물리 검증: `node --test experiments/doppler/physics.test.mjs`.

### 🧫 세포막 물질수송 실험실
- `experiments/membrane-transport/index.html` — 단순 확산·삼투·촉진 확산·Na⁺/K⁺ 펌프를 단계별 분자 모션으로 관찰합니다.
- 생명 에너지 관찰실과 같은 화면 구성으로 재생·정지·되감기·진행 탐색·확대·관찰 기록·CSV 저장을 제공합니다.
- 삼투는 저장액·등장액·고장액과 동물·식물세포의 6가지 조합을 비교합니다. 입자 수·이동 속도·세포 크기는 설명용이며 실제 정량 예측은 하지 않습니다.
- 검증: `node --test experiments/membrane-transport/lessons.test.mjs`.

### 🔬 현미경 작동구조 실험실
- `experiments/microscopy/index.html?mode=tem` — 광학·TEM·SEM 절개도와 빔 경로, 부품 설명, 단계별 과정.
- TEM 절편 두께·조리개와 SEM SE/BSE·코팅·체류시간을 한 조건씩 비교합니다. 생명과학 실험 목록에서 입장할 수 있습니다.
- 학습용 모식 시뮬레이터이며 실제 장비 성능의 정량 예측은 하지 않습니다. [과학 검토 기록](prototypes/microscopy-lab/SCIENCE-REVIEW.md).
- 재생성: `node prototypes/microscopy-lab/build.mjs`. 과학 모델 검사: `node prototypes/microscopy-lab/qa-model.mjs`. 생성 시 정식 실험 경로와 독립 HTML이 함께 갱신됩니다.

### 🌱 생명 에너지 실험실
- `experiments/bio-energy/index.html` — 미토콘드리아·엽록체의 입체 절개도와 세포질 경로에서 세포호흡·광합성·알코올 발효·젖산 발효를 탐색합니다.
- 단계별 반응 확대 장면, 장면별 생성물, 단계별·누적 물질 수지, 관찰 노트·CSV 내보내기, 개념 퀴즈를 제공합니다. 생명과학 탭에서 입장할 수 있습니다.
- 로컬 실행: 저장소 루트에서 `python -m http.server 8765`, 브라우저에서 `http://localhost:8765/experiments/bio-energy/` 접속. 모듈과 SVG 로딩을 위해 HTTP 서버를 사용하세요.
- 검증: `node --test experiments/bio-energy/lessons.test.mjs experiments/bio-energy/model.test.mjs`. 소기관 SVG 재생성: `node experiments/bio-energy/build-figure.mjs`.
- 분자의 이동·분리·결합, 전자와 H⁺ 전달, ATP 합성효소 회전을 모션으로 관찰합니다. 모션 멈춤·되감기·진행 탐색·재생 속도·정리 그림 전환을 지원합니다.
- 변수 슬라이더 없이 원하는 단계와 세부 장면을 직접 선택합니다. 순서 재생은 현재 단계 안에서만 진행하며, 실제 반응 시간을 뜻하지 않습니다. ATP 투자·생성·순생산, 운반체 생성 누계와 소비를 구분합니다.

### 🧪 2D 가상 실험실
| 실험명 | 과목/분야 | 주요 내용 및 조작 요소 |
| :--- | :--- | :--- |
| **🧲 자기장 및 자기력선** | 물리 (전자기) | 막대자석/말발굽자석 배치에 따른 실시간 자기력선 벡터 필드 및 나침반 상호작용 |
| **⚡ 전기 회로 실험실 (Circuit Lab Pro)** | 물리 (전자기) | DC 전원·저항·가변저항·전구·스위치·전압계/전류계 배치, 도선 연결 및 폐회로 전압·전류·저항 계측 |
| **🌊 물결파 실험실** | 물리 (파동) | 진폭, 파장 조절 및 커스텀 객체(이미지) 업로드를 통한 파동과 매질의 연직 진동 관찰 |
| **🎻 정상파 · 공명 & 클라드니 실험실** | 물리학 II (파동과 공명) | 두 파동의 중첩, 현·열린 관·닫힌 관 공명, 2D 클라드니 모래 패턴, 퓨리에 뜯기·맥놀이 및 오디오 합성 |
| **🚨 도플러 효과 · 음원·청취자 & 마하 콘 실험실** | 물리학 II (파동과 도플러 효과) | 음원/청취자/바람 이동, 초음속 마하 콘(sin μ = 1/M), 실시간 `f′(t)` 그래프 및 사이렌·소닉 붐 오디오 합성 |
| **☀️ 빛의 반사 실험** | 물리 (광학) | 광원 높이 및 강도 조절에 따른 입사각(\(\theta_i\))과 반사각(\(\theta_r\))의 실시간 측정 |
| **🔮 진자 웨이브 (Pendulum Wave)** | 물리 (역학) | 길이가 다른 진자들의 위상차로 발생하는 주기적 파동 패턴 시각화 |
| **⏱️ 비가역 진자 운동** | 물리 (역학/열) | 공기 분자와의 지속적인 충돌을 통해 운동 에너지가 감쇠하는 비가역 과정 |
| **🟢 경로 추적 단진자** | 물리 (역학) | 줄의 길이(\(L\)), 시작 각도(\(\theta\)), 중력 가속도(\(g\))에 따른 주기 운동 및 궤적 추적 |
| **🚀 포물선 운동** | 물리 (역학) | 초기 발사 속도(\(v\))와 각도(\(\theta\))에 따른 궤적, 최고점, 수평 도달 거리 계산 |
| **💨 기체 분자 확산** | 화학/물리 (열역학) | 격벽 개방 후 분자들의 무작위 충돌과 엔트로피 증가에 따른 비가역 확산 시뮬레이션 |
| **⚖️ 르 샤틀리에 화학 평형** | 화학 II (화학 반응의 세계) | N₂O₄ ⇄ 2NO₂ 반응에서 부피(압력), 온도 조절 및 실시간 농도-시간([C]-t) 수능 킬러 그래프 |
| **🪐 시공간 곡률·만유인력** | 지구과학 II · 물리학 II | 3D 중력 우물 기울이기, 천체 슬링샷 발사, 케플러 법칙, 블랙홀 근일점 세차, 로슈 한계 고리, 3체 카오스, 호만 전이 `Δv` |

### 🧬 3D 가상 실험실
| 실험명 | 과목/분야 | 주요 내용 및 조작 요소 |
| :--- | :--- | :--- |
| **🧬 3D 세포 소기관 탐색기** | 생명과학 II (세포와 물질대사) | 동물/식물세포 모드, 360° 자유 회전, 소기관 정밀 클릭 포커싱, 엽록체 내부 그라나 틸라코이드 X-ray 투과, 소포체(조면/활면) vs 골지체(시스터나/분비소포) 형태학적 구별, 단백질 분비 경로 팔로우 카메라 |
| **🌟 별의 진화와 블랙홀 생성** | 지구과학 (우주) | 초기 질량과 진화 시간을 조절해 주계열성·초거성·초신성·블랙홀 형성 과정을 관찰하고, 항성 내부·표면의 원소 비율을 스캔 |
| **☀️ 천체의 일주 운동** | 지구과학 (천문) | 내행성/외행성, 관측자 위도, 지구 자전·행성 공전 위치를 조절하여 태양과 행성의 겉보기 운동 및 이각을 분석 |

---

## 📜 버전별 패치노트 (Changelog)
- 전체 버전별 상세 업데이트 기록은 **[`PATCHNOTES.md`](./PATCHNOTES.md)** 에서 확인하실 수 있습니다.

---

## 🛠️ 기술 스택 (Tech Stack)
- **Frontend**: Pure HTML5, Modern CSS3 (Glassmorphism Dark Theme UI), Vanilla JavaScript
- **Graphics Engine**: HTML5 2D Canvas API, Three.js (WebGL 3D Rendering Engine), OrbitControls, Tween.js
- **Deployment**: Vercel (초고속 실시간 자동 배포) / GitHub Pages

---

## 🚀 공식 배포 사이트 접속

- 🌐 **Vercel 실시간 배포 사이트**: [https://arcadia-lab.vercel.app/](https://arcadia-lab.vercel.app/)
- 📝 **사용자 피드백 설문지**: [Google Forms 바로가기](https://docs.google.com/forms/d/e/1FAIpQLSdRpS65k_rRiENkOXQtqERFZpdIhjpSssaQSaVSrIKf-ynJyw/viewform?usp=header)

---

## 📋 향후 개발 및 개선 계획
- [ ] 과목 확장: 화학(앙금 생성 반응, 산-염기 적정), 생명과학(멘델 유전, 삼투 현상), 지구과학(행성 역행, 지진파)
- [ ] 사용자 피드백 연동: 웹사이트 상단 구글 폼 링크를 통한 실시간 버그 제보 및 사용자 만족도 평가
- [ ] 에듀테크 기능: 파라미터 조작 전 결과를 예측하는 '퀴즈 모드' 및 데이터 CSV 다운로드 지원
