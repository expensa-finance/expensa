# Build do front (Vite) servido pelo Nginx, que também repassa /api para a API.
# Assim app e API ficam na mesma origem, como o cookie de sessão e o CSRF exigem.

FROM node:26-alpine AS build

WORKDIR /app

# Node 25+ não traz mais o corepack: instala a versão do pnpm do package.json.
RUN npm install -g pnpm@12.26.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .

# Vazio = /api na mesma origem (padrão e recomendado).
ARG VITE_BACKEND_BASE_URL=
ENV VITE_BACKEND_BASE_URL=${VITE_BACKEND_BASE_URL}

# O build de produção já deixa o MSW (mocks) de fora.
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-cabecalhos.conf /etc/nginx/snippets/cabecalhos.conf
COPY --from=build /app/dist /usr/share/nginx/html

# A imagem nginx-unprivileged já roda sem root (usuário nginx, uid 101); fica
# explícito aqui para o Trivy (DS-0002) e para quem ler o Dockerfile.
USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
