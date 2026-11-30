import React, { useState } from "react";
import { Search, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../services/api";

function getInitials(name) {
  if (!name) return "U";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function Header() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const isOwner = user?.role === "owner";
  const [quickQuery, setQuickQuery] = useState("");

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("ORD-")) {
      navigate(`/orders?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/customers?q=${encodeURIComponent(q)}`);
    }
  };

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  return (
    <header className="header">
      {/* Search */}
      <form className="header-search" onSubmit={handleQuickSearch}>
        <Search size={17} strokeWidth={1.8} />

        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Search order # (ORD-...) or customer and press Enter..."
          aria-label="Search orders or customers"
        />
      </form>

      {/* Right side */}
      <div className="header-right">
        <div className="header-user">
          <div className="header-avatar">{getInitials(user?.name)}</div>

          <div className="header-user-info">
            <strong>{user?.name || "User"}</strong>
            <span>{isOwner ? "Owner" : "Staff"}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary header-logout-btn"
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
