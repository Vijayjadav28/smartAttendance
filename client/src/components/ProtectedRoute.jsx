import { Navigate } from "react-router-dom";

// Wraps pages that require login. Without a token we redirect to /login.
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
