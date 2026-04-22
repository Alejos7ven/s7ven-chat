const typeDefs = `#graphql
  type User {
    id: ID!
    username: String!
    createdAt: String
    isOnline: Boolean
  }

  type Message {
    id: ID!
    content: String!
    sender: User!
    receiver: User!
    createdAt: String
  }

  type TypingPayload {
    userId: ID!
    isTyping: Boolean!
  }

  type UserStatusPayload {
    userId: ID!
    isOnline: Boolean!
  }

  type Query {
    getUsers: [User!]!
    getMessages(receiverId: ID!): [Message!]!
    me: User
  }

  type AuthResponse {
    token: String!
    user: User!
  }

  type Mutation {
    register(username: String!, password: String!): AuthResponse!
    login(username: String!, password: String!): AuthResponse!
    sendMessage(receiverId: ID!, content: String!): Message!
    setTyping(receiverId: ID!, isTyping: Boolean!): Boolean
  }

  type Subscription {
    messageAdded: Message!
    typingStatusChanged(receiverId: ID!): TypingPayload!
    userStatusChanged: UserStatusPayload!
  }
`;

module.exports = typeDefs;
