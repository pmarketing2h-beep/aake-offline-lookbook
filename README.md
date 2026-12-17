# AAKE® — OFFLINE Interactive Lookbook (Cursor AI 작업 키트)

이 프로젝트는 **별도 설치(`npm install` 등)나 빌드 없이** 바로 실행·수정·재배포할 수 있도록 설계된 **Cursor AI 전용 패션 웹사이트 키트**입니다.  
프로젝트 안에 `.cursor/rules/`와 `.cursorrules` 전용 에이전트 지침이 내장되어 있어, **Cursor AI에서 폴더만 열면 바로 자연어로 디자인·모션·착장·기능을 수정**할 수 있습니다.

---

## 1. 30초 시작하기 (작업자용)

1. **Cursor AI에서 폴더 열기**: `File` → `Open Folder` → 이 폴더(`AAKE-OFFLINE-CURSOR-KIT`) 선택
2. **로컬 미리보기 실행 (택 1)**:
   * **Mac**: `START_PREVIEW.command` 더블클릭 (자동으로 `http://localhost:8080` 열림)
   * **Windows**: `START_PREVIEW.bat` 더블클릭
   * **터미널 직접 실행**: `python3 -m http.server 8080` (또는 Cursor 확장 `Live Server` 클릭)
3. **실시간 편집 패널 열기**: 브라우저에서 `Shift + E` 누르기 (또는 `http://localhost:8080/?edit=true`)

---

## 2. 가장 쉬운 수정 워크플로우 2가지

### 방법 A: 브라우저에서 눈으로 맞추고 → Cursor AI로 영구 저장
1. `http://localhost:8080/?edit=true` 에서 **BRAND / MOTION / LOOKS / PINS** 슬라이더로 실시간 조정
2. 좌하단 **`COPY JSON`** 버튼 클릭
3. Cursor AI 채팅창(`Cmd + L` 또는 `Composer`)에 붙여넣고 입력:
   > `"이 JSON 설정을 config/ 파일들에 영구 반영해줘"`

### 방법 B: Cursor AI 채팅창에 자연어로 바로 지시 (복붙 예시)
* **5번 모델 가격 채우기**:
  > `"config/looks.data.js에서 5번 모델 Pixel Hooded Jacket은 540000원, Wave Volume Ribbed Pants는 360000원으로 수정해줘."`
* **Higgsfield AI 모션 영상(MP4) 추가**:
  > `"media/aake/web/ 폴더에 넣은 look-01.mp4를 1번 모델 videoSrc에 연결해줘. 호버할 때와 확대 룩북에서 자동 재생되게 확인해줘."`
* **새 모델/착장 추가 또는 교체**:
  > `"9번 모델(media/aake/web/model-09.png)을 config/looks.data.js에 추가하고, 착장 2개와 핀 좌표를 세팅해줘."`
* **모션·인터랙션 튜닝**:
  > `"링 자동 회전 속도를 절반으로 늦추고, 드래그 관성이 더 부드럽게 이어지도록 motion.config.js를 조정해줘."`
* **기능 추가**:
  > `"감열지 영수증에 'AAKE10' 프로모션 코드 입력란을 추가해서 입력 시 추가 10% 할인이 적용되게 해줘."`

---

## 3. 폴더 구조 (어디를 수정하면 되는지)

```text
├── index.html                    # 메인 HTML 구조
├── styles/offline.css            # 전체 디자인·컬러(#ececec/#fff/#000)·애니메이션
├── config/                       # ★ 핵심 수정 파일 (Single Source of Truth)
│   ├── site.config.js            # 브랜드명, 상태바, 컬러, 영수증 문구, INDEX 링크
│   ├── motion.config.js          # 링 속도, DOF 블러, 드래그 관성, 그리드 열 수
│   └── looks.data.js             # 8명 모델, 20개 착장, 가격, 핀(x,y) 좌표, MP4 경로
├── js/
│   ├── app.js                    # 전체 앱 상태·단축키 컨트롤러
│   ├── ring-engine.js            # 3D DOF 링 회전, 커스텀 커서, 1.25s 그리드 모핑
│   ├── receipt-drawer.js         # 확대 룩북, 번호 핀 툴팁, 감열지 프린터 영수증
│   └── design-mode.js            # 브라우저 실시간 편집 패널 (Shift + E)
├── media/aake/web/               # 최적화 모델 투명 누끼 PNG & 착장 JPG (MP4도 여기 추가)
├── .cursor/rules/ & .cursorrules # Cursor AI 전용 패션 웹 에이전트 지침서
├── START_PREVIEW.command / .bat  # 원클릭 로컬 미리보기 실행기
└── netlify.toml                  # Netlify 즉시 재배포 설정
```

---

## 4. 수정 후 웹사이트 다시 배포하기 (5초)
1. 수정 완료된 이 폴더를 압축(ZIP)하거나 폴더째로 준비
2. Netlify 대시보드(`https://app.netlify.com/projects/papaya-tapioca-e90075/deploys` 또는 본인 Netlify 프로젝트의 **Deploys** 탭)에 드래그앤드롭하면 5초 만에 라이브 도메인에 즉시 반영됩니다!
3. *(GitHub 연동 시)* GitHub 저장소에 `git push`만 하면 자동 배포됩니다.
