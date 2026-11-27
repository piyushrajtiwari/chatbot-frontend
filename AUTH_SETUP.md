# MainChatbot authentication

## Local email links

Follow the [local setup](README.md#run-locally), then set `FRONTEND_URL=http://localhost:5173` in the backend environment and restart FastAPI. The setting directs verification and reset emails to the React routes. Older `/auth/reset-password` links redirect to the React page with their original token. Use the public frontend origin in a deployed environment.

## Account and recovery flows

| Action | Browser page | API request |
| --- | --- | --- |
| Register | `/register` | `POST /auth/user_registration` with JSON name, email, and password |
| Verify email | `/verify-email?token=…` | `GET /auth/verify-email` with the link token |
| Sign in | `/login` | `POST /auth/user_login` with form fields `username` and `password` |
| Request recovery | `/forgot-password` | `POST /auth/forgot-password` with a JSON email address |
| Reset password | `/reset-password?token=…` | `POST /auth/reset-password` with form fields `token` and `new_password` |

The recovery form shows the backend's account-neutral confirmation. Reset links expire after 15 minutes and can be used once. [ResetPasswordPage](src/pages/ResetPasswordPage.jsx) and [usePasswordReset](src/hooks/usePasswordReset.js) validate the new password and its confirmation. On success, the frontend clears local session state and replaces the token-bearing URL with `/login`, where it shows a password-updated message. The invalid-link view lets the user request a fresh email.

## Session cookies

The browser sends HTTP-only cookies for account and chat requests. The frontend keeps the account profile in memory. A `401` during session restoration triggers a refresh attempt and one retry. A valid session opens the protected chat workspace.

Vite forwards auth requests under `/auth` so the refresh cookie reaches its endpoint. Follow the [production routing guide](doc/PROJECT_GUIDE.md#build-and-deployment) for same-origin hosting and cookie configuration.

Run `node --test tests/api.test.mjs` from `frontend_chatbot/` to check auth request formats, validation, and refresh handling.
