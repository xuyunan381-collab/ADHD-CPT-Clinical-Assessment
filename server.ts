/**
 * server.ts — 生产环境静态文件服务器（用于 Electron 打包）
 * 开发时请直接运行 `npm run dev`（使用 Vite 内置服务器）
 */
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json());

  // 生产环境：静态文件服务
  const distPath = path.join(__dirname, "dist");
  app.use(express.static(distPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IVA-2 Clinical System running on http://localhost:${PORT}`);
  });
}

startServer();
