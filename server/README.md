# Piksel Studio mail OTP service

The Node service sends login codes through the Resend API. Keep `RESEND_API_KEY` only in `server/.env` on the server. Never place it in Vite variables, Android resources, or Git.

For local development, copy `.env.example` to `.env` and set a Resend sending key. Start the service with `npm --prefix server start`, then run Vite separately with `npm run dev`. Vite proxies `/api` to port 8787.

In production, put the service behind the same-origin HTTPS reverse proxy and set `RESEND_API_KEY` and `MAIL_FROM` in the server environment. The sender domain must be verified in Resend.

The current app still stores demo accounts and passwords in browser-local storage. Email OTP is a second step in this prototype, not production-grade account authentication. Before public release, move account/password verification and session issuance to a persistent server-side identity store. The in-memory OTP store also requires a shared persistent store such as Redis when running more than one server process.
