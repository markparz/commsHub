FROM docker.io/library/node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server.mjs ./
COPY dist ./dist

ENV NODE_ENV=production
ENV PORT=89
EXPOSE 89

CMD ["node", "server.mjs"]
