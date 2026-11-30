import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock,
  ClipboardList,
  Truck,
  Users,
  Plus,
  FileText,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";

import { dashboardApi, getStoredUser } from "../services/api";
import StatCard from "../components/StatCard";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function StaffDashboard() {
  const user = getStoredUser();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStaffDashboard() {
      try {
        setLoading(true);
        setError("");
        const response = await dashboardApi.getStaff();
        if (active) {
          setData(response.data);
        }
      } catch (err) {
        console.error("Staff dashboard error:", err);
        if (active) {
          setError("Unable to load staff operations dashboard.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStaffDashboard();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="loading dashboard-message">
        Loading operations dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="loading dashboard-message">
        <p>{error || "Unable to load dashboard."}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  const recentOrders = Array.isArray(data.recentOrders) ? data.recentOrders : [];
  const activeDeliveryList = Array.isArray(data.activeDeliveryList)
    ? data.activeDeliveryList
    : [];
  const lowStock = Array.isArray(data.lowStock) ? data.lowStock : [];

  return (
    <div className="business-dashboard">
      {/* HEADER */}
      <div className="page-heading">
        <div>
          <h1>Staff Operations</h1>
          <p>
            Welcome, {user?.name || "Staff"}. Manage daily customer orders,
            invoices, and deliveries.
          </p>
        </div>

        <div className="date-pill">
          {new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="staff-quick-actions">
        <Link to="/orders" className="btn btn-primary">
          <Plus size={16} />
          Manage Orders
        </Link>
        <Link to="/customers" className="btn btn-secondary">
          <Users size={16} />
          Customers
        </Link>
        <Link to="/deliveries" className="btn btn-secondary">
          <Truck size={16} />
          Deliveries
        </Link>
        <Link to="/invoices" className="btn btn-secondary">
          <FileText size={16} />
          Invoices
        </Link>
      </div>

      {/* STAT CARDS */}
      <div className="stats-grid">
        <StatCard
          title="Pending Orders"
          value={Number(data.pendingOrders) || 0}
          change="Awaiting processing"
          icon={Clock}
          type="orange"
        />

        <StatCard
          title="Processing Orders"
          value={Number(data.processingOrders) || 0}
          change="Being prepared"
          icon={ClipboardList}
          type="purple"
        />

        <StatCard
          title="Active Deliveries"
          value={Number(data.activeDeliveries) || 0}
          change={`${Number(data.completedDeliveries) || 0} completed`}
          icon={Truck}
          type="blue"
        />

        <StatCard
          title="Customers"
          value={Number(data.totalCustomers) || 0}
          change="Registered customers"
          icon={Users}
          type="green"
        />
      </div>

      {/* RECENT ORDERS & ACTIVE DELIVERIES */}
      <div className="dashboard-grid dashboard-bottom-grid" style={{ marginBottom: 18 }}>
        <section className="panel dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>Recent Orders</h3>
              <span>Latest orders to handle</span>
            </div>

            <Link to="/orders" className="dashboard-chip staff-panel-link">
              View All <ArrowRight size={12} />
            </Link>
          </div>

          <div className="table-container">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.length > 0 ? (
                  recentOrders.map((order) => {
                    const status = String(order.status || "PENDING").toLowerCase();
                    return (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.order_number}</strong>
                        </td>
                        <td>{order.customer_name || "—"}</td>
                        <td>{formatCurrency(order.total)}</td>
                        <td>{order.payment_status || "PENDING"}</td>
                        <td>
                          <span className={`status ${status}`}>
                            {status.replaceAll("_", " ")}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No recent orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>Active Deliveries</h3>
              <span>Assigned &amp; out for delivery</span>
            </div>

            <Link to="/deliveries" className="dashboard-chip staff-panel-link">
              Manage <ArrowRight size={12} />
            </Link>
          </div>

          <div className="stock-list">
            {activeDeliveryList.length > 0 ? (
              activeDeliveryList.map((delivery) => (
                <div className="stock-item" key={delivery.id}>
                  <div className="stock-product-info">
                    <strong>
                      {delivery.order_number} · {delivery.customer_name || "Customer"}
                    </strong>
                    <span>
                      {delivery.delivery_person || "Unassigned"} (
                      {delivery.delivery_phone || "No phone"})
                    </span>
                  </div>

                  <span
                    className={`status ${String(delivery.status || "").toLowerCase()}`}
                  >
                    {String(delivery.status || "").replaceAll("_", " ")}
                  </span>
                </div>
              ))
            ) : (
              <div className="stock-empty">
                <span className="stock-empty-icon">
                  <Truck size={18} />
                </span>
                <strong>No pending deliveries</strong>
                <span>All scheduled deliveries are completed.</span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* LOW STOCK NOTICE FOR STAFF */}
      {lowStock.length > 0 && (
        <section className="panel dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>Low Stock Notice</h3>
              <span>Inform customers or owner before confirming large orders</span>
            </div>

            <AlertTriangle size={18} className="low-stock-alert-icon" />
          </div>

          <div className="stock-list">
            {lowStock.map((product) => (
              <div className="stock-item" key={product.id}>
                <div className="stock-product-info">
                  <strong>{product.name}</strong>
                  <span>{product.sku || "No SKU"}</span>
                </div>
                <b className="stock-danger">{Number(product.stock) || 0} left</b>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
