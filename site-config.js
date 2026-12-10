/**
 * ZITDA (짓다) 브랜드 하우스 중앙 자산 및 설정 파일
 * 로고, 히어로 영상, 스튜디오 컷, 다큐멘터리 현장 사진, 컨셉 패키지를
 * 이 파일의 경로만 수정해 빌드 없이 즉시 교체할 수 있습니다.
 */
window.ZITDA_CONFIG = {
  brandName: "ZITDA",
  brandNameKo: "짓다",
  // 로고 이미지 경로 (기본값 null: 텍스트 워드마크 'ZITDA 짓다' 렌더링)
  // 예: "./assets/logo.svg"
  logoUrl: null,
  logoAlt: "ZITDA 짓다 로고",

  // 히어로 THE BRAND 레이어 영상 경로 (기본값 null: 정중앙 스튜디오 사진 렌더링)
  // 예: "./assets/hero-film.mp4"
  heroVideoUrl: null,

  // 히어로 앞단: 정중앙 브랜드 스튜디오 컷
  heroBrand: "./assets/hero-brand-centered.jpg",

  // 히어로 뒷단 & Ch02 스토리: 35mm 다큐멘터리 로컬 네트워크 현장 사진
  networkPhotos: {
    farmer: "./assets/network/01-farmer.jpg",
    workshop: "./assets/network/02-workshop.jpg",
    studio: "./assets/network/03-studio.jpg",
    festival: "./assets/network/04-festival.jpg",
    collab: "./assets/network/story-collab.jpg"
  },

  // Ch03: 초니치 브랜드 컨셉 스튜디오 컷
  concepts: [
    {
      id: "carrot-puree",
      num: "01",
      origin: "구좌 비규격 당근",
      chipClass: "chip-clay",
      title: "아이·가족용 무첨가 달콤 당근 스틱 퓨레",
      desc: "모양이 못생겨 저가 도매로 넘겨지던 구좌 비규격 당근(2024년산 비상품 26%)을 6차산업 HACCP 퓨레 가공소 유휴 설비와 연결해 아이 간식 정기구독 브랜드로 설계했습니다.",
      meta: "10포 번들 28,000원 목표 · 정기구독 · 일반 가공식품 기준",
      oem: "제주 6차산업 인증 퓨레 가공소 매칭",
      image: "./assets/concepts/carrot-puree.png",
      alt: "구좌 비규격 당근 기반 아이·가족용 무첨가 달콤 당근 스틱 퓨레 패키지 시안"
    },
    {
      id: "carrot-treat",
      num: "02",
      origin: "구좌 파지 당근",
      chipClass: "chip-clay",
      title: "소형견용 단일원물 구좌 당근 동결건조 트릿",
      desc: "첨가물에 민감한 반려견 보호자를 위해 구좌 파지 당근 100% 단일 원물만 동결건조한 초니치 간식입니다. 단미사료 등록 가공소의 유휴 동결건조 라인을 활용합니다.",
      meta: "3팩 27,000원 목표 · 100% 단일원물 · 소형견 맞춤 크기",
      oem: "단미사료 등록 동결건조 가공소 OEM",
      image: "./assets/concepts/carrot-treat.png",
      alt: "구좌 파지 당근 기반 소형견 단일원물 동결건조 트릿 패키지 시안"
    },
    {
      id: "garlic-oil",
      num: "03",
      origin: "서귀포 대정 마늘",
      chipClass: "chip-umber",
      title: "캠핑·1인가구용 흑마늘 오일 파우치",
      desc: "통마늘 손질이 번거로운 캠핑족과 1인가구를 위해 서귀포 대정 마늘을 1회용 스틱 파우치에 담았습니다. 소량 충진 설비를 갖춘 로컬 가공 파트너와 위탁 생산합니다.",
      meta: "12포 박스 29,000원 목표 · 1회용 스틱 · 상온 직출고",
      oem: "1회용 스틱 가공·충진 파트너 OEM 연계",
      image: "./assets/concepts/garlic-oil.png",
      alt: "서귀포 대정 마늘 기반 캠핑·1인가구용 흑마늘 오일 파우치 패키지 시안"
    },
    {
      id: "radish-pickle",
      num: "04",
      origin: "성산 월동무",
      chipClass: "chip-sage",
      title: "러너·다이어터용 저당 아삭 무 피클 스틱",
      desc: "성산 월동무(2024년산 비상품 22%)의 아삭한 식감을 살린 저당 휴대용 피클 스틱입니다. 소규모 절임 가공소 유휴 라인과 연계해 10팩 정기구독 모델로 운영합니다.",
      meta: "10팩 구독 26,000원 목표 · 저당 · 상온 간편 휴대",
      oem: "성산읍 절임 전문 가공소 연계",
      image: "./assets/concepts/radish-pickle.png",
      alt: "성산 월동무 기반 러너·다이어터용 저당 아삭 무 피클 스틱 패키지 시안"
    }
  ]
};
