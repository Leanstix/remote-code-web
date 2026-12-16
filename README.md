# Remote Code: Website

[Remote Code](https://remote-code-web.vercel.app/) is a free, open-source way to control Claude Code, Codex, terminals and shared app windows from your phone. Your computer runs the work. [Set up Remote Code](https://remote-code-web.vercel.app/#set-up) or [install the VS Code extension](https://marketplace.visualstudio.com/items?itemName=AleshinloyeOlamilekan.remote-code-vscode).

## What it does

- **Landing page** at `/`: what Remote Code is, how to set it up, downloads, and links to every repository. Its story, a day away from the desk, is a small 3D town drawn with three.js in `src/landing/day`. Words and phone screens are in `story.ts`, movement and camera in `film.ts`, buildings in `town.ts`. Visitors who prefer less motion or have no graphics chip get the pictures in `public/day` instead. Those pictures, the scenes in `public/scene` and the link picture `public/share.jpg` are drawn from the same town: after changing it, run `npm run pictures`, or name a few, such as `npm run pictures -- scene/evening`.
- **Home**: everything your assistants are waiting for, with buttons to answer, and everything that is shared now.
- **AI workspaces**: start or continue Claude Code and Codex conversations, approve or decline, answer questions, and stop a response. Buttons under the message box change what the assistant may do without asking, its model, and how deeply it thinks.
- **Dictation**: in an AI conversation, press the microphone and speak. Your own computer turns it into text, which waits in the message box until you send it. No speech service is used. The first time, the app offers the one-time download of about 160 MB that the computer needs for it.
- **Terminals and app windows**: watch them live, type, click, scroll, drag and zoom.
- **Computers**: connect one with a code, name it, and see whether it is online or when it last was.

It follows the light or dark theme of the device and adapts to its width: a full sidebar on computers, a narrow one on tablets, and a bar at the bottom on phones. A phone held sideways gives the height to the shared window.

## Run locally

Start the [server](https://github.com/Leanstix/remote-code-server) on port 3001 first. Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173` and create an account. The app then shows how to connect your computer.

## Change the links and the developer details

[src/links.ts](src/links.ts) holds everything that is likely to change: the repository links, the downloads, and the section about the developer with its social links. The VS Code extension download points to its published Marketplace listing. When an Android APK is released, set `published: true` there and change its URL. The developer profile is defined there, and its portfolio portrait is served locally from `public/developer/olamilekan.webp`.

The shared agent installation command in that file is `npm install -g @remote-code/agent`. The dashboard, landing page instructions and setup preview all use it. Users need Node.js 24 or newer with npm; the agent is already built in the published package. Pairing commands use the configured `API_URL`, or the website's origin when it is unset.

## Put it online

```sh
npm run build
```

Serve `dist` over HTTPS and proxy `/v1` to the server with WebSocket upgrades enabled. `/sign-in`, `/app` and the other pages exist only in the browser, so the web server must answer unknown paths with `index.html`. For nginx:

```nginx
location / { try_files $uri /index.html; }
location /v1/ {
  proxy_pass http://127.0.0.1:3001;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
}
```

To use a separate API address, set `API_URL=https://your-backend.onrender.com` when building and add the website to the server's `ALLOWED_ORIGINS`. Use the backend's public HTTPS origin without `/v1` or a trailing slash. You can set `API_URL` in your hosting environment or a local `.env` file; rebuild and redeploy after changing it. With `API_URL` unset, requests use the website's own origin and the `/v1` proxy described above.

Set `VITE_SITE_URL` to your public origin, such as `https://code.example.com`, before building. Vercel builds default to `VERCEL_PROJECT_PRODUCTION_URL`. The build uses this origin for the canonical URL, social image, structured data, `/robots.txt` and `/sitemap.xml`. Without either setting it omits these URLs and files. Only the homepage belongs in the sitemap. For non-Vercel hosts, send `X-Robots-Tag: noindex` on /app, its subpaths, /sign-in and /create-account.

## Good to know

- The account token stays in browser memory, so reloading asks you to sign in again.
- On a weak connection you see the newest part of a conversation first and the rest as it arrives, and after that only what is new is sent. When the connection drops, what you were reading and writing stays, and the app picks up where it left off.
- "Reconnecting" under a conversation's name means that your computer lost its own connection. It has a minute to come back before the conversation leaves the list. Nothing can be sent to it meanwhile, so nothing arrives late.
- A connection that stays silent is replaced within a minute.
- Pictures of app windows cannot be sent as changes, so on a weak connection they only follow more slowly.
- A message that fails, or may not have arrived, returns to the message box. It is never sent again by itself.
- Browsers only allow the microphone on HTTPS addresses and on `localhost`. If your web server sends a `Permissions-Policy` or `Content-Security-Policy` header, it must allow the microphone and `blob:` scripts. One recording can last five minutes. It goes on while the connection is gone, and what you said is sent once it is back.
- Input is delivered in order. If the app on the computer refuses a click, the typing meant for it is dropped and the reason is shown.

## Use a shared window

Click the window and type: keys go straight to the app, including shortcuts such as Ctrl+S. Press Shift+Escape or click outside the picture to stop. Browsers keep a few combinations such as Ctrl+W for themselves. Send those from **Keys**, which also builds custom combinations.

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Click, right-click | Click, right-click | Tap, hold |
| Scroll the app | Wheel | Swipe |
| Zoom | Ctrl+wheel or the zoom buttons | Pinch or the zoom buttons |
| Look around while zoomed | Choose **Look around** and drag, or drag with the middle button | Swipe |
| Drag inside the app | Drag | Choose **Drag** |

With a keyboard, Enter sends a message and Shift+Enter starts a new line. On a phone, Enter starts a new line and the button sends. Terminals accept direct typing too: click the output and type, or choose **Type live** on a phone.

The lock button keeps the computer from locking itself while the window is shared, which would otherwise end input. It is off until you press it, because anyone at the computer can use it in the meantime.

## Tests

```sh
npx playwright install --with-deps chromium
npm run build && npm run test:e2e
```

Playwright checks accounts, computers, sharing, input, reconnecting and the landing page at desktop and phone sizes. Set `CHROMIUM_PATH` to use an existing Chromium. See the [shared test catalogue and pending device and desktop checks](https://github.com/Leanstix/remote-code-server/blob/main/docs/operational-integrity.md). CI runs on pull requests. Preserve individual micro commits.

## Related repositories

- [remote-code-agent](https://github.com/Leanstix/remote-code-agent)
- [remote-code-android](https://github.com/Leanstix/remote-code-android)
- [remote-code-server](https://github.com/Leanstix/remote-code-server)
- [remote-code-vscode](https://github.com/Leanstix/remote-code-vscode)

## License

MIT. See [LICENSE](LICENSE).
