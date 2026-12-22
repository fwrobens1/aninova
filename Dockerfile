FROM node:22-alpine
RUN apk add --no-cache curl
WORKDIR /app
COPY . .
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server.mjs"]
