// All the text on the page. A section saved from the admin page replaces the built-in one
// (applyContent.ts).
import type { CpSite, GitHubData, Project, Skill, SkillRow } from './types.ts'

export const profile = {
  name: 'Raghavendra',
  fullName: 'Raghavendra Linga',
  role: 'Computer science student',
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
      'I help 30 students in the Advanced DSA labs when they get stuck on a problem.',
      'I meet students one-on-one and give feedback on their code: is it correct, how fast is it, is it readable.',
      'We compare different ways to solve the same problem and when each one makes sense.',
    ],
  },
  {
    role: 'Teaching assistant, DSA',
    place: 'Scaler School of Technology, Bengaluru',
    when: 'Mar 2026 to Jun 2026',
    points: [
      'Met 23 students in weekly one-on-one sessions and worked on the topics they found hard.',
      'Ran DSA and OOP practice sessions twice a week and reviewed their code.',
      'Helped them debug step by step instead of reading the solution.',
    ],
  },
]

// The two big lines on the cover
export const cover = ['I build backends', 'and AI tools.']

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
        note: 'I tried consistent hashing, sharding and batched writes in my typeahead project.',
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
      { key: 'REST', name: 'REST APIs', note: 'The endpoints behind the backends on this page.' },
      {
        key: 'Sock',
        name: 'Sockets',
        note: 'I wrote a small HTTP/1.1 server on TCP sockets, once in Python and once in C++.',
      },
      { key: 'HTTP', name: 'HTTP', note: 'Keep-alive, streaming and request parsing, from my HTTP server.' },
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
        note: 'Hybrid dense and keyword retrieval, used by Diablo to search my notes and code.',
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
      { key: 'PW', name: 'Playwright', note: 'It does the clicking and typing for my browser agent.' },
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
      {
        key: 'K8s',
        name: 'Kubernetes',
        note: 'I ran PlaceTrack on it for my DevOps course, with an Ingress and health probes.',
      },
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
      { key: 'Lnx', name: 'Linux', note: 'My projects run on it, and I use it for my DevOps course work.' },
      { key: 'Git', name: 'Git', note: 'Every project on this page is on GitHub.' },
    ],
  },
]
export const spaceKey: Skill = {
  key: 'Distributed systems',
  name: 'Distributed systems',
  note: 'CAP, consistent hashing, sharding, replication and load balancing. Still learning this one, mostly through small projects.',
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
    line: 'A chat assistant that answers questions about my projects.',
    year: '2026',
    tags: ['FastAPI', 'Qdrant', 'Live tools'],
    detail:
      'You can ask it about my projects, code or coding profiles. It looks things up in my GitHub repos and lists the files it used. It can also book a call with me. The model calls go through my LLM Gateway.',
    stats: ['Ratings and GitHub data fetched live', 'Books calls through Cal.com'],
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
    line: 'A small service that sits between my projects and the AI models they call.',
    year: '2026',
    tags: ['Redis', 'PostgreSQL', 'Docker'],
    detail:
      'Two of my projects call AI models and share one small credit, so I wanted one place that counts what each of them uses. It checks the key, applies the limits and passes the request on. If one provider is down, it tries the next.',
    stats: ['Rate limits and a daily budget', 'Switches provider when one is down'],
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
      "I wanted to understand how tools like Ollama serve many people at once, so I wrote a small one on Apple's MLX. The model code comes from the mlx-lm library, and I wrote the part that runs several requests together. Long prompts are still slow.",
    stats: ['157 tokens a second with 8 users on an M2', 'New requests can join while others run'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/sasta-ollama' }],
    viz: 'tokens',
    repo: 'sasta-ollama',
  },
  {
    id: 'http-server',
    title: 'HTTP/1.1 server',
    line: 'A small web server written with plain Python sockets.',
    year: '2026',
    tags: ['Python', 'Sockets', 'Thread pool'],
    detail:
      'I wrote it to learn what a web framework does for me. Ten worker threads share the connections, and it handles keep-alive, sending big files in chunks, and rejecting unsafe paths like ../',
    stats: ['10 worker threads', '18 checks run by 3 clients at once'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/Multithreaded-Http-Server' }],
    viz: 'server',
    repo: 'Multithreaded-Http-Server',
  },
  {
    id: 'placetrack',
    title: 'PlaceTrack',
    line: 'A simple job tracker I used to learn Docker, Kubernetes and CI/CD.',
    year: '2026',
    tags: ['Docker', 'Kubernetes', 'GitHub Actions'],
    detail:
      'My DevOps course project. Every push runs the tests, builds the Docker images and scans them for known security problems. The first scan failed on both images, so I had to upgrade old packages until they passed.',
    stats: ['16 automated tests', '5 pipeline jobs'],
    links: [{ label: 'See the code', href: 'https://github.com/Raghavendra1729-cell/placetrack-devops-capstone' }],
    viz: 'pipeline',
    repo: 'placetrack-devops-capstone',
  },
  {
    id: 'browser-agent',
    title: 'Browser agent',
    line: 'A program that looks at a web page and clicks through it with a vision model.',
    year: '2026',
    tags: ['Python', 'Playwright', 'Vision model'],
    detail:
      'It takes a screenshot, a vision model picks one action like a click or typing, and Playwright does it. It used to get stuck in loops, so I added a 25-step limit and made it stop when it repeats itself.',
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
  'I mostly learn by building small versions of things I use, like a web server or a server for language models. They are not better than the real ones, but they help me understand how those work. I am still learning, and I like talking to people who know more than me.',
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
