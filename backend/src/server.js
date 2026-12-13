import 'dotenv/config';
import { app } from './app.js';

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => {
  console.log(`[api] EcoStream REST API aktif di http://localhost:${port}/api`);
  console.log('[api] Dokumentasi: lihat README.md dan koleksi Postman di backend/postman/');
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
