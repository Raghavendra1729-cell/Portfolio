// All the text on the page. A section saved from the admin page replaces the built-in one
// (applyContent.ts).
import type { CpSite, GitHubData, Project, Skill, SkillRow } from './types.ts'

export const profile = {
  name: 'Raghavendra',
  fullName: 'Raghavendra Linga',
  role: 'Software engineer',
  city: 'Bengaluru',
  email: 'lingaraghawendra@gmail.com',
  github: 'https://github.com/Raghavendra1729-cell',
  linkedin: 'https://www.linkedin.com/in/raghavendra-linga/',
  leetcode: 'https://leetcode.com/u/Raghavendra-1729-cell/',
  resume: '/resume.pdf',
  // A second picture shown inside a circle that follows the cursor over the cover photo.
  // Put the file in public/ and write its path here, e.g. '/photo-hover.jpg'.
  photoHover: '/photo-hover.jpg',
}

// The year I graduate. Both programmes run from August 2024 to August 2028.
export const classOf = '2028'

// The open source section is hidden for now: the merged pull requests are small Hacktoberfest
// ones. Set this to true and the section comes back, with its data, between CP and About.
export const SHOW_OPEN_SOURCE = false

// The kinds of roles I am looking for, shown as tags on the cover
export const roles = ['Backend systems', 'AI engineering', 'AI infrastructure', 'FDE']

export const experience = [
  {
    role: 'Teaching assistant, Advanced DSA',
    place: 'Scaler School of Technology, Bengaluru',
    when: 'Nov 2026 to now',
    points: [
      'I coach 30 students in the Advanced DSA labs and guide each one to a correct, efficient solution of their own.',
      'I meet students one-on-one, track their progress and give clear feedback on correctness, time complexity and code quality.',
      'I explain the trade-offs between approaches, so they learn to choose a solution and defend it.',
    ],
  },
  {
    role: 'Teaching assistant, DSA',
    place: 'Scaler School of Technology, Bengaluru',
    when: 'Mar 2026 to Jun 2026',
    points: [
      'Mentored 23 students in weekly one-on-one sessions, tracking each one and closing their individual gaps.',
      'Led DSA and OOP practice sessions twice a week, with code review on correctness, complexity and quality.',
      'Coached students to debug step by step and solve problems themselves instead of reading solutions.',
    ],
  },
]

// The two big lines on the cover
export const cover = ['Best at getting', 'sh*t done.']

// To add a photo to a tile: put the file in public/achievements and write its path in image,
// e.g. '/achievements/deans-2025.jpg'
export const achievements = [
  {
    big: '2025',
    small: "Dean's List",
    back: "Made the Dean's List at Scaler School of Technology with a CGR above 9 out of 10.",
    image: '',
  },
  {
    big: '2026',
    small: "Dean's List",
    back: "Made the Dean's List at Scaler School of Technology for the second year running.",
    image: '',
  },
  {
    big: 'Winner',
    small: 'CP Night Out',
    back: "Won CP Night Out, Scaler's all-night competitive programming contest.",
    image: '',
  },
]

