
import { useEffect, useState } from "react";
import api from "../services/api";

function Inspection() {
    const [inspectionList, setInspectionList] = useState([]);
    const [vendorList, setVendorList] = useState([]);
    const [inspectorList, setInspectorList] = useState([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("ALL");

    const [selectedInspection, setSelectedInspection] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [inspectorEditingId, setInspectorEditingId] = useState(null);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("info");

    const [formData, setFormData] = useState({
        vendorId: "",
        inspectorId: "",
        inspectionDate: "",
        observations: "",
        hygieneScore: "",
        status: "SCHEDULED"
    });

    const [inspectorForm, setInspectorForm] = useState({
        observations: "",
        hygieneScore: "",
        status: "SCHEDULED"
    });

    // Read the logged-in user's role safely.
    let currentUser = {};

    try {
        currentUser = JSON.parse(
            sessionStorage.getItem("user") || "{}"
        );
    } catch (error) {
        console.error("Unable to read user details:", error);
    }

    const role = (currentUser.role || "")
        .replace("ROLE_", "")
        .toUpperCase();

    const isInspector = role === "INSPECTOR";

    const getRecords = (data) => {
        if (Array.isArray(data)) return data;
        return data?.value || [];
    };

    const showMessage = (text, type = "info") => {
        setMessage(text);
        setMessageType(type);
    };

    const isValidScore = (score) => {
        if (score === "") return false;

        const value = Number(score);

        return (
            Number.isFinite(value) &&
            value >= 0 &&
            value <= 100
        );
    };

    // Fetch inspection records.
    const fetchInspections = async () => {
        try {
            const response = await api.get(
                isInspector
                    ? "/inspections/my"
                    : "/inspections"
            );

            const records = getRecords(response.data);

            setInspectionList(records);

            return records;
        } catch (error) {
            console.error("Inspection loading error:", error);

            showMessage(
                "Unable to load inspection records. Please try again.",
                "error"
            );

            return [];
        }
    };

    // Fetch vendors for Admin and Authority.
    const fetchVendors = async () => {
        try {
            const response = await api.get("/vendors");

            setVendorList(getRecords(response.data));
        } catch (error) {
            console.error("Vendor loading error:", error);

            showMessage("Unable to load vendors.", "error");
        }
    };

    // Fetch registered inspectors.
    const fetchInspectors = async () => {
        try {
            const response = await api.get(
                "/inspections/inspectors"
            );

            setInspectorList(getRecords(response.data));
        } catch (error) {
            console.error("Inspector loading error:", error);

            showMessage(
                "Unable to load inspector accounts.",
                "error"
            );
        }
    };

    // Load all page data.
    const loadPageData = async () => {
        setLoading(true);
        setMessage("");

        try {
            const requests = [fetchInspections()];

            if (!isInspector) {
                requests.push(fetchVendors());
                requests.push(fetchInspectors());
            }

            await Promise.all(requests);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPageData();
    }, []);

    // Main form input handler.
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Inspector form input handler.
    const handleInspectorChange = (e) => {
        const { name, value } = e.target;

        setInspectorForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Reset Admin/Authority form.
    const resetForm = () => {
        setFormData({
            vendorId: "",
            inspectorId: "",
            inspectionDate: "",
            observations: "",
            hygieneScore: "",
            status: "SCHEDULED"
        });

        setEditingId(null);
    };

    // Reset Inspector form.
    const resetInspectorForm = () => {
        setInspectorForm({
            observations: "",
            hygieneScore: "",
            status: "SCHEDULED"
        });

        setInspectorEditingId(null);
    };

    // Schedule or update an inspection.
    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");

        if (isInspector) {
            showMessage(
                "You do not have permission to schedule inspections.",
                "error"
            );
            return;
        }

        if (!formData.vendorId || !formData.inspectorId) {
            showMessage(
                "Please select a vendor and inspector.",
                "error"
            );
            return;
        }

        if (!isValidScore(formData.hygieneScore)) {
            showMessage(
                "Hygiene score must be a valid number between 0 and 100.",
                "error"
            );
            return;
        }

        if (!formData.inspectionDate) {
            showMessage(
                "Please select an inspection date.",
                "error"
            );
            return;
        }

        if (!formData.observations.trim()) {
            showMessage(
                "Please enter inspection observations.",
                "error"
            );
            return;
        }

        const inspectionData = {
            vendor: {
                id: Number(formData.vendorId)
            },
            assignedInspector: {
                id: Number(formData.inspectorId)
            },
            inspectionDate: formData.inspectionDate,
            observations: formData.observations.trim(),
            hygieneScore: Number(formData.hygieneScore),
            status: formData.status
        };

        try {
            setSaving(true);

            if (editingId) {
                await api.put(
                    `/inspections/${editingId}`,
                    inspectionData
                );

                showMessage(
                    "Inspection updated successfully!",
                    "success"
                );
            } else {
                await api.post(
                    "/inspections",
                    inspectionData
                );

                showMessage(
                    "Inspection scheduled and inspector assigned successfully!",
                    "success"
                );
            }

            resetForm();
            setSelectedInspection(null);

            await fetchInspections();
        } catch (error) {
            console.error("Inspection save error:", error);

            showMessage(
                error.response?.data?.message ||
                "Unable to save inspection. Please check the entered details.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // Load inspection details into the Admin edit form.
    const handleEdit = (item) => {
        if (isInspector) return;

        setEditingId(item.id);

        setFormData({
            vendorId: item.vendor?.id || "",
            inspectorId: item.assignedInspector?.id || "",
            inspectionDate: item.inspectionDate || "",
            observations: item.observations || "",
            hygieneScore: item.hygieneScore ?? "",
            status: item.status || "SCHEDULED"
        });

        setSelectedInspection(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Load inspection into the Inspector update form.
    const handleInspectorEdit = (item) => {
        if (!isInspector) return;

        setInspectorEditingId(item.id);

        setInspectorForm({
            observations: item.observations || "",
            hygieneScore: item.hygieneScore ?? "",
            status: item.status || "SCHEDULED"
        });

        setSelectedInspection(null);
        setMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Inspector submits findings through the secure endpoint.
    const handleInspectorSubmit = async (e) => {
        e.preventDefault();

        setMessage("");

        if (inspectorEditingId === null) {
            showMessage(
                "Please select an inspection to update.",
                "error"
            );
            return;
        }

        if (!isValidScore(inspectorForm.hygieneScore)) {
            showMessage(
                "Hygiene score must be a valid number between 0 and 100.",
                "error"
            );
            return;
        }

        if (!inspectorForm.observations.trim()) {
            showMessage(
                "Please enter inspection observations.",
                "error"
            );
            return;
        }

        try {
            setSaving(true);

            const response = await api.put(
                `/inspections/${inspectorEditingId}/inspector-update`,
                {
                    observations: inspectorForm.observations.trim(),
                    hygieneScore: Number(
                        inspectorForm.hygieneScore
                    ),
                    status: inspectorForm.status
                }
            );

            const latestRecords = await fetchInspections();

            const latestInspection = latestRecords.find(
                (item) => item.id === inspectorEditingId
            );

            setSelectedInspection(
                latestInspection || response.data
            );

            resetInspectorForm();

            showMessage(
                "Your inspection has been updated successfully!",
                "success"
            );
        } catch (error) {
            console.error("Inspector update error:", error);

            showMessage(
                error.response?.data?.message ||
                "Unable to update inspection. Please try again.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete inspection.
    const handleDelete = async (id) => {
        if (isInspector) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this inspection?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/inspections/${id}`);

            showMessage(
                "Inspection deleted successfully!",
                "success"
            );

            setSelectedInspection(null);

            await fetchInspections();
        } catch (error) {
            console.error("Inspection delete error:", error);

            showMessage(
                error.response?.data?.message ||
                "Unable to delete inspection.",
                "error"
            );
        }
    };

    // Search and filter inspections.
    const filteredInspections = inspectionList.filter((item) => {
        const searchText = search.toLowerCase().trim();

        const inspectorName = (
            item.assignedInspector?.fullName ||
            item.inspectorName ||
            ""
        ).toLowerCase();

        const vendorName = (
            item.vendor?.vendorName || ""
        ).toLowerCase();

        const businessName = (
            item.vendor?.businessName || ""
        ).toLowerCase();

        const matchesSearch =
            String(item.id).includes(searchText) ||
            inspectorName.includes(searchText) ||
            vendorName.includes(searchText) ||
            businessName.includes(searchText);

        const matchesStatus =
            filterStatus === "ALL" ||
            item.status === filterStatus;

        return matchesSearch && matchesStatus;
    });

    // Dashboard statistics.
    const totalCount = inspectionList.length;

    const pendingCount = inspectionList.filter(
        (item) => item.status === "SCHEDULED"
    ).length;

    const inProgressCount = inspectionList.filter(
        (item) => item.status === "IN_PROGRESS"
    ).length;

    const completedCount = inspectionList.filter(
        (item) => item.status === "COMPLETED"
    ).length;

    const failedCount = inspectionList.filter(
        (item) => item.status === "FAILED"
    ).length;

    // Status styling.
    const statusClass = (status) =>
        `inspection-status status-${(
            status || "unknown"
        ).toLowerCase()}`;

    return (
        <div className="page-container inspection-page">

            {/* PAGE HEADER */}
            <div className="inspection-heading">
                <div>
                    <span className="inspection-eyebrow">
                        FOOD SAFETY OPERATIONS
                    </span>

                    <h1>
                        {isInspector
                            ? "My Assigned Inspections"
                            : "Inspection Management"}
                    </h1>

                    <p>
                        {isInspector
                            ? "Review your assigned visits and submit inspection findings."
                            : "Plan inspections, assign inspectors and monitor hygiene performance."}
                    </p>
                </div>

                <button
                    className="inspection-refresh"
                    onClick={loadPageData}
                    disabled={loading}
                    type="button"
                >
                    <span>↻</span>
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* FEEDBACK MESSAGE */}
            {message && (
                <div
                    className={`inspection-message ${messageType}`}
                    role="status"
                    aria-live="polite"
                >
                    <span>
                        {messageType === "success"
                            ? "✓"
                            : messageType === "error"
                                ? "!"
                                : "ⓘ"}
                    </span>

                    <p>{message}</p>

                    <button
                        type="button"
                        onClick={() => setMessage("")}
                        aria-label="Dismiss message"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="inspection-stats">

                <div className="inspection-stat">
                    <span className="inspection-stat-icon">
                        ▤
                    </span>
                    <div>
                        <small>Total inspections</small>
                        <strong>{totalCount}</strong>
                    </div>
                </div>

                <div className="inspection-stat">
                    <span className="inspection-stat-icon stat-amber">
                        ◷
                    </span>
                    <div>
                        <small>Scheduled</small>
                        <strong>{pendingCount}</strong>
                    </div>
                </div>

                <div className="inspection-stat">
                    <span className="inspection-stat-icon stat-blue">
                        ↻
                    </span>
                    <div>
                        <small>In progress</small>
                        <strong>{inProgressCount}</strong>
                    </div>
                </div>

                <div className="inspection-stat">
                    <span className="inspection-stat-icon stat-green">
                        ✓
                    </span>
                    <div>
                        <small>Completed</small>
                        <strong>{completedCount}</strong>
                    </div>
                </div>

                <div className="inspection-stat">
                    <span className="inspection-stat-icon stat-red">
                        !
                    </span>
                    <div>
                        <small>Failed</small>
                        <strong>{failedCount}</strong>
                    </div>
                </div>

            </div>

            {/* INSPECTOR UPDATE FORM */}
            {isInspector && inspectorEditingId !== null && (
                <section className="inspection-panel">

                    <div className="inspection-panel-heading">
                        <div>
                            <span className="inspection-eyebrow">
                                INSPECTOR WORKSPACE
                            </span>

                            <h2>
                                Update inspection #{inspectorEditingId}
                            </h2>

                            <p>
                                Submit your observations and hygiene assessment.
                            </p>
                        </div>

                        <span className="inspection-form-tag">
                            Assigned task
                        </span>
                    </div>

                    <form
                        className="inspection-form"
                        onSubmit={handleInspectorSubmit}
                    >
                        <div className="inspection-field full">
                            <label htmlFor="inspector-observations">
                                Inspection observations
                            </label>

                            <textarea
                                id="inspector-observations"
                                name="observations"
                                value={inspectorForm.observations}
                                onChange={handleInspectorChange}
                                maxLength="1000"
                                rows="4"
                                placeholder="Describe the hygiene conditions and observations..."
                                required
                            />

                            <small className="inspection-hint">
                                {inspectorForm.observations.length}/1000 characters
                            </small>
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspector-score">
                                Hygiene score (0–100)
                            </label>

                            <input
                                id="inspector-score"
                                type="number"
                                name="hygieneScore"
                                value={inspectorForm.hygieneScore}
                                onChange={handleInspectorChange}
                                min="0"
                                max="100"
                                step="0.01"
                                placeholder="e.g. 85"
                                required
                            />
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspector-status">
                                Inspection status
                            </label>

                            <select
                                id="inspector-status"
                                name="status"
                                value={inspectorForm.status}
                                onChange={handleInspectorChange}
                                required
                            >
                                <option value="SCHEDULED">Scheduled</option>
                                <option value="IN_PROGRESS">In progress</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="FAILED">Failed</option>
                            </select>
                        </div>

                        <div className="inspection-form-actions">
                            <button
                                className="inspection-primary"
                                type="submit"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save inspection"}
                            </button>

                            <button
                                className="inspection-secondary"
                                type="button"
                                onClick={resetInspectorForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* ADMIN / AUTHORITY SCHEDULING FORM */}
            {!isInspector && (
                <section className="inspection-panel">

                    <div className="inspection-panel-heading">
                        <div>
                            <span className="inspection-eyebrow">
                                {editingId ? "EDIT RECORD" : "INSPECTION PLANNING"}
                            </span>

                            <h2>
                                {editingId
                                    ? `Update inspection #${editingId}`
                                    : "Schedule a new inspection"}
                            </h2>

                            <p>
                                Choose a vendor, assign an inspector and enter inspection details.
                            </p>
                        </div>

                        <span className="inspection-form-tag">
                            {editingId ? "Editing" : "New schedule"}
                        </span>
                    </div>

                    <form
                        className="inspection-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="inspection-field">
                            <label htmlFor="inspection-vendor">
                                Vendor
                            </label>

                            <select
                                id="inspection-vendor"
                                name="vendorId"
                                value={formData.vendorId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select a vendor</option>

                                {vendorList.map((vendor) => (
                                    <option
                                        key={vendor.id}
                                        value={vendor.id}
                                    >
                                        {vendor.vendorName} (ID: {vendor.id})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspection-inspector">
                                Assign inspector
                            </label>

                            <select
                                id="inspection-inspector"
                                name="inspectorId"
                                value={formData.inspectorId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select registered inspector
                                </option>

                                {inspectorList.map((inspector) => (
                                    <option
                                        key={inspector.id}
                                        value={inspector.id}
                                    >
                                        {inspector.fullName} ({inspector.email})
                                    </option>
                                ))}
                            </select>

                            {inspectorList.length === 0 && (
                                <small className="inspection-hint">
                                    No inspector accounts found. Create an Inspector account first.
                                </small>
                            )}
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspection-date">
                                Inspection date
                            </label>

                            <input
                                id="inspection-date"
                                type="date"
                                name="inspectionDate"
                                value={formData.inspectionDate}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspection-score">
                                Hygiene score (0–100)
                            </label>

                            <input
                                id="inspection-score"
                                type="number"
                                name="hygieneScore"
                                value={formData.hygieneScore}
                                onChange={handleChange}
                                min="0"
                                max="100"
                                step="0.01"
                                placeholder="Enter score"
                                required
                            />
                        </div>

                        <div className="inspection-field">
                            <label htmlFor="inspection-status">
                                Inspection status
                            </label>

                            <select
                                id="inspection-status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                required
                            >
                                <option value="SCHEDULED">Scheduled</option>
                                <option value="IN_PROGRESS">In progress</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="FAILED">Failed</option>
                            </select>
                        </div>

                        <div className="inspection-field full">
                            <label htmlFor="inspection-observations">
                                Observations
                            </label>

                            <textarea
                                id="inspection-observations"
                                name="observations"
                                value={formData.observations}
                                onChange={handleChange}
                                maxLength="1000"
                                rows="3"
                                placeholder="Enter inspection observations..."
                                required
                            />

                            <small className="inspection-hint">
                                {formData.observations.length}/1000 characters
                            </small>
                        </div>

                        <div className="inspection-form-actions">
                            <button
                                className="inspection-primary"
                                type="submit"
                                disabled={saving || inspectorList.length === 0}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update inspection"
                                        : "Schedule inspection"}
                            </button>

                            {editingId && (
                                <button
                                    className="inspection-secondary"
                                    type="button"
                                    onClick={resetForm}
                                    disabled={saving}
                                >
                                    Cancel edit
                                </button>
                            )}
                        </div>
                    </form>
                </section>
            )}

            {/* INSPECTION RECORDS */}
            <section className="inspection-records">

                <div className="inspection-records-heading">
                    <div>
                        <span className="inspection-eyebrow">
                            RECORDS OVERVIEW
                        </span>

                        <h2>
                            {isInspector
                                ? "Your inspection assignments"
                                : "All inspections"}
                        </h2>

                        <p>
                            Search and review inspection activity.
                        </p>
                    </div>

                    <span className="inspection-count">
                        {filteredInspections.length} records
                    </span>
                </div>

                {/* SEARCH AND FILTER */}
                <div className="inspection-toolbar">

                    <div className="inspection-search">
                        <span>⌕</span>

                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by ID, inspector or vendor..."
                            aria-label="Search inspections"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        aria-label="Filter by status"
                    >
                        <option value="ALL">All statuses</option>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="IN_PROGRESS">In progress</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="FAILED">Failed</option>
                    </select>
                </div>

                {/* LOADING STATE */}
                {loading ? (
                    <div className="inspection-empty">
                        <div className="inspection-loader"></div>
                        <p>Loading inspection records...</p>
                    </div>
                ) : filteredInspections.length === 0 ? (

                    /* EMPTY STATE */
                    <div className="inspection-empty">
                        <span className="inspection-empty-icon">▤</span>
                        <h3>No inspections found</h3>
                        <p>
                            Try changing your search or status filter.
                        </p>
                    </div>

                ) : (

                    /* INSPECTION TABLE */
                    <div className="inspection-table-wrap">
                        <table className="inspection-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Vendor</th>

                                    {!isInspector && (
                                        <th>Inspector</th>
                                    )}

                                    <th>Date</th>
                                    <th>Hygiene score</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredInspections.map((item) => (
                                    <tr key={item.id}>

                                        <td>
                                            <span className="inspection-id">
                                                #{item.id}
                                            </span>
                                        </td>

                                        <td>
                                            <strong>
                                                {item.vendor?.vendorName || "Vendor"}
                                            </strong>

                                            <small className="inspection-subcell">
                                                ID: {item.vendor?.id || "-"}
                                            </small>
                                        </td>

                                        {!isInspector && (
                                            <td>
                                                {item.assignedInspector?.fullName ||
                                                    item.inspectorName ||
                                                    "Not assigned"}
                                            </td>
                                        )}

                                        <td>
                                            {item.inspectionDate || "-"}
                                        </td>

                                        <td>
                                            <strong>
                                                {item.hygieneScore ?? "-"}
                                            </strong>

                                            <small className="inspection-subcell">
                                                out of 100
                                            </small>
                                        </td>

                                        <td>
                                            <span className={statusClass(item.status)}>
                                                {(item.status || "UNKNOWN").replaceAll("_", " ")}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="inspection-actions">

                                                <button
                                                    className="inspection-view-btn"
                                                    type="button"
                                                    onClick={() => setSelectedInspection(item)}
                                                >
                                                    View
                                                </button>

                                                <button
                                                    className="inspection-edit-btn"
                                                    type="button"
                                                    onClick={() =>
                                                        isInspector
                                                            ? handleInspectorEdit(item)
                                                            : handleEdit(item)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                {!isInspector && (
                                                    <button
                                                        className="inspection-delete-btn"
                                                        type="button"
                                                        onClick={() => handleDelete(item.id)}
                                                    >
                                                        Delete
                                                    </button>
                                                )}

                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* INSPECTION DETAILS MODAL */}
            {selectedInspection && (
                <div
                    className="inspection-modal-backdrop"
                    onClick={() => setSelectedInspection(null)}
                >
                    <section
                        className="inspection-detail-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="inspection-detail-title"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="inspection-modal-heading">
                            <div>
                                <span className="inspection-eyebrow">
                                    RECORD DETAILS
                                </span>

                                <h2 id="inspection-detail-title">
                                    Inspection #{selectedInspection.id}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedInspection(null)}
                                aria-label="Close details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="inspection-detail-grid">

                            <div>
                                <small>Vendor</small>
                                <strong>
                                    {selectedInspection.vendor?.vendorName || "-"}
                                </strong>
                            </div>

                            <div>
                                <small>Vendor ID</small>
                                <strong>
                                    {selectedInspection.vendor?.id || "-"}
                                </strong>
                            </div>

                            <div>
                                <small>Assigned inspector</small>
                                <strong>
                                    {selectedInspection.assignedInspector?.fullName ||
                                        selectedInspection.inspectorName ||
                                        "Not assigned"}
                                </strong>
                            </div>

                            <div>
                                <small>Inspection date</small>
                                <strong>
                                    {selectedInspection.inspectionDate || "-"}
                                </strong>
                            </div>

                            <div>
                                <small>Hygiene score</small>
                                <strong>
                                    {selectedInspection.hygieneScore ?? "-"}/100
                                </strong>
                            </div>

                            <div>
                                <small>Status</small>

                                <span className={statusClass(selectedInspection.status)}>
                                    {(selectedInspection.status || "UNKNOWN").replaceAll("_", " ")}
                                </span>
                            </div>

                            <div className="detail-observations">
                                <small>Observations</small>

                                <p>
                                    {selectedInspection.observations ||
                                        "No observations recorded."}
                                </p>
                            </div>

                        </div>

                        <button
                            className="inspection-primary"
                            type="button"
                            onClick={() => setSelectedInspection(null)}
                        >
                            Close details
                        </button>

                    </section>
                </div>
            )}

        </div>
    );
}

export default Inspection;
