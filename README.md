# Remote Code: Website

Remote Code is a developer tool for monitoring and interacting with explicitly shared workstation applications and terminal sessions from an Android phone.

## Planned scope

Registration and sign-in, workstation setup and pairing instructions, Android downloads, and device management. No site or download is available yet.

## Status

The React client supports registration, sign-in, workstation approval and revocation, live source selection, terminal output, application-window images, follow-ups, navigation keys, scaled clicks, and image zoom and pan. Layouts were checked in Chromium at desktop and phone widths.

## Run locally

Start the server repository first on port 3001. Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Create an account, build the agent using the instructions on the signed-in setup page, and approve its pairing code. Run `remote-code windows` on the workstation, then `remote-code share --window WINDOW_ID` using the exact listed ID. Select the source to view the application. Linux X11 can add `--interactive` to enable clicks, typing, and keys with xdotool and x11-utils installed. Zoom controls preserve the native tap position. Terminal sharing remains available through the tmux adapter.

```sh
npm run build
```

The development proxy forwards HTTP and WebSocket `/v1` requests to the backend. For production, serve `dist` behind HTTPS and proxy `/v1` to the server with WebSocket upgrades enabled. A separate API origin can be set with `VITE_API_URL` at build time and included in the server's `ALLOWED_ORIGINS`.

Account tokens stay in browser memory. Reloading requires signing in again. The Android setup link points to build instructions while a signed APK release is pending. Windows and macOS capture runtime validation, their native input adapters, Wayland integration, and rich assistant question cards remain pending. A real existing Linux application was viewed, answered, and sent a typed follow-up through the web interface. Stale-image taps and window closure were also checked.

## Related repositories

- [remote-code-android](https://github.com/Leanstix/remote-code-android)
- [remote-code-server](https://github.com/Leanstix/remote-code-server)
- [remote-code-agent](https://github.com/Leanstix/remote-code-agent)
- [remote-code-vscode](https://github.com/Leanstix/remote-code-vscode)

## License

License selection is pending. No open-source license has been granted yet.
