# Step 1: Base image
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Step 2: Development (optional stage)
FROM base AS development
COPY . .
CMD ["npm", "run", "dev"]

# Step 3: Build
FROM base AS build
COPY . .
RUN npm run build

# Step 4: Production (serve)
FROM nginx:stable-alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
# COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
