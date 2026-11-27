# MainChatbot frontend

React web app for signing in, starting a conversation, and reopening saved chats. It uses React Router for account and chat routes, Tailwind CSS and shared tokens for styling, and streaming Markdown for assistant replies.

The browser tab reads **MainChatbot** across the app. In the chat workspace, the active conversation title appears in the header and sidebar.

## Run locally

Use Node.js 24 with npm. Start the FastAPI service at `http://127.0.0.1:8000` by following the README in the sibling `backend_chatbot/` directory.

From the workspace root, install both sets of dependencies. The root package provides Tailwind CSS and its Vite plugin. The frontend package provides the app and its development tools.

```sh
npm ci
cd frontend_chatbot
npm ci
npm run dev
```

Open [MainChatbot on localhost](http://localhost:5173). Set the backend's `FRONTEND_URL=http://localhost:5173` so verification and reset emails return to the same browser origin. For the local proxy, leave `VITE_API_URL` empty. Vite sends auth and chat API requests to FastAPI while serving the React pages itself.

## Try the chat flow

1. Register, verify your email, and sign in. `/chat` shows a blank transcript and the composer. Previously saved conversations appear in the sidebar.
2. Send a message. MainChatbot creates a `thread_id`, opens `/chat/<threadId>`, and streams the reply.
3. Select a saved conversation, including the active one, to fetch its latest saved messages. Reload its URL to reopen it, or select **New Chat** to start with a blank transcript again.

Try a current-weather or web-search question to exercise the backend's lookup tools through the same composer.

## Development checks

Run these commands inside `frontend_chatbot/`. The Node tests mock API calls and can run without FastAPI.

```sh
npm run lint
npm run build
node --test test/chat.test.js tests/api.test.mjs
```

The chat suite currently has one known failure involving streamed provider error text. The parser passes that text through while the test expects a generic message. See the [test and review guide](doc/PROJECT_GUIDE.md#testing-and-review) for coverage and a browser walkthrough.

## Documentation

| Document | Contents |
| --- | --- |
| [Project guide](doc/PROJECT_GUIDE.md) | Routes, session and chat flows, deployment, and verification |
| [Authentication setup](AUTH_SETUP.md) | Email links, cookie behavior, and password recovery |
| [Changelog](CHANGELOG.md) | Current unreleased changes |
