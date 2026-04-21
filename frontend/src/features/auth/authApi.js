import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth`,
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      // Do NOT set Content-Type — let the browser set it for FormData (multipart boundary)
      return headers;
    },
  }),
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({ url: '/login', method: 'POST', body: credentials }),
    }),
    register: builder.mutation({
      query: (data) => ({ url: '/register', method: 'POST', body: data }),
    }),
    getMe: builder.query({
      query: () => ({ url: '/me', method: 'GET' }),
    }),
    logout: builder.mutation({
      query: () => ({ url: '/logout', method: 'POST' }),
    }),
    refresh: builder.mutation({
      query: () => ({ url: '/refresh', method: 'POST' }),
    }),
    forgotPassword: builder.mutation({
      query: (data) => ({ url: '/forgot-password', method: 'POST', body: data }),
    }),
    verifyOTP: builder.mutation({
      query: (data) => ({ url: '/verify-otp', method: 'POST', body: data }),
    }),
    resetPassword: builder.mutation({
      query: (data) => ({ url: '/reset-password', method: 'POST', body: data }),
    }),
    updateProfile: builder.mutation({
      query: (data) => ({ url: '/profile', method: 'PATCH', body: data }),
    }),
    uploadMarksheet: builder.mutation({
      query: (formData) => ({ url: '/marksheet', method: 'PATCH', body: formData }),
    }),
    changePassword: builder.mutation({
      query: (data) => ({ url: '/change-password', method: 'PATCH', body: data }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useRefreshMutation,
  useForgotPasswordMutation,
  useVerifyOTPMutation,
  useResetPasswordMutation,
  useUpdateProfileMutation,
  useUploadMarksheetMutation,
  useChangePasswordMutation,
  useGetMeQuery,
} = authApi;
