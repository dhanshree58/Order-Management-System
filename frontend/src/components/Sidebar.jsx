import React from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Package,
  FileText,
  Truck,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../services/api";

function getInitials(name) {
  if (!name) return "U";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function Sidebar() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const isOwner = user?.role === "owner";

  const menuItems = [
    {
      name: isOwner ? "Dashboard" : "Operations",
      path: isOwner ? "/dashboard" : "/staff-dashboard",
      icon: LayoutDashboard,
    },
    { name: "Orders", path: "/orders", icon: ShoppingCart },
    { name: "Customers", path: "/customers", icon: Users },
    { name: "Products", path: "/products", icon: Package },
    { name: "Invoices", path: "/invoices", icon: FileText },
    { name: "Deliveries", path: "/deliveries", icon: Truck },
    ...(isOwner
      ? [{ name: "Reports", path: "/reports", icon: BarChart3 }]
      : []),
  ];

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="logo-container">
        <div className="logo-icon">B</div>

        <div className="logo-text">
          <h2>B.B.Nagrale</h2>
          <span>Order Management</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="menu-title">
        {isOwner ? "OWNER MENU" : "STAFF MENU"}
      </div>

      <nav className="sidebar-nav">
        {menuItems.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="sidebar-bottom">
        {isOwner && (
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `nav-item settings-item ${isActive ? "active" : ""}`
            }
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </NavLink>
        )}

        <div className="sidebar-user">
          <div className="avatar">{getInitials(user?.name)}</div>

          <div className="sidebar-user-info">
            <strong>{user?.name || "User"}</strong>
            <span>{isOwner ? "Owner" : "Staff"}</span>
          </div>

          <button
            type="button"
            className="logout-icon-btn"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={17} strokeWidth={1.9} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
