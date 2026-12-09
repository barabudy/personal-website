# Personal Website

A minimalist, single-page personal site: **Bar Abudi — AI Infrastructure, DevOps & Automation Consultant**.

## Overview

Plain static site — no build step, no external dependencies (system fonts, inline SVG icons, no CDN, no analytics).

- `index.html` — the entire site (hero, about, expertise, experience, skills, education, contact)
- `404.html` — branded "page not found" page (served for unknown paths)
- `css/style.css` — dark theme, CSS-only mobile navigation
- `js/script.js` — optional progressive enhancements (footer year, close mobile menu, CV button visibility)
- `cv/` — public-facing CV (`Bar-Abudi-CV.pdf`). The "Download CV" buttons are hidden until the file exists, so the site never shows a broken link
- `img/` — favicon, headshot and portrait (metadata-stripped, web-optimized)
- `deploy/` — NGINX configuration used by the container

The site is fully functional without JavaScript and works over plain HTTP.

## Containerization

The `Dockerfile` is based on the pinned `nginx:1.30-alpine` image (the current stable branch; the tag receives 1.30.x security patches):

- Copies **only** the published files (see `.dockerignore`) — no Git metadata, no private documents, no development files
- Site files are root-owned and **readable but not writable** by the web process
- Runs **fully as the unprivileged `nginx` user** (master and workers) on port **8080**
- Serves the site with security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy), version hidden (`server_tokens off`), directory listing disabled, gzip for text assets, and a branded 404 page
- Only **GET and HEAD** are accepted (405 otherwise), with a small nonzero request-body cap
- Caching: HTML is never cached; assets, images and the CV are cached for one hour and then revalidated against the server, so updates propagate quickly
- Includes a health check (`/` responds 200)
- No SSH keys or build secrets are needed — the build context is this repository

The image is multi-architecture capable (ARM64 and AMD64) because the base image is.

## Building the image

```bash
docker build -t professional-website .
```

## Running and testing locally

```bash
# Run (Apple Silicon and x86_64 Macs both build natively for their own architecture)
docker run --rm -p 8080:8080 professional-website

# In another terminal, verify:
curl -sI http://localhost:8080/                 # 200 + security headers
curl -sI http://localhost:8080/css/style.css    # 200 + long-term cache header
curl -sI http://localhost:8080/cv/Bar-Abudi-CV.pdf  # 200 + Content-Disposition: attachment
curl -s  http://localhost:8080/ | head -20      # page content
```

Also open http://localhost:8080 in a browser and check desktop + mobile widths (DevTools device toolbar).

## Building and publishing a multi-architecture image (Docker Hub)

Publishes both `linux/arm64` (Apple Silicon) and `linux/amd64` (typical cloud VMs) as one multi-arch image:

```bash
# One-time setup (if you haven't created a multi-platform builder yet):
docker buildx create --name multiarch --use

# Log in to Docker Hub (the repository will be public):
docker login

# Build + push, with three tags:
#   1.0.0                   semantic release version (bump per release)
#   <git-short-sha>         traceability to the exact commit
#   latest                  convenience only
docker buildx build --platform linux/arm64,linux/amd64 \
    -t docker.io/barabudy/professional-website:1.0.0 \
    -t docker.io/barabudy/professional-website:$(git rev-parse --short HEAD) \
    -t docker.io/barabudy/professional-website:latest \
    --push .
```

**Tagging policy:** production deployments and rollbacks always use a specific version tag (or the image digest) — never `latest`.

## Deploying on a remote server (e.g. an OCI VM)

First, check the server's architecture so you know which manifest `docker pull` will select:

```bash
uname -m    # x86_64 -> amd64, aarch64 -> arm64
```

Then deploy a **pinned version** (not `latest`):

```bash
docker pull docker.io/barabudy/professional-website:1.0.0
docker rm -f professional-website 2>/dev/null   # stop/remove any previous instance

# Bind to localhost only: the container must not be reachable directly;
# the host's HTTPS reverse proxy (see below) is the only public entry point
docker run -d --name professional-website \
    --restart unless-stopped \
    -p 127.0.0.1:8080:8080 \
    docker.io/barabudy/professional-website:1.0.0

# Verify:
docker ps --filter name=professional-website    # STATUS should show (healthy)
curl -sI http://127.0.0.1:8080/
```

**Rollback:** pull the previous version tag (or the image digest, retrievable with
`docker buildx imagetools inspect <image:tag>`) and rerun the `docker run`
command with it.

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
