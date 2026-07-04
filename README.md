# gjliving

苟姐茶坊 3D 官网首页。

技术栈：

- Vite
- TypeScript
- Three.js
- Cloudflare Workers Static Assets
- Cloudflare D1

## 本地开发

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
```

## Cloudflare

后台密码和 Session Secret 使用 Cloudflare Secrets 管理，不写入仓库。

需要配置：

- `ADMIN_PASSWORD`
- `SESSION_SECRET`
