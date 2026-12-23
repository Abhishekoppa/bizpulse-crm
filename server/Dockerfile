FROM node:20-alpine

WORKDIR /app

# Install production deps only (Docker uses the real mongo:7 service, not mongodb-memory-server)
COPY package.json ./
RUN npm install --omit=dev

COPY . .

EXPOSE 5000

CMD ["sh", "-c", "node seed.js && node server.js"]
