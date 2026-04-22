import { useState } from 'react';
import Sidebar from './Sidebar';
import ChatArea from './ChatArea';
import './Layout.css';

export default function Layout() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserName, setSelectedUserName] = useState<string | null>(null);

  return (
    <div className="layout-container">
      <div className={`sidebar-wrapper ${selectedUserId ? 'mobile-hidden' : ''}`}>
        <Sidebar 
          onSelectUser={(id, name) => {
            setSelectedUserId(id);
            setSelectedUserName(name);
          }} 
          selectedUserId={selectedUserId} 
        />
      </div>
      <div className={`chat-wrapper ${!selectedUserId ? 'mobile-hidden' : ''}`}>
        {selectedUserId ? (
          <ChatArea 
            receiverId={selectedUserId} 
            receiverName={selectedUserName || ''} 
            onBack={() => setSelectedUserId(null)}
          />
        ) : (
          <div className="layout-empty">
            <div className="glass empty-message">
              <h2>Welcome to S7VEN Chat</h2>
              <p>Select a user to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
