# === Build stage ===
FROM node:26-bookworm-slim AS build

# VITE_* vars are statically replaced by Vite at build time (import.meta.env.*)
# Defaults here are production values — CI can override via --build-arg if needed
ARG VITE_API_URL="api-ocf.labinux.net"
ARG VITE_PROTOCOL="https"
ARG VITE_FEATURE_COURSES_ENABLED="true"
ARG VITE_FEATURE_LABS_ENABLED="true"
ARG VITE_FEATURE_TERMINALS_ENABLED="true"
# Where the machines that run in learners' browsers get their disk image (an
# erofs file, served with Range support). Empty means
# /local-machine/debian.erofs on the front's own origin, which this image
# does not hold.
# Must match the image local-machine-image's CI publishes (runbook): its name carries its sha256.
ARG VITE_LOCAL_MACHINE_DISTRO_URL="https://ocf-local-machine-prod.s3.fr-par.scw.cloud/local-machine/debian-labs-07baddc36c82f6af.erofs"
# The layers a browser lab machine can stack over that image, by name, each
# with its size (fetched whole at boot), and the init that stacks them, built
# for this page's unkernel version (local-machine-image LAYERS.md). A layer
# fits one base only: its .json manifest names the base's sha256, which must
# be the one above.
ARG VITE_LABINUX_LAYERS='{"network":{"url":"https://ocf-local-machine-prod.s3.fr-par.scw.cloud/local-machine/debian-layer-network-8c7ddc76cd9bb21e.erofs","size":2105344},"k3s":{"url":"https://ocf-local-machine-prod.s3.fr-par.scw.cloud/local-machine/debian-layer-k3s-0e42d121565ea55c.erofs","size":138870784}}'
ARG VITE_LABINUX_LAYER_INIT_URL="https://ocf-local-machine-prod.s3.fr-par.scw.cloud/local-machine/kwlayer-init-0.3.0-261208-e33fa0c-e71d540d90f29020.cpio"
# Where the layers prepared from machine templates are (ocf-core gives each
# one's URL in the run; its build service writes there): the desktop page may
# ask that origin. Empty: a desktop boots without them, its setup script runs.
ARG LABINUX_TEMPLATE_LAYERS_URL=""
# The Debian mirror of those machines, on its own hostname (nginx/start.sh,
# LOCAL_MACHINE_MIRROR_HOST below): an origin, no path. Empty means the
# front's own origin.
ARG VITE_LOCAL_MACHINE_MIRROR_URL="https://apt.labinux.com"
# The marketing site (src/config/company.ts): links a visitor shares, such as
# a challenge's, point there, and it sends them on to the app.
ARG VITE_COMPANY_WEBSITE="https://labinux.com"

WORKDIR /app
COPY package.json package-lock.json ./
# Download cache mount: only speeds up installs, works when empty
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .

RUN npm run build
# nginx.conf's CSP for the desktop page: the hashes of its inline code, and
# the origins its machine's files come from.
RUN node scripts/desktop-csp.mjs > desktop-csp.conf

# === Runtime stage ===
FROM nginx:1.31-alpine

# Runtime configuration, rendered into nginx's config at container start
# (nginx/start.sh says what each variable does).
ENV INCUS_PROXY_TARGET="http://ocf:8080"
ENV LOCAL_MACHINE_MIRROR_HOST="apt.labinux.com"
ENV LOCAL_MACHINE_APP_ORIGINS="https://app.labinux.com https://ocf.labinux.com"

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf
COPY --from=build /app/desktop-csp.conf /etc/nginx/desktop-csp.conf
COPY nginx/local-machine-mirror.locations nginx/local-machine-mirror-host.conf /etc/nginx/templates/
COPY --chmod=755 nginx/start.sh /usr/local/bin/ocf-front-nginx

EXPOSE 80

CMD ["/usr/local/bin/ocf-front-nginx"]
