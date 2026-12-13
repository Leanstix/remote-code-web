// Every outside address the website uses. Change them here and the whole site follows.
const github = 'https://github.com/Leanstix';

export const repositories = [
  { name: 'remote-code-agent', url: `${github}/remote-code-agent`, about: 'The command that runs on your computer and shares what you choose.' },
  { name: 'remote-code-web', url: `${github}/remote-code-web`, about: 'This website and the app you use in a browser.' },
  { name: 'remote-code-android', url: `${github}/remote-code-android`, about: 'The Android app.' },
  { name: 'remote-code-vscode', url: `${github}/remote-code-vscode`, about: 'The VS Code extension, for sharing without the command line.' },
  { name: 'remote-code-server', url: `${github}/remote-code-server`, about: 'The relay that passes messages between your devices.' },
];

// Once published, put the store or release address in `url` and set `published` to true:
// the buttons then say "Install" or "Download" and the build-it-yourself steps move out of the way.
export const downloads = {
  vscode: { published: false, url: `${github}/remote-code-vscode` },
  android: { published: false, url: `${github}/remote-code-android` },
};

// Public professional profile and portrait used on the landing page.
export const developer = {
  name: 'Aleshinloye Olamilekan Oluwatosin',
  role: 'Full Stack Software Engineer · Creator of Remote Code',
  place: 'Ibadan, Nigeria',
  portrait: '/developer/olamilekan.webp',
  about: [
    'I am a full stack software engineer with 5+ years of experience building developer tools, production web and mobile applications, and reliable backend systems. My work spans Python, TypeScript, real-time communication, payment integrations, API security and cloud infrastructure.',
    'I work with Kenkeputa Ventures and Xeta Digital, and I am a technical co-founder of Zuimi, a digital film distribution platform for African cinema. I study Computer Science at the University of Ibadan and completed the ALX Software Engineering programme. I also won the 2026 HealthTrace Hackathon with Lafiya.',
    'I created Remote Code because I wanted to keep working with my coding assistants without being tied to my desk. I am building it in the open across the workstation agent, relay server, web application, Android app and VS Code extension.',
    'I also publish open-source developer tooling, including pytest-authz-matrix, which helps Python developers turn authorization policies into executable tests.',
  ],
  works: ['Python · Django · FastAPI', 'TypeScript · React · Next.js', 'React Native · Node.js', 'WebSockets · PostgreSQL · Redis', 'Docker · AWS · CI/CD', 'Open source · AI agent workflows'],
  links: [
    { name: 'GitHub', url: github },
    { name: 'Portfolio', url: 'https://leanstix.github.io/AleshinloyeOlamilekan.github.io/' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/aleshinloye-olamilekan-765855218' },
    { name: 'Instagram', url: 'https://www.instagram.com/leanstixx2024/' },
    { name: 'X', url: 'https://x.com/Aleshinloy7974' },
    { name: 'Email', url: 'mailto:leanstixx@gmail.com' },
  ],
};

export const install = `git clone ${github}/remote-code-agent.git
cd remote-code-agent
npm ci && npm run build && npm link`;
