# Builds the site, then runs the small Node server that serves it and the API.

# Stage 1: install the packages and build the site into dist/
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: the image that runs. It only has dist/ and server/. The server needs no packages.
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=7860 \
    HOST=0.0.0.0 \
    DATA_DIR=/app/data \
    TRUST_PROXY=1

# Hugging Face runs the container as user 1000. In this image that user is called "node".
# /app/data is where saved content and messages go by default. It is lost on a restart.
# /data is where a storage bucket gets mounted. Set DATA_DIR=/data to keep the files.
RUN mkdir -p /app/data /data && chown node:node /app /app/data /data
WORKDIR /app
COPY --chown=node:node --from=build /app/dist ./dist
# every server file. The tests and server/data are kept out by .dockerignore.
COPY --chown=node:node server/*.mjs ./server/
USER node

EXPOSE 7860
# alpine has no curl, so the check is done with node
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||7860)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.mjs"]
