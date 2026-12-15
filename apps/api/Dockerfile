FROM node:22-slim AS construcao
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/compartilhado/package.json packages/compartilhado/
RUN npm ci --omit=dev --workspace @rabisco/api --include-workspace-root=false --ignore-scripts --no-audit --no-fund
COPY packages/compartilhado/src packages/compartilhado/src
COPY apps/api/src apps/api/src

FROM node:22-slim
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORTA=3000 \
    CAMINHO_BANCO=/dados/rabisco.sqlite
WORKDIR /app
COPY --from=construcao /app ./
RUN mkdir -p /dados && chown node:node /dados
USER node
VOLUME ["/dados"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORTA || 3000) + '/api/v1/saude').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/api/src/servidor.js"]
