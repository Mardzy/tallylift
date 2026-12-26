# Content security policy

Where the policy lives and why each source is allowed. The shell it protects is described in [`src-tauri/README.md`](../../src-tauri/README.md).

`app.security.csp` in `tauri.conf.json` limits what a script injected into the webview could run or reach. The app holds
a GitHub token and an Anthropic API key, so this is defence in depth. `devCsp` is the same policy with what the Vite
dev server needs. `test/csp.test.ts` pins both.

| Directive | Value | Why |
|---|---|---|
| `default-src` | `'self'` | Anything not listed below is the app's own files only. |
| `script-src` | `'self'` | No inline script and no `eval`. The theme script that used to sit in `index.html` is `public/theme-init.js`, so no hash needs keeping in step. Dev adds `'unsafe-inline'` for the Vite React refresh preamble. |
| `style-src` | `'self' 'unsafe-inline'` | Fluent injects `<style>` elements at runtime (Griffel), and `index.html` has one small style block. A nonce or hash cannot cover runtime styles. Styles cannot run code or send data to a server, so this is the accepted gap. `dangerousDisableAssetCspModification: ["style-src"]` stops Tauri adding a nonce, because a nonce makes browsers ignore `'unsafe-inline'` and Fluent's styles would vanish. |
| `connect-src` | `'self' ipc: http://ipc.localhost https://api.github.com https://api.anthropic.com` | `ipc:` and `http://ipc.localhost` are Tauri's command channel (fs and dialog plugins, Android uses the http form). `api.github.com` is GitHub sync (`lib/store/github-api.ts`). `api.anthropic.com` is the AI coach (`@anthropic-ai/sdk`, called from the webview). A custom `baseURL` for the SDK is only used in tests. Dev adds `http://localhost:5173` and `ws://localhost:5173` for Vite and hot reload, plus `http://*:5173` and `ws://*:5174` because `pnpm android` serves from your computer's LAN address (`TAURI_DEV_HOST`, hot reload on port 5174), which changes between networks. |
| `img-src` | `'self' data:` | Bundled images and inline `data:` icons. |
| `font-src` | `'self'` | Barlow fonts are bundled by Vite. |
| `object-src`, `frame-src`, `base-uri`, `form-action` | `'none'` | The app uses none of them. |

The policy applies only inside the Tauri shell. The plain web build (`pnpm web`, the e2e demo, Storybook) is served by
Vite or a static host with no CSP, so a CSP violation shows up only in `pnpm desktop` or `pnpm android`, never in e2e.
Downloads that use a `blob:` URL on an `<a download>` link (such as the data export) need no change; `blob:` is only
needed in `connect-src` or `img-src` if the code fetches or displays a blob.

Adding a new service means adding its origin to `connect-src` here, in `devCsp`, and in `test/csp.test.ts`.

To check a change: run `pnpm desktop`, open the web inspector console, run one GitHub sync and send one AI coach
message, and look for "Refused to ..." messages. On Android, `chrome://inspect` shows the same console.
