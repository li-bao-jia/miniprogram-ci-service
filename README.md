# miniprogram-ci-service

通过 HTTP API 调用 `miniprogram-ci`，在授权服务器上完成微信小程序代上传。

[GitHub](https://github.com/li-bao-jia/miniprogram-ci-service) · [Docker Hub](https://hub.docker.com/r/libaojia/miniprogram-ci-service) · [更新日志](CHANGELOG.md)

![Node.js 24](https://img.shields.io/badge/node-24-blue)
![Docker pulls](https://img.shields.io/docker/pulls/libaojia/miniprogram-ci-service)
![License](https://img.shields.io/github/license/li-bao-jia/miniprogram-ci-service)

## 功能状态

| 接口 | 状态 | 说明 |
| --- | --- | --- |
| `POST /upload` | 已实现 | 上传小程序代码 |
| `POST /preview` | 功能完善中 | 返回 `state: false`，不生成预览二维码 |
| `GET /health` | 已实现 | HTTP 服务存活检查，不检查微信网络、密钥或上传能力 |

当前版本为 `1.0.2`，对应 Git Tag `v1.0.2` 和 Docker 镜像标签 `1.0.2`。历史 Docker 镜像使用 `v1.0.0`、`v1.0.1` 标签，新版本统一使用不带 `v` 的镜像标签。

## 部署前准备

- 源码运行、镜像构建脚本使用 Node.js 24；Docker 基础镜像为 `node:24-slim`。
- 在微信公众平台配置代码上传密钥和上传服务器出口 IP 白名单。
- 准备完整的小程序项目目录及其构建依赖，确认项目配置和 AppID 正确。
- 服务不提供应用层鉴权，部署在受控服务器，由防火墙、安全组或反向代理限制调用方 IP。这与微信侧的上传服务器 IP 白名单是两项独立配置。

## 源码运行

```sh
git clone https://github.com/li-bao-jia/miniprogram-ci-service.git
cd miniprogram-ci-service
npm ci
npm start
```

服务监听端口 `3000`。源码部署也需限制该端口的访问来源。

## Docker 部署

### 使用已发布镜像

```sh
docker pull libaojia/miniprogram-ci-service:1.0.2
```

以下命令默认只向本机开放端口，适用于同机调用或由本机反向代理转发：

```sh
docker run -d \
  --name miniprogram-ci-service \
  --restart unless-stopped \
  --init \
  -p 127.0.0.1:3000:3000 \
  -v /data/miniprogram/project:/workspace/project \
  -v /data/miniprogram/keys:/run/keys:ro \
  libaojia/miniprogram-ci-service:1.0.2
```

将宿主机目录替换为实际路径。源码目录默认可写，以兼容编译过程；密钥目录只读挂载。请求中的路径必须使用容器内的 `/workspace/project` 和 `/run/keys/...`，不能使用宿主机路径。

当前源码构建的容器以 `node` 用户（UID/GID `1000:1000`）运行。请按实际服务器用户与权限策略，确保该用户可以遍历目录、读取源码和密钥，并在编译所需目录写入；无需将密钥权限开放给所有用户。历史镜像的运行用户以对应版本为准。

如需跨服务器调用，可以在反向代理中设置来源 IP 白名单后转发到 `127.0.0.1:3000`。若直接绑定 `-p 3000:3000`，需确认防火墙或安全组对 Docker 发布端口的限制实际生效，只允许授权 IP 访问。

### 从当前源码构建

```sh
bash scripts/deploy.sh
```

脚本根据 `package.json` 同时构建 `libaojia/miniprogram-ci-service:1.0.2` 和本地 `latest`，不会推送。也可指定个人镜像仓库：

```sh
IMAGE_NAME=your-account/miniprogram-ci-service bash scripts/deploy.sh
```

脚本构建当前工作区，不自动推送。发布新改动时应先升级版本，不覆盖已有正式版本镜像。

### 检查运行状态

```sh
docker logs --tail 100 miniprogram-ci-service
curl --fail http://127.0.0.1:3000/health
docker inspect --format '{{json .State.Health}}' miniprogram-ci-service
```

`/health` 和镜像健康检查从 `1.0.2` 开始提供。健康检查失败只会将容器标记为 `unhealthy`，不会触发 Docker 的自动重启策略。

## API

请求使用 `Content-Type: application/json`。业务响应统一为 `state/message/data`；调用方需检查 `state`，当前上传接口的业务失败也可能返回 HTTP 200。

### 上传：`POST /upload`

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `type` | 是 | `miniProgram`、`miniProgramPlugin`、`miniGame` 或 `miniGamePlugin` |
| `appid` | 是 | 项目 AppID |
| `projectPath` | 是 | 服务运行环境中的项目路径 |
| `privateKeyPath` | 是 | 服务运行环境中的上传密钥文件路径 |
| `version` | 是 | 上传版本号，例如 `1.0.0` |
| `desc` | 是 | 版本描述 |
| `robot` | 否 | 上传机器人编号，默认 `1` |
| `threads` | 否 | 上传线程数，默认 `3`，使用数字 |

```sh
curl -X POST http://127.0.0.1:3000/upload \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "miniProgram",
    "appid": "wx替换为实际AppID",
    "projectPath": "/workspace/project",
    "privateKeyPath": "/run/keys/private.wx替换为实际AppID.key",
    "version": "1.0.0",
    "desc": "自动上传",
    "robot": 1,
    "threads": 3
  }'
```

路径、AppID 和密钥文件名均需替换。`data` 为 SDK 返回的数据，失败时根据 `message` 与 `data.errCode/errMsg` 排查。

### 预览：`POST /preview`

```sh
curl -X POST http://127.0.0.1:3000/preview \
  -H 'Content-Type: application/json' \
  -d '{}'
```

当前源码返回 HTTP 200：

```json
{"state": false, "message": "功能完善中", "data": {}}
```

### 存活检查：`GET /health`

正常返回 HTTP 200：

```json
{"state": true, "message": "服务正常", "data": {}}
```

## 调用示例

### JavaScript（Node.js 24，无需额外依赖）

```js
async function upload() {
  const response = await fetch('http://127.0.0.1:3000/upload', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      type: 'miniProgram',
      appid: 'wx替换为实际AppID',
      projectPath: '/workspace/project',
      privateKeyPath: '/run/keys/private.wx替换为实际AppID.key',
      version: '1.0.0',
      desc: '自动上传',
      robot: 1,
      threads: 3
    })
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  if (!result.state) throw new Error(result.message);
  console.log(result);
}

upload().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
```

### PHP

```php
<?php
$data = [
    'type' => 'miniProgram',
    'appid' => 'wx替换为实际AppID',
    'projectPath' => '/workspace/project',
    'privateKeyPath' => '/run/keys/private.wx替换为实际AppID.key',
    'version' => '1.0.0',
    'desc' => '自动上传',
    'robot' => 1,
    'threads' => 3,
];
$context = stream_context_create([
    'http' => [
        'header' => "Content-Type: application/json\r\n",
        'method' => 'POST',
        'content' => json_encode($data, JSON_THROW_ON_ERROR),
        'timeout' => 300,
        'ignore_errors' => true,
    ],
]);
$body = file_get_contents('http://127.0.0.1:3000/upload', false, $context);
if ($body === false) {
    throw new RuntimeException('请求上传服务失败');
}
$result = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
if (empty($result['state'])) {
    throw new RuntimeException($result['message'] ?? '上传失败');
}
var_dump($result);
```

## 版本与发布

包版本使用 `X.Y.Z`，Git Tag 使用 `vX.Y.Z`，Docker 镜像使用 `X.Y.Z`；三者必须对应。`latest` 指向最近验证通过的稳定版本，部署建议固定版本号。

已有正式版本不重打 Tag、不覆盖镜像。以下以发布下一个补丁版本 `1.0.3` 为例：

1. 在干净的发布分支同步包和锁文件版本，并将更新日志的 `Unreleased` 改为新版本与实际发布日期：

   ```sh
   npm version 1.0.3 --no-git-tag-version
   ```

2. 安装依赖、运行接口回归检查、构建并验证。自动检查不调用微信上传，真实上传需使用授权测试项目验证：

   ```sh
   npm ci
   npm test
   bash scripts/deploy.sh
   ```

   使用新版本镜像执行前面的 Docker 启动命令，验证健康检查、预览返回值，并在授权测试项目上验证上传成功与失败情况。不要用线上项目做发布验证。

3. 审查并提交版本、代码和文档改动，再创建与包版本一致的新 Tag；推送前确认分支名与发布内容：

   ```sh
   git tag -a v1.0.3 -m "Release v1.0.3"
   git push origin main
   git push origin v1.0.3
   ```

4. 登录 Docker Hub，推送已经验证的同一份镜像：

   ```sh
   docker login
   docker push libaojia/miniprogram-ci-service:1.0.3
   docker push libaojia/miniprogram-ci-service:latest
   ```

5. 在 GitHub 为该 Tag 创建 Release，附上更新日志、兼容性说明和镜像版本；同步 Docker Hub 概述，并在另一环境拉取版本镜像做启动验证。

本地脚本构建当前机器的默认架构，不承诺多架构支持。正式提供 `linux/amd64`、`linux/arm64` 前，应分别验证 SDK 编译和真实上传，再使用 Buildx 发布。

锁文件包含 npm 官方源与 npmmirror 的下载地址，构建环境需能访问这两个源；`npm ci` 不会因为切换 registry 就自动重写锁文件内的下载地址。

## 参考资料

- [微信开发者工具 · CI](https://developers.weixin.qq.com/miniprogram/dev/devtools/ci.html)

## ❤️ 支持与赞助

如果您觉得这个项目有帮助，请考虑赞助它的开发。非常感谢您的支持！

<table>
  <tr>
    <td><img src="/assets/wechat.jpg" width="200" alt="WeChat Pay" /></td>
    <td><img src="/assets/alipay.jpg" width="200" alt="Alipay" /></td>
  </tr>
</table>

### 我们的赞助商

非常感谢所有赞助商的慷慨支持！

-

### 联系方式

- DEVELOPER: BaoJia Li

- QQ: 751818588

- QQ群: 232185834

- EMAIL: livsyitian@163.com
