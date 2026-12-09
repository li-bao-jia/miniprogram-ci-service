# 升级日志

记录 `miniprogram-ci-service` 各版本（tag）改动。

---

## 维护规则

- 每次发布新 tag 时，新增一个同名章节（建议统一使用 `vX.Y.Z`）。
- 变更按 `Added / Changed / Fixed / Docs` 分类记录。
- 每个版本至少包含：发布日期、核心改动、兼容性说明（如有）。


## [v1.0.2] - 2026-12-09

### Added
- 新增 `GET /health` 存活检查与 Docker 健康检查。
- 新增健康检查、预览未实现提示、上传缺参响应的 HTTP 回归检查，`npm test` 可直接运行。

### Changed
- Docker 使用 `npm ci --omit=dev` 安装锁定依赖，以非 root 用户运行，仅复制运行文件。
- 构建脚本从 `package.json` 读取版本，同时构建版本标签与 `latest`，不自动推送。

### Fixed
- 预览接口改为 `state: false`、`message: "功能完善中"`，保留 HTTP 200，不再误报预览成功。
- `package.json` 与锁文件版本统一为 `1.0.2`，与发布 Tag `v1.0.2` 及镜像标签 `1.0.2` 对应。

### Docs
- 统一 Node.js 24、镜像名称、接口说明、调用示例与版本发布步骤。
- 补充受控服务器 IP 白名单部署、只读密钥挂载及非 root 文件权限说明。

### Compatibility
- 调用预览接口需处理 `state: false`。
- 容器默认以 UID/GID `1000:1000` 运行，挂载目录需提供相应访问权限。
- 保留已有 `v1.0.1` Tag 和镜像，不覆盖历史版本。

## [v1.0.1] - 2026-03-09

### Added
- 上传接口错误归一化处理，返回结构更一致（`state/message/data`）。

### Changed
- Docker 基础镜像升级到 `node:24-slim`。
- 服务启动流程与端口监听日志优化。

### Docs
- README 中 Node 版本说明与启动命令更新。

## [v1.0.0] - 2024-09-09

### Added
- 基于 HTTP API 的小程序上传与预览服务基础能力。
- 引入 `miniprogram-ci` 相关依赖与调用流程。

### Changed
- 项目启动入口与包信息整理。
- Dockerfile / 部署脚本初始化与更新。

### Docs
- `1.0.0`版本重命名`v1.0.0`，规范 Tags 命名。

