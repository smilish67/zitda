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
      shortTitle: "당근 퓨레",
      num: "01",
      origin: "구좌 비규격 당근",
      chipClass: "chip-clay",
      title: "아이 간식용 당근 스틱 퓨레",
      desc: "비규격 당근을 곱게 갈아 아이가 한 번에 먹을 양만 담습니다. 간식을 매일 챙기는 가족을 위한 정기배송 상품입니다.",
      meta: "10포 번들 28,000원 목표 · 정기구독 · 일반 가공식품 기준",
      oem: "제주 6차산업 인증 퓨레 가공소 매칭",
      image: "./assets/concepts/carrot-puree.png",
      alt: "구좌 비규격 당근 기반 아이 간식용 당근 스틱 퓨레 패키지 시안"
    },
    {
      id: "carrot-treat",
      shortTitle: "반려견 트릿",
      num: "02",
      origin: "구좌 파지 당근",
      chipClass: "chip-clay",
      title: "작은 개를 위한 당근 트릿",
      desc: "같은 구좌 당근을 작게 잘라 동결건조합니다. 반려견에게 주는 간식의 재료를 하나하나 확인하는 보호자를 위한 구성입니다.",
      meta: "3팩 27,000원 목표 · 100% 단일원물 · 소형견 맞춤 크기",
      oem: "단미사료 등록 동결건조 가공소 OEM",
      image: "./assets/concepts/carrot-treat.png",
      alt: "구좌 파지 당근 기반 소형견 단일원물 동결건조 트릿 패키지 시안"
    },
    {
      id: "garlic-oil",
      shortTitle: "흑마늘 오일",
      num: "03",
      origin: "서귀포 대정 마늘",
      chipClass: "chip-umber",
      title: "한 끼 분량의 흑마늘 오일",
      desc: "통마늘 손질이 번거로운 캠핑족과 1인가구를 위해 서귀포 대정 마늘을 1회용 스틱 파우치에 담았습니다. 소량 충진 설비를 갖춘 로컬 가공 파트너와 위탁 생산합니다.",
      meta: "12포 박스 29,000원 목표 · 1회용 스틱 · 상온 직출고",
      oem: "1회용 스틱 가공·충진 파트너 OEM 연계",
      image: "./assets/concepts/garlic-oil.png",
      alt: "서귀포 대정 마늘 기반 한 끼 분량의 흑마늘 오일 패키지 시안"
    },
    {
      id: "radish-pickle",
      shortTitle: "월동무 피클",
      num: "04",
      origin: "성산 월동무",
      chipClass: "chip-sage",
      title: "가볍게 챙기는 월동무 피클",
      desc: "성산 월동무를 아삭하게 절여 한 번 먹을 양으로 나눕니다. 운동 후 가벼운 곁들임을 찾는 사람을 위한 피클입니다.",
      meta: "10팩 구독 26,000원 목표 · 저당 · 상온 간편 휴대",
      oem: "성산읍 절임 전문 가공소 연계",
      image: "./assets/concepts/radish-pickle.png",
      alt: "성산 월동무 기반 가볍게 챙기는 월동무 피클 패키지 시안"
    }
  ]
};
