#!/usr/bin/env sh
set -eu

EXISTING_VARS=$(printenv | awk -F= '{print $1}' | sed 's/^/\$/g' | paste -sd,);

# Only substitute in nginx config files
ENVSUBST_TARGETS=$(find /etc/nginx/conf.d -type f -name "*.conf")
ENVSUBST_TARGETS="$ENVSUBST_TARGETS /etc/nginx/nginx.conf"
ENVSUBST_TARGETS="$ENVSUBST_TARGETS /usr/share/nginx/html/config.json"

for file in $ENVSUBST_TARGETS
do
  cat $file | envsubst $EXISTING_VARS < $file | sponge $file
done

nginx -g "daemon off;"