import React, { useEffect, useState } from "react";
import {
  Store,
  Users,
  MessageCircle,
  Bell,
  Wallet,
  Truck,
  Clock,
  Package,
  Database,
  ShieldCheck,
  Save,
  UserPlus,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  activateStaffUser,
  createStaffUser,
  customersApi,
  deactivateStaffUser,
  getUsers,
  ordersApi,
  productsApi,
} from "../services/api";

const SETTINGS_STORAGE_KEY = "crm_settings_v1";

const settingsMenu = [
  { id: "profile", label: "Shop Profile", icon: Store },
  { id: "users", label: "Users & Roles", icon: Users },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "payments", label: "Payments & Credit", icon: Wallet },
  { id: "delivery", label: "Delivery", icon: Truck },
  { id: "automation", label: "Follow-up Automation", icon: Clock },
  { id: "products", label: "Products", icon: Package },
  { id: "backup", label: "Backup & Data", icon: Database },
  { id: "security", label: "Security", icon: ShieldCheck },
];

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function downloadCSV(filename, headers, rows) {
  const csvLines = [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF", csvLines], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      className={`setting-toggle ${checked ? "active" : ""}`}
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
    >
      <span />
    </button>
  );
}

function Field({ label, value, onChange, type = "text", placeholder = "" }) {
  return (
    <div className="setting-field">
      <label>{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SettingRow({ title, description, checked, onChange }) {
  return (
    <div className="setting-row">
      <div className="setting-row-info">
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

export default function Settings() {
  const initialSaved = loadSavedSettings();

  const [activeTab, setActiveTab] = useState("users");
  const [savedMessage, setSavedMessage] = useState("");

  const [profile, setProfile] = useState(
    initialSaved.profile || {
      shopName: "B. B. Nagrale & Sons",
      owner: "Shop Owner",
      phone: "",
      email: "",
      address: "",
      gstin: "",
    }
  );

  const [whatsapp, setWhatsapp] = useState(
    initialSaved.whatsapp || {
      number: "",
      orderConfirmation: true,
      dispatch: true,
      delivery: true,
      payment: true,
      reminders: true,
      startTime: "09:00",
      endTime: "20:00",
    }
  );

  const [notifications, setNotifications] = useState(
    initialSaved.notifications || {
      lateDelivery: true,
      overduePayment: true,
      failedMessage: true,
      newOrder: true,
      followup: true,
    }
  );

  const [payments, setPayments] = useState(
    initialSaved.payments || {
      creditPeriod: "30",
      reminderDays: "3, 7, 15",
      cash: true,
      upi: true,
      bank: true,
      cheque: true,
    }
  );

  const [delivery, setDelivery] = useState(
    initialSaved.delivery || {
      deliveryCharge: "0",
      slot1: "09:00 AM - 12:00 PM",
      slot2: "12:00 PM - 03:00 PM",
      slot3: "03:00 PM - 06:00 PM",
    }
  );

  const [automation, setAutomation] = useState(
    initialSaved.automation || {
      quotation2: true,
      quotation5: true,
      payment: true,
      inactive: true,
      inactiveDays: "60",
      maxMessages: "3",
    }
  );

  const [products, setProducts] = useState(
    initialSaved.products || {
      contractorPrice: true,
      gst: true,
      categories: "Cement, Steel, Plumbing, Electrical, Paints, Tools",
      units: "Bag, Kg, Ton, Piece, Bundle, Box, Metre, Litre, Set",
    }
  );

  const [security, setSecurity] = useState(
    initialSaved.security || {
      timeout: "30",
      activityLog: true,
    }
  );

  const [drivers, setDrivers] = useState(initialSaved.drivers || []);
  const [vehicles, setVehicles] = useState(initialSaved.vehicles || []);

  const [newDriver, setNewDriver] = useState("");
  const [newVehicle, setNewVehicle] = useState("");

  // Real CRM users (Owner & Staff) from backend
  const [crmUsers, setCrmUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userError, setUserError] = useState("");
  const [userSuccess, setUserSuccess] = useState("");
  const [staffForm, setStaffForm] = useState({
    name: "",
    username: "",
    password: "",
  });
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [exporting, setExporting] = useState("");

  const loadUsersList = async () => {
    try {
      setUsersLoading(true);
      setUserError("");
      const data = await getUsers();
      setCrmUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setUserError(err.message || "Failed to load user accounts");
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "users") {
      loadUsersList();
    }
  }, [activeTab]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setUserError("");
    setUserSuccess("");

    if (!staffForm.name.trim() || !staffForm.username.trim() || !staffForm.password) {
      setUserError("Name, username and password are required.");
      return;
    }

    if (staffForm.password.length < 8) {
      setUserError("Password must be at least 8 characters.");
      return;
    }

    try {
      setCreatingStaff(true);
      await createStaffUser({
        name: staffForm.name.trim(),
        username: staffForm.username.trim(),
        password: staffForm.password,
      });
      setStaffForm({ name: "", username: "", password: "" });
      setUserSuccess("Staff account created successfully.");
      await loadUsersList();
    } catch (err) {
      setUserError(err.message || "Failed to create staff account");
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleToggleStaffActive = async (user) => {
    setUserError("");
    setUserSuccess("");
    try {
      if (user.active) {
        await deactivateStaffUser(user.id);
        setUserSuccess(`Deactivated ${user.username}.`);
      } else {
        await activateStaffUser(user.id);
        setUserSuccess(`Activated ${user.username}.`);
      }
      await loadUsersList();
    } catch (err) {
      setUserError(err.message || "Failed to update staff status");
    }
  };

  const handleExportData = async (type) => {
    try {
      setExporting(type);
      if (type === "customers") {
        const res = await customersApi.getAll();
        const list = res.data || [];
        downloadCSV(
          "customers-export.csv",
          ["ID", "Name", "Phone", "Email", "City", "State", "Pincode", "Orders", "Total Spent"],
          list.map((c) => [
            c.id,
            c.name,
            c.phone,
            c.email,
            c.city,
            c.state,
            c.pincode,
            c.order_count,
            c.total_spent,
          ])
        );
      } else if (type === "orders") {
        const res = await ordersApi.getAll();
        const list = res.data || [];
        downloadCSV(
          "orders-export.csv",
          ["Order Number", "Customer", "Phone", "Status", "Payment Status", "Payment Method", "Total", "Created At"],
          list.map((o) => [
            o.order_number,
            o.customer_name,
            o.customer_phone,
            o.status,
            o.payment_status,
            o.payment_method,
            o.total,
            o.created_at,
          ])
        );
      } else if (type === "products") {
        const res = await productsApi.getAll();
        const list = res.data || [];
        downloadCSV(
          "products-export.csv",
          ["ID", "Name", "SKU", "Category", "Purchase Price", "Selling Price", "GST %", "Stock", "Low Stock Limit"],
          list.map((p) => [
            p.id,
            p.name,
            p.sku,
            p.category,
            p.purchase_price,
            p.selling_price,
            p.gst,
            p.stock,
            p.low_stock_limit,
          ])
        );
      }
    } catch (err) {
      alert(err.message || "Failed to export data.");
    } finally {
      setExporting("");
    }
  };

  const updateObject = (setter, key, value) => {
    setter((prev) => ({ ...prev, [key]: value }));
  };

  const saveSettings = () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        profile,
        whatsapp,
        notifications,
        payments,
        delivery,
        automation,
        products,
        security,
        drivers,
        vehicles,
      })
    );
    setSavedMessage("Settings saved successfully!");
    setTimeout(() => setSavedMessage(""), 3000);
  };

  const addDriver = () => {
    if (!newDriver.trim()) return;
    setDrivers([...drivers, newDriver.trim()]);
    setNewDriver("");
  };

  const addVehicle = () => {
    if (!newVehicle.trim()) return;
    setVehicles([...vehicles, newVehicle.trim()]);
    setNewVehicle("");
  };

  const deleteItem = (list, setter, index) => {
    setter(list.filter((_, i) => i !== index));
  };

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return (
          <>
            <div className="settings-section-header">
              <h2>Shop Profile</h2>
              <p>Manage your shop's basic information.</p>
            </div>

            <div className="settings-card">
              <div className="shop-logo-section">
                <div className="shop-logo">B</div>
                <div>
                  <h3>{profile.shopName || "B. B. Nagrale & Sons"}</h3>
                  <p>Owner-managed business identity</p>
                </div>
              </div>

              <div className="settings-form-grid">
                <Field
                  label="Shop Name"
                  value={profile.shopName}
                  onChange={(v) => updateObject(setProfile, "shopName", v)}
                />
                <Field
                  label="Owner Name"
                  value={profile.owner}
                  onChange={(v) => updateObject(setProfile, "owner", v)}
                />
                <Field
                  label="Phone Number"
                  value={profile.phone}
                  onChange={(v) => updateObject(setProfile, "phone", v)}
                  placeholder="+91"
                />
                <Field
                  label="Email Address"
                  value={profile.email}
                  onChange={(v) => updateObject(setProfile, "email", v)}
                  type="email"
                />
                <Field
                  label="GSTIN"
                  value={profile.gstin}
                  onChange={(v) => updateObject(setProfile, "gstin", v)}
                />
                <Field
                  label="Shop Address"
                  value={profile.address}
                  onChange={(v) => updateObject(setProfile, "address", v)}
                />
              </div>
            </div>
          </>
        );

      case "users":
        return (
          <>
            <div className="settings-section-header">
              <h2>Users &amp; Roles</h2>
              <p>
                Create staff login credentials and activate or deactivate staff
                access.
              </p>
            </div>

            <div className="settings-card">
              <h3>Add Staff Account</h3>
              <form className="staff-create-form" onSubmit={handleCreateStaff}>
                <div className="settings-form-grid">
                  <div className="setting-field">
                    <label>Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Amit Kulkarni"
                      value={staffForm.name}
                      onChange={(e) =>
                        setStaffForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="setting-field">
                    <label>Login Username</label>
                    <input
                      type="text"
                      placeholder="e.g. amit_staff"
                      value={staffForm.username}
                      onChange={(e) =>
                        setStaffForm((prev) => ({
                          ...prev,
                          username: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="inline-form">
                  <input
                    type="password"
                    placeholder="Initial password (min 8 characters)"
                    value={staffForm.password}
                    onChange={(e) =>
                      setStaffForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    minLength={8}
                    required
                  />
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={creatingStaff}
                  >
                    <UserPlus size={16} />{" "}
                    {creatingStaff ? "Creating..." : "Create Staff"}
                  </button>
                </div>
              </form>

              {userError && <div className="login-error">{userError}</div>}
              {userSuccess && <div className="save-success">{userSuccess}</div>}
            </div>

            <div className="settings-card">
              <h3>CRM Accounts ({crmUsers.length})</h3>
              {usersLoading ? (
                <p className="settings-description">Loading user accounts...</p>
              ) : crmUsers.length === 0 ? (
                <p className="settings-description">No users found.</p>
              ) : (
                crmUsers.map((account) => (
                  <div className="setting-row" key={account.id}>
                    <div className="setting-row-info">
                      <h4>
                        {account.name}{" "}
                        <span className="user-username-tag">
                          @{account.username}
                        </span>
                      </h4>
                      <p>
                        Role:{" "}
                        <strong>
                          {account.role === "owner" ? "Owner" : "Staff"}
                        </strong>{" "}
                        · Status:{" "}
                        <span
                          className={
                            account.active ? "status-text-active" : "status-text-inactive"
                          }
                        >
                          {account.active ? "Active" : "Deactivated"}
                        </span>
                      </p>
                    </div>
                    {account.role === "staff" && (
                      <button
                        type="button"
                        className={
                          account.active ? "secondary-btn" : "primary-btn"
                        }
                        onClick={() => handleToggleStaffActive(account)}
                      >
                        {account.active ? (
                          <>
                            <UserX size={15} /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck size={15} /> Activate
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        );

      case "whatsapp":
        return (
          <>
            <div className="settings-section-header">
              <h2>WhatsApp Settings</h2>
              <p>Configure WhatsApp communication and automatic messages.</p>
            </div>

            <div className="settings-card">
              <Field
                label="WhatsApp Business Number"
                value={whatsapp.number}
                onChange={(v) => updateObject(setWhatsapp, "number", v)}
                placeholder="+91 XXXXX XXXXX"
              />

              <div className="settings-note">
                Automatic messaging requires WhatsApp Business API configuration.
              </div>

              <h3 className="sub-heading">Automatic Messages</h3>

              <SettingRow
                title="Order Confirmation"
                description="Send a WhatsApp message when an order is confirmed."
                checked={whatsapp.orderConfirmation}
                onChange={(v) => updateObject(setWhatsapp, "orderConfirmation", v)}
              />

              <SettingRow
                title="Dispatch Update"
                description="Notify customers when their goods are dispatched."
                checked={whatsapp.dispatch}
                onChange={(v) => updateObject(setWhatsapp, "dispatch", v)}
              />

              <SettingRow
                title="Delivery Confirmation"
                description="Notify customers after delivery."
                checked={whatsapp.delivery}
                onChange={(v) => updateObject(setWhatsapp, "delivery", v)}
              />

              <SettingRow
                title="Payment Confirmation"
                description="Send a payment confirmation message."
                checked={whatsapp.payment}
                onChange={(v) => updateObject(setWhatsapp, "payment", v)}
              />

              <SettingRow
                title="Payment Reminders"
                description="Send automated reminders for pending payments."
                checked={whatsapp.reminders}
                onChange={(v) => updateObject(setWhatsapp, "reminders", v)}
              />
            </div>

            <div className="settings-card">
              <h3>Message Sending Hours</h3>
              <p className="settings-description">
                Automatic WhatsApp messages will only be sent during these hours.
              </p>

              <div className="settings-form-grid">
                <Field
                  label="Start Time"
                  type="time"
                  value={whatsapp.startTime}
                  onChange={(v) => updateObject(setWhatsapp, "startTime", v)}
                />
                <Field
                  label="End Time"
                  type="time"
                  value={whatsapp.endTime}
                  onChange={(v) => updateObject(setWhatsapp, "endTime", v)}
                />
              </div>
            </div>
          </>
        );

      case "notifications":
        return (
          <>
            <div className="settings-section-header">
              <h2>Notifications</h2>
              <p>Choose which events require an alert.</p>
            </div>

            <div className="settings-card">
              <SettingRow
                title="New Order"
                description="Alert when a new order is created."
                checked={notifications.newOrder}
                onChange={(v) => updateObject(setNotifications, "newOrder", v)}
              />

              <SettingRow
                title="Late Deliveries"
                description="Alert when deliveries are overdue."
                checked={notifications.lateDelivery}
                onChange={(v) => updateObject(setNotifications, "lateDelivery", v)}
              />

              <SettingRow
                title="Overdue Payments"
                description="Alert for pending and overdue payments."
                checked={notifications.overduePayment}
                onChange={(v) => updateObject(setNotifications, "overduePayment", v)}
              />

              <SettingRow
                title="WhatsApp Failures"
                description="Alert when an automatic WhatsApp message fails."
                checked={notifications.failedMessage}
                onChange={(v) => updateObject(setNotifications, "failedMessage", v)}
              />

              <SettingRow
                title="Follow-up Tasks"
                description="Notify about upcoming and overdue follow-ups."
                checked={notifications.followup}
                onChange={(v) => updateObject(setNotifications, "followup", v)}
              />
            </div>
          </>
        );

      case "payments":
        return (
          <>
            <div className="settings-section-header">
              <h2>Payments &amp; Credit</h2>
              <p>Manage payment methods and credit defaults.</p>
            </div>

            <div className="settings-card">
              <div className="settings-form-grid">
                <Field
                  label="Default Credit Period (Days)"
                  value={payments.creditPeriod}
                  onChange={(v) => updateObject(setPayments, "creditPeriod", v)}
                  type="number"
                />
                <Field
                  label="Payment Reminder Days"
                  value={payments.reminderDays}
                  onChange={(v) => updateObject(setPayments, "reminderDays", v)}
                  placeholder="3, 7, 15"
                />
              </div>

              <h3 className="sub-heading">Payment Methods</h3>

              <SettingRow
                title="Cash"
                description="Accept cash payments."
                checked={payments.cash}
                onChange={(v) => updateObject(setPayments, "cash", v)}
              />

              <SettingRow
                title="UPI"
                description="Accept UPI payments."
                checked={payments.upi}
                onChange={(v) => updateObject(setPayments, "upi", v)}
              />

              <SettingRow
                title="Bank Transfer"
                description="Accept bank transfers."
                checked={payments.bank}
                onChange={(v) => updateObject(setPayments, "bank", v)}
              />

              <SettingRow
                title="Cheque"
                description="Accept cheque payments."
                checked={payments.cheque}
                onChange={(v) => updateObject(setPayments, "cheque", v)}
              />
            </div>
          </>
        );

      case "delivery":
        return (
          <>
            <div className="settings-section-header">
              <h2>Delivery Settings</h2>
              <p>Manage drivers, vehicles and delivery slots.</p>
            </div>

            <div className="settings-card">
              <h3>Drivers</h3>
              <div className="inline-form">
                <input
                  placeholder="Driver name"
                  value={newDriver}
                  onChange={(e) => setNewDriver(e.target.value)}
                />
                <button type="button" className="primary-btn" onClick={addDriver}>
                  <UserPlus size={16} /> Add Driver
                </button>
              </div>

              {drivers.map((driver, i) => (
                <div className="setting-row" key={i}>
                  <div className="setting-row-info">
                    <h4>{driver}</h4>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => deleteItem(drivers, setDrivers, i)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>

            <div className="settings-card">
              <h3>Vehicles</h3>
              <div className="inline-form">
                <input
                  placeholder="Vehicle number"
                  value={newVehicle}
                  onChange={(e) => setNewVehicle(e.target.value)}
                />
                <button type="button" className="primary-btn" onClick={addVehicle}>
                  <Truck size={16} /> Add Vehicle
                </button>
              </div>

              {vehicles.map((vehicle, i) => (
                <div className="setting-row" key={i}>
                  <div className="setting-row-info">
                    <h4>{vehicle}</h4>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => deleteItem(vehicles, setVehicles, i)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>

            <div className="settings-card">
              <h3>Delivery Defaults</h3>
              <Field
                label="Default Delivery Charge (₹)"
                type="number"
                value={delivery.deliveryCharge}
                onChange={(v) => updateObject(setDelivery, "deliveryCharge", v)}
              />

              <div className="settings-form-grid">
                <Field
                  label="Slot 1"
                  value={delivery.slot1}
                  onChange={(v) => updateObject(setDelivery, "slot1", v)}
                />
                <Field
                  label="Slot 2"
                  value={delivery.slot2}
                  onChange={(v) => updateObject(setDelivery, "slot2", v)}
                />
                <Field
                  label="Slot 3"
                  value={delivery.slot3}
                  onChange={(v) => updateObject(setDelivery, "slot3", v)}
                />
              </div>
            </div>
          </>
        );

      case "automation":
        return (
          <>
            <div className="settings-section-header">
              <h2>Follow-up Automation</h2>
              <p>Manage automatic follow-up rules and timings.</p>
            </div>

            <div className="settings-card">
              <SettingRow
                title="Quotation Reminder – 2 Days"
                description="Follow up on unanswered quotations after 2 days."
                checked={automation.quotation2}
                onChange={(v) => updateObject(setAutomation, "quotation2", v)}
              />

              <SettingRow
                title="Quotation Reminder – 5 Days"
                description="Follow up again after 5 days."
                checked={automation.quotation5}
                onChange={(v) => updateObject(setAutomation, "quotation5", v)}
              />

              <SettingRow
                title="Payment Follow-ups"
                description="Enable reminders for pending and overdue payments."
                checked={automation.payment}
                onChange={(v) => updateObject(setAutomation, "payment", v)}
              />

              <SettingRow
                title="Inactive Customer Follow-up"
                description="Create tasks for customers who haven't purchased recently."
                checked={automation.inactive}
                onChange={(v) => updateObject(setAutomation, "inactive", v)}
              />

              <div className="settings-form-grid">
                <Field
                  label="Inactive Customer Days"
                  type="number"
                  value={automation.inactiveDays}
                  onChange={(v) => updateObject(setAutomation, "inactiveDays", v)}
                />
                <Field
                  label="Maximum Messages Per Customer / Week"
                  type="number"
                  value={automation.maxMessages}
                  onChange={(v) => updateObject(setAutomation, "maxMessages", v)}
                />
              </div>
            </div>
          </>
        );

      case "products":
        return (
          <>
            <div className="settings-section-header">
              <h2>Product Settings</h2>
              <p>Manage default units, GST and pricing preferences.</p>
            </div>

            <div className="settings-card">
              <Field
                label="Product Categories"
                value={products.categories}
                onChange={(v) => updateObject(setProducts, "categories", v)}
              />

              <Field
                label="Units"
                value={products.units}
                onChange={(v) => updateObject(setProducts, "units", v)}
              />

              <SettingRow
                title="Contractor Price"
                description="Enable a second rate for contractor customers."
                checked={products.contractorPrice}
                onChange={(v) => updateObject(setProducts, "contractorPrice", v)}
              />

              <SettingRow
                title="GST Calculation"
                description="Enable GST calculation on orders and quotations."
                checked={products.gst}
                onChange={(v) => updateObject(setProducts, "gst", v)}
              />
            </div>
          </>
        );

      case "backup":
        return (
          <>
            <div className="settings-section-header">
              <h2>Backup &amp; Data Management</h2>
              <p>Export your CRM data to CSV.</p>
            </div>

            <div className="settings-card">
              <div className="backup-status">
                <Database size={28} color="#2563eb" />
                <div>
                  <h3>Database Connected</h3>
                  <p>Your CRM data is backed by PostgreSQL.</p>
                </div>
              </div>
            </div>

            <div className="settings-card">
              <h3>Data Export</h3>
              <p className="settings-description">
                Download live business records as CSV files.
              </p>

              <div className="export-grid">
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportData("customers")}
                >
                  {exporting === "customers" ? "Exporting..." : "Export Customers"}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportData("orders")}
                >
                  {exporting === "orders" ? "Exporting..." : "Export Orders"}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportData("products")}
                >
                  {exporting === "products" ? "Exporting..." : "Export Products"}
                </button>
              </div>
            </div>
          </>
        );

      case "security":
        return (
          <>
            <div className="settings-section-header">
              <h2>Security</h2>
              <p>Manage account security and session preferences.</p>
            </div>

            <div className="settings-card">
              <Field
                label="Session Timeout (Minutes)"
                type="number"
                value={security.timeout}
                onChange={(v) => updateObject(setSecurity, "timeout", v)}
              />

              <SettingRow
                title="Activity Log"
                description="Record user activity, price changes and payment edits."
                checked={security.activityLog}
                onChange={(v) => updateObject(setSecurity, "activityLog", v)}
              />

              <div className="settings-note">
                JWT authentication, bcrypt password hashing, and Owner/Staff role
                permissions are enforced by the backend server.
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  const activeLabel = settingsMenu.find((item) => item.id === activeTab)?.label;

  return (
    <div className="settings-page">
      <div className="settings-page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your shop, staff users and system preferences.</p>
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-nav">
          {settingsMenu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className={`settings-nav-item ${
                  activeTab === item.id ? "selected" : ""
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="settings-main">
          <div className="settings-main-top">
            <span>{activeLabel}</span>
          </div>

          {renderContent()}

          {activeTab !== "users" && activeTab !== "backup" && (
            <div className="settings-save-area">
              {savedMessage && (
                <span className="save-success">{savedMessage}</span>
              )}
              <button
                type="button"
                className="primary-btn save-btn"
                onClick={saveSettings}
              >
                <Save size={17} /> Save Settings
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
