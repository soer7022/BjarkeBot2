FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production

# ffmpeg comes from the ffmpeg-static npm package, so no apt packages or build tools are needed.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

USER node
CMD ["node", "bot.js"]
