# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM deps AS build
WORKDIR /app
ARG VITE_API_BASE_URL=http://13.210.203.144:3000/api
ARG VITE_USE_MOCK_CATALOG=false
ARG VITE_EMAILJS_SERVICE_ID=
ARG VITE_EMAILJS_PUBLIC_KEY=
ARG VITE_EMAILJS_TEMPLATE_REGISTER_ID=
ARG VITE_EMAILJS_TEMPLATE_FORGOT_PASSWORD_ID=
ARG VITE_EMAILJS_TEMPLATE_ORDER_SUCCESS_ID=
ARG VITE_EMAILJS_TEMPLATE_CHATBOT_TICKET_ID=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_USE_MOCK_CATALOG=${VITE_USE_MOCK_CATALOG}
ENV VITE_EMAILJS_SERVICE_ID=${VITE_EMAILJS_SERVICE_ID}
ENV VITE_EMAILJS_PUBLIC_KEY=${VITE_EMAILJS_PUBLIC_KEY}
ENV VITE_EMAILJS_TEMPLATE_REGISTER_ID=${VITE_EMAILJS_TEMPLATE_REGISTER_ID}
ENV VITE_EMAILJS_TEMPLATE_FORGOT_PASSWORD_ID=${VITE_EMAILJS_TEMPLATE_FORGOT_PASSWORD_ID}
ENV VITE_EMAILJS_TEMPLATE_ORDER_SUCCESS_ID=${VITE_EMAILJS_TEMPLATE_ORDER_SUCCESS_ID}
ENV VITE_EMAILJS_TEMPLATE_CHATBOT_TICKET_ID=${VITE_EMAILJS_TEMPLATE_CHATBOT_TICKET_ID}
COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
RUN apk add --no-cache gettext
COPY --from=build /app/dist /usr/share/nginx/html
RUN printf 'server {\n  listen 80;\n  server_name _;\n  root /usr/share/nginx/html;\n  index index.html;\n\n  location / {\n    try_files $uri $uri/ /index.html;\n  }\n\n  location /healthz {\n    access_log off;\n    return 200 "ok";\n    add_header Content-Type text/plain;\n  }\n}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1/healthz || exit 1
CMD ["/bin/sh", "-c", "envsubst < /usr/share/nginx/html/env.js > /usr/share/nginx/html/env.js.runtime && mv /usr/share/nginx/html/env.js.runtime /usr/share/nginx/html/env.js && nginx -g 'daemon off;'"]
