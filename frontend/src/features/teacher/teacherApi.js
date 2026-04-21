import { createApi } from '@reduxjs/toolkit/query/react';
import { createBaseQueryWithReauth } from '../../app/baseQuery';

export const teacherApi = createApi({
  reducerPath: 'teacherApi',
  baseQuery: createBaseQueryWithReauth(),
  tagTypes: ['TeacherGroups', 'Attendance', 'Feedback', 'TeacherFiles', 'Notifications', 'Messages', 'Diary', 'ProjectProposals'],
  endpoints: (builder) => ({
    getTeacherGroups: builder.query({ query: () => '/groups/teacher', providesTags: ['TeacherGroups'] }),
    submitAttendance: builder.mutation({
      query: (data) => ({ url: '/attendance', method: 'POST', body: data }),
      invalidatesTags: ['Attendance'],
    }),
    getAttendanceByGroup: builder.query({
      query: (groupId) => `/attendance/${groupId}`,
      providesTags: ['Attendance'],
    }),
    getAttendanceSummary: builder.query({
      query: (groupId) => `/attendance/${groupId}/summary`,
      providesTags: ['Attendance'],
    }),
    // Daily Diary (teacher view)
    getStudentDiaryEntries: builder.query({
      query: (studentId) => `/diary/student/${studentId}`,
      providesTags: ['Diary'],
    }),
    getAttendanceByDate: builder.query({
      query: ({ groupId, date }) => `/attendance/${groupId}/date/${date}`,
      providesTags: ['Attendance'],
    }),
    createFeedback: builder.mutation({
      query: (data) => ({ url: '/feedback', method: 'POST', body: data }),
      invalidatesTags: ['Feedback'],
    }),
    getFeedbackByGroup: builder.query({
      query: (groupId) => `/feedback/group/${groupId}`,
      providesTags: ['Feedback'],
    }),
    markProjectComplete: builder.mutation({
      query: (id) => ({ url: `/projects/${id}/complete`, method: 'PATCH' }),
      invalidatesTags: ['TeacherGroups'],
    }),
    getTeacherFiles: builder.query({
      query: (params = {}) => ({ url: '/files/teacher', params }),
      providesTags: ['TeacherFiles'],
    }),
    getNotifications: builder.query({ query: () => '/notifications', providesTags: ['Notifications'] }),
    markNotificationRead: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
    deleteNotification: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Notifications'],
    }),
    getMessages: builder.query({
      query: (groupId) => `/messages/${groupId}`,
      providesTags: ['Messages'],
    }),
    getProjectProposals: builder.query({
      query: (params = {}) => ({ url: '/project-requests', params }),
      providesTags: ['ProjectProposals'],
    }),
    handleProjectProposal: builder.mutation({
      query: ({ id, action, adminComment }) => ({
        url: `/project-requests/${id}`,
        method: 'PATCH',
        body: { action, adminComment },
      }),
      invalidatesTags: ['ProjectProposals', 'TeacherGroups'],
    }),
  }),
});

export const {
  useGetTeacherGroupsQuery,
  useSubmitAttendanceMutation,
  useGetAttendanceByGroupQuery,
  useGetAttendanceSummaryQuery,
  useGetStudentDiaryEntriesQuery,
  useGetAttendanceByDateQuery,
  useCreateFeedbackMutation,
  useGetFeedbackByGroupQuery,
  useMarkProjectCompleteMutation,
  useGetTeacherFilesQuery,
  useGetNotificationsQuery: useGetTeacherNotificationsQuery,
  useMarkNotificationReadMutation: useMarkTeacherNotificationReadMutation,
  useDeleteNotificationMutation: useDeleteTeacherNotificationMutation,
  useGetMessagesQuery: useGetTeacherMessagesQuery,
  useGetProjectProposalsQuery,
  useHandleProjectProposalMutation,
} = teacherApi;
