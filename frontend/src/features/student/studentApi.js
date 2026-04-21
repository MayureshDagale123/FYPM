import { createApi } from '@reduxjs/toolkit/query/react';
import { createBaseQueryWithReauth } from '../../app/baseQuery';

export const studentApi = createApi({
  reducerPath: 'studentApi',
  baseQuery: createBaseQueryWithReauth(),
  tagTypes: ['JoinRequests', 'MyGroup', 'GroupRequest', 'ProjectRequests', 'Files', 'Notifications', 'Feedback', 'Messages', 'Attendance', 'Diary'],
  endpoints: (builder) => ({
    // Join requests
    getJoinRequests: builder.query({ query: () => '/join-requests', providesTags: ['JoinRequests'] }),
    getAvailableStudents: builder.query({
      query: () => '/join-requests/available-students',
      providesTags: ['JoinRequests'],
      // Always refetch on mount to ensure the logged-in student is excluded correctly
      keepUnusedDataFor: 0,
    }),
    sendJoinRequest: builder.mutation({
      query: (toUserId) => ({ url: '/join-requests', method: 'POST', body: { toUserId } }),
      invalidatesTags: ['JoinRequests'],
    }),
    respondToJoinRequest: builder.mutation({
      query: ({ id, action }) => ({ url: `/join-requests/${id}`, method: 'PATCH', body: { action } }),
      invalidatesTags: ['JoinRequests', 'MyGroup'],
    }),
    cancelJoinRequest: builder.mutation({
      query: (id) => ({ url: `/join-requests/${id}`, method: 'DELETE' }),
      invalidatesTags: ['JoinRequests'],
    }),
    // Group
    getMyGroup: builder.query({ query: () => '/groups/my', providesTags: ['MyGroup'] }),
    // Group request
    getMyGroupRequest: builder.query({ query: () => '/group-requests/my', providesTags: ['GroupRequest'] }),
    submitGroupRequest: builder.mutation({
      query: () => ({ url: '/group-requests', method: 'POST' }),
      invalidatesTags: ['GroupRequest'],
    }),
    // Project requests
    getMyProjectRequests: builder.query({ query: () => '/project-requests/my', providesTags: ['ProjectRequests'] }),
    submitProjectRequest: builder.mutation({
      query: (data) => ({ url: '/project-requests', method: 'POST', body: data }),
      invalidatesTags: ['ProjectRequests'],
    }),
    // Files
    getGroupFiles: builder.query({
      query: ({ groupId, category }) => ({ url: `/files/${groupId}`, params: category ? { category } : {} }),
      providesTags: ['Files'],
    }),
    uploadFile: builder.mutation({
      query: (formData) => ({ url: '/files', method: 'POST', body: formData }),
      invalidatesTags: ['Files'],
    }),
    // Notifications
    getNotifications: builder.query({ query: () => '/notifications', providesTags: ['Notifications'] }),
    markNotificationRead: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
    deleteNotification: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Notifications'],
    }),
    // Feedback
    getMyFeedback: builder.query({ query: () => '/feedback/my', providesTags: ['Feedback'] }),
    // Attendance summary for student
    getMyAttendanceSummary: builder.query({
      query: (groupId) => `/attendance/${groupId}/summary`,
      providesTags: ['Attendance'],
    }),
    // Daily Diary
    getMyDiaryEntries: builder.query({ query: () => '/diary/my', providesTags: ['Diary'] }),
    upsertDiaryEntry: builder.mutation({
      query: (data) => ({ url: '/diary', method: 'POST', body: data }),
      invalidatesTags: ['Diary'],
    }),
    deleteDiaryEntry: builder.mutation({
      query: (id) => ({ url: `/diary/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Diary'],
    }),
    // Messages
    getMessages: builder.query({
      query: (groupId) => `/messages/${groupId}`,
      providesTags: ['Messages'],
    }),
  }),
});

export const {
  useGetJoinRequestsQuery,
  useGetAvailableStudentsQuery,
  useSendJoinRequestMutation,
  useRespondToJoinRequestMutation,
  useCancelJoinRequestMutation,
  useGetMyGroupQuery,
  useGetMyGroupRequestQuery,
  useSubmitGroupRequestMutation,
  useGetMyProjectRequestsQuery,
  useSubmitProjectRequestMutation,
  useGetGroupFilesQuery,
  useUploadFileMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useDeleteNotificationMutation,
  useGetMyFeedbackQuery,
  useGetMessagesQuery,
  useGetMyAttendanceSummaryQuery,
  useGetMyDiaryEntriesQuery,
  useUpsertDiaryEntryMutation,
  useDeleteDiaryEntryMutation,
} = studentApi;
