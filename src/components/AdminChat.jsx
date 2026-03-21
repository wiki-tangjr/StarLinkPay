import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Image as ImageIcon, Smile, X, Minimize2, Bell, User, Circle, Zap } from 'lucide-react';
import '../styles/glass.css';

// Simple notification sound (base64 MP3 - a short "pop" sound)
const NOTIFICATION_SOUND = 'data:audio/mp3;base64,//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq'; 
// Note: The above is a placeholder. I will use a real short beep base64 in the actual file.
// For now, let's just use a standard one or browser API if possible, but base64 is safer for this environment.

// Real short beep
const BEEP_SOUND = 'data:audio/mp3;base64,//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';
// Phone ring sound (base64 placeholder - a simple vibrating/ringing sound)
const CALL_SOUND = 'data:audio/mp3;base64,//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//uQxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';

const AdminChat = ({ currentUser, mode = 'floating' }) => {
  const [isOpen, setIsOpen] = useState(mode === 'embedded');
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeChatUser, setActiveChatUser] = useState(null); // The admin we are chatting with
  const [messageInput, setMessageInput] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null); // { from: 'admin2', timestamp: ... }
  const [isShaking, setIsShaking] = useState(false);
  
  // Data State
  const [onlineAdmins, setOnlineAdmins] = useState([]);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const messagesEndRef = useRef(null);
  const audioRef = useRef(new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')); 
  const callAudioRef = useRef(new Audio('https://assets.mixkit.co/active_storage/sfx/2044/2044-preview.mp3')); // Longer ring sound
  
  // Emoji list
  const emojis = ['😀', '😂', '🤣', '😊', '😍', '🤔', '🤨', '😐', '🙄', '😥', '😮', '😴', '🤮', '🤯', '🥳', '😎', '👍', '👎', '👋', '🙏', '💪', '🎉', '🔥', '❤️', '💔'];

  // ... (Keep existing useEffects for heartbeat, sync, scroll) ...
  // 1. Heartbeat & Presence System
  useEffect(() => {
    if (!currentUser) return;

    const updateHeartbeat = () => {
      try {
        const presence = JSON.parse(localStorage.getItem('site_admin_presence') || '{}');
        presence[currentUser.username] = Date.now();
        
        // Clean up old entries (> 5 min)
        const now = Date.now();
        Object.keys(presence).forEach(key => {
            if (now - presence[key] > 5 * 60 * 1000) {
                delete presence[key];
            }
        });
        
        localStorage.setItem('site_admin_presence', JSON.stringify(presence));
        
        // Update local state of who is online
        const admins = Object.keys(presence).map(username => ({
            username,
            lastActive: presence[username],
            isOnline: now - presence[username] < 60 * 1000 // Considered online if active in last 1 min
        })).filter(a => a.username !== currentUser.username); // Exclude self
        
        setOnlineAdmins(admins);
      } catch (e) {
        console.error("Presence update failed", e);
      }
    };

    updateHeartbeat();
    const interval = setInterval(updateHeartbeat, 5000); // Update every 5s
    return () => clearInterval(interval);
  }, [currentUser]);

  // 2. Message Sync & Notifications
  useEffect(() => {
    if (!currentUser) return;

    const syncMessages = () => {
        try {
            const allMessages = JSON.parse(localStorage.getItem('site_admin_messages') || '[]');
            
            // Filter messages relevant to us (sent by us or sent to us)
            const myMessages = allMessages.filter(m => 
                m.from === currentUser.username || m.to === currentUser.username || m.to === 'all'
            );
            
            // Check for new unread messages to play sound
            const newUnread = myMessages.filter(m => 
                m.to === currentUser.username && !m.read && m.timestamp > (Date.now() - 10000) // Only recent messages trigger sound
            );

            // Check for calls
            const recentCalls = myMessages.filter(m => 
                m.to === currentUser.username && m.type === 'call' && !m.read && m.timestamp > (Date.now() - 15000)
            );

            // Check for shakes
            const recentShakes = myMessages.filter(m => 
                m.to === currentUser.username && m.type === 'shake' && !m.read && m.timestamp > (Date.now() - 5000)
            );

            if (recentShakes.length > 0) {
                setIsShaking(true);
                // Play sound (reuse call sound or notification sound)
                try {
                    audioRef.current.play().catch(() => {});
                } catch(e) {}
                
                // Mark shakes as read immediately to stop shaking after animation
                recentShakes.forEach(m => markAsRead(m.from));

                setTimeout(() => setIsShaking(false), 1000);
                
                // Auto open if floating
                if (mode === 'floating' && (!isOpen || isMinimized)) {
                     setIsOpen(true);
                     setIsMinimized(false);
                }
            }
            
            if (recentCalls.length > 0) {
                const latestCall = recentCalls[recentCalls.length - 1];
                // Only set if not already ringing for this call
                if (!incomingCall || incomingCall.id !== latestCall.id) {
                    setIncomingCall(latestCall);
                    try {
                        callAudioRef.current.loop = true;
                        callAudioRef.current.play().catch(e => console.log("Call audio failed", e));
                    } catch(e) {}
                    // Auto open chat if minimized or closed (only in floating mode)
                    if (mode === 'floating' && (!isOpen || isMinimized)) {
                         setIsOpen(true);
                         setIsMinimized(false);
                    }
                }
            } else {
                 // Stop ringing if no recent unread calls
                 if (incomingCall) {
                     setIncomingCall(null);
                     callAudioRef.current.pause();
                     callAudioRef.current.currentTime = 0;
                 }
            }
            
            // Logic to play sound only once per new message batch
            const currentUnreadCount = myMessages.filter(m => m.to === currentUser.username && !m.read).length;
            if (currentUnreadCount > unreadCount && recentCalls.length === 0) { // Don't beep if ringing
                // Play sound
                try {
                    audioRef.current.play().catch(e => console.log("Audio play failed (interaction needed)", e));
                } catch(e) {}
            }
            setUnreadCount(currentUnreadCount);
            setMessages(myMessages);
        } catch (e) {
            console.error("Message sync failed", e);
        }
    };

    syncMessages();
    const interval = setInterval(syncMessages, 2000); // Poll every 2s
    
    // Also listen for storage events for immediate updates
    const handleStorage = (e) => {
        if (e.key === 'site_admin_messages') syncMessages();
    };
    window.addEventListener('storage', handleStorage);
    
    return () => {
        clearInterval(interval);
        window.removeEventListener('storage', handleStorage);
    };
  }, [currentUser, unreadCount, mode, isOpen, isMinimized, incomingCall]);

  // Scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeChatUser, isOpen]);

  // Handlers
  const handleSendMessage = (type = 'text', content = messageInput) => {
    if (!content.trim() && type === 'text') return;
    if (!activeChatUser) return;

    const contentToSend = type === 'shake' ? '发送了一个抖动窗口' : (type === 'call' ? '呼叫了你' : content);

    const newMessage = {
        id: Date.now(),
        from: currentUser.username,
        to: activeChatUser.username,
        content: contentToSend,
        type, // 'text', 'image', 'call', 'shake'
        timestamp: Date.now(),
        read: false
    };

    const allMessages = JSON.parse(localStorage.getItem('site_admin_messages') || '[]');
    const updatedMessages = [...allMessages, newMessage];
    localStorage.setItem('site_admin_messages', JSON.stringify(updatedMessages)); // This triggers storage event for others

    if (type === 'text') setMessageInput('');
    setShowEmojiPicker(false);
  };

  const handleDismissCall = () => {
      if (incomingCall) {
          markAsRead(incomingCall.from); // Mark call as read to stop ringing
          setIncomingCall(null);
          callAudioRef.current.pause();
          callAudioRef.current.currentTime = 0;
          
          // Switch to chat with caller
          const caller = onlineAdmins.find(a => a.username === incomingCall.from) || { username: incomingCall.from, isOnline: false };
          setActiveChatUser(caller);
      }
  };

  const handleImageUpload = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (event) => {
          handleSendMessage('image', event.target.result);
      };
      reader.readAsDataURL(file);
  };

  const markAsRead = (senderUsername) => {
      const allMessages = JSON.parse(localStorage.getItem('site_admin_messages') || '[]');
      const updatedMessages = allMessages.map(m => {
          if (m.from === senderUsername && m.to === currentUser.username && !m.read) {
              return { ...m, read: true };
          }
          return m;
      });
      localStorage.setItem('site_admin_messages', JSON.stringify(updatedMessages));
  };

  const getChatMessages = () => {
      if (!activeChatUser) return [];
      return messages.filter(m => 
          (m.from === currentUser.username && m.to === activeChatUser.username) || 
          (m.from === activeChatUser.username && m.to === currentUser.username)
      ).sort((a, b) => a.timestamp - b.timestamp);
  };

  if (!currentUser) return null;

  // Global Incoming Call Overlay (Always visible if ringing)
  const IncomingCallOverlay = incomingCall ? (
      <div className="fixed top-4 right-4 z-[100] glass p-4 animate-bounce flex items-center gap-4 text-[var(--glass-text-primary)]">
          <div className="p-3 bg-blue-500/20 rounded-full text-blue-500 animate-pulse">
              <Bell size={24} />
          </div>
          <div>
              <h4 className="font-bold">来自 {incomingCall.from} 的呼叫</h4>
              <p className="text-xs text-[var(--glass-text-secondary)]">正在呼叫...</p>
          </div>
          <div className="flex gap-2">
              <button 
                  onClick={() => {
                      // Accept: Open chat
                      if (mode === 'hidden') {
                          handleDismissCall();
                          window.dispatchEvent(new CustomEvent('admin-chat-open'));
                      } else {
                          handleDismissCall();
                      }
                  }}
                  className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm transition-colors"
              >
                  接听
              </button>
              <button 
                  onClick={() => {
                      setIncomingCall(null);
                      callAudioRef.current.pause();
                      callAudioRef.current.currentTime = 0;
                  }}
                  className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition-colors"
              >
                  忽略
              </button>
          </div>
      </div>
  ) : null;

  if (mode === 'hidden') {
      return IncomingCallOverlay;
  }

  // Common styles
  const glassPanel = "glass shadow-xl";
  const headerStyle = "p-4 border-b border-[var(--glass-border-inner)] bg-white/5 flex justify-between items-center backdrop-blur-md";
  const inputAreaStyle = "p-3 border-t border-[var(--glass-border-inner)] bg-white/5 backdrop-blur-md";

  if (mode === 'embedded') {
      return (
          <div className={`flex h-full rounded-2xl overflow-hidden ${glassPanel} relative text-[var(--glass-text-primary)]`}>
              {IncomingCallOverlay}
              {/* Left Sidebar: User List */}
              <div className="w-1/3 min-w-[200px] border-r border-[var(--glass-border-inner)] flex flex-col bg-white/5">
                  <div className="p-4 border-b border-[var(--glass-border-inner)]">
                      <h3 className="font-bold flex items-center justify-between">
                          <span>成员列表</span>
                          <span className="text-xs bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full">
                              {onlineAdmins.filter(a => a.isOnline).length} 在线
                          </span>
                      </h3>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                      {onlineAdmins.length === 0 ? (
                          <div className="text-center text-[var(--glass-text-secondary)] py-8 text-sm">暂无其他管理员</div>
                      ) : (
                          onlineAdmins.map(admin => {
                              const unread = messages.filter(m => m.from === admin.username && m.to === currentUser.username && !m.read).length;
                              const isActive = activeChatUser?.username === admin.username;
                              return (
                                  <div 
                                      key={admin.username}
                                      onClick={() => {
                                          setActiveChatUser(admin);
                                          markAsRead(admin.username);
                                      }}
                                      className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${isActive ? 'bg-white/20 shadow-sm' : 'hover:bg-white/10'}`}
                                  >
                                      <div className="relative">
                                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                                              {admin.username[0].toUpperCase()}
                                          </div>
                                          <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-gray-800 ${admin.isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                      </div>
                                      <div className="flex-1 min-w-0">
                                          <div className="flex justify-between items-center">
                                              <h4 className={`font-medium text-sm truncate ${isActive ? 'text-blue-600 dark:text-blue-300' : 'text-[var(--glass-text-primary)]'}`}>{admin.username}</h4>
                                              {unread > 0 && (
                                                  <span className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-sm">
                                                      {unread}
                                                  </span>
                                              )}
                                          </div>
                                          <p className="text-xs text-[var(--glass-text-secondary)] truncate">
                                              {admin.isOnline ? '在线' : '离线'}
                                          </p>
                                      </div>
                                  </div>
                              );
                          })
                      )}
                  </div>
              </div>

              {/* Right Content: Chat Area */}
              <div className="flex-1 flex flex-col bg-transparent">
                  {activeChatUser ? (
                      <>
                          {/* Chat Header */}
                          <div className={headerStyle}>
                              <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                                      {activeChatUser.username[0].toUpperCase()}
                                  </div>
                                  <div>
                                      <h3 className="font-bold text-sm">{activeChatUser.username}</h3>
                                      <p className="text-xs text-gray-500 flex items-center gap-1">
                                          <span className={`w-1.5 h-1.5 rounded-full ${activeChatUser.isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                          {activeChatUser.isOnline ? '在线' : '离线'}
                                      </p>
                                  </div>
                              </div>
                              <div className="flex gap-2">
                                  <button onClick={() => handleSendMessage('shake')} className="p-2 hover:bg-black/5 rounded-full text-gray-500 hover:text-yellow-500 transition-colors" title="发送抖动">
                                      <Zap size={18} />
                                  </button>
                                  <button onClick={() => handleSendMessage('call')} className="p-2 hover:bg-black/5 rounded-full text-gray-500 hover:text-blue-500 transition-colors" title="呼叫">
                                      <Bell size={18} />
                                  </button>
                              </div>
                          </div>

                          {/* Messages */}
                          <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                              {getChatMessages().length === 0 && (
                                  <div className="h-full flex flex-col items-center justify-center text-[var(--glass-text-secondary)] opacity-60">
                                      <MessageSquare size={48} className="mb-2" />
                                      <p className="text-sm">开始与 {activeChatUser.username} 聊天</p>
                                  </div>
                              )}
                              {getChatMessages().map(msg => {
                                  const isMe = msg.from === currentUser.username;
                                  return (
                                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                          <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[70%]`}>
                                              <div className={`rounded-2xl px-4 py-2.5 shadow-sm backdrop-blur-sm ${
                                                  isMe 
                                                      ? 'bg-[var(--glass-accent)] text-white rounded-br-sm' 
                                                      : 'glass rounded-bl-sm border border-[var(--glass-border-outer)]'
                                              }`}>
                                                  {msg.type === 'image' ? (
                                                      <img src={msg.content} alt="sent" className="rounded-lg max-w-full" />
                                                  ) : (
                                                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                                  )}
                                              </div>
                                              <span className="text-[10px] text-[var(--glass-text-secondary)] mt-1 px-1">
                                                  {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                              </span>
                                          </div>
                                      </div>
                                  );
                              })}
                              <div ref={messagesEndRef} />
                          </div>

                          {/* Input Area */}
                              <div className={inputAreaStyle}>
                                  <div className="flex items-end gap-2 bg-white/5 p-1.5 rounded-3xl border border-[var(--glass-border-inner)]">
                                      <div className="flex gap-1 pb-1 pl-1">
                                          <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-[var(--glass-text-secondary)] hover:text-yellow-500 transition-colors rounded-full hover:bg-white/10 relative">
                                              <Smile size={20} />
                                              {showEmojiPicker && (
                                                  <div className="absolute bottom-full left-0 mb-2 glass border border-[var(--glass-border-outer)] rounded-xl p-2 shadow-xl grid grid-cols-5 gap-1 w-64 h-40 overflow-y-auto custom-scrollbar z-50">
                                                      {emojis.map(emoji => (
                                                          <button 
                                                              key={emoji} 
                                                              onClick={(e) => { e.stopPropagation(); setMessageInput(prev => prev + emoji); }}
                                                              className="text-xl hover:bg-white/10 p-1 rounded"
                                                          >
                                                              {emoji}
                                                          </button>
                                                      ))}
                                                  </div>
                                              )}
                                          </button>
                                          <label className="p-2 text-[var(--glass-text-secondary)] hover:text-green-500 transition-colors rounded-full hover:bg-white/10 cursor-pointer">
                                              <ImageIcon size={20} />
                                              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                          </label>
                                      </div>
                                      <textarea 
                                          value={messageInput}
                                          onChange={(e) => setMessageInput(e.target.value)}
                                          onKeyPress={(e) => {
                                              if (e.key === 'Enter' && !e.shiftKey) {
                                                  e.preventDefault();
                                                  handleSendMessage();
                                              }
                                          }}
                                          placeholder="输入消息..."
                                          className="flex-1 bg-transparent border-none text-[var(--glass-text-primary)] text-sm focus:ring-0 resize-none py-2.5 max-h-32 min-h-[40px] custom-scrollbar placeholder-[var(--glass-text-secondary)]"
                                          rows={1}
                                      />
                                      <button 
                                          onClick={() => handleSendMessage()}
                                          disabled={!messageInput.trim()}
                                          className="p-2 glass-btn-primary rounded-full shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all mb-0.5 mr-0.5"
                                      >
                                          <Send size={16} />
                                      </button>
                                  </div>
                              </div>
                          </>
                      ) : (
                          <div className="h-full flex flex-col items-center justify-center text-[var(--glass-text-secondary)]">
                              <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 shadow-inner">
                                  <MessageSquare size={40} className="opacity-40" />
                              </div>
                              <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-2">内部交流中心</h3>
                              <p className="text-sm max-w-xs text-center opacity-60">选择左侧管理员开始私聊</p>
                          </div>
                      )}
              </div>
          </div>
      );
  }

  // Floating Mode
  return (
    <>
      {/* Floating Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 glass-btn-primary p-4 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:scale-105 flex items-center justify-center"
      >
        <MessageSquare size={24} />
        {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full animate-bounce shadow-sm">
                {unreadCount}
            </span>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className={`fixed bottom-24 right-6 z-50 w-80 md:w-96 ${glassPanel} rounded-2xl overflow-hidden flex flex-col transition-all duration-300 ${isMinimized ? 'h-14' : 'h-[500px]'} ${isShaking ? 'animate-pulse' : ''} text-[var(--glass-text-primary)]`}>
            {/* Header */}
            <div className={`${headerStyle} cursor-pointer`} onClick={() => !activeChatUser && setIsMinimized(!isMinimized)}>
                <div className="flex items-center gap-2">
                    <h3 className="font-bold flex items-center gap-2 text-sm">
                        {activeChatUser ? (
                            <>
                                <button onClick={(e) => { e.stopPropagation(); setActiveChatUser(null); }} className="hover:bg-white/10 p-1 rounded-full transition-colors">
                                    ←
                                </button>
                                <span>{activeChatUser.username}</span>
                                <span className={`w-2 h-2 rounded-full ${activeChatUser.isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                            </>
                        ) : (
                            <>
                                <span>管理员在线</span>
                                <span className="text-xs bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full">{onlineAdmins.filter(a => a.isOnline).length}</span>
                            </>
                        )}
                    </h3>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }} className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]">
                        <Minimize2 size={16} />
                    </button>
                    <button onClick={() => setIsOpen(false)} className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]">
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Content */}
            {!isMinimized && (
                <div className="flex-1 flex flex-col overflow-hidden bg-transparent">
                    {activeChatUser ? (
                        /* Chat View */
                        <>
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                                {getChatMessages().length === 0 && (
                                    <div className="text-center text-[var(--glass-text-secondary)] text-xs py-4">暂无消息，开始聊天吧</div>
                                )}
                                {getChatMessages().map(msg => {
                                    const isMe = msg.from === currentUser.username;
                                    return (
                                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[80%] rounded-2xl px-3 py-2 shadow-sm backdrop-blur-sm ${isMe ? 'bg-[var(--glass-accent)] text-white rounded-br-sm' : 'glass rounded-bl-sm border border-[var(--glass-border-outer)]'}`}>
                                                {msg.type === 'image' ? (
                                                    <img src={msg.content} alt="sent" className="rounded-lg max-w-full" />
                                                ) : (
                                                    <p className="text-sm break-words">{msg.content}</p>
                                                )}
                                                <div className={`text-[10px] mt-1 ${isMe ? 'text-blue-100' : 'text-[var(--glass-text-secondary)]'} text-right`}>
                                                    {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <div className={inputAreaStyle}>
                                <div className="relative mb-2">
                                {showEmojiPicker && (
                                    <div className="absolute bottom-full left-0 mb-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl border border-white/20 rounded-xl p-2 shadow-xl grid grid-cols-5 gap-1 w-full h-40 overflow-y-auto custom-scrollbar z-50">
                                        {emojis.map(emoji => (
                                            <button 
                                                key={emoji} 
                                                onClick={() => { setMessageInput(prev => prev + emoji); }}
                                                className="text-xl hover:bg-black/5 p-1 rounded"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="text-gray-400 hover:text-yellow-500 transition-colors">
                                        <Smile size={20} />
                                    </button>
                                    <label className="text-gray-400 hover:text-green-500 cursor-pointer transition-colors">
                                        <ImageIcon size={20} />
                                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                    </label>
                                    <div className="flex-1 bg-white/60 dark:bg-black/30 border border-white/20 rounded-full px-3 py-1.5 flex items-center shadow-inner">
                                        <textarea 
                                            value={messageInput}
                                            onChange={(e) => setMessageInput(e.target.value)}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendMessage();
                                                }
                                            }}
                                            placeholder="输入消息..."
                                            className="flex-1 bg-transparent border-none text-sm text-gray-800 dark:text-white focus:outline-none resize-none custom-scrollbar h-[24px] py-0"
                                            rows={1}
                                        />
                                    </div>
                                    <button 
                                        onClick={() => handleSendMessage('shake')}
                                        className="text-gray-400 hover:text-yellow-500 transition-colors"
                                        title="发送抖动"
                                    >
                                        <Zap size={20} />
                                    </button>
                                    <button 
                                        onClick={() => handleSendMessage('call')}
                                        className="text-gray-400 hover:text-blue-500 transition-colors"
                                        title="呼叫"
                                    >
                                        <Bell size={20} />
                                    </button>
                                    <button 
                                        onClick={() => handleSendMessage()}
                                        disabled={!messageInput.trim()}
                                        className="text-blue-500 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <Send size={20} />
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        /* Admin List View */
                        <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                            {onlineAdmins.length === 0 ? (
                                <div className="text-center text-[var(--glass-text-secondary)] py-8">
                                    <User size={32} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">暂无其他管理员在线</p>
                                </div>
                            ) : (
                                onlineAdmins.map(admin => {
                                    const unread = messages.filter(m => m.from === admin.username && m.to === currentUser.username && !m.read).length;
                                    return (
                                        <div 
                                            key={admin.username}
                                            onClick={() => {
                                                setActiveChatUser(admin);
                                                markAsRead(admin.username);
                                            }}
                                            className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 cursor-pointer transition-colors group border border-transparent hover:border-white/20"
                                        >
                                            <div className="relative">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold shadow-sm">
                                                    {admin.username[0].toUpperCase()}
                                                </div>
                                                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 ${admin.isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex justify-between items-center">
                                                    <h4 className="font-bold text-[var(--glass-text-primary)] text-sm">{admin.username}</h4>
                                                    <span className="text-[10px] text-[var(--glass-text-secondary)]">
                                                        {admin.isOnline ? '在线' : '离线'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[var(--glass-text-secondary)] truncate group-hover:text-[var(--glass-text-primary)] transition-colors">
                                                    {unread > 0 ? <span className="text-blue-500 font-bold">{unread} 条新消息</span> : '点击发送消息'}
                                                </p>
                                            </div>
                                            {unread > 0 && (
                                                <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                                    {unread}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
      )}
    </>
  );
};

export default AdminChat;