import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    // If no token exists, redirect to login page
    return <Navigate to="/login" replace />;
  }

  // Otherwise, render the protected component
  return <>{children}</>;
};

export const AdminRoute = ({ children }: ProtectedRouteProps) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;

  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const role = user?.role;
    if (role === 'admin' || role === 'super_admin') {
      return <>{children}</>;
    }
  } catch {
    // fall through to login
  }
  return <Navigate to="/login" replace />;
};
