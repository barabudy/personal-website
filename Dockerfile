# Personal website — static site served by NGINX.
#
# - Pinned NGINX Alpine base for reproducible builds (multi-arch: arm64 + amd64)
# - Only the files needed to serve the site are copied (see .dockerignore)
# - Runs fully as the unprivileged "nginx" user on port 8080
# - No SSH keys or build secrets required: the context is this repository,
#   so build with:  docker build -t personal-website .

FROM nginx:1.28-alpine

# Replace the default site config with ours (port 8080, non-root, security headers)
RUN rm /etc/nginx/conf.d/default.conf
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY deploy/snippets/security-headers.conf /etc/nginx/snippets/security-headers.conf

# Copy only the published site content
COPY index.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY img/ /usr/share/nginx/html/img/
COPY cv/ /usr/share/nginx/html/cv/

# Normalize ownership so the unprivileged nginx user can read the site
# regardless of the permissions present in the build context
RUN chown -R nginx:nginx /usr/share/nginx/html

# Drop to the unprivileged nginx user (master and workers)
USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
