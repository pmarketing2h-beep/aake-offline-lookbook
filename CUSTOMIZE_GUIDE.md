# AAKE® — OFFLINE Edition 커스터마이징 & 공유 가이드

`https://demo.filatov.design/offline/`의 **시각·컬러(`#ececec`/`#ffffff`/`#000000`)·Switzer 타이포·3D DOF 링·그리드 모핑·번호 핀 툴팁·감열지 프린터 영수증**을 그대로 구현하고, `AAKE-WEB`의 **8명 누끼 모델 + 20개 착장 + 제품명·가격**을 연결한 템플릿입니다.

---

## 1. 실행 방법 (설치·빌드 불필요)
```bash
python3 -m http.server 8080
```
* 미리보기: `http://localhost:8080`
* 편집 패널 바로 열기: `http://localhost:8080/?edit=true` (또는 화면에서 `Shift + E`, 또는 좌측 `INDEX` → `EDIT MODE`)

---

## 2. 인터랙션 안내
* **링 회전**: 드래그(`DRAG` 원형 커서), 스크롤 휠, `←` `→` 화살표, 좌하단 `▶/❚❚` 자동 회전 토글
* **RING ↔ GRID 전환**: 우측 세로 `RING / GRID` 토글 (1.25s 시차 모핑 + 호버 시 나머지 모델 0.35 디밍)
* **룩 상세 & 영수증**: 모델 클릭 / 하단 `SHOP THE LOOK +` / 하단 개별 착장 필 클릭
  * 모델 위 번호 핀(`01`, `02`, `03`) 호버 → 점선 툴팁 + 영수증 줄 밑줄 동기화
  * 핀 또는 `ADD` 클릭 → 사이즈 선택창 펼침 → `ADD TO BAG` → `BAG (N)` 스프링 바운스
  * `ADD FULL LOOK TO BAG →` → 10% 번들 할인 적용 후 일괄 담기
* **좌측 `INDEX`**: 8개 룩 전체 목록 드로어

---

## 3. Cursor AI 복붙용 수정 프롬프트
* **5번 모델 가격 입력**: `"config/looks.data.js에서 5번 모델 Pixel Hooded Jacket은 540000원, Wave Volume Ribbed Pants는 360000원으로 수정해줘."`
* **Higgsfield MP4 영상 연결**: `"media/aake/look-01.mp4를 1번 모델 videoSrc에 연결해서 호버와 확대 화면에서 재생되게 해줘."`
* **핀 위치 미세 조정**: `Shift + E` → `PINS` 탭에서 슬라이더로 맞춘 뒤 `COPY JSON` → Cursor AI에 붙여넣고 `"이 JSON을 config 파일에 반영해줘"`
* **3×3 스타일 그리드 전환**: `"config/motion.config.js에서 grid.colsDesktop을 3으로 변경해줘."`
