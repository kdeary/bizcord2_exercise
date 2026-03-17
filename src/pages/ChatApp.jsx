import React, { useEffect, useState, useRef } from 'react';
import { useGlobal } from '../context/GlobalContext';
import { apiRequest } from '../api';
import { useWebSocket } from '../hooks/useWebSocket';
import { Hash, Plus, Trash2, Send, Users, LogOut, MessageSquare, Reply, Smile } from 'lucide-react';

export const ChatApp = () => {
  const context = useGlobal();
  const { user, logout, showError } = context;
  const { isConnected, onlineUsers, messages, sendMessage, reactToMessage } = useWebSocket();
  
  const [channels, setChannels] = useState([]);
  const [activeChannelId, setActiveChannelId] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [newChannelName, setNewChannelName] = useState('');
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchChannels();
  }, []);

  useEffect(() => {
    // Auto scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChannelId]);

  const fetchChannels = async () => {
    try {
      const data = await apiRequest('/api/channels', {}, context);
      setChannels(data);
      if (data.length > 0 && !activeChannelId) {
        setActiveChannelId(data[0].id);
      }
    } catch (err) {
      // handled
    }
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    try {
      const newChannel = await apiRequest('/api/channels', {
        method: 'POST',
        body: JSON.stringify({ name: newChannelName.trim() })
      }, context);
      setChannels([...channels, newChannel]);
      setActiveChannelId(newChannel.id);
      setIsCreatingChannel(false);
      setNewChannelName('');
    } catch (err) {
      // handled
    }
  };

  const handleDeleteChannel = async (id, e) => {
    e.stopPropagation();
    try {
      await apiRequest(`/api/channels/${id}`, { method: 'DELETE' }, context);
      setChannels(channels.filter(c => c.id !== id));
      if (activeChannelId === id) {
        setActiveChannelId(channels[0]?.id || null);
      }
    } catch (err) {
      // handled
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChannelId) return;
    
    if (replyingTo) {
        sendMessage(activeChannelId, messageInput, 'reply', { messageId: replyingTo.id });
        setReplyingTo(null);
    } else {
        sendMessage(activeChannelId, messageInput);
    }
    
    setMessageInput('');
  };

  const activeChannelMessages = messages.filter(m => m.channelId === activeChannelId);
  const activeChannelName = channels.find(c => c.id === activeChannelId)?.name || 'Select a channel';

  return (
    <div className="app-container">
      {/* Left Sidebar - Channels */}
      <div className="glass-panel" style={{ width: '280px', display: 'flex', flexDirection: 'column', borderRight: 'var(--border-glass)', borderRadius: 0, zIndex: 10 }}>
        <div style={{ padding: '20px', borderBottom: 'var(--border-glass)' }}>
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={20} color="var(--accent-primary)" /> Bizcord
          </h2>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '0 10px' }}>
             <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Channels</span>
             <button onClick={() => setIsCreatingChannel(!isCreatingChannel)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
               <Plus size={16} />
             </button>
          </div>

          {isCreatingChannel && (
            <form onSubmit={handleCreateChannel} style={{ padding: '0 10px', marginBottom: '16px' }}>
              <input 
                autoFocus
                type="text" 
                className="input" 
                placeholder="# new-channel" 
                value={newChannelName}
                onChange={e => setNewChannelName(e.target.value)}
                style={{ padding: '8px 12px', fontSize: '0.9rem' }}
              />
            </form>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {channels.map(channel => (
              <div 
                key={channel.id}
                onClick={() => setActiveChannelId(channel.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  background: activeChannelId === channel.id ? 'var(--bg-glass-hover)' : 'transparent',
                  color: activeChannelId === channel.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                  transition: 'background 0.2s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Hash size={16} /> {channel.name}
                </div>
                <button 
                  onClick={(e) => handleDeleteChannel(channel.id, e)}
                  style={{ background: 'none', border: 'none', color: 'var(--error)', cursor: 'pointer', opacity: activeChannelId === channel.id ? 1 : 0 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* User profile / Logout area at bottom */}
        <div style={{ padding: '20px', borderTop: 'var(--border-glass)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.2)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                 {user?.username?.[0]?.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user?.username}</div>
           </div>
           <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <LogOut size={18} />
           </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
         {/* Status Bar */}
         <div style={{ padding: '16px 24px', borderBottom: 'var(--border-glass)', display: 'flex', alignItems: 'center', background: 'var(--bg-glass)', backdropFilter: 'blur(12px)' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
               <Hash size={24} color="var(--text-secondary)" /> {activeChannelName}
            </h3>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: isConnected ? 'var(--success)' : 'var(--error)' }}>
               <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'currentColor' }}></div>
               {isConnected ? 'Connected' : 'Disconnected'}
            </div>
         </div>

         {/* Messages List */}
         <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {activeChannelMessages.length === 0 ? (
               <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
                 <MessageSquare size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
                 <p>No messages yet. Be the first to say hello!</p>
               </div>
            ) : (
               activeChannelMessages.map((msg, i) => (
                 <div key={msg.id || i} className="animate-fade-in" style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>
                       {msg.username?.[0]?.toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                       <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 600, color: msg.userId === user?.id ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                             {msg.username}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                             {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                          </span>
                       </div>
                       
                       {msg.replyTo && (
                           <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', display: 'flex', flexDirection: 'column', gap: '4px', background: 'rgba(255,255,255,0.05)', padding: '6px 10px', borderRadius: '4px', borderLeft: '2px solid var(--accent-primary)', width: 'fit-content' }}>
                               <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                    <Reply size={12} /> Replying to {msg.replyToMessage?.authorUsername || 'a message'}
                               </div>
                               {msg.replyToMessage?.contentBlurb && (
                                   <div style={{ fontStyle: 'italic', opacity: 0.8 }}>
                                        "{msg.replyToMessage.contentBlurb}"
                                   </div>
                               )}
                           </div>
                       )}

                       <div style={{ lineHeight: '1.5' }}>
                          {msg.content}
                       </div>

                       {/* Message Actions & Reactions */}
                       <div style={{ display: 'flex', gap: '12px', marginTop: '8px', alignItems: 'center' }}>
                          <button onClick={() => setReplyingTo(msg)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                             <Reply size={14} /> Reply
                          </button>
                          <button onClick={() => reactToMessage(activeChannelId, msg.id, '👍')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                             <Smile size={14} /> React
                          </button>
                          
                          {msg.reactions && Object.entries(msg.reactions).map(([emoji, usersArr]) => {
                              const count = Array.isArray(usersArr) ? usersArr.length : usersArr;
                              const isReacted = Array.isArray(usersArr) && usersArr.includes(user?.id);
                              return (
                                <span key={emoji} style={{ background: isReacted ? 'rgba(99, 102, 241, 0.4)' : 'var(--bg-secondary)', border: isReacted ? '1px solid var(--accent-primary)' : '1px solid transparent', padding: '2px 6px', borderRadius: '10px', fontSize: '0.8rem' }}>
                                    {emoji} {count}
                                </span>
                              );
                          })}
                       </div>
                    </div>
                 </div>
               ))
            )}
            <div ref={messagesEndRef} />
         </div>

         {/* Input Area */}
         <div style={{ padding: '24px', paddingTop: 0 }}>
            {replyingTo && (
                <div style={{ padding: '8px 16px', background: 'var(--bg-glass-hover)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                    <span>Replying to {replyingTo.username}</span>
                    <button onClick={() => setReplyingTo(null)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>✕</button>
                </div>
            )}
            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px' }}>
               <input 
                 type="text" 
                 className="input" 
                 placeholder={activeChannelId ? `Message #${activeChannelName}` : 'Select a channel first'}
                 value={messageInput}
                 onChange={e => setMessageInput(e.target.value)}
                 disabled={!activeChannelId || !isConnected}
                 style={{ borderRadius: replyingTo ? '0 0 var(--radius-md) var(--radius-md)' : 'var(--radius-md)' }}
               />
               <button 
                 type="submit" 
                 className="btn btn-primary" 
                 disabled={!activeChannelId || !messageInput.trim() || !isConnected}
                 style={{ borderRadius: 'var(--radius-md)' }}
               >
                 <Send size={18} />
               </button>
            </form>
         </div>
      </div>

      {/* Right Sidebar - Online Users */}
      <div className="glass-panel" style={{ width: '240px', display: 'flex', flexDirection: 'column', borderLeft: 'var(--border-glass)', borderRadius: 0, zIndex: 10 }}>
         <div style={{ padding: '20px', borderBottom: 'var(--border-glass)' }}>
            <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
               <Users size={18} /> Online — {onlineUsers.length}
            </h3>
         </div>
         <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
               {onlineUsers.map(u => (
                  <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                     <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', position: 'relative' }}>
                        {u.username?.[0]?.toUpperCase()}
                        <div style={{ position: 'absolute', bottom: -2, right: -2, width: '10px', height: '10px', borderRadius: '50%', background: 'var(--success)', border: '2px solid var(--bg-primary)' }}></div>
                     </div>
                     <span style={{ fontSize: '0.9rem', fontWeight: 500, color: u.id === user?.id ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                        {u.username} {u.id === user?.id && '(You)'}
                     </span>
                  </div>
               ))}
               {onlineUsers.length === 0 && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '20px' }}>
                     No one else is here yet.
                  </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};
