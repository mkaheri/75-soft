FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
COPY package.json server.mjs ./
COPY lib ./lib
COPY public ./public
EXPOSE 8080
CMD ["node", "server.mjs"]
