import React from "react";
import { Navigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../services/api";

export default function ProtectedRoute({ allowedRoles, children }) {
  const user = getStoredUser();
  const token = localStorage.getItem("token");

  if (!user || !token || !user.role) {
    clearAuthStorage();
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === "owner") {
      return <Navigate to="/dashboard" replace />;
    }

    if (user.role === "staff") {
      return <Navigate to="/staff-dashboard" replace />;
    }

    clearAuthStorage();
    return <Navigate to="/login" replace />;
  }

  return children;
}
