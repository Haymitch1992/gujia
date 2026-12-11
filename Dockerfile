# —— 构建前端 ——
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
COPY server ./server
COPY public ./public
RUN npm run build

# —— 运行 API + 静态资源 ——
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4173
ENV NODE_OPTIONS=--dns-result-order=ipv4first

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY server ./server
COPY src/companies.ts ./src/companies.ts
COPY tsconfig.json ./

RUN mkdir -p /app/data && chown -R node:node /app

EXPOSE 4173
VOLUME ["/app/data"]
USER node
CMD ["./node_modules/.bin/tsx", "server/index.ts"]
