---
slug: supabase-python-auth
title: Supabase + Python：别用 service role key 替用户操作数据库
excerpt: 从一把绕过 RLS 的 key，到每请求一个带用户 JWT 的客户端。一次 Django + Supabase 认证重构的完整过程，附代码、常见坑和官方文档链接。
updated: 2026-12-12
tags: [Supabase, Python, Auth, Django]
---

JobbAI 的第一版后端，所有数据库操作都用 `SERVICE_ROLE_KEY`。

理由很直接：它能绕过 RLS（Row Level Security，数据库按用户身份过滤行），什么都能读写，不会因为权限策略报错。项目在 MVP 阶段，能跑就行。

用了一阵，有一类操作开始变得别扭：用户保存自己的数据。请求里带着用户身份，后端却用一把无视 RLS 的钥匙去写库。代码能跑，但所有写入的 `auth.uid()` 都是 null，RLS 策略等于没开；审计日志里所有操作都记在同一个 service role 名下，出了问题分不清是谁写的。

> 最后更新：2026-12-12 · 作者：温嘉琪

## 问题

用户请求带着身份进来，后端却用 service role 操作数据库。结果是：

- RLS 策略不生效，`auth.uid()` 是 null；
- 审计日志里只有一个 service role，分不清是哪个用户写的；
- 想改成用户身份，又卡在 Django session 和 Supabase JWT 两套身份系统之间。

## 结论

如果你用 Django（或任何 Python 后端）接 Supabase，建议从第一天就这么分：

1. 用户请求用 `ANON_KEY` + 用户 JWT；`SERVICE_ROLE_KEY` 只留给系统任务（批量导入、后台任务、数据分析）。
2. 登录、OAuth、token 刷新交给 Supabase 前端 SDK；后端只验证 JWT，不签发、不刷新。
3. 后端每个请求创建一个 Supabase 客户端，用 anon key 初始化，把用户 JWT 塞进 session，RLS 才能看到用户身份。
4. 跨域部署时，cookie 要配 CORS credentials、SameSite 和 CSRF；JWT 放在 cookie 里，CSRF 仍在威胁模型内。

## 证据：两套身份系统对不上

### 两种 key 的边界

Supabase 给两种 key：

- `ANON_KEY`：普通访客，受 RLS 限制。
- `SERVICE_ROLE_KEY`：超级管理员，绕过 RLS。

`SERVICE_ROLE_KEY` 该用在系统级操作：批量导入、数据分析、后台任务。用户相关的读写不该用它，因为 RLS 的意义就是让数据库按用户身份过滤数据；用 service role，过滤条件就没了。

第一版的问题是把它用在了所有地方。

Supabase 现在把 anon key 叫 publishable key，把 service_role key 叫 secret key；旧项目里的 legacy key 仍然可用。本文沿用写代码时的叫法。

### Session 和 JWT 是两个身份系统

不用 service role，就得让数据库知道“现在是谁”。

Django 默认用 Session：用户登录，服务器存 session，请求带 cookie。Supabase 的 RLS 用 `auth.uid()` 判断身份，这个值来自 Supabase 签发的 JWT，不是 Django 的 session。

两个身份系统对不上。中间的桥接方案是：Django 用 session 验证用户，再为该用户动态生成一个 Supabase JWT，用这个 JWT 去操作数据库。方案可行，但代码里会出现一层额外的转换：session 换 JWT，JWT 再换数据库权限。每多一层，就多一个会过期的状态。

### OAuth 的三个错误

决定在 Django 里做标准 OAuth 2.0，和 Supabase 集成。然后遇到三个错误：

- `redirect_uri_mismatch`：Google 说回调地址不匹配。
- `invalid_client`：Google 不认识客户端 ID。
- 想要 PKCE 流程（返回 `?code=...`），Supabase 却总返回 Implicit Flow 的结果（`#access_token=...`）。

前两个是配置问题，前端发起也会遇到，和架构无关。第三个才是结构问题：流程由谁发起、client secret 放在哪，会改变 Supabase 返回的流程。后端全权负责时，这些选择都被塞进 Django 的视图里，每加一个登录方式就要重做一遍。

重定向、code 交换、token 存储，本来就是 Supabase 客户端最擅长的事。我在 Django 里重新实现了一遍，只为了让后端“全权负责”。

### Python 客户端仍然是匿名的

前端登录成功，请求带着 JWT 到 Django。Django 能验证 JWT，但用 Supabase Python 客户端查库时，它还是匿名的，RLS 不认这个请求。

`set_session()` 看起来是答案，但它通常需要 access token 和 refresh token；后端只有 access token。

## 步骤：把认证还给前端

### 1. 决定认证由谁发起

卡在 session 和 JWT 之间时，我认真考虑过换 FastAPI。它对 JWT 和依赖注入的支持更直接，装饰器几行就能做完 Django 里几十行的事。

