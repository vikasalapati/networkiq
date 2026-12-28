FROM node:20-alpine

WORKDIR /app

# Copy package configurations first
COPY package.json .

RUN npm install --legacy-peer-deps

# Copy source codes
COPY . .

EXPOSE 3000

ENV PORT=3000

CMD ["npm", "run", "dev"]
