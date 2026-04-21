import { useSelector } from 'react-redux';

export function useAuth() {
  const { user, accessToken, isAuthenticated } = useSelector((s) => s.auth);
  return { user, accessToken, isAuthenticated };
}
