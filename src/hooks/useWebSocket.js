import { useState, useEffect, useRef, useCallback } from 'react';
import { useGlobal } from '../context/GlobalContext';

export const useWebSocket = () => {
  const { serverUrl, token, logout, showError } = useGlobal();
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  
  const ws = useRef(null);
  const reconnectTimeout = useRef(null);
  
  const connect = useCallback(() => {
    if (!serverUrl || !token) return;
    
    // Construct ws url from serverUrl (handle http vs https)
    const wsUrl = serverUrl.replace(/^http/, 'ws') + '/ws';
    
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
    }
    
    if (ws.current) {
      ws.current.onclose = null;
      ws.current.close();
    }
    
    try {
      const socket = new WebSocket(wsUrl);
      ws.current = socket;
      
      socket.onopen = () => {
        setIsConnected(true);
        // Authenticate immediately upon connection as per spec
        socket.send(JSON.stringify({ type: 'auth', token }));
      };
      
      socket.onmessage = (event) => {
        if (ws.current !== socket) return;
        try {
          const data = JSON.parse(event.data);
          
          switch(data.type) {
            case 'auth_success':
               // optionally do something on auth success
               break;
            case 'presence':
               setOnlineUsers(data.users || []);
               break;
            case 'message_history':
                setMessages(data.messages || []);
                break;
            case 'channel_message':
               setMessages(prev => [...prev, data]);
               break;
            case 'message_reaction':
               // Update a message with a reaction
               setMessages(prev => prev.map(msg => {
                 if (msg.id === data.messageId) {
                   const reactions = { ...(msg.reactions || {}) };
                   let userReacts = reactions[data.emoji] || [];
                   // Backward compat just in case old state format is in memory
                   if (typeof userReacts === 'number') userReacts = [];
                   
                   if (userReacts.includes(data.userId)) {
                      // Toggle off
                      reactions[data.emoji] = userReacts.filter(id => id !== data.userId);
                      if (reactions[data.emoji].length === 0) {
                          delete reactions[data.emoji];
                      }
                   } else {
                      // Toggle on
                      reactions[data.emoji] = [...userReacts, data.userId];
                   }
                   
                   return { ...msg, reactions };
                 }
                 return msg;
               }));
               break;
            case 'dm_message':
               // handle direct message (can be mixed or separate)
               setMessages(prev => [...prev, data]);
               break;
            case 'error':
               showError(`WebSocket Error: ${data.message}`);
               if (data.message.toLowerCase().includes('auth') || data.message.toLowerCase().includes('token')) {
                 logout(); // token might be invalid
               }
               break;
            default:
               console.warn("Unknown WS message type:", data.type);
          }
        } catch (e) {
          console.error("Failed to parse WS message", e);
        }
      };
      
      socket.onclose = () => {
        if (ws.current !== socket) return;
        setIsConnected(false);
        // Attempt to reconnect after a delay, standard practice but maybe too complex for exercise?
        // simple reconnect logic
        reconnectTimeout.current = setTimeout(() => {
           if (token) connect();
        }, 5000);
      };
      
      socket.onerror = (error) => {
        if (ws.current !== socket) return;
        console.error("WebSocket error", error);
        // Specific error details aren't usually available in the event, but we can notify it disconnected
        setIsConnected(false);
      };
      
    } catch (e) {
      showError("Failed to initialize WebSocket connection.");
    }
  }, [serverUrl, token, showError, logout]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.onclose = null;
        ws.current.close();
        ws.current = null;
      }
    };
  }, [connect]);

  const sendMessage = (channelId, content, type = 'message', additionalPayload = {}) => {
    if (ws.current && isConnected) {
      ws.current.send(JSON.stringify({
        type,
        channelId,
        content,
        ...additionalPayload
      }));
    } else {
      showError("Cannot send message, WebSocket is disconnected.");
    }
  };

  const sendDM = (toUserId, content) => {
    if (ws.current && isConnected) {
      ws.current.send(JSON.stringify({
        type: 'dm',
        toUserId,
        content
      }));
    }
  };
  
  const reactToMessage = (channelId, messageId, emoji) => {
      if (ws.current && isConnected) {
          ws.current.send(JSON.stringify({
              type: 'react',
              channelId,
              messageId,
              emoji
          }));
      }
  };

  return {
    isConnected,
    onlineUsers,
    messages,
    setMessages,
    sendMessage,
    sendDM,
    reactToMessage
  };
};
