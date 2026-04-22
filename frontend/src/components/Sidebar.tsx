import { useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';
import type { RootState } from '../store';
import { LogOut, User as UserIcon } from 'lucide-react';
import './Sidebar.css';

interface UserData {
  id: string;
  username: string;
  isOnline: boolean;
}

interface GetUsersData {
  getUsers: UserData[];
}

const GET_USERS = gql`
  query GetUsers {
    getUsers { id username isOnline }
  }
`;

const USER_STATUS_CHANGED = gql`
  subscription UserStatusChanged {
    userStatusChanged {
      userId
      isOnline
    }
  }
`;

interface SidebarProps {
  onSelectUser: (id: string, name: string) => void;
  selectedUserId: string | null;
}

export default function Sidebar({ onSelectUser, selectedUserId }: SidebarProps) {
  const { data, loading, error, subscribeToMore } = useQuery<GetUsersData>(GET_USERS);

  useEffect(() => {
    const unsubscribe = subscribeToMore({
      document: USER_STATUS_CHANGED,
      updateQuery: (prev: any, { subscriptionData }: any): GetUsersData => {
        const payload = subscriptionData.data as any;
        if (!payload || !payload.userStatusChanged || !prev.getUsers) return prev;
        const { userId, isOnline } = payload.userStatusChanged;
        
        return {
          ...prev,
          getUsers: prev.getUsers.map((user: any) => 
            String(user.id) === String(userId) 
              ? { ...user, isOnline } 
              : user
          )
        };
      }
    });
    return () => unsubscribe();
  }, [subscribeToMore]);

  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.user);

  return (
    <div className="sidebar glass">
      <div className="sidebar-header">
        <div className="user-profile">
          <div className="avatar" style={{ backgroundColor: 'var(--s7ven-blue)' }}>
            {currentUser?.username?.[0]?.toUpperCase()}
          </div>
          <span className="username">{currentUser?.username}</span>
        </div>
        <button className="logout-btn" onClick={() => dispatch(logout())}>
          <LogOut size={18} />
        </button>
      </div>
      
      <div className="user-list">
        <h3>Chats</h3>
        {loading && <p className="sidebar-status">Loading users...</p>}
        {error && <p className="sidebar-status">Error loading.</p>}
        {data?.getUsers.map((u: UserData) => (
          <div 
            key={u.id} 
            className={`user-item ${selectedUserId === u.id ? 'active' : ''}`}
            onClick={() => onSelectUser(u.id, u.username)}
          >
            <div className="user-avatar-small">
              <UserIcon size={16} />
              {u.isOnline && <div className="status-dot online"></div>}
            </div>
            <span className="user-name">{u.username}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
