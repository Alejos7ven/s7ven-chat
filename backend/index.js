require('dotenv').config();
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const { ApolloServerPluginDrainHttpServer } = require('@apollo/server/plugin/drainHttpServer');
const express = require('express');
const { createServer } = require('http');
const { makeExecutableSchema } = require('@graphql-tools/schema');
const { WebSocketServer } = require('ws');
const { useServer } = require('graphql-ws/use/ws');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const typeDefs = require('./schema');
const { 
  resolvers, 
  pubsub, 
  USER_STATUS_CHANGED, 
  onlineUsers 
} = require('./resolvers');
const { sequelize } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_s7ven_key';

const getUser = (token) => {
  try {
    if (token) return jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    return null;
  } catch (err) {
    return null;
  }
};

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  const schema = makeExecutableSchema({ typeDefs, resolvers });

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql',
  });

  const serverCleanup = useServer({
    schema,
    context: async (ctx, msg, args) => {
      // WebSockets auth context
      // Some clients use lower case, others upper case. Let's be safe.
      const auth = ctx.connectionParams?.Authorization || ctx.connectionParams?.authorization;
      const user = getUser(auth);
      return { user };
    },
    onConnect: async (ctx) => {
      const auth = ctx.connectionParams?.Authorization || ctx.connectionParams?.authorization;
      const user = getUser(auth);
      if (user) {
        onlineUsers.add(String(user.id));
        pubsub.publish(USER_STATUS_CHANGED, {
          userStatusChanged: { userId: user.id, isOnline: true }
        });
      }
    },
    onDisconnect: async (ctx) => {
      const auth = ctx.connectionParams?.Authorization || ctx.connectionParams?.authorization;
      const user = getUser(auth);
      if (user) {
        onlineUsers.delete(String(user.id));
        pubsub.publish(USER_STATUS_CHANGED, {
          userStatusChanged: { userId: user.id, isOnline: false }
        });
      }
    }
  }, wsServer);

  const server = new ApolloServer({
    schema,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
  });

  await server.start();

  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => {
        const token = req.headers.authorization || '';
        const user = getUser(token);
        return { user };
      },
    })
  );

  // Use a simpler sync for SQLite to avoid Foreign Key locking issues during development
  await sequelize.sync(); 
  console.log('Database synced');

  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    console.log(`🚀 Subscriptions ready at ws://localhost:${PORT}/graphql`);
  });
}

startServer();
