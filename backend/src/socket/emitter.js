let ioInstance = null;

export function setIo(io) {
  ioInstance = io;
}

export function emitToUser(userId, event, payload) {
  ioInstance?.to(`user:${userId}`).emit(event, payload);
}
