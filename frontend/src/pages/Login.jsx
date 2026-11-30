import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStoredUser, loginUser } from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const existingUser = getStoredUser();

    if (token && existingUser?.role === "owner") {
      navigate("/dashboard", { replace: true });
    } else if (token && existingUser?.role === "staff") {
      navigate("/staff-dashboard", { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await loginUser(username.trim(), password);

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "owner") {
        navigate("/dashboard", { replace: true });
      } else if (data.user.role === "staff") {
        navigate("/staff-dashboard", { replace: true });
      } else {
        setError("Unsupported account role");
      }
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon">🏗️</div>

        <h1>B. B. Nagrale &amp; Sons</h1>
        <p className="login-subtitle">CRM &amp; Operations Management</p>

        <form onSubmit={handleLogin}>
          <div className="login-field">
            <label htmlFor="login-username">Username</label>

            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>

            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="login-footer">
          Authorized shop personnel only (Owner &amp; Staff)
        </div>
      </div>
    </div>
  );
}
