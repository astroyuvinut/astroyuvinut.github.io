import reelrag from '../assets/reelrag.webp'
import heart from '../assets/heart.webp'
import wormholes from '../assets/superposed/wormholes.webp'
import wormholesClip from '../assets/superposed/wormholes.mp4'
import station from '../assets/superposed/station.webp'
import stationClip from '../assets/superposed/station.mp4'
import gatekeeping from '../assets/superposed/gatekeeping.webp'
import gatekeepingClip from '../assets/superposed/gatekeeping.mp4'
import locks from '../assets/superposed/locks.webp'
import locksClip from '../assets/superposed/locks.mp4'

const GH = 'https://github.com/astroyuvinut'

export const EMAIL = 'yuvarajubondada111@gmail.com'
export const RESUME = `${import.meta.env.BASE_URL}Yuvaraj-Resume.pdf`

export const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'akasha', label: 'Akasha' },
  { id: 'superposed', label: 'Superposed' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]

export const MINILLM = {
  measured: { continuous: '6,512', static: '660' },
  links: [
    ['Project site', 'https://astroyuvinut.github.io/minillm/'],
    ['Source', `${GH}/minillm`],
  ],
}

export const WAREHOUSE = { href: `${GH}/warehouseos` }

export const HEART = {
  title: 'Heart disease predictor',
  image: heart,
  text: 'A Random Forest trained on the UCI Heart Disease data, served by an API with a web form anyone can try. A learning project, not medical advice.',
  links: [
    ['Try it', 'https://heart-attack-prediction-psi.vercel.app'],
    ['Source', `${GH}/heart-attack-prediction`],
  ],
}

export const GITHUB = `${GH}?tab=repositories`
export const EXPO = { href: `${GH}/astro--the-space-expo` }
export const CITIES = [
  { name: 'Visakhapatnam', lat: 17.69, lon: 83.22, zone: 'Asia/Kolkata' },
  { name: 'Hyderabad', lat: 17.39, lon: 78.49, zone: 'Asia/Kolkata' },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59, zone: 'Asia/Kolkata' },
  { name: 'Delhi', lat: 28.61, lon: 77.21, zone: 'Asia/Kolkata' },
  { name: 'Mumbai', lat: 19.08, lon: 72.88, zone: 'Asia/Kolkata' },
  { name: 'Singapore', lat: 1.35, lon: 103.82, zone: 'Asia/Singapore' },
  { name: 'Tokyo', lat: 35.68, lon: 139.69, zone: 'Asia/Tokyo' },
  { name: 'Berlin', lat: 52.52, lon: 13.4, zone: 'Europe/Berlin' },
  { name: 'London', lat: 51.51, lon: -0.13, zone: 'Europe/London' },
  { name: 'New York', lat: 40.71, lon: -74.01, zone: 'America/New_York' },
  { name: 'San Francisco', lat: 37.77, lon: -122.42, zone: 'America/Los_Angeles' },
  { name: 'Sydney', lat: -33.87, lon: 151.21, zone: 'Australia/Sydney' },
]

export const MORE = [
  { title: 'BLEACH', text: 'AI chat app that switches from Gemini to Groq by itself when the first one fails, and tells you which one answered.', stack: 'TypeScript, React, Node.js, PostgreSQL', href: `${GH}/BLEACH` },
  { title: 'Lavendo', text: 'Laundry service app with all 20 screens, from picking a slot to tracking the order.', stack: 'React, Tailwind CSS, Framer Motion', href: `${GH}/lavendo` },
  { title: 'Space Explorer', text: 'Python toolkit that simulates orbits and scores how habitable a planet might be.', stack: 'NumPy, Astropy, Plotly', href: `${GH}/space-explorer` },
  { title: 'Gauss elimination simulator', text: 'Watch row operations play out on three planes in 3D.', stack: 'Python, Manim, Gradio', href: `${GH}/gauss-elimination-simulator` },
  { title: 'DiagnoAI', text: 'Breast cancer risk model that explains its answers with SHAP and LIME.', stack: 'Python, Scikit-learn', href: `${GH}/DiagnoAI` },
  { title: 'Jam Juice launch video', text: 'A 60-second product launch video, rebuilt frame by frame in code from a reference.', stack: 'Remotion, React, TypeScript', href: `${GH}/jam-juice-launch-video` },
  { title: 'dynamo-log-report', text: 'A test for AI coding agents: get one Rust and SQLite tool building for four platforms without cheating.', stack: 'Rust, Docker, Python', href: `${GH}/dynamo-log-report` },
  { title: 'MOSIP', text: 'Two fixes I sent to the open-source identity platform, for its message queues. Both are under review.', stack: 'Java, Kafka, ActiveMQ', href: 'https://github.com/mosip/registration/pulls/astroyuvinut' },
]

