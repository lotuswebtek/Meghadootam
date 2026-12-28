FROM node:22-alpine AS build
WORKDIR /app
COPY jobs/package.json jobs/package-lock.json* ./jobs/
COPY config ./config
WORKDIR /app/jobs
RUN npm install
COPY jobs ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/jobs/package.json ./jobs/package.json
COPY --from=build /app/jobs/node_modules ./jobs/node_modules
COPY --from=build /app/jobs/dist ./jobs/dist
COPY --from=build /app/config ./config
WORKDIR /app/jobs
CMD ["node", "dist/index.js"]
