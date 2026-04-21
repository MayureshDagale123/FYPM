import { useAuth } from './useAuth';

const ROLE_COLOR_MAP = {
  admin: 'blue',
  student: 'indigo',
  teacher: 'teal',
};

export function useRoleColor() {
  const { user } = useAuth();
  return ROLE_COLOR_MAP[user?.role] ?? 'indigo';
}

export function getRoleColor(role) {
  return ROLE_COLOR_MAP[role] ?? 'indigo';
}
