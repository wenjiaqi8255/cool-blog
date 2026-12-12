---
slug: docker-arm32-deployment
title: Docker 跨架构部署：从 x86 到 ARM32 的五个坑
excerpt: 在 x86 上构建的镜像，到 ARM32 设备上起不来。五个坑：exec format error、Compose 版本、armv6/v7、500MB 根分区，以及最后把构建放到 CI。附命令和检查清单。
updated: 2026-12-12
tags: [Docker, ARM, IoT, Deployment]
---

给一台 ARM32 工业设备部署 Web 应用，听起来是 Docker 最擅长的场景：打包一个镜像，推到设备上，`docker compose up`。实际做下来，我在五个地方卡住，最后一个让我放弃了本地构建。

设备是 ARM32v7 的工控机，Debian 9（Stretch），根分区只有 500MB；开发机是 x86_64 macOS。下面的命令和报错都来自这次部署。Debian 9 已经 EOL；这里记录的是当时的设备环境，新设备应使用受支持的版本。

> 最后更新：2026-12-12 · 作者：温嘉琪

## 问题

本地构建的镜像在设备上起不来。报错分散在构建、启动和运行三个阶段，看起来像五个独立的问题：

- 镜像启动时报 `exec format error`；
- `docker compose` 不认 compose 文件的版本；
- 拉错 ARM 架构的镜像；
- 构建到一半磁盘满；
- 本地用 QEMU 跨平台构建，编译卡住。

## 结论

如果你也在 x86 机器上给 ARM32 设备构建镜像，先做三件事，能少走大部分弯路：

1. 用 `uname -m` 确认设备架构。`armv7l` 对应 `linux/arm/v7`，`armv6l` 对应 `linux/arm/v6`；不要用 `arm64`。
2. 带 C 扩展的 Python 依赖不要在本地 QEMU 里编译。把构建放到 CI，设备只负责 pull。
3. 装镜像之前先改 Docker 的 `data-root`，不要等根分区满了再处理。

## 五个坑

### 坑 1：exec format error

第一个镜像推上去，容器起不来：

```bash
standard_init_linux.go:219: exec user process caused: exec format error
```

原因不复杂：在 x86_64 上构建的镜像里是 x86_64 的二进制，ARM 设备跑不了。Docker 解决了环境隔离，解决不了 CPU 架构差异。

真正隐蔽的是 Dockerfile 里的这一行：

```docker
RUN echo "deb [arch=$(dpkg --print-architecture)] https://download.docker.com/linux/debian ..."
```

在 x86_64 上构建时，`$(dpkg --print-architecture)` 展开成 `amd64`；设备需要的是 `armhf`。这一行不会报错，它只是把错误架构的软件源写进了镜像。

### 坑 2：Docker Compose 版本不支持

Debian Stretch 的软件源里只有 Docker Compose 1.8.0。它不认 `version: '3.x'`，也不支持 `--profile`。

```bash
ERROR: Version in "./docker-compose-simple.yml" is unsupported
```

两个选择：把 compose 文件降级到 version 2，或者单独装一个新版 compose 二进制。我先降级，把 `version: '3.x'` 改成 `version: '2'`，删掉 `--profile` 相关段落，把容器跑起来。最后没换二进制；降级版够用，换二进制留到下次。

### 坑 3：ARM32 和 ARM64 不是一回事

设备 `uname -m` 是 `armv7l`，32 位 ARM。我一开始拉了一个 `arm64` 的镜像，起不来。

ARM 下面至少有三个常见目标：`arm/v6`、`arm/v7`、`arm64/v8`。32 位系统跑不了 64 位镜像；`arm/v6` 镜像可以在 `arm/v7` 上跑，反过来不一定。

最后锁定 `linux/arm/v7`，和设备的 `armv7l` 对上。

如果现场还有 armv6l 的老设备，按最低的那台构建：`uname -m` 是 `armv6l` 就写 `linux/arm/v6`。`dpkg --print-architecture` 在 32 位 ARM 上通常都输出 `armhf`，分不出 v6 和 v7。

