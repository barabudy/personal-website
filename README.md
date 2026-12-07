# Personal Website

A minimalist, single-page personal site: **Bar Abudi — DevOps & AI Infrastructure Engineer**.

## Overview

Plain static site — no build step, no external dependencies (system fonts, inline SVG icons, no CDN, no analytics).

- `index.html` — the entire site (hero, about, experience, skills, education, contact)
- `css/style.css` — dark theme, CSS-only mobile navigation
- `js/script.js` — optional progressive enhancements (footer year, close mobile menu on click)
- `cv/` — reserved for the public-facing CV (`Bar-Abudi-CV.pdf`). The "Download CV" buttons (nav and hero) are hidden until the file exists at that path, so the site never shows a broken link.
- `img/` — favicon and (future) headshot

The site is fully functional without JavaScript and works over plain HTTP. (Without JavaScript the CV buttons remain hidden — all other content and navigation work normally.)

## Deployment

Served by Apache from the official `httpd:latest` Docker image. The `Dockerfile` clones this repository into `/usr/local/apache2/htdocs` at image build time:

```bash
docker build -t personal-website \
  --build-arg ssh_prv_key="$(cat ~/.ssh/id_rsa)" \
  --build-arg ssh_pub_key="$(cat ~/.ssh/id_rsa.pub)" \
  --squash .

docker run -d --name personal-website -p 80:80 personal-website
```

To update the site: push to `main`, then rebuild and restart the container on the VM.

> Note: the container clones the repository including `.git` into the web root. Consider switching to `COPY . /usr/local/apache2/htdocs/` (the commented-out line in the Dockerfile) so the VCS metadata is not served.

## Local development

Any static file server works, for example:

```bash
python3 -m http.server 8080
```
