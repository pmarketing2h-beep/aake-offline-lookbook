/**
 * OFFLINE RING / GRID / LIGHTBOX MOTION CONFIGURATION
 * ---------------------------------------------------
 * demo.filatov.design/offline 및 레퍼런스 영상의 모션 파라미터를 그대로 재현합니다.
 */
export const DEFAULT_MOTION_CONFIG = {
  ring: {
    autoplayDefault: false,   // 자동 회전 없음. 가로 스크롤/드래그로만 이동
    autoRotateDegPerSec: 8.5, // 자동 회전을 다시 켤 때의 속도 (deg/sec)
    dragSensitivity: 0.32,    // 드래그 회전 감도
    wheelSensitivity: 0.18,   // 가로 스크롤 한 번에 다음 모델까지 도달하는 감도
    inertiaFriction: 0.92,    // 드래그 관성 감쇠
    frontScale: 1.165,        // 정면 모델 스케일
    centerEmphasis: 0.16,     // 정중앙에 걸릴 때 추가로 커지는 비율
    backScale: 0.484,         // 후면 모델 스케일
    maxBlurPx: 6.5,           // 후면 피사계 심도(DOF) 최대 블러
    radiusRatio: 0.44,        // 뷰포트 너비 대비 링 반지름 비율
  },

  grid: {
    colsDesktop: 4,           // AAKE 8명 기준 균형 잡힌 4×2 (3으로 바꾸면 3×3 스타일)
    colsMobile: 2,
    morphDurationMs: 1250,    // Ring ↔ Grid 모핑 속도 (OFFLINE: 1.25s)
    staggerStepMs: 95,        // 카드별 시차 딜레이
  },

  receipt: {
    printDurationMs: 1300,    // 감열지 프린터 steps(18) 출력 시간
    printDelayMs: 260,
  },

  media: {
    playVideoOnHover: false,  // 착장 모션은 클릭 팝업에서만 재생 (링 컷아웃은 정지 이미지 유지)
  },
};
