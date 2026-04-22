import { useState, useEffect, useRef } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation, useSubscription } from '@apollo/client/react';
import { Send, ArrowLeft } from 'lucide-react';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import './ChatArea.css';

interface UserData {
  id: string;
  username: string;
}

interface MessageData {
  id: string;
  content: string;
  sender: UserData;
  receiver: UserData;
  createdAt: string;
}

interface GetMessagesData {
  getMessages: MessageData[];
}

const GET_MESSAGES = gql`
  query GetMessages($receiverId: ID!) {
    getMessages(receiverId: $receiverId) {
      id content sender { id username } receiver { id username } createdAt
    }
  }
`;

const SEND_MESSAGE = gql`
  mutation SendMessage($receiverId: ID!, $content: String!) {
    sendMessage(receiverId: $receiverId, content: $content) {
      id content sender { id username } receiver { id username } createdAt
    }
  }
`;

const MESSAGE_ADDED = gql`
  subscription MessageAdded {
    messageAdded {
      id content sender { id username } receiver { id username } createdAt
    }
  }
`;

const SET_TYPING = gql`
  mutation SetTyping($receiverId: ID!, $isTyping: Boolean!) {
    setTyping(receiverId: $receiverId, isTyping: $isTyping)
  }
`;

const TYPING_STATUS_CHANGED = gql`
  subscription TypingStatusChanged($receiverId: ID!) {
    typingStatusChanged(receiverId: $receiverId) {
      userId
      isTyping
    }
  }
`;

interface ChatAreaProps {
  receiverId: string;
  receiverName: string;
  onBack: () => void;
}

export default function ChatArea({ receiverId, receiverName, onBack }: ChatAreaProps) {
  const [content, setContent] = useState('');
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, loading, subscribeToMore } = useQuery<GetMessagesData>(GET_MESSAGES, {
    variables: { receiverId },
    fetchPolicy: 'network-only'
  });

  const [sendMessage] = useMutation<any>(SEND_MESSAGE);

  useEffect(() => {
    const unsubscribe = subscribeToMore({
      document: MESSAGE_ADDED,
      updateQuery: (prev: any, { subscriptionData }: any): GetMessagesData => {
        const payload = subscriptionData.data as any;
        if (!payload || !payload.messageAdded || !prev.getMessages) return prev;
        const newMsg = payload.messageAdded;
        
        const sid = String(newMsg.sender.id);
        const rid = String(newMsg.receiver.id);
        const currentId = String(currentUser?.id);
        const activeChatId = String(receiverId);

        const isRelated = 
          (sid === activeChatId && rid === currentId) ||
          (sid === currentId && rid === activeChatId);

        if (!isRelated) return prev;
        
        if (prev.getMessages.find((m: any) => m.id === newMsg.id)) {
          return prev;
        }

        return {
          ...prev,
          getMessages: [...prev.getMessages, newMsg]
        };
      }
    });
    return () => unsubscribe();
  }, [receiverId, subscribeToMore, currentUser]);

  const [setTypingMutation] = useMutation(SET_TYPING);
  const [isOtherTyping, setIsOtherTyping] = useState(false);

  useSubscription(TYPING_STATUS_CHANGED, {
    variables: { receiverId },
    onData: ({ data }) => {
      const payload = data.data as any;
      if (!payload || !payload.typingStatusChanged) return;
      
      const status = payload.typingStatusChanged;
      if (String(status.userId) === String(receiverId)) {
        setIsOtherTyping(status.isTyping);
      }
    }
  });

  // Typing timeout ref
  const typingTimeoutRef = useRef<any>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContent(e.target.value);

    // Trigger typing status
    setTypingMutation({ variables: { receiverId, isTyping: true } });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setTypingMutation({ variables: { receiverId, isTyping: false } });
    }, 3000);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    sendMessage({ variables: { receiverId, content } });
    setContent('');
    // Stop typing immediately on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setTypingMutation({ variables: { receiverId, isTyping: false } });
  };

  return (
    <div className="chat-area">
      <div className="chat-header glass">
        <button className="back-btn" onClick={onBack} aria-label="Go back">
          <ArrowLeft size={18} />
        </button>
        <div className="header-info">
          <h3>Chatting with <span className="highlight">{receiverName}</span></h3>
          {isOtherTyping && <span className="typing-indicator">{receiverName} is typing...</span>}
        </div>
      </div>
      
      <div className="messages-container">
        {loading && <p className="loading-msg">Loading history...</p>}
        {data?.getMessages.map((msg: MessageData) => {
          const isMine = msg.sender.id === currentUser?.id;
          return (
            <div key={msg.id} className={`message-wrapper ${isMine ? 'mine' : 'theirs'}`}>
              <div className={`message bubble ${isMine ? 'my-bubble' : 'their-bubble'}`}>
                <p>{msg.content}</p>
                <span className="time">
                  {new Date(parseInt(msg.createdAt)).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="message-form-container">
        <form className="message-form glass" onSubmit={handleSend}>
          <input 
            type="text" 
            value={content}
            onChange={handleInputChange}
            placeholder="Type your message..."
          />
          <button type="submit" className="btn-primary send-btn"><Send size={18} /></button>
        </form>
      </div>
    </div>
  );
}
