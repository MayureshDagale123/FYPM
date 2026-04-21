import { createSlice } from '@reduxjs/toolkit';

// Rehydrate from localStorage on app start
const stored = (() => {
  try {
    const user = localStorage.getItem('auth_user');
    const accessToken = localStorage.getItem('auth_token');
    if (user && accessToken) return { user: JSON.parse(user), accessToken, isAuthenticated: true };
  } catch (_) {}
  return { user: null, accessToken: null, isAuthenticated: false };
})();

const authSlice = createSlice({
  name: 'auth',
  initialState: stored,
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('auth_user', JSON.stringify(user));
      localStorage.setItem('auth_token', accessToken);
    },
    // Update only the user object (e.g. after /auth/me refresh)
    updateUser: (state, action) => {
      state.user = action.payload;
      localStorage.setItem('auth_user', JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
    },
  },
});

export const { setCredentials, updateUser, logout } = authSlice.actions;
export default authSlice.reducer;
