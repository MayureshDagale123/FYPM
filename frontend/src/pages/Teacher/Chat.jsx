import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { formatDistanceToNow } from 'date-fns';
import { MdSend } from 'react-icons/md';
import { motion } from 'framer-motion';
import { useGetTeacherGroupsQuery, useGetTeacherMessagesQuery } from '../../features/teacher/teacherApi';
import { useChatSocket } from '../../hooks/useSocket';
import { fadeInUp } from '../../utils/animations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function TeacherChat() {
  const user = useSelector((s) => s.auth.user);
  const socket = useChatSocket();
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { data: groupsData } = useGetTeacherGroupsQuery();
  const groups = groupsData?.groups || [];

  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [messagesByGroup, setMessagesByGroup] = useState({});
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const { data: msgData, isLoading } = useGetTeacherMessagesQuery(selectedGroupId, {
    skip: !selectedGroupId,
  });

  useEffect(() => {
    if (msgData?.messages && selectedGroupId) {
      setMessagesByGroup((prev) => ({ ...prev, [selectedGroupId]: msgData.messages }));
    }
  }, [msgData, selectedGroupId]);

  useEffect(() => {
    if (!socket || !selectedGroupId) return;
    socket.emit('join_rooms', {
      userId: user._id || user.id,
      groupId: selectedGroupId,
    });
  }, [socket, selectedGroupId]);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => {
      const gId = String(msg.groupId);
      setMessagesByGroup((prev) => {
        const existing = prev[gId] || [];
        // Remove optimistic placeholder if present
        const filtered = existing.filter(
          (m) => !(m._id?.startsWith('temp-') && m.content === msg.content &&
            String(m.senderId?._id || m.senderId) === String(msg.senderId?._id || msg.senderId))
        );
        return { ...prev, [gId]: [...filtered, msg] };
      });
    };
    socket.on('new_message', handler);

    socket.on('typing', (data) => {
      if (String(data.groupId) === String(selectedGroupId) && String(data.userId) !== String(user._id || user.id)) {
        setIsTyping(true);
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 2000);
      }
    });

    return () => {
      socket.off('new_message', handler);
      socket.off('typing');
    };
  }, [socket, selectedGroupId, user._id, user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesByGroup, selectedGroupId]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (socket && selectedGroupId) {
      socket.emit('typing', { groupId: selectedGroupId, userId: user._id || user.id });
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket || !selectedGroupId) return;
    // Optimistic update
    const optimistic = {
      _id: `temp-${Date.now()}`,
      groupId: selectedGroupId,
      senderId: { _id: user._id || user.id, name: user.name },
      senderRole: 'teacher',
      content: input.trim(),
      createdAt: new Date().toISOString(),
    };
    setMessagesByGroup((prev) => ({
      ...prev,
      [selectedGroupId]: [...(prev[selectedGroupId] || []), optimistic],
    }));
    socket.emit('send_message', {
      groupId: selectedGroupId,
      senderId: user._id || user.id,
      content: input.trim(),
      senderRole: 'teacher',
    });
    setInput('');
  };

  const currentMessages = selectedGroupId ? (messagesByGroup[selectedGroupId] || []) : [];
  const selectedGroup = groups.find((g) => String(g._id) === String(selectedGroupId));

  return (
    <div className="flex h-full max-h-[calc(100vh-8rem)] bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden">
      {/* Left panel */}
      <div className="w-64 shrink-0 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold text-gray-800 dark:text-white text-sm">My Groups</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {groups.length === 0 && (
            <p className="text-xs text-gray-400 p-4">No groups assigned.</p>
          )}
          {groups.map((g) => {
            const msgs = messagesByGroup[String(g._id)] || [];
            const last = msgs[msgs.length - 1];
            const isActive = String(g._id) === String(selectedGroupId);
            return (
              <button
                key={g._id}
                onClick={() => setSelectedGroupId(String(g._id))}
                className={`w-full text-left px-4 py-3 border-b border-gray-100 dark:border-gray-700 transition ${
                  isActive ? 'bg-teal-50 dark:bg-teal-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{g.groupName}</p>
                {last && <p className="text-xs text-gray-400 truncate mt-0.5">{last.content}</p>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right panel */}
      {!selectedGroupId ? (
        <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">
          Select a group to start chatting
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Reconnecting banner */}
          {socket && !socket.connected && (
            <motion.div
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-700 text-xs text-yellow-700 dark:text-yellow-300 text-center"
            >
              Reconnecting…
            </motion.div>
          )}

          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-800 dark:text-white">{selectedGroup?.groupName}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Group Chat</p>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {isLoading && <p className="text-center text-sm text-gray-400">Loading messages…</p>}
            {currentMessages.map((msg, i) => {
              const isMe = String(msg.senderId?._id || msg.senderId) === String(user._id || user.id);
              return (
                <motion.div
                  key={msg._id || i}
                  variants={fadeInUp}
                  initial="initial"
                  animate="animate"
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {isMe ? (
                    <div className="max-w-xs lg:max-w-md flex flex-col gap-1 items-end">
                      <div className="px-3 py-2 rounded-2xl text-sm bg-teal-600 text-white rounded-br-sm">
                        {msg.content}
                      </div>
                      <span className="text-xs text-gray-400">
                        {msg.createdAt ? formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true }) : ''}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-end gap-2">
                      <div className="w-7 h-7 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-xs font-bold text-gray-700 dark:text-gray-200 flex-shrink-0">
                        {(msg.senderId?.name || 'U')[0].toUpperCase()}
                      </div>
                      <div className="flex flex-col gap-1 items-start max-w-xs lg:max-w-md">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {msg.senderId?.name || 'Unknown'}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                            msg.senderRole === 'teacher'
                              ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300'
                              : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                          }`}>
                            {msg.senderRole === 'teacher' ? 'Teacher' : 'Student'}
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-2xl text-sm bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-bl-sm">
                          {msg.content}
                        </div>
                        <span className="text-xs text-gray-400">
                          {msg.createdAt ? formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true }) : ''}
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Typing indicator */}
          {isTyping && (
            <div className="px-4 py-2 flex items-center gap-2">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs text-gray-400">Someone is typing...</span>
            </div>
          )}

          <form onSubmit={sendMessage} className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex gap-2">
            <Input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="Type a message…"
              className="flex-1"
              inputClassName="rounded-full px-4"
            />
            <Button
              type="submit"
              variant="icon"
              disabled={!input.trim()}
              aria-label="Send message"
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-full"
            >
              <MdSend size={20} />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
