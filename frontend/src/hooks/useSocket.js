import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import { studentApi } from '../features/student/studentApi';
import { teacherApi } from '../features/teacher/teacherApi';

// Module-level singleton
let socketInstance = null;
let pendingListeners = [];

export function getSocket() {
  return socketInstance;
}

function notifyListeners(socket) {
  pendingListeners.forEach((cb) => cb(socket));
  pendingListeners = [];
}

// Called from layouts — establishes the socket connection
export function useSocket() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const accessToken = useSelector((s) => s.auth.accessToken);

  useEffect(() => {
    if (!user || !accessToken) return;

    // Disconnect old socket if token changed (e.g. after refresh)
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token: accessToken },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketInstance = socket;

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      // Always emit join_rooms with the CURRENT user data from Redux
      // This ensures groupId is fresh (not stale from login time)
      socket.emit('join_rooms', {
        userId: user.id || user._id,
        groupId: user.groupId || null,
      });
      notifyListeners(socket);
    });

    socket.on('reconnect', () => {
      // Re-join rooms after reconnect
      socket.emit('join_rooms', {
        userId: user.id || user._id,
        groupId: user.groupId || null,
      });
    });

    socket.on('notification', () => {
      if (user.role === 'student') {
        dispatch(studentApi.util.invalidateTags(['Notifications']));
      } else if (user.role === 'teacher') {
        dispatch(teacherApi.util.invalidateTags(['Notifications']));
      }
    });

    // Refresh user profile when backend signals a change (e.g. groupId or isGroupAdmin updated)
    socket.on('profile_updated', async () => {
      try {
        const token = localStorage.getItem('auth_token');
        if (!token) return;
        const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        const data = await res.json();
        if (data.success && data.user) {
          const { updateUser } = await import('../features/auth/authSlice');
          dispatch(updateUser(data.user));
          // Also invalidate group-related queries so UI updates
          dispatch(studentApi.util.invalidateTags(['MyGroup', 'JoinRequests', 'GroupRequest']));
        }
      } catch (_) {}
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    socket.on('disconnect', () => {
      if (socketInstance === socket) socketInstance = null;
    });

    return () => {
      socket.disconnect();
      if (socketInstance === socket) socketInstance = null;
    };
  // Re-run when accessToken changes (after refresh) or user.groupId changes (after joining group)
  }, [accessToken, user?.id, user?._id, user?.groupId]);
}

// Used by chat components — returns socket once connected
export function useChatSocket() {
  const [socket, setSocket] = useState(() =>
    socketInstance?.connected ? socketInstance : null
  );

  useEffect(() => {
    if (socketInstance?.connected) {
      setSocket(socketInstance);
      return;
    }
    const cb = (s) => setSocket(s);
    pendingListeners.push(cb);
    return () => {
      pendingListeners = pendingListeners.filter((l) => l !== cb);
    };
  }, []);

  // Poll as fallback
  useEffect(() => {
    if (socket) return;
    const interval = setInterval(() => {
      if (socketInstance?.connected) {
        setSocket(socketInstance);
        clearInterval(interval);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [socket]);

  // Update when socketInstance changes (e.g. after token refresh reconnect)
  useEffect(() => {
    const interval = setInterval(() => {
      if (socketInstance?.connected && socketInstance !== socket) {
        setSocket(socketInstance);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [socket]);

  return socket;
}
