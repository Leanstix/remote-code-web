# Remote Code: Website

Remote Code is a developer tool for monitoring and interacting with explicitly shared workstation applications and terminal sessions from an Android phone.

## Planned scope

Registration and sign-in, workstation setup and pairing instructions, Android downloads, and device management. No site or download is available yet.

## Status

The React client supports registration, sign-in, workstation approval and revocation, live source selection, terminal output, follow-ups, and terminal navigation keys. Layouts were checked in Chromium at desktop and phone widths.

## Run locally

Start the server repository first on port 3001. Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Create an account, build the agent using the instructions on the signed-in setup page, and approve its pairing code. Share an existing tmux pane from the workstation. Select that source to see output. Add `--interactive` to the sharing command to enable phone or browser input.

```sh
npm run build
```

The development proxy forwards HTTP and WebSocket `/v1` requests to the backend. For production, serve `dist` behind HTTPS and proxy `/v1` to the server with WebSocket upgrades enabled. A separate API origin can be set with `VITE_API_URL` at build time and included in the server's `ALLOWED_ORIGINS`.

Account tokens stay in browser memory. Reloading requires signing in again. The Android setup link points to build instructions while a signed APK release is pending. General window streaming and rich assistant question cards remain planned.

## Related repositories

- [remote-code-android](https://github.com/Leanstix/remote-code-android)
- [remote-code-server](https://github.com/Leanstix/remote-code-server)
- [remote-code-agent](https://github.com/Leanstix/remote-code-agent)
- [remote-code-vscode](https://github.com/Leanstix/remote-code-vscode)

## License

License selection is pending. No open-source license has been granted yet.
