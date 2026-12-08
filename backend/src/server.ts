import app, { initDatabase } from './app.js';

const PORT = Number(process.env.PORT) || 10000;

async function startServer() {
  try {
    // Validate JWT Secret configuration
    if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
      console.error('FATAL ERROR: JWT_SECRET environment variable is required in production.');
      process.exit(1);
    }

    await initDatabase();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(` Multi-Warehouse Node.js API Server (PostgreSQL) running on port ${PORT}`);
      console.log(` Health check: /actuator/health`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal error starting server:', err);
    process.exit(1);
  }
}

startServer();