export const REELRAG = {
  image: reelrag,
  href: `${GH}/ReelRAG`,
}

export const REELS = [
  { image: wormholes, clip: wormholesClip, title: 'Particles joined by wormholes?', href: 'https://www.instagram.com/superposed.hq/reel/DhhwJ44hARp/' },
  { image: station, clip: stationClip, title: 'Half the space station’s cooling just died', href: 'https://www.instagram.com/superposed.hq/reel/Dhc_d5Kh4rk/' },
  { image: gatekeeping, clip: gatekeepingClip, title: 'Safety brake, or gatekeeping?', href: 'https://www.instagram.com/superposed.hq/reel/DhbdwgCT8Gi/' },
  { image: locks, clip: locksClip, title: 'New locks. Different maths.', href: 'https://www.instagram.com/superposed.hq/reel/DhaJkHqhaFd/' },
]

export const PATH = [
  { when: '2026, now', what: 'Founder, Akasha', where: 'Quantum-safe satellite links', more: 'I lead the cryptography and the maths. We pitched it to the leadership at KIET and are working through the research and architecture.' },
  { when: 'Dec 2026, now', what: 'Winter intern, IIIT Hyderabad', where: 'RCTS', more: 'Building Stockcast, an early-warning system for blood shortages, tested on simulated data.' },
  { when: 'Aug 2026, now', what: 'Junior Developer, C4GT', where: 'C4GT K-Hub, an RCTS IIIT-H program, Kakinada', more: 'A six-month role, running to February 2027. I deployed the College Engagement Dashboard end to end with React, Node.js and MongoDB.' },
  { when: '2026, now', what: 'AI/ML freelancer', where: 'Fiverr', more: 'End-to-end AI and web projects for clients, from first requirements through testing to delivery.' },
  { when: '2025', what: 'AI/ML intern', where: 'SprintM Technologies', more: 'Built and trained machine learning models on real datasets with Python, Scikit-learn and deep learning frameworks.' },
  { when: '2024 to 2028', what: 'B.Tech, Computer Science (AI)', where: 'KIET, Kakinada', more: 'Artificial intelligence, machine learning, data structures and algorithms.' },
]

export const SKILLS = [
  ['AI', 'PyTorch, Triton, TensorFlow, Scikit-learn, RAG'],
  ['Code', 'Python, JavaScript, TypeScript, React, Node.js'],
  ['3D', 'Unreal Engine, Blender, Three.js'],
  ['Spoken', 'Telugu, English, German, Japanese'],
]

export const CERTS = [
  ['GenAI Powered Data Analytics', 'Tata, Forage', '2026'],
  ['Introduction to Data Science', 'Infosys Springboard', '2025'],
  ['AI & Machine Learning', 'SprintM', '2025'],
  ['Full Stack Developer', 'SEOK & SprintM', '2025'],
]

export const LINKS = [
  ['GitHub', 'astroyuvinut', GH],
  ['LinkedIn', 'Yuvaraju Bondada', 'https://www.linkedin.com/in/yuvaraju-bondada-020667326/'],
  ['LeetCode', 'astroyuvinut', 'https://leetcode.com/u/astroyuvinut/'],
  ['Instagram', 'superposed.hq', 'https://www.instagram.com/superposed.hq/'],
]
