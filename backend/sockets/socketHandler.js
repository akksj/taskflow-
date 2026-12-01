const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyBoardMembership } = require('../middleware/boardAccess');

// Store active users per board: { boardId: Map(socketId -> { userId, socketId, name, avatar }) }
const boardUsers = new Map();

const initSocket = (io) => {
  // JWT Authentication middleware for Socket.io
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers.cookie
          ?.split(';')
          .find((c) => c.trim().startsWith('token='))
          ?.split('=')[1];

      if (!token) return next(new Error('Authentication error: No token'));

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'fallback_test_secret_key_change_in_prod'
      );
      const user = await User.findById(decoded.id).select('name avatar email');
      if (!user) return next(new Error('Authentication error: User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} [User: ${socket.user?.name}]`);

    // Join a board room (with membership check)
    socket.on('board:join', async (boardId) => {
      try {
        if (!boardId) return;

        // Verify user is owner or member of the board
        const access = await verifyBoardMembership(boardId, socket.user._id);
        if (access.error) {
          socket.emit('board:error', { message: access.error });
          return;
        }

        // Leave previous board if switching
        if (socket.currentBoard && socket.currentBoard !== boardId) {
          socket.leave(socket.currentBoard);
          leaveBoard(socket, socket.currentBoard, io);
        }

        socket.join(boardId);
        socket.currentBoard = boardId;

        if (!boardUsers.has(boardId)) boardUsers.set(boardId, new Map());
        boardUsers.get(boardId).set(socket.id, {
          userId: socket.user._id.toString(),
          socketId: socket.id,
          name: socket.user.name,
          avatar: socket.user.avatar,
        });

        // Broadcast to others in room
        socket.to(boardId).emit('user:joined', {
          user: {
            userId: socket.user._id.toString(),
            socketId: socket.id,
            name: socket.user.name,
            avatar: socket.user.avatar,
          },
        });

        // Send current active users to the joining user
        const activeUsers = Array.from(boardUsers.get(boardId).values());
        socket.emit('board:users', { users: activeUsers });
      } catch (err) {
        socket.emit('board:error', { message: 'Failed to join board room' });
      }
    });

    // Leave a board room explicitly
    socket.on('board:leave', (boardId) => {
      if (!boardId) return;
      socket.leave(boardId);
      leaveBoard(socket, boardId, io);
      if (socket.currentBoard === boardId) {
        socket.currentBoard = null;
      }
    });

    // Cursor/typing indicator scoped to board room
    socket.on('user:typing', (data) => {
      if (socket.currentBoard) {
        socket.to(socket.currentBoard).emit('user:typing', {
          ...data,
          user: { name: socket.user.name, avatar: socket.user.avatar },
        });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
      if (socket.currentBoard) {
        leaveBoard(socket, socket.currentBoard, io);
      }
    });
  });
};

function leaveBoard(socket, boardId, io) {
  if (boardUsers.has(boardId)) {
    boardUsers.get(boardId).delete(socket.id);
    if (boardUsers.get(boardId).size === 0) boardUsers.delete(boardId);

    io.to(boardId).emit('user:left', {
      socketId: socket.id,
      userId: socket.user?._id?.toString(),
      name: socket.user?.name,
    });
  }
}

module.exports = { initSocket };
