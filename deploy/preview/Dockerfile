FROM nginx:1.29-alpine
COPY default.conf /etc/nginx/conf.d/default.conf
COPY index.html bear.png /srv/preview/
ARG RELEASE
RUN test -n "$RELEASE" && sed -i "s/@release@/$RELEASE/" /srv/preview/index.html && nginx -t