// The keyboard. Each row is one group, laid out like the rows of a real keyboard.
// key is the short label on the keycap.
export const skillRows: SkillRow[] = [
  {
    group: 'Languages and fundamentals',
    keys: [
      {
        key: 'Py',
        name: 'Python',
        note: 'My main language. Diablo, the HTTP server, the browser agent and Sasta Ollama are all Python.',
      },
      {
        key: 'C++',
        name: 'C++',
        note: 'Everything in competitive programming, my CSES solutions and a threaded file server.',
      },
      { key: 'Java', name: 'Java', note: 'Low level design practice and Spring Boot backends.' },
      { key: 'JS', name: 'JavaScript', note: 'A Chrome extension for CSES and several Node.js backends.' },
      { key: 'TS', name: 'TypeScript', note: "Khaao's frontend, the Sasta Ollama web UI and this site." },
      { key: 'SQL', name: 'SQL', note: 'Schemas and queries in PostgreSQL and MySQL across my projects.' },
      { key: 'Go', name: 'Go', note: 'The backend of Khaao, the canteen ordering app.' },
      {
        key: 'DSA',
        name: 'Data structures and algorithms',
        note: 'More than 1000 problems solved. I also teach it as a teaching assistant.',
      },
      {
        key: 'OOP',
        name: 'Object oriented programming',
        note: 'I run practice sessions on it and wrote a small notes site for revision.',
      },
      {
        key: 'LLD',
        name: 'Low level design',
        note: 'Class design, SOLID and design patterns, practised on interview style problems.',
      },
      {
        key: 'HLD',
        name: 'High level design',
        note: 'Consistent hashing, sharding and batched writes, tried out for real in my typeahead system.',
      },
      {
        key: 'OS',
        name: 'Operating systems and networks',
        note: 'Processes, scheduling, memory and TCP. I wrote revision notes for both.',
      },
    ],
  },
  {
    group: 'Backend and web',
    keys: [
      { key: 'Fast', name: 'FastAPI', note: 'The API layer of Diablo, the typeahead system and Sasta Ollama.' },
      { key: 'Node', name: 'Node.js', note: 'Backends for Lost-n-Found and Hostel Hub.' },
      { key: 'Exp', name: 'Express.js', note: 'The REST layer of my Node.js backends.' },
      { key: 'Boot', name: 'Spring Boot', note: 'An e-commerce backend with cart, orders and Razorpay payments.' },
      { key: 'Rct', name: 'React', note: 'Frontends for Khaao, Persona AI and this site.' },
      { key: 'Next', name: 'Next.js', note: 'My previous portfolio, with its own admin panel.' },
      { key: 'TW', name: 'Tailwind CSS', note: 'Styling for most of my React frontends.' },
      { key: 'Sio', name: 'Socket.IO', note: 'Real-time chat between finder and owner in Lost-n-Found.' },
      { key: 'REST', name: 'REST APIs', note: 'Designing and documenting the endpoints behind every backend here.' },
      {
        key: 'Sock',
        name: 'Sockets',
        note: 'I wrote an HTTP/1.1 server straight on TCP sockets twice, in Python and in C++.',
      },
      { key: 'HTTP', name: 'HTTP', note: 'Keep-alive, streaming and request parsing, all implemented by hand.' },
      {
        key: 'Thrd',
        name: 'Multi-threading',
        note: 'Thread pools, bounded queues and one-thread-per-connection servers.',
      },
    ],
  },
  {
    group: 'Data and AI',
    keys: [
      {
        key: 'PG',
        name: 'PostgreSQL',
        note: 'Usage rows in my LLM gateway, Khaao, the typeahead system and a pgvector product search.',
      },
      { key: 'MyS', name: 'MySQL', note: 'Database coursework and query practice.' },
      { key: 'Mdb', name: 'MongoDB', note: 'Lost-n-Found, Hostel Hub and an e-commerce API.' },
      {
        key: 'Rds',
        name: 'Redis',
        note: 'Rate limits and a key cache in my LLM gateway, and a consistent-hash ring in the typeahead system.',
      },
      { key: 'Qdr', name: 'Qdrant', note: 'Vector search behind Diablo and my document question-answering app.' },
      {
        key: 'RAG',
        name: 'Retrieval pipelines',
        note: 'Hybrid dense and keyword retrieval, so Diablo answers from my real notes and code.',
      },
      { key: 'LC', name: 'LangChain', note: 'Multi-tool agents built during my AI engineering coursework.' },
      {
        key: 'LLM',
        name: 'LLM APIs',
        note: 'Hugging Face, Gemini and Meta models. Diablo reaches its model through my own gateway.',
      },
      {
        key: 'VLM',
        name: 'Vision models',
        note: 'Qwen2.5-VL reads screenshots and decides the next click for my browser agent.',
      },
      {
        key: 'MLX',
        name: 'Apple MLX',
        note: 'A hand-written decode loop and prefix cache for running models on a Mac in Sasta Ollama.',
      },
      { key: 'PW', name: 'Playwright', note: 'The hands of my browser agent.' },
    ],
  },
  {
    group: 'Cloud and DevOps',
    keys: [
      {
        key: 'Dkr',
        name: 'Docker',
        note: 'Images for PlaceTrack, and Compose stacks for my LLM gateway and Diablo.',
      },
      { key: 'K8s', name: 'Kubernetes', note: 'PlaceTrack runs on a cluster behind an Ingress, with health probes.' },
      { key: 'Helm', name: 'Helm', note: 'One chart that deploys the whole PlaceTrack app.' },
      { key: 'TF', name: 'Terraform', note: 'The AWS network and cluster for PlaceTrack, written as code.' },
      {
        key: 'GHA',
        name: 'GitHub Actions',
        note: 'A five-job pipeline for PlaceTrack, and push to deploy with rollback for Diablo and the gateway.',
      },
      { key: 'AWS', name: 'AWS', note: 'VPC and EKS for my DevOps capstone.' },
      { key: 'Prom', name: 'Prometheus', note: 'Metrics from the PlaceTrack pods and from my LLM gateway.' },
      { key: 'Graf', name: 'Grafana', note: 'Dashboards on top of those metrics, including three for the gateway.' },
      { key: 'Lnx', name: 'Linux', note: 'Where everything I build ends up running.' },
      { key: 'Git', name: 'Git', note: 'Every project on this page is on GitHub.' },
    ],
  },
]
export const spaceKey: Skill = {
  key: 'Distributed systems',
  name: 'Distributed systems',
  note: 'CAP, consistent hashing, sharding, replication and load balancing. The space bar, because everything else rests on it.',
}

