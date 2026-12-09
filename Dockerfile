FROM node:24-slim

ARG VERSION=1.0.2
LABEL org.opencontainers.image.title="miniprogram-ci-service" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.source="https://github.com/li-bao-jia/miniprogram-ci-service" \
      org.opencontainers.image.licenses="MIT"

ENV NODE_ENV=production
WORKDIR /node/micro/miniprogram-ci-service

COPY package.json package-lock.json LICENSE ./
RUN npm ci --omit=dev && npm cache clean --force

# 仅复制运行所需文件，避免本地配置、源码仓库及密钥进入镜像。
COPY --chown=node:node bin ./bin
COPY --chown=node:node src ./src
RUN chown node:node /node/micro/miniprogram-ci-service

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "const http = require('node:http'); const req = http.get('http://127.0.0.1:3000/health', res => { res.resume(); process.exitCode = res.statusCode === 200 ? 0 : 1; }); req.setTimeout(3000, () => req.destroy(new Error('timeout'))); req.on('error', () => { process.exitCode = 1; });"]

CMD ["node", "./bin/start"]
