
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BACKEND_URL } from "../../constants/constants";
import "./AdminDashboard.css";
const client = import.meta.env.VITE_CLIENT;

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/${client}/orders`);

        if (!res.ok) {
          throw new Error("Unable to load orders");
        }

        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Dashboard orders error:", err);
        setError("Could not load dashboard orders.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  );

  const totalSales = orders.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0
  );

  const uniqueCustomers = new Set(
    orders
      .map((order) => order.customerEmail?.toLowerCase())
      .filter(Boolean)
  ).size;

  const totalItemsSold = orders.reduce(
    (sum, order) =>
      sum +
      (order.items || []).reduce(
        (itemSum, item) => itemSum + Number(item.quantity || 0),
        0
      ),
    0
  );

  const averageOrder = orders.length
    ? totalSales / orders.length
    : 0;

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">Rricura Admin Dashboard</h1>

      {pendingOrders.length > 0 && (
        <Link
          to="/admin/orders"
          className="new-order-alert"
        >
          🔔 NEW ORDER ALERT! You have {pendingOrders.length} pending
          order(s). Click to view orders.
        </Link>
      )}

      {error && <p className="dashboard-error">{error}</p>}

      <h2 className="dashboard-section-title">Business Overview</h2>

      <div className="dashboard-stats">
        <div className="dashboard-card">
          <span>Total Orders</span>
          <strong>{loading ? "..." : orders.length}</strong>
        </div>

        <div className="dashboard-card">
          <span>Total Sales</span>
          <strong>{loading ? "..." : formatMoney(totalSales)}</strong>
        </div>

        <div className="dashboard-card">
          <span>Pending Orders</span>
          <strong>{loading ? "..." : pendingOrders.length}</strong>
        </div>

        <div className="dashboard-card">
          <span>Customers</span>
          <strong>{loading ? "..." : uniqueCustomers}</strong>
        </div>
      </div>

      <h2 className="dashboard-section-title">Quick Actions</h2>

      <div className="dashboard-actions">
        <Link to="/admin/orders" className="dashboard-action">
          📦 Manage Orders
        </Link>
      </div>

      <h2 className="dashboard-section-title">Sales Snapshot</h2>

      <div className="dashboard-stats">
        <div className="dashboard-card">
          <span>Items Sold</span>
          <strong>{loading ? "..." : totalItemsSold}</strong>
        </div>

        <div className="dashboard-card">
          <span>Average Order</span>
          <strong>{loading ? "..." : formatMoney(averageOrder)}</strong>
        </div>
      </div>

      <h2 className="dashboard-section-title">Recent Orders</h2>

      {loading ? (
        <p>Loading orders...</p>
      ) : recentOrders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <div className="recent-orders">
          {recentOrders.map((order) => (
            <div
              className="recent-order-row"
              key={order._id || order.orderNumber}
            >
              <div>
                <strong>#{order.orderNumber}</strong>
                <span>{order.customerName}</span>
              </div>

              <div>
                <strong>{formatMoney(order.total)}</strong>
                <span className="order-status">
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Link to="/admin/orders" className="view-orders-btn">
        View All Orders
      </Link>
    </div>
  );
}

export default AdminDashboard;
