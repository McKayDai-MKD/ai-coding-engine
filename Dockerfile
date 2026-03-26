# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# 使用阿里云镜像源
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories

# Install dependencies
COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com && npm ci

# Copy source code
COPY . .

# Clean previous build and rebuild
RUN rm -rf dist && npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# 使用阿里云镜像源
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories

# Install production dependencies only
COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com && npm ci --only=production

# Copy built files
COPY --from=builder /app/dist ./dist

# Copy database init scripts
COPY init-db ./init-db

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

USER nodejs

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:4000/api/health || exit 1

# Start the application
CMD ["node", "dist/index.js"]