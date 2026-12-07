# Personal Website

A minimalist, single-page personal site: **Bar Abudi — AI Infrastructure, DevOps & Automation Consultant**.

## Overview

Plain static site — no build step, no external dependencies (system fonts, inline SVG icons, no CDN, no analytics).

- `index.html` — the entire site (hero, about, expertise, experience, skills, education, contact)
- `css/style.css` — dark theme, CSS-only mobile navigation
- `js/script.js` — optional progressive enhancements (footer year, close mobile menu, CV button visibility)
- `cv/` — public-facing CV (`Bar-Abudi-CV.pdf`). The "Download CV" buttons are hidden until the file exists, so the site never shows a broken link
- `img/` — favicon, headshot and portrait (metadata-stripped, web-optimized)
- `deploy/` — NGINX configuration used by the container

The site is fully functional without JavaScript and works over plain HTTP.

## Containerization

The `Dockerfile` is based on the pinned `nginx:1.28-alpine` image:

- Copies **only** the published files (see `.dockerignore`) — no Git metadata, no private documents, no development files
- Runs **fully as the unprivileged `nginx` user** (master and workers) on port **8080**
- Serves the site with security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy), directory listing disabled, gzip for text assets, and long-term caching for static files
- Includes a health check (`/` responds 200)
- No SSH keys or build secrets are needed — the build context is this repository

The image is multi-architecture capable (ARM64 and AMD64) because the base image is.

## Building the image

```bash
docker build -t personal-website .
```

## Running and testing locally

```bash
# Run (Apple Silicon and x86_64 Macs both build natively for their own architecture)
docker run --rm -p 8080:8080 personal-website

# In another terminal, verify:
curl -sI http://localhost:8080/                 # 200 + security headers
curl -sI http://localhost:8080/css/style.css    # 200 + long-term cache header
curl -sI http://localhost:8080/cv/Bar-Abudi-CV.pdf  # 200 + Content-Disposition: attachment
curl -s  http://localhost:8080/ | head -20      # page content
```

Also open http://localhost:8080 in a browser and check desktop + mobile widths (DevTools device toolbar).

## Building and publishing a multi-architecture image

Builds and pushes both `linux/arm64` (Apple Silicon) and `linux/amd64` (typical cloud VMs) in one command:

```bash
# One-time setup (if you haven't created a multi-platform builder yet):
docker buildx create --name multiarch --use

# Build + push. Replace <registry>/personal-website with your registry path,
# e.g. ghcr.io/barabudy/personal-website, docker.io/barabudy/personal-website,
# or a private registry. You must be logged in (docker login <registry>).
docker buildx build --platform linux/arm64,linux/amd64 \
    -t <registry>/personal-website:latest \
    -t <registry>/personal-website:$(git rev-parse --short HEAD) \
    --push .
```

Tagging with the git short hash gives you a versioned image you can pin and roll back to.

## Deploying on a remote server

On the VM (pulls the image matching its own architecture automatically):

```bash
docker pull <registry>/personal-website:latest
docker rm -f personal-website 2>/dev/null   # stop/remove any previous instance
docker run -d --name personal-website \
    --restart unless-stopped \
    -p 8080:8080 \
    <registry>/personal-website:latest

# Verify:
docker ps --filter name=personal-website    # STATUS should show (healthy)
curl -sI http://localhost:8080/
```

## HTTPS reverse proxy (public access)

Keep the container on a private port (no public 80/443 exposure) and terminate TLS in front of it.

**Caddy** (simplest — automatic Let's Encrypt certificates):

```
yourdomain.com {
    reverse_proxy 127.0.0.1:8080
}
```

**NGINX** (manual, with a certificate already in place):

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    # Redirect all HTTP to HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

The container's own security headers (including the CSP) are preserved on proxied responses; add `Strict-Transport-Security` at the proxy layer if you want HSTS.

## Local development (without Docker)

Any static file server works, for example:

```bash
python3 -m http.server 8080
```
