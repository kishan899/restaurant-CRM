import 'dotenv/config';
import { createServer } from 'node:http';
import app from './app.js';
import connectDB from './config/db.js';
import { initializeRealtime } from './realtime/socket.js';

const PORT = process.env.PORT || 5000;
const server = createServer(app);
initializeRealtime(server);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

const connectWithRetry = async () => {
  let retryDelay = 2000;
  while (true) {
    try {
      await connectDB();
      return;
    } catch {
      console.error(`MongoDB unavailable; retrying in ${retryDelay / 1000}s.`);
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
      retryDelay = Math.min(retryDelay * 2, 30000);
    }
  }
};

connectWithRetry();
