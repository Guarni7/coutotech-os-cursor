FROM node:20-alpine

WORKDIR /app
COPY package.json ./
COPY index.js ./
COPY public-key.pem ./

RUN mkdir -p /data

EXPOSE 3099
CMD ["node", "index.js"]
