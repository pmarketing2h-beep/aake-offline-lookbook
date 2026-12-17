/**
 * AAKE — OFFLINE EDITION SITE CONFIGURATION (Single Source of Truth)
 * ------------------------------------------------------------------
 * https://demo.filatov.design/offline/ 의 시각·컬러·레이아웃·타이포그래피를
 * 그대로 유지하면서 브랜드 문구, 상태바, 영수증 정보를 자유롭게 수정할 수 있습니다.
 */
export const DEFAULT_SITE_CONFIG = {
  brand: {
    name: "AAKE",
    regMark: "®",
    dropCode: "DROP 01",
    storeMeta: "DROP 01 · STORE 001 · SEOUL",
    currency: "₩",
    qrUrl: "https://demo.filatov.design/offline/",
  },

  statusBar: {
    carrierText: "NO SERVICE",
    batteryLevel: 12,
  },

  theme: {
    studio: "#ececec",  // OFFLINE 오리지널 스튜디오 라이트 그레이
    paper: "#ffffff",   // 감열지 영수증 / 드로어 / 필 배경
    ink: "#000000",     // 순수 블랙 텍스트·보더·버튼
    muted: "#6f6f6f",   // 보조 메타 텍스트
  },

  receipt: {
    bundleDiscountRate: 0.1, // FULL LOOK -10%
    footerNote: "THANK YOU FOR LOGGING OFF",
  },

  indexLinks: [
    { label: "DROP 01", action: "close" },
    { label: "STORES", action: "toast", message: "AAKE SOCIAL CLUB · SEOUL B1 EAST ZONE" },
    { label: "JOURNAL", action: "toast", message: "COLLECTION 01 — PIXEL & WAVE ARCHIVE" },
    { label: "EDIT MODE", action: "edit" },
  ],
};
