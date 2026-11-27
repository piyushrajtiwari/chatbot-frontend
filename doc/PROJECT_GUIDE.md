# MainChatbot frontend project guide

[Local setup](../README.md) · [Authentication](../AUTH_SETUP.md) · [Changelog](../CHANGELOG.md)

## Source map

| Area | Source | Responsibility |
| --- | --- | --- |
| Routing and entry | [index.html](../index.html), [main.jsx](../src/main.jsx), [App.jsx](../src/App.jsx) | Defines the browser tab title, starts React Router, restores sessions, and restricts chat pages to signed-in users |
| Account screens | [AuthPage.jsx](../src/pages/AuthPage.jsx), [ResetPasswordPage.jsx](../src/pages/ResetPasswordPage.jsx) | Registration, verification, sign-in, and password recovery |
| Chat workspace | [ChatPage.jsx](../src/pages/ChatPage.jsx), [useChat.js](../src/hooks/useChat.js) | Sidebar, route-specific transcript, composer, stream state, and cancellation |
| Auth and API client | [useAuth.js](../src/hooks/useAuth.js), [api.js](../src/lib/api.js) | Cookie-authenticated requests, session loading, and a shared refresh request on expiry |
| Chat transport | [chatApi.js](../src/lib/chatApi.js), [ndjson.js](../src/lib/ndjson.js) | Lists threads, fetches history, and decodes incremental replies |
| Styling | [index.css](../src/index.css), [App.css](../src/App.css), [ChatPage.css](../src/pages/ChatPage.css) | Shared color tokens, account layouts, responsive sidebar, and chat typography |

## Browser routes

| Route | Behavior |
| --- | --- |
| `/` | Resolves to sign-in or the chat workspace once session loading finishes |
| `/login`, `/register` | Account access and creation |
| `/verify-email?token=…` | Confirms the email address when the user submits the verification form |
| `/forgot-password` | Requests a recovery email and displays an account-neutral confirmation |
| `/reset-password?token=…` | Submits a new password and returns to sign-in on success |
| `/chat` | Starts with a blank transcript and loads conversation summaries in the sidebar |
| `/chat/:threadId` | Opens the specified thread and loads its transcript |

All routes share the **MainChatbot** browser tab title from the HTML entry point. The chat header and active sidebar entry show the current conversation title.

Session restoration uses `GET /auth/me`. On a `401`, the client attempts `POST /auth/refresh` and retries the original request once. Concurrent calls share the same refresh request. The browser sends the backend-issued HTTP-only cookies. The frontend keeps the account profile in memory and identifies the open thread by its URL.

## Conversation lifecycle

| User action | Frontend behavior | Backend request |
| --- | --- | --- |
| Open the workspace | Shows the composer and loads the sidebar while leaving the conversation blank | `GET /chat/chats` |
| Submit the first message | Creates a UUID and a title from the first 60 characters, puts the UUID in the URL, and shows the outgoing message immediately | `POST /chat/chat-message` with `thread_id`, `messages`, and `title` |
| Send a follow-up | Adds the new turn and streams the reply on the current thread | `POST /chat/chat-message` with the same `thread_id` |
| Select, reselect, or directly open a thread | Loads the saved transcript and maps `human` to user messages and `ai` to assistant messages | `GET /chat/current-chat/{thread_id}` using the encoded ID |
| Select **New Chat** | Clears the active conversation and starts a fresh composer | No chat creation request until a message is submitted |

A first send keeps its live transcript visible during the transition to the new URL. On later visits, history comes from the server. Switching threads aborts an outstanding history read, and the app only displays the result for the current visit.

The API streams `application/x-ndjson`. The decoder handles JSON lines split across network chunks and reads `token`, `done`, and `error` events. Live output uses string token content. Saved history also supports arrays of text blocks. The chat page renders assistant text as Markdown and exposes **Stop response** while a reply is streaming. Stopping aborts the browser request. Reopening the chat shows the transcript recorded in the backend checkpoint.

The backend can call weather, web search, and flight-status tools during a chat turn. A live reply can include intermediate tool output in the text stream. Reopening the conversation loads the saved human and assistant messages.

The chat stylesheet preserves text line breaks in user messages and reply paragraphs. Markdown blocks use their normal spacing, and each Markdown hard break displays once.

## Build and deployment

`npm run build` produces `dist/`. The development proxy in [vite.config.js](../vite.config.js) applies to `npm run dev`. For a same-origin deployment, configure the production host with the following route priority.

| Request path | Destination |
| --- | --- |
| `/auth/*`, `/chat/chats`, `/chat/chat-message`, `/chat/current-chat/*` | FastAPI with the original request path |
| Built assets | Static files in `dist/` |
| `/chat`, `/chat/:threadId`, and the account pages | SPA fallback to `dist/index.html` |

Keep the API routes ahead of SPA fallback. Preserve the `/auth` prefix for the refresh cookie and forward chat stream chunks without buffering. Set the backend `FRONTEND_URL` to the public frontend origin and configure Secure cookies for HTTPS before public deployment.

`VITE_API_URL` is an optional build-time API origin. Leave it empty for same-origin requests. Setting a separate API origin requires credentialed CORS for the exact frontend origin and compatible browser cookie settings. The current API cookies use `SameSite=Lax`, so prefer same-origin deployment. Values embedded by Vite are public browser configuration.

## Testing and review

| Check | Coverage |
| --- | --- |
| `npm run lint` | ESLint rules and React hook usage |
| `npm run build` | Vite bundle and Tailwind stylesheet compilation |
| `node --test tests/api.test.mjs` | Auth request encodings, credentials, validation, and session refresh |
| `node --test test/chat.test.js` | Current-chat request, NDJSON decoding, streamed POST, refresh, and cancellation |
| [Mock chat preview](http://localhost:5173/test/preview.html) | Chat layout and streaming UI using fixture data while Vite is running |

For an end-to-end smoke test with the backend running, verify a new account, sign in, and start with an empty transcript. Send a message and check that the URL contains its thread ID. Select another saved chat and then return, checking each transcript against its active sidebar entry. Reload the saved chat URL and confirm it still opens. Finally, choose **New Chat** and check that the transcript is empty again. Use a narrow viewport to check sidebar navigation and the composer.

During the walkthrough, confirm the tab remains **MainChatbot** as you switch conversations and visit account pages. Check a reply with paragraphs and a Markdown list for extra blank lines, then send a multiline message with **Shift + Enter** to verify that the line breaks display.

The existing provider-error test expects a generic message. The parser currently emits a string supplied by the server in an `error` event, so that test fails until error handling is aligned.
