import { Server } from "socket.io";
import Conversation from "./models/Conversation.model.js";
import Message from "./models/message.model.js";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => callback(null, true),
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    // Join user-specific room
    socket.on("setup", (userId) => {
      if (userId) {
        socket.join(`user_${userId.toString()}`);
        socket.join(userId.toString());
      }
    });

    // Join story-specific room for real-time analytics updates
    socket.on("join-story", (storyId) => {
      if (storyId) socket.join(`story_${storyId}`);
    });

    socket.on("leave-story", (storyId) => {
      if (storyId) socket.leave(`story_${storyId}`);
    });

    socket.on("join-conversation", (conversationId) => {
      socket.join(conversationId);
    });

    socket.on("leave-conversation", (conversationId) => {
      socket.leave(conversationId);
    });

    // SEND MESSAGE
    socket.on("send-message", async (data) => {
      try {
        const { conversationId, senderId, text, media } = data;

        const message = await Message.create({
          conversation: conversationId,
          sender: senderId,
          text,
          media,
        });

        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
        });

        const populatedMessage = await Message.findById(message._id).populate(
          "sender",
          "username fullName profilePicture"
        );

        io.to(conversationId).emit("receive-message", populatedMessage);
      } catch (err) {
        console.log(err);
      }
    });

    socket.on("typing", ({ conversationId, userId }) => {
      socket.to(conversationId).emit("typing", userId);
    });

    socket.on("stop-typing", ({ conversationId, userId }) => {
      socket.to(conversationId).emit("stop-typing", userId);
    });

    socket.on("disconnect", () => {});
  });

  return io;
};

export const getIO = () => io;
export { io };
