const app = require('./src/app');
const connectDatabase = require('./src/config/database');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const server = app.listen(PORT, () => {
    console.log(`Event API listening on http://localhost:${PORT}`);
  });

  let retryTimer;
  let stopping = false;
  const connectWithRetry = async () => {
    try {
      await connectDatabase();
    } catch (error) {
      if (stopping) return;
      console.error(`MongoDB connection failed: ${error.message}`);
      console.log('The dashboard is available; retrying MongoDB connection in 5 seconds.');
      retryTimer = setTimeout(connectWithRetry, 5000);
      retryTimer.unref();
    }
  };
  connectWithRetry();

  const shutdown = (signal) => {
    stopping = true;
    clearTimeout(retryTimer);
    console.log(`${signal} received; closing server`);
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error('Unable to start the event API:', error.message);
  process.exit(1);
});
