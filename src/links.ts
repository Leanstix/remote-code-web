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

// Placeholder details. Replace them before the site goes live.
export const developer = {
  name: 'Your Name',
  role: 'Software developer',
  place: 'Your City',
  about: [
    'I build tools that take small annoyances out of a working day. Most of them start as something I needed myself.',
    'Remote Code is the one I use most. I write the agent, the relay, the website and the apps, and I answer the issues on GitHub.',
  ],
  works: ['Developer tools', 'Web and mobile apps', 'Desktop integration'],
  links: [
    { name: 'GitHub', url: github },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle' },
    { name: 'Instagram', url: 'https://www.instagram.com/your-handle' },
    { name: 'Twitter', url: 'https://x.com/your-handle' },
  ],
};

export const install = `git clone ${github}/remote-code-agent.git
cd remote-code-agent
npm ci && npm run build && npm link`;
