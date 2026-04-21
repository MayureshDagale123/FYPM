import { createApi } from '@reduxjs/toolkit/query/react';
import { createBaseQueryWithReauth } from '../../app/baseQuery';

export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: createBaseQueryWithReauth(),
  tagTypes: ['Teachers', 'Students', 'Groups', 'GroupRequests', 'ProjectRequests', 'Projects', 'Stats', 'AdminNotifications'],
  endpoints: (builder) => ({
    // Teachers
    getTeachers: builder.query({
      query: (params = {}) => ({ url: '/users/teachers', params }),
      providesTags: ['Teachers'],
    }),
    createTeacher: builder.mutation({
      query: (data) => ({ url: '/users/teachers', method: 'POST', body: data }),
      invalidatesTags: ['Teachers', 'Stats'],
    }),
    deleteTeacher: builder.mutation({
      query: (id) => ({ url: `/users/teachers/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Teachers', 'Groups', 'Stats'],
    }),

    // Students
    getStudents: builder.query({
      query: (params = {}) => ({ url: '/users/students', params }),
      providesTags: ['Students'],
    }),
    createStudent: builder.mutation({
      query: (data) => ({ url: '/users/students', method: 'POST', body: data }),
      invalidatesTags: ['Students', 'Stats'],
    }),
    deleteStudent: builder.mutation({
      query: (id) => ({ url: `/users/students/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Students', 'Groups', 'Stats'],
    }),
    deleteAllStudents: builder.mutation({
      query: () => ({ url: '/users/students', method: 'DELETE' }),
      invalidatesTags: ['Students', 'Groups', 'Stats'],
    }),
    forceAssignStudent: builder.mutation({
      query: ({ id, groupId }) => ({
        url: `/users/students/${id}/assign-group`,
        method: 'PATCH',
        body: { groupId },
      }),
      invalidatesTags: ['Students', 'Groups'],
    }),

    // Groups
    getGroups: builder.query({
      query: (params = {}) => ({ url: '/groups', params }),
      providesTags: ['Groups'],
    }),
    assignSupervisor: builder.mutation({
      query: ({ id, teacherId }) => ({
        url: `/groups/${id}/supervisor`,
        method: 'PATCH',
        body: { teacherId },
      }),
      invalidatesTags: ['Groups', 'Teachers'],
    }),
    getDashboardStats: builder.query({
      query: () => '/groups/stats',
      providesTags: ['Stats'],
    }),

    // Group Requests
    getGroupRequests: builder.query({
      query: (params = {}) => ({ url: '/group-requests', params }),
      providesTags: ['GroupRequests'],
    }),
    handleGroupRequest: builder.mutation({
      query: ({ id, action }) => ({
        url: `/group-requests/${id}`,
        method: 'PATCH',
        body: { action },
      }),
      invalidatesTags: ['GroupRequests', 'Groups', 'Students', 'Stats'],
    }),

    // Project Requests
    getProjectRequests: builder.query({
      query: (params = {}) => ({ url: '/project-requests', params }),
      providesTags: ['ProjectRequests'],
    }),
    handleProjectRequest: builder.mutation({
      query: ({ id, action, adminComment }) => ({
        url: `/project-requests/${id}`,
        method: 'PATCH',
        body: { action, adminComment },
      }),
      invalidatesTags: ['ProjectRequests', 'Projects', 'Stats'],
    }),

    // Projects
    getProjects: builder.query({
      query: (params = {}) => ({ url: '/projects', params }),
      providesTags: ['Projects'],
    }),
    setDeadline: builder.mutation({
      query: ({ id, deadline }) => ({
        url: `/projects/${id}/deadline`,
        method: 'PATCH',
        body: { deadline },
      }),
      invalidatesTags: ['Projects'],
    }),

    // Supervisor assignment — no caching so regenerate always hits the backend
    assignSupervisors: builder.mutation({
      query: (offset = 0) => ({
        url: '/groups/assign-supervisors',
        method: 'POST',
        body: { offset },
      }),
      keepUnusedDataFor: 0,
    }),
    confirmSupervisors: builder.mutation({
      query: (assignments) => ({
        url: '/groups/confirm-supervisors',
        method: 'POST',
        body: { assignments },
      }),
      invalidatesTags: ['Groups', 'Teachers'],
    }),
    deleteAllGroups: builder.mutation({
      query: () => ({ url: '/groups/all', method: 'DELETE' }),
      invalidatesTags: ['Groups', 'Students', 'Teachers', 'Stats'],
    }),
    deleteGroup: builder.mutation({
      query: (id) => ({ url: `/groups/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Groups', 'Students'],
    }),
    removeGroupMembers: builder.mutation({
      query: ({ id, memberIds }) => ({
        url: `/groups/${id}/remove-members`,
        method: 'PATCH',
        body: { memberIds },
      }),
      invalidatesTags: ['Groups', 'Students'],
    }),
    // Notifications
    getAdminNotifications: builder.query({
      query: () => '/notifications',
      providesTags: ['AdminNotifications'],
    }),
    markAdminNotificationRead: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['AdminNotifications'],
    }),
    deleteAdminNotification: builder.mutation({
      query: (id) => ({ url: `/notifications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminNotifications'],
    }),
  }),
});

export const {
  useGetTeachersQuery,
  useCreateTeacherMutation,
  useDeleteTeacherMutation,
  useGetStudentsQuery,
  useCreateStudentMutation,
  useDeleteStudentMutation,
  useDeleteAllStudentsMutation,
  useForceAssignStudentMutation,
  useGetGroupsQuery,
  useAssignSupervisorMutation,
  useGetDashboardStatsQuery,
  useGetGroupRequestsQuery,
  useHandleGroupRequestMutation,
  useGetProjectRequestsQuery,
  useHandleProjectRequestMutation,
  useGetProjectsQuery,
  useSetDeadlineMutation,
  useAssignSupervisorsMutation,
  useConfirmSupervisorsMutation,
  useDeleteAllGroupsMutation,
  useDeleteGroupMutation,
  useRemoveGroupMembersMutation,
  useGetAdminNotificationsQuery,
  useMarkAdminNotificationReadMutation,
  useDeleteAdminNotificationMutation,
} = adminApi;
