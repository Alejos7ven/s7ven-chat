import { ApolloClient, InMemoryCache, HttpLink, split } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';

// Use dynamic URLs to handle both dev and production environments
const isProd = import.meta.env.PROD;
const host = window.location.host;
const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

const httpLink = new HttpLink({ 
  uri: isProd ? `${window.location.origin}/graphql` : `http://${window.location.hostname}:4001/graphql` 
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    }
  }
});

const wsLink = new GraphQLWsLink(createClient({
  url: isProd ? `${protocol}//${host}/graphql` : `ws://${window.location.hostname}:4001/graphql`,
  connectionParams: () => {
    const token = localStorage.getItem('token');
    return {
      Authorization: token ? `Bearer ${token}` : '',
    };
  },
  on: {
    error: (error) => console.error('WebSocket Error:', error),
  }
}));

// Splits operations based on their type
// Queries and Mutations go over HTTP. Subscriptions go over WebSockets.
const splitLink = split(
  ({ query }) => {
    const definition = getMainDefinition(query);
    return (
      definition.kind === 'OperationDefinition' &&
      definition.operation === 'subscription'
    );
  },
  wsLink,
  authLink.concat(httpLink),
);

export const client = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          getMessages: {
            merge(_existing, incoming) {
              return incoming;
            }
          }
        }
      }
    }
  }),
});
