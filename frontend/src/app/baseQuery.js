import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setCredentials, logout } from '../features/auth/authSlice';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function createBaseQueryWithReauth(baseUrl = BASE_URL) {
  const rawBaseQuery = fetchBaseQuery({
    baseUrl,
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  });

  return async (args, api, extraOptions) => {
    let result = await rawBaseQuery(args, api, extraOptions);

    if (result.error?.status === 401) {
      // Attempt silent token refresh using the httpOnly cookie
      const refreshBaseQuery = fetchBaseQuery({
        baseUrl: BASE_URL,
        credentials: 'include',
      });

      const refreshResult = await refreshBaseQuery(
        { url: '/auth/refresh', method: 'POST' },
        api,
        extraOptions
      );

      if (refreshResult.data?.accessToken) {
        const newAccessToken = refreshResult.data.accessToken;

        // Fetch fresh user profile with the new token so groupId/isGroupAdmin are up to date
        const profileResult = await fetchBaseQuery({
          baseUrl: BASE_URL,
          credentials: 'include',
          prepareHeaders: (headers) => {
            headers.set('Authorization', `Bearer ${newAccessToken}`);
            return headers;
          },
        })({ url: '/auth/me', method: 'GET' }, api, extraOptions);

        const freshUser = profileResult.data?.user ?? api.getState().auth.user;

        api.dispatch(setCredentials({
          user: freshUser,
          accessToken: newAccessToken,
        }));

        // Retry the original request with the new token
        result = await rawBaseQuery(args, api, extraOptions);
      } else {
        // Refresh failed — log the user out
        api.dispatch(logout());
      }
    }

    return result;
  };
}
