// Tracks active Socket.IO connections per user so multi-tab sessions remain accurately online.
const userSockets = new Map();

export function addUserSocket(userId, socketId) {
  const key = String(userId);
  let set = userSockets.get(key);
  const wasOffline = !set || set.size === 0;
  if (!set) {
    set = new Set();
    userSockets.set(key, set);
  }
  set.add(socketId);
  return wasOffline;
}

export function removeUserSocket(userId, socketId) {
  const key = String(userId);
  const set = userSockets.get(key);
  if (!set) return false;
  set.delete(socketId);
  if (set.size === 0) {
    userSockets.delete(key);
    return true; // User just went offline
  }
  return false;
}

export function isUserOnline(userId) {
  const set = userSockets.get(String(userId));
  return Boolean(set && set.size > 0);
}

export function getOnlineUserIds() {
  return Array.from(userSockets.keys());
}
