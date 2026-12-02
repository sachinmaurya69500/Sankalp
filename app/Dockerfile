FROM node:20-alpine

# Set working directory
WORKDIR /usr/src/app

# Install dependencies first for better Docker layer caching
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

# Copy backend source code and static frontend files
COPY . .

# Set environment
ENV NODE_ENV=production
ENV PORT=8088

# Expose server port
EXPOSE 8088

# Start application
CMD ["node", "server.js"]
