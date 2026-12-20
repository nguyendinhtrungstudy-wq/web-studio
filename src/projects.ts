import { assetUrl } from "./asset";

export type Project = {
  slug: string;
  name: string;
  facts: string;
  year: string;
  area: string;
  summary: string;
  cover: string;
};

export const projects: Project[] = [
  {
    slug: "flow-house",
    name: "Flow House",
    facts: "Đà Nẵng · 2022 · 225 m² · lô 4,5 × 25 m, hướng Tây",
    year: "2022",
    area: "225 m²",
    summary:
      "Ngôi nhà hẹp hướng Tây, nơi gió, bóng nắng và những đường cong trắng tạo nên cảm giác mát dịu.",
    cover: assetUrl("photos/01-flow-house-facade.jpg"),
  },
  {
    slug: "vj-house",
    name: "V+J House",
    facts: "Đường Trần Đăng, Đà Nẵng · 2022 · 260 m² · lô 100 m², 3 tầng",
    year: "2022",
    area: "260 m²",
    summary:
      "Khối nhà ba tầng trên lô đất nhỏ, mặt tiền trắng điêu khắc và khoảng vườn len vào từng tầng.",
    cover: assetUrl("photos/02-vj-house-facade.jpg"),
  },
  {
    slug: "dala-house",
    name: "DaLa House",
    facts: "141 Tô Hiến Thành, Đà Nẵng · 2024 · 235 m² · 3 tầng",
    year: "2024",
    area: "235 m²",
    summary:
      "Giếng trời, cầu thang trắng và sân trong đưa ánh sáng đi sâu vào lòng nhà.",
    cover: assetUrl("photos/03-dala-house-skylight.jpg"),
  },
  {
    slug: "house-studio",
    name: "House + Studio",
    facts: "Đường Mỹ Thị, Đà Nẵng · 2023 · 385 m² · lô 180 m²",
    year: "2023",
    area: "385 m²",
    summary:
      "Nhà ở kết hợp studio, xoay quanh sân trong và những mảng tường cong đón bóng lá.",
    cover: assetUrl("photos/15-house-studio-courtyard.jpg"),
  },
  {
    slug: "lantern-house",
    name: "The Lantern House",
    facts: "Đà Nẵng · 2024 · 220 m²",
    year: "2024",
    area: "220 m²",
    summary:
      "Ngôi nhà như chiếc đèn lồng: tường gạch thông gió ban ngày, ánh vàng ấm khi đêm xuống.",
    cover: assetUrl("photos/33-lantern-house-night.jpg"),
  },
  {
    slug: "slope-house",
    name: "SLOPE House",
    facts: "Đà Nẵng · nhà ở",
    year: "—",
    area: "—",
    summary:
      "Không gian sống mở ra vườn, với phòng khách, bếp và phòng ngủ nhìn thẳng vào cây xanh.",
    cover: assetUrl("photos/21-slope-house-living.jpg"),
  },
];

export const studio = {
  name: "NAW Studio",
  tagline: "Kiến trúc nhà ở nhiệt đới đương đại tại Đà Nẵng",
  lead: "Đinh Bình Nguyên",
  location: "Đà Nẵng, Việt Nam",
  phone: "093 112 11 29",
  phoneHref: "tel:+84931121129",
  email: "nawstudio.arch17@gmail.com",
  facebook: "https://www.facebook.com/NAWstudio.Architect",
  credit: "Ảnh công trình: DinhR, Nguyen Dinh · NAW Studio",
};

export const chapters = [
  {
    id: "facade",
    from: 1,
    to: 2,
    label: "01 · Mặt tiền",
    lines: ["Trắng dưới", "trời xanh"],
  },
  {
    id: "skylight",
    from: 3,
    to: 8,
    label: "02 · Giếng trời",
    lines: ["Ánh sáng", "đổ xuống"],
  },
  {
    id: "garden",
    from: 9,
    to: 17,
    label: "03 · Khoảng xanh",
    lines: ["Cây ở", "giữa nhà"],
  },
  {
    id: "living",
    from: 18,
    to: 25,
    label: "04 · Ở",
    lines: ["Không gian", "ban ngày"],
  },
  {
    id: "warm",
    from: 26,
    to: 30,
    label: "05 · Ánh vàng",
    lines: ["Nhà ấm", "lúc chiều"],
  },
  {
    id: "night",
    from: 31,
    to: 33,
    label: "06 · Đêm",
    lines: ["Đèn lồng", "trong đêm"],
  },
] as const;
