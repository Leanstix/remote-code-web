# Remote Code: Website

Remote Code is a developer tool for monitoring and interacting with explicitly shared workstation applications and terminal sessions from an Android phone.

## Planned scope

Registration and sign-in, workstation setup and pairing instructions, Android downloads, and device management. No site or download is available yet.

## Status

The React client supports registration, sign-in, workstation approval and revocation, live source selection, terminal output, application-window images, follow-ups, navigation keys, scaled clicks, image zoom and preview panning, application scrolling and dragging, multiline text, and configurable keyboard shortcuts. Layouts were checked in Chromium at desktop and phone widths.

## Run locally

Start the server repository first on port 3001. Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Create an account, build the agent using the instructions on the signed-in setup page, and approve its pairing code. Run `remote-code windows` on the workstation, then `remote-code share --window WINDOW_ID` using the exact listed ID. Select the source to view the application. Add `--interactive` to allow input. Windows and macOS use native input adapters. Linux X11 requires xdotool, xclip, and x11-utils. Wayland uses `portal:window` with a local system picker, subject to portal backend compatibility. Zoom controls preserve the native tap position. Terminal sharing remains available through the tmux adapter.

```sh
npm run build
```

The development proxy forwards HTTP and WebSocket `/v1` requests to the backend. For production, serve `dist` behind HTTPS and proxy `/v1` to the server with WebSocket upgrades enabled. A separate API origin can be set with `VITE_API_URL` at build time and included in the server's `ALLOWED_ORIGINS`.

The client detects dead connections within 30 seconds (for example after a phone changes networks), reconnects, and reopens the selected session. A message that fails or whose delivery is unknown returns to the composer and is never resent automatically.

Account tokens stay in browser memory. Reloading requires signing in again. The Android setup link points to build instructions while a signed APK release is pending. Windows, macOS, and Linux X11 pass the agent native capture and input integration suite. Rich assistant question cards remain pending. A real existing Linux application was viewed, answered, and sent a typed follow-up through the web interface. Stale-image taps and window closure were also checked.

## Operational tests

Run `npm run build && npm run test:e2e`. Playwright runs desktop and phone viewport checks for accounts, pairing, input controls, source isolation, malformed messages, and reconnect behavior. Install Chromium using `npx playwright install --with-deps chromium`; failure traces are retained.

See the [shared test catalogue and pending device/desktop acceptance cases](https://github.com/Leanstix/remote-code-server/blob/main/docs/operational-integrity.md). CI runs on pull requests. Preserve individual micro commits.

## Related repositories

- [remote-code-android](https://github.com/Leanstix/remote-code-android)
- [remote-code-server](https://github.com/Leanstix/remote-code-server)
- [remote-code-agent](https://github.com/Leanstix/remote-code-agent)
- [remote-code-vscode](https://github.com/Leanstix/remote-code-vscode)

## License

License selection is pending. No open-source license has been granted yet.

## Application controls

Mouse wheel gestures scroll inside the application. Hold Alt or choose **Pan preview** to scroll around the local image. Drag across the image to send one bounded application drag. Gestures leaving the window are cancelled. The original displayed frame identifies the gesture so expired or resized views fail safely.

Plain Enter creates a new line in the composer. Use **Send** or Ctrl/Command+Enter to send. **Keyboard shortcuts** includes common actions and custom combinations with Control, Alt, Shift, Command/Windows, and a platform-aware primary modifier.

```sh
npx playwright install chromium
npm run test:e2e
```

The browser test checks relay payloads for clicks, scrolling, dragging, multiline text, and shortcuts. Set `CHROMIUM_PATH` to use an existing Chromium installation.
