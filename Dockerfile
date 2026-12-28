FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json server.js ./
COPY lib ./lib
COPY public ./public
CMD ["node", "server.js"]