// Pull requests whose repo or title matches this are counted but not listed one by one
export const smallFixes = /hacktober|code-contribution|duck/i

// Shown if GitHub cannot be reached. The live list replaces it.
export const githubFallback: GitHubData = {
  repos: 49,
  prs: [
    {
      title: 'Completed the 90 percent of project',
      repo: 'Shrivalkumar/HostelHub',
      date: '2025-05-24',
      url: 'https://github.com/Shrivalkumar/HostelHub',
    },
    {
      title: 'Add String ATOI in Java',
      repo: 'x0lg0n/Code-Contribution',
      date: '2024-10-27',
      url: 'https://github.com/x0lg0n/Code-Contribution',
    },
    {
      title: 'Add String ATOI in Java',
      repo: 'MTalhaofc/HacktoberFest-2024',
      date: '2024-10-27',
      url: 'https://github.com/MTalhaofc/HacktoberFest-2024',
    },
    {
      title: 'Add String to Integer(atoi) in Java',
      repo: 'simranlotey/Hacktoberfest',
      date: '2024-10-26',
      url: 'https://github.com/simranlotey/Hacktoberfest',
    },
    {
      title: 'Sum of Two Numbers in Java',
      repo: 'AkhzarFarhan/HactoberFest-2025',
      date: '2024-10-22',
      url: 'https://github.com/AkhzarFarhan/HactoberFest-2025',
    },
    {
      title: 'Added String_ATOI in Java',
      repo: 'Prem-Kumar-Dev/hacktoberfest2024-project',
      date: '2024-10-22',
      url: 'https://github.com/Prem-Kumar-Dev/hacktoberfest2024-project',
    },
    {
      title: 'Duck Added',
      repo: 'zenika-open-source/the-duck-gallery',
      date: '2024-10-22',
      url: 'https://github.com/zenika-open-source/the-duck-gallery',
    },
  ],
}
export const githubUser = 'Raghavendra1729-cell'