最后没换。换框架不会改变认证模式：后端在替用户保管身份，又在替用户换 JWT。换一个框架，这套模式还在，只是代码短一点。

### 2. 前端登录，后端只验 JWT

最后改成纯前端认证：

- Supabase 负责登录、OAuth、签发 JWT。
- 前端用 `supabase-js` 发起并管理登录流程；access token 交给后端，由后端写 HttpOnly cookie。JS 自己写不了 HttpOnly cookie。
- Django 退化成 API 资源服务器：只验证请求里的 JWT，不签发、不刷新、不换 JWT。

这一步之后，OAuth 的配置问题没有消失，只是从 Django 的回调换成了 Supabase 的回调；少掉的是后端维护重定向、code 交换、token 刷新的代码。Django 里那些 `{% if user.is_authenticated %}` 也删了；页面骨架由服务端渲染，登录状态由前端填充。

### 3. Python 客户端带用户 JWT

实际能用的做法是：每个请求创建一个新的 Supabase 客户端，用 anon key 初始化，再把用户 JWT 塞进 session。代码的关键在三件事，不在类名：anon key 初始化、每请求一个客户端、用户 JWT 进 session：

```python
class SupabaseAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        self.anon_client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

    def __call__(self, request):
        token = request.COOKIES.get("supabase-auth-token")
        request.supabase = self.anon_client

        if token:
            try:
                user = self.anon_client.auth.get_user(token)
                request.user = auth.authenticate(request, supabase_user=user.user)
                request.supabase = self._authed_client(token)
            except Exception:
                request.user = AnonymousUser()

        return self.get_response(request)

    def _authed_client(self, token: str):
        client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
        client.auth.set_session(access_token=token, refresh_token="")
        return client
```

关键点：客户端仍然用 `ANON_KEY` 初始化，身份来自用户 JWT。`refresh_token` 传空，因为这个客户端只活一次请求，不需要刷新。这版代码用的是 `set_session`；换 SDK 版本时，先确认它对空 refresh token 的处理。

这段代码省略了 import，也省略了一个前提：Django 需要一个 custom auth backend，把 Supabase user 映射成 Django user。否则 `request.user.is_authenticated` 不成立，DRF 的 `IsAuthenticated` 和 admin 都会出问题。

### 4. 让 RLS 和 Cookie 的边界成立

这样 RLS 重新生效：数据库看到的身份是用户，不是 service role。每个请求调一次 `get_user` 是远程验证；如果接口对延迟敏感，可以在本地验签或缓存用户信息。跨域部署时，cookie 还要配 CORS credentials、SameSite 和 CSRF；JWT 放在 cookie 里，CSRF 仍在威胁模型内。

## 常见坑

- `redirect_uri_mismatch` 和 `invalid_client` 多半是 OAuth 客户端配置，不是代码问题。
- 想要 PKCE 却拿到 `#access_token=...`：流程由谁发起、client secret 放在哪，会改变 Supabase 返回的流程。
- `set_session()` 需要 access token 和 refresh token；只有 access token 时传空 refresh token，要确认 SDK 版本的行为。
- Django 没有 custom auth backend 时，`request.user.is_authenticated` 不成立，DRF 的 `IsAuthenticated` 和 admin 会出问题。
- 每个请求调 `get_user` 是远程验证；接口对延迟敏感时，改成本地验签或缓存用户信息。
- JWT 放 cookie 后，CSRF 仍在威胁模型内；跨域还要配 CORS credentials 和 SameSite。

## 这套架构的边界

这是一个职责清楚的方案，不追求最安全：

- Supabase 管身份和 RLS；
- 前端管登录流程和 token 存储；
- Django 管业务逻辑，验证 token，不碰签发；
- service role 只留给系统任务。

这套东西没有性能数字，也没有安全审计。能确认的是：用户数据的读写走用户身份，系统任务走 service role，两条路分开了。

如果重做一次，我会从第一天就这么分，而不是先拿 service role key 把功能跑通，再回头拆。

## 参考

- Supabase Docs, "Row Level Security"：https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Docs, "API keys"：https://supabase.com/docs/guides/api/api-keys
- Supabase Docs, "Python: get_user"：https://supabase.com/docs/reference/python/auth-getuser
- Supabase Docs, "Python: set_session"：https://supabase.com/docs/reference/python/auth-setsession
- Django Docs, "Customizing authentication"：https://docs.djangoproject.com/en/5.1/topics/auth/customizing/
- Django Docs, "Cross Site Request Forgery protection"：https://docs.djangoproject.com/en/5.1/ref/csrf/
- IETF RFC 7636, "Proof Key for Code Exchange by OAuth Public Clients"：https://datatracker.ietf.org/doc/html/rfc7636

以上链接访问于 2026-12-12。

## 关于作者

温嘉琪，做产品，也写代码。这个博客记录我验证过的技术判断和踩过的坑。