import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { addUserSocket, removeUserSocket } from "../services/presenceService.js";

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function emitEvent(event, payload) {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
}

export function emitToUser(userId, event, payload) {
  if (ioInstance && userId) {
    ioInstance.to(`user:${String(userId)}`).emit(event, payload);
  }
}

export function emitToRole(role, event, payload) {
  if (ioInstance && role) {
    ioInstance.to(`role:${role}`).emit(event, payload);
  }
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: env.clientUrls.length === 1 ? env.clientUrls[0] : env.clientUrls,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const bearerToken =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
          ? authHeader.slice(7).trim()
          : null;
      const token = socket.handshake.auth?.token || bearerToken;

      if (!token) {
        return next(new Error("Authentication required: missing token."));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.sub);
      if (!user) {
        return next(new Error("Authentication failed: user not found."));
      }

      socket.user = {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
      };
      return next();
    } catch (err) {
      return next(new Error("Authentication failed: invalid or expired token."));
    }
  });

  io.on("connection", async (socket) => {
    const { id: userId, role, name } = socket.user;
    socket.join(`user:${userId}`);
    socket.join(`role:${role}`);

    const wentOnline = addUserSocket(userId, socket.id);
    const now = new Date();
    if (wentOnline) {
      try {
        await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: now });
      } catch (err) {
        console.error("[Socket] Presence update error:", err.message);
      }
      io.emit("employee:presence", {
        userId,
        id: userId,
        name,
        isOnline: true,
        lastSeen: now.toISOString(),
      });
    }

    socket.on("disconnect", async () => {
      const wentOffline = removeUserSocket(userId, socket.id);
      if (wentOffline) {
        const lastSeen = new Date();
        try {
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        } catch (err) {
          console.error("[Socket] Presence disconnect update error:", err.message);
        }
        io.emit("employee:presence", {
          userId,
          id: userId,
          name,
          isOnline: false,
          lastSeen: lastSeen.toISOString(),
        });
      }
    });
  });

  ioInstance = io;
  return io;
}
