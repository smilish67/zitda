/**
 * ZITDA (짓다) 브랜드 하우스 중앙 자산 및 설정 파일
 * 오너가 추후 로고, 히어로 영상, 패키지 이미지를 교체할 때 이 파일의 경로만 수정하면
 * 별도 빌드 과정 없이 전체 페이지에 즉시 반영됩니다.
 */
window.ZITDA_CONFIG = {
  brandName: "ZITDA",
  brandNameKo: "짓다",
  // 로고 이미지 경로 (기본값 null: 텍스트 워드마크 'ZITDA 짓다' 렌더링)
  // 예: "./assets/logo.svg"
  logoUrl: null,
  logoAlt: "ZITDA 짓다 로고",

  // 히어로 THE BRAND 레이어 영상 경로 (기본값 null: 고해상도 스튜디오 이미지 렌더링)
  // 예: "./assets/hero-film.mp4"
  heroVideoUrl: null,

  // 히어로 스튜디오 & OS X-Ray 이미지
  heroBrandDesktop: "./assets/hero-brand-desktop.png",
  heroOsDesktop: "./assets/hero-os-desktop.png",
  heroBrandMobile: "./assets/hero-brand-mobile.png",
  heroOsMobile: "./assets/hero-os-mobile.png",

  // Section 02: 3층위 청사진 이미지
  layers: [
    {
      id: "layer-01",
      tag: "LAYER 01",
      image: "./assets/layer-01-partners.png",
      alt: "짓다 파트너스 전개도 청사진 일러스트"
    },
    {
      id: "layer-02",
      tag: "LAYER 02",
      image: "./assets/layer-02-os.png",
      alt: "AI 브랜드 OS 패키지 설계 청사진 일러스트"
    },
    {
      id: "layer-03",
      tag: "LAYER 03",
      image: "./assets/layer-03-flywheel.png",
      alt: "데이터 플라이휠 파우치 및 박스 청사진 일러스트"
    }
  ],

  // Section 03: 초니치 컨셉 시트 패키지 이미지
  concepts: [
    {
      id: "carrot-puree",
      image: "./assets/concepts/carrot-puree.png",
      alt: "구좌 비규격 당근 기반 아이·가족용 무첨가 당근 스틱 퓨레 패키지 시안"
    },
    {
      id: "carrot-treat",
      image: "./assets/concepts/carrot-treat.png",
      alt: "구좌 파지 당근 기반 소형견 단일원물 동결건조 트릿 패키지 시안"
    },
    {
      id: "garlic-oil",
      image: "./assets/concepts/garlic-oil.png",
      alt: "서귀포 대정 마늘 기반 캠핑·1인가구용 흑마늘 오일 파우치 패키지 시안"
    },
    {
      id: "radish-pickle",
      image: "./assets/concepts/radish-pickle.png",
      alt: "성산 월동무 기반 러너·다이어터용 저당 아삭 무 피클 스틱 패키지 시안"
    }
  ]
};
