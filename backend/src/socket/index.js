import cookie from 'cookie';
import { verifyToken } from '../services/auth.service.js';
import { setUserOnline } from '../queries/user.queries.js';
import {
  sendMessage,
  markConversationRead,
} from '../services/message.service.js';

const onlineUsers = new Map();

export function setupSocket(io) {
  io.use((socket, next) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || '');
      const token = cookies.token || socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentification requise'));
      }
      const payload = verifyToken(token);
      socket.userId = payload.sub;
      next();
    } catch {
      next(new Error('Session invalide'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    const room = `user:${userId}`;

    socket.join(room);

    const count = (onlineUsers.get(userId) || 0) + 1;
    onlineUsers.set(userId, count);
    if (count === 1) {
      await setUserOnline(userId, true);
      socket.broadcast.emit('user:online', { userId });
    }

    socket.on('message:send', async ({ receiverId, content }, ack) => {
      try {
        const message = await sendMessage(userId, Number(receiverId), content);
        io.to(`user:${receiverId}`).emit('message:new', { message });
        socket.emit('message:new', { message });
        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message || 'Erreur envoi message' });
      }
    });

    socket.on('message:read', async ({ senderId }, ack) => {
      try {
        const result = await markConversationRead(userId, Number(senderId));
        io.to(`user:${senderId}`).emit('message:read', {
          readerId: userId,
          marked: result.marked,
        });
        ack?.({ ok: true, ...result });
      } catch (err) {
        ack?.({ ok: false, error: err.message || 'Erreur lecture' });
      }
    });

    socket.on('disconnect', async () => {
      const current = (onlineUsers.get(userId) || 1) - 1;
      if (current <= 0) {
        onlineUsers.delete(userId);
        await setUserOnline(userId, false);
        socket.broadcast.emit('user:offline', { userId });
      } else {
        onlineUsers.set(userId, current);
      }
    });
  });
}
