export interface Project {
  slug: string;
  title: string;
  role: string;
  year: string;
  tags: string[];
  description: string;
  aestheticImage?: string;
  galleryAspect?: "video" | "portrait";
  detailImages?: string[];
  githubFrontend?: string;
  githubBackend?: string;
}

export const projects: Project[] = [
  {
    slug: "fitalenta",
    title: "FITALENTA",
    role: "Backend Developer — On-the-Job Training",
    year: "2026",
    tags: ["Express.js", "TypeScript", "MySQL", "RBAC", "REST API", "CAPTCHA", "Rate Limiting", "Input Validation"],
    description: `Fitalenta is an integrated web platform for PT FAST Indo Talenta, rebuilt to unify the public website, participant portal, and administrative/CMS workflows behind a centralized database. During my on-the-job training placement, I contributed backend APIs and database integration across modules, improved authentication with role-based access control (RBAC), added input validation, rate limiting, and CAPTCHA integration to strengthen application security. The project consolidated multiple previously fragmented systems into a single, consistent platform.`,
    aestheticImage: "/Image/FITALENTA-AESTHETIC.png",
    detailImages: undefined,
    githubFrontend: undefined,
    githubBackend: undefined,
  },
  {
    slug: "smartai-refrigerator",
    title: "SMARTAI REFRIGERATOR",
    role: "Full-Stack Developer — Training Final Project",
    year: "2026",
    tags: ["React", "Vite", "Tailwind CSS", "Node.js", "Express", "MySQL", "Prisma", "Cloudflare Workers AI", "REST API", "SSE"],
    description: `SmartAI Refrigerator is a full-stack web application that helps users manage food inventory, track expiration dates, and generate AI-assisted recipes from available ingredients. I built the application as the final project for BBPVP Bandung's Node.js and React training, integrating a React frontend with a Node.js/Express API, a MySQL database managed with Prisma, and Cloudflare Workers AI for recipe generation and conversational assistance.`,
    aestheticImage: "/Image/SMARTAI-AESTHETIC.png",
    detailImages: [
      "/Image/detail-smartai/Login-Page.png",
      "/Image/detail-smartai/Dashboard-Page.png",
      "/Image/detail-smartai/Recipe-Generator-Page.png",
      "/Image/detail-smartai/Chatbot-Page.png",
      "/Image/detail-smartai/Refrigerator-Stock-Page.png",
    ],
    githubFrontend: "https://github.com/Ryusaaa/smart-ai-refrigerator-frontend",
    githubBackend: "https://github.com/Ryusaaa/smart-ai-refrigerator-backend",
  },
  {
    slug: "ieum",
    title: "IEUM (이음)",
    role: "Solo Full-Stack Mobile & Backend Developer",
    year: "2026",
    tags: [
      "Flutter",
      "Dart",
      "Riverpod",
      "GoRouter",
      "flutter_scene 3D",
      "Go",
      "chi",
      "PostgreSQL",
      "pgx",
      "Docker",
      "SSE",
      "WebSocket",
      "SM-2 SRS",
      "TTS / STT (ko-KR)",
      "JWT & Argon2id",
      "Back4App & Neon",
    ],
    description: `Ieum (이음) is a solo-developed, open-source, offline-first Korean language learning and TOPIK preparation mobile app built around a Voxel Living Diorama visual identity. Created to solve the limited access of many Korean learning apps, it brings multiple study methods into one unified workspace (MIT-licensed open source, except reference book assets sourced from friends and external references). On the Flutter client, I engineered a 60-entry Hangul stroke-writing studio with reinforcement drills, core Korean grammar modules, an offline-first SM-2 spaced repetition flashcard system with idempotent sync, an offline NDJSON study book library with real-time AI translation and ETag differential sync, and distraction-free fullscreen TOPIK I/II (PBT & iBT) exam simulations. It also features a redesigned AI Tutor chatbot streamed over Server-Sent Events (SSE) with topic guardrails, <think> stream sanitization, and a customizable sandbox, Korean TTS/STT pronunciation checks with anti-loop playback control and instant audio stop on exit, persistent auto-login sessions backed by rotating JWT refresh tokens, real-time WebSocket friend circles with incoming friend request approval (accept/decline) and study feeds, a Student Passport profile and avatar builder, trilingual UI (ID/EN/KO), Reduce Motion enabled by default, instant Light/Dark themes (WCAG AA), and an interactive 3D voxel room rendered with flutter_scene and Flutter GPU. On the backend, I built a Dockerized Go (chi/v5) REST, SSE, and WebSocket (gorilla/websocket) API deployed live on Back4App Containers with Neon serverless PostgreSQL (pgx/v5), embedded Goose migrations (00001–00008), Argon2id password hashing, rotating JWT refresh tokens, and automated GitHub Releases APK builds (v0.3.1).`,
    aestheticImage: "/Image/IEUM-AESTHETIC.png",
    galleryAspect: "portrait",
    detailImages: [
      "/Image/detail-ieum/Screenshot_2026-12-21-15-00-41-501_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-00-49-516_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-00-53-176_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-00-58-705_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-02-777_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-06-407_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-09-208_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-16-618_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-19-827_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-25-417_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-31-182_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-42-911_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-01-52-641_com.ieum.ieum_app.jpg.jpeg",
      "/Image/detail-ieum/Screenshot_2026-12-21-15-02-06-875_com.ieum.ieum_app.jpg.jpeg",
    ],
    githubFrontend: "https://github.com/Ryusaaa/ieum",
    githubBackend: "https://github.com/Ryusaaa/ieum-backend",
  },
  {
    slug: "accounting-system",
    title: "ACCOUNTING SYSTEM",
    role: "Web Developer",
    year: "2025",
    tags: ["Laravel", "Vue.js", "MySQL", "REST API", "Finance"],
    description: `This project was developed to improve financial workflows that were previously handled manually and often caused inefficiencies. I worked closely with the finance team to understand processes such as invoicing, reporting, and reimbursements, and translated those needs into a structured system. As a fullstack developer, I built a centralized platform to manage financial data and automate reporting. This improved data consistency and reduced manual work. Through this project, I learned how to bridge communication between non-technical users and system implementation, as well as design solutions based on real operational needs.`,
    aestheticImage: "/Image/ACCOUNTING-AESTHETIC.png",
    detailImages: [
      "/Image/detail-accounting/Screenshot 2026-04-14 194717.png",
      "/Image/detail-accounting/Screenshot 2026-04-14 194744.png",
      "/Image/detail-accounting/Screenshot 2026-04-14 194756.png",
      "/Image/detail-accounting/Screenshot 2026-04-14 194833.png",
      "/Image/detail-accounting/Screenshot 2026-04-14 194845.png",
    ],
  },
  {
    slug: "certificate-generator",
    title: "CERTIFICATE GENERATOR",
    role: "Backend Developer",
    year: "2025",
    tags: ["Laravel", "Email Automation", "PDF Generation", "REST API"],
    description: `This was the first project I worked on during my internship, where I collaborated with a cross-school team to build a certificate generation platform. The goal was to replace manual certificate creation, which was inefficient when handling large numbers of participants. As a backend developer, I focused on building the system for bulk certificate generation and automated email distribution. This improved efficiency and ensured consistency across outputs. Through this project, I learned how to collaborate in a team, handle real-world requirements, and build backend systems that support scalable workflows.`,
    aestheticImage: "/Image/SOD-AESTHETIC.png",
    detailImages: [
      "/Image/detail-SOD/Screenshot 2025-11-30 191601.png",
      "/Image/detail-SOD/Screenshot 2025-12-01 075604.png",
      "/Image/detail-SOD/admin-activity-management.png",
      "/Image/detail-SOD/admin-activitytypes.png",
      "/Image/detail-SOD/admin-add-activity-management.png",
      "/Image/detail-SOD/admin-add-instruktur.png",
      "/Image/detail-SOD/admin-add-sertifikat.png",
    ],
  },
  {
    slug: "sibening",
    title: "SIBENING",
    role: "Backend Developer & Technical Lead",
    year: "2025",
    tags: ["WebSocket", "Real-time Chat", "Laravel", "Student Platform"],
    description: `This project was developed to improve communication between students and school counselors, where delays and lack of real-time interaction reduced the effectiveness of support. I worked in a team of four as a backend developer and technical lead. I communicated with counselors to understand common student issues and existing communication patterns, then translated those insights into system requirements. On the technical side, I implemented a real-time chat system using WebSocket, focusing on message handling and system reliability. Through this project, I learned how to lead technical decisions, translate user needs into system design, and build backend systems that support real-time interaction.`,
    aestheticImage: "/Image/SIBENING-AESTHETIC.png",
  },
  {
    slug: "ashbound",
    title: "ASHBOUND",
    role: "Fullstack Game Developer",
    year: "2026",
    tags: ["Flutter", "Flame", "Elysiajs", "Multiplayer", "RPG"],
    description: `Ashbound is a multiplayer co-op RPG developed using Flutter and the Flame game engine. The project was created as an exploration of how Flutter can be used beyond traditional application development to build interactive multiplayer experiences across multiple platforms. I built the client side using Flame to handle the game loop and rendering, and developed the backend using Elysiajs for networking and game state synchronization.`,
    aestheticImage: "/Image/ASHBOUND-DETAIL-AESTHETIC.png",
    detailImages: [
      "/Image/detail-ashbound/PAGE-WELCOME.png",
      "/Image/detail-ashbound/PAGE-MAINMENU.png",
      "/Image/detail-ashbound/PAGE-STARTGAME.png",
      "/Image/detail-ashbound/PAGE-MULTIPLAYER(ENTER-THE-ASH).png",
      "/Image/detail-ashbound/PAGE-CREATE-ROOM.png",
      "/Image/detail-ashbound/PAGE-JOIN-ROOM.png",
      "/Image/detail-ashbound/PAGE-WAITING-ROOM.png",
      "/Image/detail-ashbound/PAGE-CHOOSE-ROLE.png",
      "/Image/detail-ashbound/PAGE-LETTER.png",
      "/Image/detail-ashbound/PAGE-MESSAGE-501.png",
      "/Image/detail-ashbound/PAGE-SETTING.png",
    ],
    githubFrontend: "https://github.com/Ryusaaa/ashbound-frontend",
    githubBackend: "https://github.com/Ryusaaa/ashbound-backend",
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getAllProjectSlugs(): { slug: string }[] {
  return projects.map((p) => ({ slug: p.slug }));
}
