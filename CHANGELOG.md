# MainChatbot frontend changelog

## Unreleased

### Added

- Registration, email verification, sign-in, and password recovery screens with shared form styling.
- Protected chat workspace with a responsive conversation sidebar, Markdown replies, streaming output, and a stop control.
- Frontend setup and architecture documentation with an API map, deployment routing, and a browser review checklist.

### Changed

- The browser tab uses the title **MainChatbot** across account and chat pages. The chat header still shows the active conversation title.
- Opening `/chat` or choosing **New Chat** starts with a blank transcript. The first submitted message creates the thread ID and puts it in the conversation URL.
- Selecting or reopening a conversation loads `GET /chat/current-chat/{thread_id}`. The client renders `human` and `ai` records using the existing chat styles.
- The Vite proxy now forwards current-chat requests and keeps React conversation URLs available for direct navigation.
- Frontend Git ignore rules cover local environment files and generated output. Example settings and the lockfile can be committed.

### Fixed

- Chat stream failures display a generic message to keep upstream error details out of the browser UI.
- Markdown replies avoid extra blank lines between blocks and duplicate hard breaks while preserving line breaks in message text.
- Switching threads cancels the obsolete history request so a slower response cannot replace the selected conversation.
- Resetting a password clears the frontend session and returns the user to sign-in with confirmation.
