@'
# SalonBook Server

Express.js + MongoDB backend for **SalonBook**.

## Environment Variables (Names Only)
- `PORT`
- `MONGODB_URI`
- `CLIENT_URL`
- `BETTER_AUTH_SECRET`
- `JWT_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `IMGBB_API_KEY`

## Links
- Server Repo: `https://github.com/Moithree/salonbook-server`
- Client Repo: `https://github.com/Moithree/<your-client-repo>`
- Live Server URL: `https://<your-service>.onrender.com`
'@ | Set-Content -Path README.md -Encoding utf8

git add README.md
git commit -m "docs: clean README and add env names and repo links"
git push
<!-- Render live URL and repo links updated -->
