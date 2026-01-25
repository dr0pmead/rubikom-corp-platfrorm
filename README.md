This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### 1) Local HTTPS (required for Secure cookies)

Install `mkcert` and generate trusted certs:

```bash
mkcert -install
mkcert -key-file certs/localhost-key.pem -cert-file certs/localhost.pem localhost 127.0.0.1 ::1
```

Run the HTTPS dev server:

```bash
npm run dev:https
```

Open `https://localhost:3000`.

### 2) Backend API

The app proxies `/api/*` to the Gateway via `next.config.ts` rewrites.
No client-side JWT storage/decoding is used: tokens are stored only in HttpOnly cookies (`accessToken`, `refreshToken`).

For local backend, start:

```bash
docker compose -f docker-compose.yml -f docker-compose.frontend.yml up -d --build
```

## (Optional) HTTP dev server

If you are not using cookie auth (or are not setting `Secure`), you can still run:

```bash
npm run dev
```

## API + Realtime (local dev)

- Realtime WS: `ws://localhost/realtime` (override via `NEXT_PUBLIC_REALTIME_URL`).
- Auth is cookie-based: the client must use `credentials: 'include'` for cross-origin requests; with Next proxy (`/api/*`) cookies are same-origin.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
