import http from 'node:http';
import { Server as SocketServer } from 'socket.io';
import { createApp } from './app.js';
import { env, validateEnv } from './config/env.js';
import { setupSocket } from './socket/index.js';
import { setIo } from './socket/emitter.js';

validateEnv();

const app = createApp();
const server = http.createServer(app);

export const io = new SocketServer(server, {
  cors: {
    origin: env.clientUrls,
    credentials: true,
  },
});

setIo(io);
setupSocket(io);

server.listen(env.port, () => {
  console.log(`API Matcha demarree sur le port ${env.port}`);
});
