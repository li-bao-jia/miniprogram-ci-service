#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
version="$(node -p "require('./package.json').version")"
image="${IMAGE_NAME:-libaojia/miniprogram-ci-service}"

# 仅本地构建，不推送；版本标签与 package.json 保持一致。
docker build --build-arg "VERSION=${version}" \
  -t "${image}:${version}" \
  -t "${image}:latest" .
