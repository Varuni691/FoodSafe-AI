
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const emptyForm = {
  vendorName: "",
  businessName: "",
  phone: "",
  address: "",
  licenseNumber: "",
  registrationStatus: "PENDING",
  hygieneRating: "0",
};

function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const userRole = user.role?.toUpperCase();

  const canManageVendors =
    userRole === "ADMIN" || userRole === "AUTHORITY";

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const fetchVendors = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/vendors");
      setVendors(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Fetch Vendors Error:", err);
      setError("Unable to load vendors. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const stats = useMemo(() => {
    const total = vendors.length;
    const active = vendors.filter(
      (vendor) => vendor.registrationStatus?.toUpperCase() === "ACTIVE"
    ).length;
    const pending = vendors.filter(
      (vendor) => vendor.registrationStatus?.toUpperCase() === "PENDING"
    ).length;
    const rejected = vendors.filter(
      (vendor) => vendor.registrationStatus?.toUpperCase() === "REJECTED"
    ).length;

    return { total, active, pending, rejected };
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return vendors.filter((vendor) => {
      const matchesSearch =
        vendor.vendorName?.toLowerCase().includes(searchText) ||
        vendor.businessName?.toLowerCase().includes(searchText) ||
        vendor.licenseNumber?.toLowerCase().includes(searchText) ||
        vendor.phone?.toLowerCase().includes(searchText) ||
        vendor.address?.toLowerCase().includes(searchText);

      const matchesStatus =
        filterStatus === "ALL" ||
        vendor.registrationStatus?.toUpperCase() === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [vendors, search, filterStatus]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAdd = () => {
    if (!canManageVendors) return;

    setFormData({ ...emptyForm });
    setEditingId(null);
    setMessage("");
    setShowDetails(false);
    setSelectedVendor(null);
    setShowForm(true);
  };

  const handleEdit = (vendor) => {
    if (!canManageVendors) return;

    setFormData({
      vendorName: vendor.vendorName || "",
      businessName: vendor.businessName || "",
      phone: vendor.phone || "",
      address: vendor.address || "",
      licenseNumber: vendor.licenseNumber || "",
      registrationStatus: vendor.registrationStatus || "PENDING",
      hygieneRating: String(vendor.hygieneRating ?? 0),
    });

    setEditingId(vendor.id);
    setMessage("");
    setShowDetails(false);
    setSelectedVendor(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!canManageVendors || saving) return;

    if (!formData.vendorName.trim()) {
      showMessage("Please enter the vendor name.", "error");
      return;
    }

    if (!/^\d{10}$/.test(formData.phone)) {
      showMessage("Please enter a valid 10-digit phone number.", "error");
      return;
    }

    const rating = Number(formData.hygieneRating);

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      showMessage("Hygiene rating must be between 0 and 5.", "error");
      return;
    }

    const vendorData = {
      ...formData,
      hygieneRating: rating,
    };

    try {
      setSaving(true);
      setMessage("");

      if (editingId !== null) {
        await api.put(`/vendors/${editingId}`, vendorData);
        showMessage("Vendor updated successfully!");
      } else {
        await api.post("/vendors", vendorData);
        showMessage("Vendor added successfully!");
      }

      closeForm();
      await fetchVendors();
    } catch (err) {
      console.error("Save Vendor Error:", err);

      const errorMessage =
        err.response?.data?.message ||
        "Unable to save vendor. Please check the entered details.";

      showMessage(errorMessage, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (vendorId) => {
    try {
      setMessage("");

      const response = await api.get(`/vendors/${vendorId}`);

      setSelectedVendor(response.data);
      setShowDetails(true);
      setShowForm(false);
    } catch (err) {
      console.error("View Vendor Error:", err);
      showMessage("Unable to fetch vendor details.", "error");
    }
  };

  const handleDelete = async (vendor) => {
    if (!canManageVendors) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${vendor.vendorName}?`
    );

    if (!confirmDelete) return;

    try {
      setMessage("");

      await api.delete(`/vendors/${vendor.id}`);

      showMessage("Vendor deleted successfully!");

      if (selectedVendor?.id === vendor.id) {
        setSelectedVendor(null);
        setShowDetails(false);
      }

      await fetchVendors();
    } catch (err) {
      console.error("Delete Vendor Error:", err);

      const errorMessage =
        err.response?.data?.message ||
        (err.response?.status === 409
          ? "Cannot delete vendor because related records exist."
          : "Unable to delete vendor. Please try again.");

      showMessage(errorMessage, "error");
    }
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
    setSelectedVendor(null);
  };

  const getStatusClass = (status) => {
    const normalized = status?.toLowerCase();

    if (normalized === "active") return "vendor-status-active";
    if (normalized === "pending") return "vendor-status-pending";
    if (normalized === "rejected") return "vendor-status-rejected";

    return "vendor-status-default";
  };

  return (
    <section className="vendors-page premium-vendors">
      <div className="vendors-header">
        <div>
          <span className="vendors-eyebrow">FOODSAFE / MANAGEMENT</span>
          <h1>Vendor Management</h1>
          <p>
            Monitor registrations, manage food businesses, and maintain
            vendor compliance records.
          </p>
        </div>

        <div className="vendors-header-actions">
          <button
            type="button"
            className="vendors-refresh-btn"
            onClick={fetchVendors}
            disabled={loading}
          >
            <span>↻</span> Refresh
          </button>

          {canManageVendors && (
            <button
              type="button"
              className="vendors-primary-btn"
              onClick={handleAdd}
            >
              <span>＋</span> Add Vendor
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className={`vendors-alert ${messageType}`} role="status">
          <span>{messageType === "error" ? "!" : "✓"}</span>
          {message}
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="vendors-alert error" role="alert">
          <span>!</span>
          {error}
          <button type="button" onClick={fetchVendors}>
            Try again
          </button>
        </div>
      )}

      <div className="vendors-stats-grid">
        <div className="vendors-stat-card">
          <div className="vendors-stat-icon total">▦</div>
          <div>
            <span>Total Vendors</span>
            <strong>{stats.total}</strong>
            <small>Registered businesses</small>
          </div>
        </div>

        <div className="vendors-stat-card">
          <div className="vendors-stat-icon active">✓</div>
          <div>
            <span>Active Vendors</span>
            <strong>{stats.active}</strong>
            <small>Approved registrations</small>
          </div>
        </div>

        <div className="vendors-stat-card">
          <div className="vendors-stat-icon pending">◷</div>
          <div>
            <span>Pending Review</span>
            <strong>{stats.pending}</strong>
            <small>Awaiting approval</small>
          </div>
        </div>

        <div className="vendors-stat-card">
          <div className="vendors-stat-icon rejected">!</div>
          <div>
            <span>Rejected</span>
            <strong>{stats.rejected}</strong>
            <small>Not approved</small>
          </div>
        </div>
      </div>

      {showForm && canManageVendors && (
        <div className="vendors-form-panel">
          <div className="vendors-panel-heading">
            <div>
              <span className="vendors-eyebrow">
                {editingId !== null ? "UPDATE RECORD" : "NEW REGISTRATION"}
              </span>
              <h2>{editingId !== null ? "Edit Vendor" : "Register a Vendor"}</h2>
              <p>Enter the business and registration information below.</p>
            </div>

            <button
              type="button"
              className="vendors-close-btn"
              onClick={closeForm}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="vendors-form-grid">
              <div className="vendors-field">
                <label htmlFor="vendorName">Vendor Name *</label>
                <input
                  id="vendorName"
                  type="text"
                  name="vendorName"
                  value={formData.vendorName}
                  onChange={handleChange}
                  placeholder="Enter vendor name"
                  required
                />
              </div>

              <div className="vendors-field">
                <label htmlFor="businessName">Business Name</label>
                <input
                  id="businessName"
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleChange}
                  placeholder="Enter business name"
                />
              </div>

              <div className="vendors-field">
                <label htmlFor="phone">Phone Number *</label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  maxLength="10"
                  inputMode="numeric"
                  required
                />
              </div>

              <div className="vendors-field">
                <label htmlFor="address">Business Address</label>
                <input
                  id="address"
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter business address"
                />
              </div>

              <div className="vendors-field">
                <label htmlFor="licenseNumber">FSSAI License Number</label>
                <input
                  id="licenseNumber"
                  type="text"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  placeholder="Enter license number"
                />
              </div>

              <div className="vendors-field">
                <label htmlFor="registrationStatus">Registration Status</label>
                <select
                  id="registrationStatus"
                  name="registrationStatus"
                  value={formData.registrationStatus}
                  onChange={handleChange}
                >
                  <option value="PENDING">Pending</option>
                  <option value="ACTIVE">Active</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              <div className="vendors-field">
                <label htmlFor="hygieneRating">Hygiene Rating (0–5)</label>
                <input
                  id="hygieneRating"
                  type="number"
                  name="hygieneRating"
                  value={formData.hygieneRating}
                  onChange={handleChange}
                  min="0"
                  max="5"
                  step="0.1"
                />
                <small>Enter a rating between 0 and 5.</small>
              </div>
            </div>

            <div className="vendors-form-footer">
              <button
                type="button"
                className="vendors-cancel-btn"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="vendors-primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Register Vendor"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="vendors-table-panel">
        <div className="vendors-table-heading">
          <div>
            <h2>Registered Vendors</h2>
            <p>
              {filteredVendors.length} of {vendors.length} vendors displayed
            </p>
          </div>
          <span className="vendors-record-label">
            {loading ? "Loading..." : `${vendors.length} RECORDS`}
          </span>
        </div>

        <div className="vendors-toolbar">
          <div className="vendors-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search vendor, business, phone or license..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="vendors-status-filter"
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
            aria-label="Filter vendors by registration status"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="vendors-state">
            <div className="vendors-spinner"></div>
            <p>Loading vendor records...</p>
          </div>
        ) : error ? (
          <div className="vendors-state">
            <p>Vendor records could not be loaded.</p>
            <button
              type="button"
              className="vendors-primary-btn"
              onClick={fetchVendors}
            >
              Retry
            </button>
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="vendors-state">
            <div className="vendors-empty-icon">⌕</div>
            <h3>No vendors found</h3>
            <p>
              {search || filterStatus !== "ALL"
                ? "Try changing your search or status filter."
                : "Vendor registrations will appear here."}
            </p>
            {(search || filterStatus !== "ALL") && (
              <button
                type="button"
                className="vendors-reset-btn"
                onClick={() => {
                  setSearch("");
                  setFilterStatus("ALL");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="vendors-table-wrap">
            <table className="vendors-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Business</th>
                  <th>Contact</th>
                  <th>FSSAI License</th>
                  <th>Status</th>
                  <th>Hygiene</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredVendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td>
                      <div className="vendors-identity">
                        <div className="vendors-avatar">
                          {(vendor.vendorName || "V")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div>
                          <strong>{vendor.vendorName || "Unnamed Vendor"}</strong>
                          <small>Vendor #{vendor.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="vendors-business-name">
                        {vendor.businessName || "—"}
                      </span>
                    </td>

                    <td>
                      <span>{vendor.phone || "—"}</span>
                    </td>

                    <td>
                      <span className="vendors-license">
                        {vendor.licenseNumber || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`vendors-status ${getStatusClass(
                          vendor.registrationStatus
                        )}`}
                      >
                        <span className="vendors-status-dot"></span>
                        {vendor.registrationStatus || "UNKNOWN"}
                      </span>
                    </td>

                    <td>
                      <div className="vendors-rating">
                        <span>★</span>
                        <strong>
                          {Number(vendor.hygieneRating ?? 0).toFixed(1)}
                        </strong>
                        <small>/ 5</small>
                      </div>
                    </td>

                    <td>
                      <div className="vendors-row-actions">
                        <button
                          type="button"
                          className="vendors-action-view"
                          onClick={() => handleView(vendor.id)}
                        >
                          View
                        </button>

                        {canManageVendors && (
                          <>
                            <button
                              type="button"
                              className="vendors-action-edit"
                              onClick={() => handleEdit(vendor)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="vendors-action-delete"
                              onClick={() => handleDelete(vendor)}
                              aria-label={`Delete ${vendor.vendorName}`}
                            >
                              ×
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showDetails && selectedVendor && (
        <div
          className="vendors-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseDetails();
            }
          }}
        >
          <div
            className="vendors-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vendor-details-title"
          >
            <div className="vendors-modal-header">
              <div>
                <span className="vendors-eyebrow">VENDOR PROFILE</span>
                <h2 id="vendor-details-title">Vendor Details</h2>
              </div>

              <button
                type="button"
                className="vendors-close-btn"
                onClick={handleCloseDetails}
                aria-label="Close vendor details"
              >
                ×
              </button>
            </div>

            <div className="vendors-profile-summary">
              <div className="vendors-profile-avatar">
                {(selectedVendor.vendorName || "V")
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <h3>{selectedVendor.vendorName || "Unnamed Vendor"}</h3>
                <p>{selectedVendor.businessName || "Business name not provided"}</p>
                <span
                  className={`vendors-status ${getStatusClass(
                    selectedVendor.registrationStatus
                  )}`}
                >
                  <span className="vendors-status-dot"></span>
                  {selectedVendor.registrationStatus || "UNKNOWN"}
                </span>
              </div>
            </div>

            <div className="vendors-details-grid">
              <div className="vendors-detail-item">
                <span>Vendor ID</span>
                <strong>#{selectedVendor.id}</strong>
              </div>

              <div className="vendors-detail-item">
                <span>Phone Number</span>
                <strong>{selectedVendor.phone || "Not provided"}</strong>
              </div>

              <div className="vendors-detail-item">
                <span>FSSAI License</span>
                <strong>{selectedVendor.licenseNumber || "Not provided"}</strong>
              </div>

              <div className="vendors-detail-item">
                <span>Hygiene Rating</span>
                <strong>
                  ★ {Number(selectedVendor.hygieneRating ?? 0).toFixed(1)} / 5
                </strong>
              </div>

              <div className="vendors-detail-item full">
                <span>Business Address</span>
                <strong>{selectedVendor.address || "Not provided"}</strong>
              </div>
            </div>

            <div className="vendors-modal-footer">
              {canManageVendors && (
                <button
                  type="button"
                  className="vendors-cancel-btn"
                  onClick={() => handleEdit(selectedVendor)}
                >
                  Edit Vendor
                </button>
              )}

              <button
                type="button"
                className="vendors-primary-btn"
                onClick={handleCloseDetails}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Vendors;
