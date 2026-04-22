require('dotenv').config();
const { User, Message } = require('./db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PubSub, withFilter } = require('graphql-subscriptions');
const { Op } = require('sequelize');

const pubsub = new PubSub();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_s7ven_key';

const MESSAGE_ADDED = 'MESSAGE_ADDED';
const TYPING_STATUS_CHANGED = 'TYPING_STATUS_CHANGED';
const USER_STATUS_CHANGED = 'USER_STATUS_CHANGED';

// Track online users globally in this module
const onlineUsers = new Set();

const resolvers = {
  Query: {
    getUsers: async (_, __, context) => {
      if (!context.user) throw new Error('Not authenticated');
      // Return all users except the current one
      const users = await User.findAll({
        where: { id: { [Op.ne]: context.user.id } },
        attributes: ['id', 'username', 'createdAt']
      });
      return users.map(user => ({
        ...user.toJSON(),
        isOnline: onlineUsers.has(String(user.id))
      }));
    },
    getMessages: async (_, { receiverId }, context) => {
      if (!context.user) throw new Error('Not authenticated');
      const senderId = context.user.id;
      
      const messages = await Message.findAll({
        where: {
          [Op.or]: [
            { senderId, receiverId },
            { senderId: receiverId, receiverId: senderId }
          ]
        },
        include: [
          { model: User, as: 'sender', attributes: ['id', 'username'] },
          { model: User, as: 'receiver', attributes: ['id', 'username'] }
        ],
        order: [['createdAt', 'ASC']]
      });
      
      return messages;
    },
    me: async (_, __, context) => {
      if (!context.user) return null;
      return await User.findByPk(context.user.id);
    }
  },
  
  Mutation: {
    register: async (_, { username, password }) => {
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) throw new Error('User already exists');
      
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({ username, password: hashedPassword });
      
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
      return { 
        token, 
        user: {
          ...user.toJSON(),
          isOnline: true // Obviously online just after registering
        }
      };
    },
    login: async (_, { username, password }) => {
      const user = await User.findOne({ where: { username } });
      if (!user) throw new Error('Invalid credentials');
      
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) throw new Error('Invalid credentials');
      
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
      return { 
        token, 
        user: {
          ...user.toJSON(),
          isOnline: true
        }
      };
    },
      sendMessage: async (_, { receiverId, content }, context) => {
      if (!context.user) throw new Error('Not authenticated');
      
      const message = await Message.create({
        senderId: context.user.id,
        receiverId,
        content
      });

      // Reload to grab included user data for subscriptions
      const fullMessage = await Message.findByPk(message.id, {
        include: [
          { model: User, as: 'sender', attributes: ['id', 'username'] },
          { model: User, as: 'receiver', attributes: ['id', 'username'] }
        ]
      });

      pubsub.publish(MESSAGE_ADDED, { messageAdded: fullMessage.toJSON() });
      
      return fullMessage;
    },
    setTyping: async (_, { receiverId, isTyping }, context) => {
      if (!context.user) return false;
      pubsub.publish(TYPING_STATUS_CHANGED, {
        receiverId,
        typingStatusChanged: {
          userId: context.user.id,
          isTyping
        }
      });
      return true;
    }
  },

  Subscription: {
    messageAdded: {
      subscribe: withFilter(
        (_, __, context) => {
          if (!context.user) throw new Error('Not authenticated for subscriptions');
          // In graphql-subscriptions v3.0.0+, the method is asyncIterableIterator
          return pubsub.asyncIterableIterator([MESSAGE_ADDED]);
        },
        (payload, variables, context) => {
          const message = payload.messageAdded;
          if (!context.user) return false;
          const userId = String(context.user.id);
          const senderId = String(message.senderId || message.sender.id);
          const receiverId = String(message.receiverId || message.receiver.id);
          
          const isParticipant = senderId === userId || receiverId === userId;
          return isParticipant;
        }
      ),
      resolve: (payload) => {
        return payload.messageAdded;
      }
    },
    typingStatusChanged: {
      subscribe: withFilter(
        () => pubsub.asyncIterableIterator([TYPING_STATUS_CHANGED]),
        (payload, variables, context) => {
          // Only send if the recipient is the one expected
          const currentUserId = String(context.user?.id);
          const targetReceiverId = String(payload.receiverId);
          const typingUserId = String(payload.typingStatusChanged.userId);
          
          // User who should see the indicator is the one passed in receiverId mutation
          // OR it's the other way around? 
          // If User A types to User B, receiverId is B. 
          // So User B (the context user) should receive the event where payload.receiverId == B.
          return targetReceiverId === currentUserId && typingUserId === String(variables.receiverId);
        }
      ),
      resolve: (payload) => payload.typingStatusChanged
    },
    userStatusChanged: {
      subscribe: () => pubsub.asyncIterableIterator([USER_STATUS_CHANGED]),
      resolve: (payload) => payload.userStatusChanged
    }
  }
};

module.exports = {
  resolvers,
  pubsub,
  MESSAGE_ADDED,
  TYPING_STATUS_CHANGED,
  USER_STATUS_CHANGED,
  onlineUsers
};
