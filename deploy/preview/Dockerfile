FROM nginx:1.29-alpine
COPY default.conf /etc/nginx/conf.d/default.conf
COPY index.html bear.png /srv/preview/
ARG RELEASE
RUN sed -i "s|/var/run/nginx.pid|/tmp/nginx.pid|;s|/run/nginx.pid|/tmp/nginx.pid|" /etc/nginx/nginx.conf
RUN test -n "$RELEASE" && sed -i "s/@release@/$RELEASE/" /srv/preview/index.html && nginx -t