### 坑 4：500MB 根分区

镜像构建到一半：

```bash
write /app/venv/lib/python3.13/...: no space left on device
```

这是本地 venv 的路径，不是镜像里的 Python 版本；镜像最后锁在 3.9。

设备根分区只有 500MB，Docker 默认把镜像和数据放在 `/var/lib/docker`。空间不够，构建直接失败。

做法是把 Docker 的数据目录挪到有空间的分区。新建或修改 `/etc/docker/daemon.json`：

```json
{ "data-root": "/data/docker" }
```

如果 Docker Engine 是 1.13（Stretch 源里常见），这个键叫 `graph`；`data-root` 是 17.05 之后的名字。写完重启 Docker。这个操作要在装镜像之前做，不然还得先清理一遍。

### 坑 5：本地跨平台构建走不通

最后一个，也是我最后放弃本地构建的。用 `docker buildx` 在 macOS 上为 ARM 构建：

```bash
error: command 'gcc' failed: No such file or directory
```

Python 的一些依赖带 C 扩展（比如 cffi），buildx 跨平台构建时要在 QEMU 模拟的 ARM 环境里编译，工具链、编译时间、内存都成问题。本地试了两次：第一次卡在 gcc 缺失；补上工具链后，QEMU 里编译 cffi 还是很慢。没有继续。

## 步骤：把构建放到 CI

本地跨平台构建失败后，最后的做法是让 CI 构建，设备只做 pull。

### 1. 在 CI 里构建并推送 `linux/arm/v7` 镜像

```bash
# $IMAGE_REF 在 CI 的 before_script 里定义，这里只列构建命令
docker buildx build \
  --platform linux/arm/v7 \
  -f deployment/Dockerfile \
  -t "$IMAGE_REF" \
  --push \
  .
```

`--platform` 指定目标架构，`--push` 让 buildx 直接把镜像推到 registry，设备不需要登录构建机。

### 2. Dockerfile 用多阶段构建，前端不在 QEMU 里跑

```docker
# 前端在构建机架构上跑，不在 QEMU 里跑 npm build
FROM --platform=$BUILDPLATFORM node:18-alpine AS frontend-builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 运行时用 ARM 原生基础镜像
FROM python:3.9-slim-bullseye AS runtime
COPY --from=frontend-builder /app/build/ ./static/
```

`$BUILDPLATFORM` 是构建机的架构，`--platform` 是目标架构。前端构建不需要 ARM，放在构建机的原生架构上跑；只有运行时镜像需要 ARM。这样绕开了最慢的那一段模拟。

### 3. 设备上只 pull，不 build

设备上的 compose 文件只引用 registry 里的镜像，执行 `docker compose pull && docker compose up -d`。设备不装构建工具，也不在 500MB 的根分区上解压构建缓存。

## 检查清单

给同类设备做 Docker 部署，先确认五件事：

1. `uname -m` 和 `dpkg --print-architecture` 分别是什么；
2. 基础镜像的架构和 `--platform` 对不对；
3. 设备的 Docker Compose 版本支持哪个 compose 文件格式；
4. 根分区和 Docker 数据目录的剩余空间；
5. 本机跨平台构建是否真的可行，还是应该把构建放到 CI。

这五个坑里，前四个是配置问题，最后一个是要不要换构建位置的问题。本地构建试过，没成功；把构建放到 CI，设备只做 pull，是这次最省事的决定。

## 参考

- Docker Docs, "Building multi-platform images"：https://docs.docker.com/build/building/multi-platform/
- Docker Docs, "docker buildx build"：https://docs.docker.com/reference/cli/docker/buildx/build/
- Docker Docs, "dockerd"（`data-root` 配置）：https://docs.docker.com/reference/cli/dockerd/
- Docker Docs, "Compose file reference"：https://docs.docker.com/compose/compose-file/
- Debian, "Debian 9 (stretch)"：https://www.debian.org/releases/stretch/

以上链接访问于 2026-12-12。

## 关于作者

温嘉琪，做产品，也写代码。这个博客记录我验证过的技术判断和踩过的坑。