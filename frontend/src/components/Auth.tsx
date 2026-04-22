import React, { useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { useDispatch } from 'react-redux';
import { setAuth } from '../store/authSlice';
import { MessageSquare, Code } from 'lucide-react';
import './Auth.css';

interface AuthData {
  login?: { token: string; user: { id: string; username: string } };
  register?: { token: string; user: { id: string; username: string } };
}

const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      user { id username }
    }
  }
`;

const REGISTER_MUTATION = gql`
  mutation Register($username: String!, $password: String!) {
    register(username: $username, password: $password) {
      token
      user { id username }
    }
  }
`;

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorObj, setErrorObj] = useState('');
  const dispatch = useDispatch();

  const [login, { loading: loginLoading }] = useMutation<AuthData>(LOGIN_MUTATION, {
    onCompleted: (data) => {
      if (data?.login) dispatch(setAuth(data.login));
    },
    onError: (err) => setErrorObj(err.message)
  });

  const [register, { loading: registerLoading }] = useMutation<AuthData>(REGISTER_MUTATION, {
    onCompleted: (data) => {
      if (data?.register) dispatch(setAuth(data.register));
    },
    onError: (err) => setErrorObj(err.message)
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorObj('');
    if (isLogin) {
      login({ variables: { username, password } });
    } else {
      register({ variables: { username, password } });
    }
  };

  const loading = loginLoading || registerLoading;

  return (
    <div className="auth-container">
      <div className="auth-card glass">
        <div className="auth-logo">
          <MessageSquare size={48} color="var(--s7ven-blue)" />
          <h2>S7VEN CHAT</h2>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
          {errorObj && <div className="auth-error">{errorObj}</div>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>
        <p className="auth-toggle">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span onClick={() => { setIsLogin(!isLogin); setErrorObj(''); }}>
            {isLogin ? 'Register now' : 'Sign in'}
          </span>
        </p>
        
        <div className="auth-footer">
          <a 
            href="https://github.com/Alejos7ven/s7ven-chat" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="github-link"
          >
            <Code size={16} />
            View on GitHub
          </a>
          <p className="credits">Built with ❤️ by Alejos7ven</p>
        </div>
      </div>
    </div>
  );
}
