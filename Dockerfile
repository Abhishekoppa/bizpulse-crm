# Stage 1: Build React + Vite frontend
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci --legacy-peer-deps

COPY index.html vite.config.ts tsconfig.json tsconfig.node.json postcss.config.cjs ./
COPY public ./public
COPY src ./src

RUN npx vite build

# Stage 2: Serve SPA & reverse-proxy /api and /socket.io via Nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