export const projects: Project[] = [
  {
    id: 'diablo',
    title: 'Diablo',
    line: 'An AI assistant that answers questions about me and books calls with me.',
    year: '2026',
    tags: ['FastAPI', 'Qdrant', 'Live tools'],
    detail:
      'Ask it about my projects, code or ratings. Ratings and GitHub activity are fetched live, code answers come from an index of my repos and list the files used, and it books a call through Cal.com. Its model calls go through my LLM gateway.',
    stats: ['Right tool on 26 of 26 test questions', 'Books calls through Cal.com'],
    links: [
      { label: 'Talk to it', href: 'https://diablo-raghav.duckdns.org' },
      { label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/Diablo' },
    ],
    viz: 'voice',
    repo: 'Diablo',
  },
  {
    id: 'llm-gateway',
    title: 'LLM Gateway',
    line: 'One service that every model call in my projects goes through.',
    year: '2026',
    tags: ['Redis', 'PostgreSQL', 'Docker'],
    detail:
      'It checks the key, applies rate limits and a daily token budget, picks a provider and streams the answer back. If a provider is down, it moves to the next one. I wrote it because my credit is small and shared, and nothing counted what each project spent.',
    stats: ['400 requests a second on my laptop, all answered', '1,501 of 1,501 answered with a provider killed'],
    links: [
      { label: 'Open the live dashboard', href: 'https://gateway-raghav.duckdns.org' },
      { label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/llm-gateway' },
    ],
    viz: 'gateway',
    repo: 'llm-gateway',
  },
  {
    id: 'sasta-ollama',
    title: 'Sasta Ollama',
    line: 'A small LLM server for Macs that answers several users at once.',
    year: '2026',
    tags: ['Apple MLX', 'FastAPI', 'React'],
    detail:
      "I wrote the serving part on Apple's MLX: the decode loop, a cache for repeated system prompts, and continuous batching, so requests join and leave a running batch. With 8 users on my M2 it gives 157.6 tokens a second, against 30.0 with batching off. That off run was oddly low, so 3.7 times is the fairer gain, and long prompts are still slow.",
    stats: ['157.6 tokens a second with 8 users', 'First token in 1.5 s with 8 users, 30 s without batching'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/sasta-ollama' }],
    viz: 'tokens',
    repo: 'sasta-ollama',
  },
  {
    id: 'http-server',
    title: 'HTTP/1.1 server',
    line: 'A web server built from raw sockets that handles many visitors at once.',
    year: '2026',
    tags: ['Python', 'Sockets', 'Thread pool'],
    detail:
      'No framework and no libraries. Ten worker threads share the connections, and I wrote the protocol by hand: keep-alive, streaming big files in chunks, and blocking path tricks like ../ and bad Host headers.',
    stats: ['10 worker threads', '18 checks run by 3 clients at once'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/Multithreaded-Http-Server' }],
    viz: 'server',
    repo: 'Multithreaded-Http-Server',
  },
  {
    id: 'placetrack',
    title: 'PlaceTrack',
    line: 'A job tracker shipped through a full automated test, scan and deploy pipeline.',
    year: '2026',
    tags: ['Docker', 'Kubernetes', 'GitHub Actions'],
    detail:
      'The app is simple. The work is around it: every push runs the tests, builds Docker images, scans them for security holes and publishes them, ready for Kubernetes. My first scan failed on both images, so I upgraded the old packages until both came back clean.',
    stats: ['16 automated tests', '5 pipeline jobs'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/placetrack-devops-capstone' }],
    viz: 'pipeline',
    repo: 'placetrack-devops-capstone',
  },
  {
    id: 'browser-agent',
    title: 'Browser agent',
    line: 'An AI agent that looks at a web page and operates the browser itself.',
    year: '2026',
    tags: ['Python', 'Playwright', 'Vision model'],
    detail:
      'It takes a screenshot, a vision model picks one action such as a click or typing, and Playwright runs it. The hard part was stopping it from looping forever, so it has a 25-step cap, retries when the model fails, and a stop when it repeats itself.',
    stats: ['25-step safety limit', '7 actions to choose from'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/WEB-AUTOMATION-AGENT' }],
    viz: 'agent',
    repo: 'WEB-AUTOMATION-AGENT',
  },
]

// Shown as a plain list under the cards
export const moreProjects = [
  {
    title: 'Typeahead',
    line: 'Search suggestions with a cache spread over three Redis servers',
    stack: 'FastAPI, Redis, PostgreSQL',
    href: 'https://github.com/Raghavendra1729-cell/Typeahead-System',
  },
  {
    title: 'Khaao',
    line: 'Canteen ordering app with live order updates',
    stack: 'Go, React, PostgreSQL',
    href: 'https://github.com/Raghavendra1729-cell/Khaao',
  },
  {
    title: 'Sasta NotebookLM',
    line: 'Upload documents and ask questions about them',
    stack: 'Gemini, Qdrant',
    href: 'https://sasta-notebook-lm-frontend.vercel.app/',
  },
  {
    title: 'CSES Bookmarker',
    line: 'Chrome extension with notes, timers and code reviews',
    stack: 'JavaScript',
    href: 'https://github.com/Raghavendra1729-cell/CSES-BOOKMARKER',
  },
  {
    title: 'PaisaMatch',
    line: 'Matches orders, settlements and bank deposits',
    stack: 'Python, hackathon',
    href: 'https://github.com/Raghavendra1729-cell/razor_pay-hackathon',
  },
  {
    title: 'Lost-n-Found',
    line: 'Lost and found board with matching and chat',
    stack: 'Node.js, MongoDB',
    href: 'https://lost-n-found-sandy.vercel.app/',
  },
  {
    title: 'bserve',
    line: 'Threaded file server for a small binary protocol',
    stack: 'C++',
    href: 'https://github.com/Raghavendra1729-cell/CPP_SERVER',
  },
]

// Competitive programming, strongest first. The page shows these numbers at once and swaps in
// the live ones from /api/ratings when they arrive. A row without a link in href is not clickable.
export const cp: CpSite[] = [
  {
    site: 'LeetCode',
    href: 'https://leetcode.com/u/Raghavendra-1729-cell/',
    title: 'Knight',
    rating: 1899,
    max: 1899,
    solved: 1002,
    top: 4.79,
    history: [1523, 1518, 1568, 1571, 1607, 1667, 1676, 1687, 1683, 1733, 1738, 1769, 1793, 1783, 1844, 1899],
  },
  {
    site: 'CodeChef',
    href: 'https://www.codechef.com/users/raghav1729420',
    title: '3 star',
    rating: 1605,
    max: 1661,
    solved: 0,
    top: 0,
    history: [
      952, 1047, 1219, 1309, 1365, 1396, 1474, 1483, 1492, 1508, 1525, 1512, 1532, 1533, 1569, 1604, 1596, 1593, 1627,
      1661, 1646, 1651, 1644, 1627, 1605, 1578, 1609, 1623, 1629, 1637, 1605,
    ],
  },
  {
    site: 'Codeforces',
    href: 'https://codeforces.com/profile/Raghav1729420',
    title: 'Specialist',
    rating: 1424,
    max: 1424,
    solved: 0,
    top: 0,
    history: [447, 762, 1072, 1155, 1272, 1339, 1347, 1371, 1424],
  },
  {
    site: 'AtCoder',
    href: 'https://atcoder.jp/users/Raghav1729',
    title: 'Green',
    rating: 1126,
    max: 1126,
    solved: 0,
    top: 0,
    history: [
      12, 48, 76, 103, 173, 198, 209, 274, 337, 363, 449, 380, 400, 458, 498, 528, 590, 647, 708, 763, 775, 789, 878,
      912, 946, 979, 968, 951, 968, 969, 939, 1018, 1058, 1126,
    ],
  },
]

export const bio = [
  'I study computer science at Scaler School of Technology in Bengaluru, and I am doing a BSc from BITS Pilani alongside it.',
  'I like starting one layer lower than I need to. Before I used a web framework I wrote an HTTP server on raw sockets, and before I called a model API I wrote the decode loop myself. It is slower at first, but after that I know what breaks and why.',
]

export const facts = [
  ['Scaler School of Technology, 2024 to 2028', 'CGR 9.07'],
  ['BITS Pilani, BSc (Hons) Computer Science, 2024 to 2028', 'CGPA 8.9'],
  ['Hostel Hub, hackathon', '7th of 150+ teams'],
  ['Looking for', 'Backend, AI engineering, AI infrastructure and FDE roles'],
]

// Everything the admin page can edit. The backend sends back only the sections that were saved,
// and applyContent swaps them in before the page is drawn. The names here are the section names
// the admin page and the server use, so they must stay as they are.
export const content = {
  profile,
  roles,
  cover,
  experience,
  achievements,
  skillRows,
  spaceKey,
  projects,
  moreProjects,
  cp,
  bio,
  facts,
}
