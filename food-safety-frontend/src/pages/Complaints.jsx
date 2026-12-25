
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const emptyForm = {
  citizenName: "",
  issueType: "OTHER",
  description: "",
  location: "",
};

const issueTypes = [
  { value: "UNCOVERED_FOOD", label: "Uncovered Food" },
  { value: "IMPROPER_WASTE", label: "Improper Waste Disposal" },
  { value: "POOR_HANDLING", label: "Poor Food Handling" },
  { value: "MISSING_PPE", label: "Missing Protective Equipment" },
  { value: "OTHER", label: "Other" },
];

const complaintStatuses = [
  "PENDING",
  "IN_PROGRESS",
  "UNDER_REVIEW",
  "RESOLVED",
  "REJECTED",
];

function getErrorMessage(err, fallback) {
  const data = err.response?.data;
  if (typeof data === "string") return data;
  if (typeof data?.message === "string") return data.message;
  return err.message || fallback;
}

function getIssueLabel(value) {
  return (
    issueTypes.find((issue) => issue.value === value)?.label ||
    value ||
    "Other"
  );
}

function getStatusClass(status) {
  switch (String(status || "").toUpperCase()) {
    case "PENDING":
      return "complaint-status-pending";
    case "IN_PROGRESS":
      return "complaint-status-progress";
    case "UNDER_REVIEW":
      return "complaint-status-progress";
    case "RESOLVED":
      return "complaint-status-resolved";
    case "REJECTED":
      return "complaint-status-rejected";
    default:
      return "complaint-status-default";
  }
}

function Complaints() {
  const loggedInUser = JSON.parse(
    sessionStorage.getItem("user") || "{}"
  );

  const userRole = String(loggedInUser.role || "")
    .replace("ROLE_", "")
    .toUpperCase();

  const isCitizen = userRole === "CITIZEN";
  const isInspector = userRole === "INSPECTOR";
  const isAuthority = userRole === "AUTHORITY";
  const isAdmin = userRole === "ADMIN";

  const canManageComplaints = isAdmin || isAuthority;
  const canAccessComplaints =
    isCitizen || isInspector || canManageComplaints;

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    ...emptyForm,
    citizenName: loggedInUser.fullName || "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [complaintEvidence, setComplaintEvidence] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");
  const [appliedCategory, setAppliedCategory] = useState("");

  const [investigationFindings, setInvestigationFindings] =
    useState("");
  const [investigationEvidenceUrl, setInvestigationEvidenceUrl] =
    useState("");
  const [investigationSaving, setInvestigationSaving] =
    useState(false);

  const [authorityRemarks, setAuthorityRemarks] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const fetchComplaints = async () => {
    if (!canAccessComplaints) {
      setComplaints([]);
      setError("You do not have permission to access complaints.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      let endpoint = "/complaints";

      if (isCitizen) endpoint = "/complaints/my";
      if (isInspector) endpoint = "/complaints/assigned";

      const response = await api.get(endpoint);

      setComplaints(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error("Fetch Complaints Error:", err);
      setComplaints([]);
      setError(getErrorMessage(err, "Unable to load complaints."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const stats = useMemo(
    () => ({
      total: complaints.length,
      pending: complaints.filter(
        (item) => item.status === "PENDING"
      ).length,
      inProgress: complaints.filter(
        (item) => item.status === "IN_PROGRESS"
      ).length,
      underReview: complaints.filter(
        (item) => item.status === "UNDER_REVIEW"
      ).length,
      resolved: complaints.filter(
        (item) => item.status === "RESOLVED"
      ).length,
    }),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return complaints.filter((complaint) => {
      const matchesSearch =
        String(complaint.id).includes(searchText) ||
        complaint.citizenName?.toLowerCase().includes(searchText) ||
        complaint.location?.toLowerCase().includes(searchText) ||
        complaint.description?.toLowerCase().includes(searchText) ||
        complaint.issueType?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" ||
        complaint.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [complaints, search, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === "description") {
      setAiResult(null);
      setAiError("");
      setAppliedCategory("");
    }

    if (name === "issueType") {
      setAppliedCategory("");
    }
  };

  const handleAIClassification = async () => {
    const description = formData.description.trim();

    if (!description) {
      setAiError("Please enter a complaint description first.");
      return;
    }

    try {
      setAiLoading(true);
      setAiError("");
      setAiResult(null);
      setAppliedCategory("");

      const response = await api.post(
        "/ai/classify-complaint",
        { description }
      );

      setAiResult(response.data);
    } catch (err) {
      console.error("BERT Classification Error:", err);
      setAiError(
        getErrorMessage(
          err,
          "AI classification failed. Check whether the AI service is running."
        )
      );
    } finally {
      setAiLoading(false);
    }
  };

  const normalizedPrediction = String(
    aiResult?.predicted_category || ""
  ).trim().toUpperCase();

  const predictedLabel = getIssueLabel(normalizedPrediction);

  const handleApplyPrediction = () => {
    const matchedIssue = issueTypes.find(
      (issue) => issue.value === normalizedPrediction
    );

    if (!matchedIssue) {
      setAiError(
        "Invalid category returned by AI: " + normalizedPrediction
      );
      return;
    }

    setFormData((previous) => ({
      ...previous,
      issueType: matchedIssue.value,
    }));

    setAppliedCategory(matchedIssue.value);
    setAiError("");
    showMessage(
      "Successfully applied AI category: " + matchedIssue.label
    );
  };

  const resetAI = () => {
    setAiResult(null);
    setAiError("");
    setAppliedCategory("");
  };

  const handleAdd = () => {
    if (!isCitizen) return;

    setFormData({
      ...emptyForm,
      citizenName: loggedInUser.fullName || "",
    });

    setEditingId(null);
    setSelectedFile(null);
    resetAI();
    setMessage("");
    setShowDetails(false);
    setSelectedComplaint(null);
    setShowForm(true);
  };

  const handleEdit = (complaint) => {
    if (!canManageComplaints) return;

    setFormData({
      citizenName: complaint.citizenName || "",
      issueType: complaint.issueType || "OTHER",
      description: complaint.description || "",
      location: complaint.location || "",
    });

    setEditingId(complaint.id);
    setSelectedFile(null);
    resetAI();
    setShowDetails(false);
    setSelectedComplaint(null);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      ...emptyForm,
      citizenName: loggedInUser.fullName || "",
    });
    setSelectedFile(null);
    resetAI();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      showMessage("Please select a JPG or PNG image.", "error");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Image size must not exceed 5 MB.", "error");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setMessage("");
    setSelectedFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (editingId !== null && !canManageComplaints) {
      showMessage("You do not have permission to edit complaints.", "error");
      return;
    }

    if (!formData.description.trim() || !formData.location.trim()) {
      showMessage(
        "Please enter the complaint description and location.",
        "error"
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let complaintId = editingId;

      const complaintData = {
        ...formData,
        citizenName: isCitizen
          ? loggedInUser.fullName
          : formData.citizenName.trim(),
        description: formData.description.trim(),
        location: formData.location.trim(),
      };

      if (editingId !== null) {
        await api.put(
          `/complaints/${editingId}`,
          complaintData
        );
        showMessage("Complaint updated successfully!");
      } else {
        const response = await api.post(
          "/complaints",
          complaintData
        );
        complaintId = response.data.id;
        showMessage("Complaint submitted successfully!");
      }

      if (selectedFile && complaintId !== null) {
        const uploadData = new FormData();
        uploadData.append("file", selectedFile);
        uploadData.append("evidenceType", "COMPLAINT");
        uploadData.append("complaintId", complaintId);
        uploadData.append("uploadedBy", complaintData.citizenName);

        try {
          await api.post("/evidence/upload", uploadData);
          showMessage("Complaint and photograph saved successfully!");
        } catch (uploadError) {
          console.error("Image Upload Error:", uploadError);
          showMessage(
            "Complaint saved, but photograph upload failed: " +
              getErrorMessage(uploadError, "Please try again."),
            "error"
          );
        }
      }

      setFormData({
        ...emptyForm,
        citizenName: loggedInUser.fullName || "",
      });
      setSelectedFile(null);
      setEditingId(null);
      resetAI();
      setShowForm(false);

      await fetchComplaints();
    } catch (err) {
      console.error("Save Complaint Error:", err);
      showMessage(
        getErrorMessage(err, "Unable to save complaint."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (complaintId) => {
    setMessage("");
    setComplaintEvidence([]);
    setShowDetails(false);
    setDetailsLoading(true);
    setInvestigationFindings("");
    setInvestigationEvidenceUrl("");
    setAuthorityRemarks("");

    try {
      let complaintData;

      if (isCitizen || isInspector) {
        complaintData = complaints.find(
          (item) => item.id === complaintId
        );

        if (!complaintData) {
          throw new Error("Complaint not found in your records.");
        }
      } else if (canManageComplaints) {
        const response = await api.get(
          `/complaints/${complaintId}`
        );
        complaintData = response.data;
      } else {
        throw new Error("You do not have permission.");
      }

      setSelectedComplaint(complaintData);
      setInvestigationFindings(
        complaintData.investigationFindings || ""
      );
      setInvestigationEvidenceUrl(
        complaintData.investigationEvidenceUrl || ""
      );
      setAuthorityRemarks(complaintData.authorityRemarks || "");
      setShowDetails(true);
      setShowForm(false);

      try {
        const evidenceResponse = await api.get(
          `/evidence/complaint/${complaintId}`
        );

        setComplaintEvidence(
          Array.isArray(evidenceResponse.data)
            ? evidenceResponse.data
            : []
        );
      } catch (evidenceError) {
        console.error("Fetch Evidence Error:", evidenceError);
        showMessage(
          "Complaint loaded, but evidence could not be loaded.",
          "error"
        );
      }
    } catch (err) {
      console.error("View Complaint Error:", err);
      showMessage(
        getErrorMessage(err, "Unable to fetch complaint details."),
        "error"
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmitInvestigation = async () => {
    if (!selectedComplaint || investigationSaving) return;

    if (!investigationFindings.trim()) {
      showMessage("Please enter your investigation findings.", "error");
      return;
    }

    if (investigationFindings.trim().length > 2000) {
      showMessage("Findings cannot exceed 2000 characters.", "error");
      return;
    }

    try {
      setInvestigationSaving(true);
      setMessage("");

      await api.put(
        `/complaints/${selectedComplaint.id}/investigation`,
        {
          findings: investigationFindings.trim(),
          evidenceUrl: investigationEvidenceUrl.trim(),
        }
      );

      showMessage(
        "Investigation submitted successfully. Sent to the authority."
      );

      await fetchComplaints();
      await handleView(selectedComplaint.id);
    } catch (err) {
      console.error("Investigation Submission Error:", err);
      showMessage(
        getErrorMessage(err, "Unable to submit investigation."),
        "error"
      );
    } finally {
      setInvestigationSaving(false);
    }
  };

  const handleAuthorityReview = async (approved) => {
    if (!selectedComplaint || reviewSaving) return;

    if (!authorityRemarks.trim()) {
      showMessage("Please enter authority remarks before submitting.", "error");
      return;
    }

    try {
      setReviewSaving(true);
      setMessage("");

      await api.put(
        `/complaints/${selectedComplaint.id}/review`,
        {
          approved,
          remarks: authorityRemarks.trim(),
        }
      );

      showMessage(
        approved
          ? "Complaint approved and marked as resolved."
          : "Further investigation requested from the inspector."
      );

      setShowDetails(false);
      setSelectedComplaint(null);
      await fetchComplaints();
    } catch (err) {
      console.error("Authority Review Error:", err);
      showMessage(
        getErrorMessage(err, "Unable to submit authority review."),
        "error"
      );
    } finally {
      setReviewSaving(false);
    }
  };

  const handleDelete = async (complaint) => {
    if (!isAdmin) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete complaint #${complaint.id}?`
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/complaints/${complaint.id}`);
      showMessage("Complaint deleted successfully!");

      if (selectedComplaint?.id === complaint.id) {
        setSelectedComplaint(null);
        setComplaintEvidence([]);
        setShowDetails(false);
      }

      await fetchComplaints();
    } catch (err) {
      console.error("Delete Complaint Error:", err);
      showMessage(
        getErrorMessage(err, "Unable to delete complaint."),
        "error"
      );
    }
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
    setSelectedComplaint(null);
    setComplaintEvidence([]);
  };

  if (!canAccessComplaints) {
    return (
      <section className="complaints-page premium-complaints">
        <div className="complaints-unauthorized">
          <span>!</span>
          <h2>Access restricted</h2>
          <p>You do not have permission to access complaints.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="complaints-page premium-complaints">
      <div className="complaints-header">
        <div>
          <span className="complaints-eyebrow">
            FOODSAFE / COMPLAINT CENTRE
          </span>
          <h1>
            {isInspector
              ? "Assigned Complaints"
              : "Complaint Management"}
          </h1>
          <p>
            {isCitizen
              ? "Submit a food safety concern and track its progress."
              : isInspector
                ? "Review assigned public reports and submit your investigation findings."
                : isAuthority
                  ? "Review inspector investigations and approve complaint resolutions."
                  : "Monitor complaint records and food safety concerns."}
          </p>
        </div>

        <div className="complaints-header-actions">
          <button
            type="button"
            className="complaints-refresh-btn"
            onClick={fetchComplaints}
            disabled={loading}
          >
            <span>↻</span> Refresh
          </button>

          {isCitizen && (
            <button
              type="button"
              className="complaints-primary-btn"
              onClick={handleAdd}
            >
              <span>＋</span> Submit Complaint
            </button>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`complaints-alert ${messageType}`}
          role="status"
        >
          <span>{messageType === "error" ? "!" : "✓"}</span>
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

      {error && (
        <div className="complaints-alert error" role="alert">
          <span>!</span>
          <p>{error}</p>
          <button type="button" onClick={fetchComplaints}>
            Retry
          </button>
        </div>
      )}

      <div className="complaints-stats-grid">
        <div className="complaints-stat-card">
          <div className="complaints-stat-icon total">▤</div>
          <div>
            <span>Total Complaints</span>
            <strong>{stats.total}</strong>
            <small>Reports received</small>
          </div>
        </div>

        <div className="complaints-stat-card">
          <div className="complaints-stat-icon pending">◷</div>
          <div>
            <span>Pending</span>
            <strong>{stats.pending}</strong>
            <small>Awaiting investigation</small>
          </div>
        </div>

        <div className="complaints-stat-card">
          <div className="complaints-stat-icon progress">↻</div>
          <div>
            <span>In Progress</span>
            <strong>{stats.inProgress}</strong>
            <small>Under investigation</small>
          </div>
        </div>

        <div className="complaints-stat-card">
          <div className="complaints-stat-icon resolved">✓</div>
          <div>
            <span>Resolved</span>
            <strong>{stats.resolved}</strong>
            <small>Successfully closed</small>
          </div>
        </div>
      </div>

      {stats.underReview > 0 && (
        <div className="complaints-alert">
          <span>!</span>
          <p>{stats.underReview} complaint(s) awaiting authority review.</p>
        </div>
      )}

      {showForm && (
        <div className="complaints-form-panel">
          <div className="complaints-panel-heading">
            <div>
              <span className="complaints-eyebrow">
                {editingId !== null ? "UPDATE REPORT" : "NEW REPORT"}
              </span>
              <h2>
                {editingId !== null ? "Edit Complaint" : "Submit a Complaint"}
              </h2>
              <p>
                Provide accurate details so the concern can be reviewed.
              </p>
            </div>

            <button
              type="button"
              className="complaints-close-btn"
              onClick={handleCancel}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="complaints-form-grid">
              <div className="complaints-field">
                <label htmlFor="citizenName">Citizen Name *</label>
                <input
                  id="citizenName"
                  type="text"
                  name="citizenName"
                  value={formData.citizenName}
                  onChange={handleChange}
                  placeholder="Enter citizen name"
                  maxLength="100"
                  readOnly={isCitizen}
                  required
                />
              </div>

              <div className="complaints-field">
                <label htmlFor="issueType">Complaint Category *</label>
                <select
                  id="issueType"
                  name="issueType"
                  value={formData.issueType}
                  onChange={handleChange}
                  required
                >
                  {issueTypes.map((issue) => (
                    <option key={issue.value} value={issue.value}>
                      {issue.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="complaints-field full">
                <div className="complaints-description-heading">
                  <label htmlFor="description">
                    Complaint Description *
                  </label>
                  <span>{formData.description.length}/1000</span>
                </div>

                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the food safety issue, what you observed, and any relevant details..."
                  maxLength="1000"
                  rows="5"
                  required
                />

                <div className="complaints-ai-panel">
                  <div className="complaints-ai-intro">
                    <div className="complaints-ai-icon">✦</div>
                    <div>
                      <strong>AI Complaint Classification</strong>
                      <p>
                        Use the BERT model to suggest a complaint category
                        from your description.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="complaints-ai-button"
                    onClick={handleAIClassification}
                    disabled={aiLoading || !formData.description.trim()}
                  >
                    {aiLoading ? "Analysing..." : "✦ Classify with AI"}
                  </button>

                  {aiLoading && (
                    <div className="complaints-ai-loading">
                      <span className="complaints-spinner"></span>
                      Analysing complaint description with BERT...
                    </div>
                  )}

                  {aiError && (
                    <div className="complaints-ai-error" role="alert">
                      {aiError}
                    </div>
                  )}

                  {aiResult && (
                    <div className="complaints-ai-result">
                      <div className="complaints-ai-result-heading">
                        <div>
                          <span className="complaints-ai-result-label">
                            AI SUGGESTION
                          </span>
                          <h3>{predictedLabel}</h3>
                        </div>
                        <span className="complaints-ai-chip">
                          {aiResult.model || "BERT"}
                        </span>
                      </div>

                      <div className="complaints-ai-score">
                        <span>Model score</span>
                        <strong>
                          {typeof aiResult.score === "number"
                            ? aiResult.score.toFixed(4)
                            : aiResult.score ?? "—"}
                        </strong>
                      </div>

                      <p className="complaints-ai-disclaimer">
                        This is a prototype model score, not a calibrated
                        probability or a final inspection decision.
                      </p>

                      <button
                        type="button"
                        className={`complaints-apply-button ${
                          appliedCategory === normalizedPrediction
                            ? "applied"
                            : ""
                        }`}
                        onClick={handleApplyPrediction}
                        disabled={!normalizedPrediction}
                      >
                        {appliedCategory === normalizedPrediction
                          ? "✓ Category Applied"
                          : "Apply Predicted Category"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="complaints-field full">
                <label htmlFor="location">Complaint Location *</label>
                <input
                  id="location"
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Enter the location of the food safety issue"
                  maxLength="255"
                  required
                />
              </div>

              <div className="complaints-field full">
                <label htmlFor="complaintPhoto">
                  Upload Photograph (Optional)
                </label>

                <div className="complaints-upload-box">
                  <div className="complaints-upload-icon">↑</div>
                  <div className="complaints-upload-copy">
                    <strong>
                      {selectedFile
                        ? selectedFile.name
                        : "Attach complaint photograph"}
                    </strong>
                    <span>JPG or PNG · Maximum file size 5 MB</span>
                  </div>
                  <label
                    className="complaints-upload-button"
                    htmlFor="complaintPhoto"
                  >
                    Browse
                  </label>
                  <input
                    id="complaintPhoto"
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
            </div>

            <div className="complaints-form-footer">
              <button
                type="button"
                className="complaints-cancel-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="complaints-primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Submit Complaint"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="complaints-table-panel">
        <div className="complaints-table-heading">
          <div>
            <h2>
              {isCitizen
                ? "My Complaints"
                : isInspector
                  ? "My Assigned Complaints"
                  : "Complaint Records"}
            </h2>
            <p>
              {filteredComplaints.length} of {complaints.length} reports
              displayed
            </p>
          </div>

          <span className="complaints-record-label">
            {loading ? "LOADING..." : `${complaints.length} RECORDS`}
          </span>
        </div>

        <div className="complaints-toolbar">
          <div className="complaints-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search ID, citizen, category or location..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="complaints-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter complaints by status"
          >
            <option value="ALL">All statuses</option>
            {complaintStatuses.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="complaints-state">
            <span className="complaints-spinner"></span>
            <p>Loading complaint records...</p>
          </div>
        ) : error ? (
          <div className="complaints-state">
            <p>Complaint records could not be loaded.</p>
            <button
              type="button"
              className="complaints-primary-btn"
              onClick={fetchComplaints}
            >
              Try again
            </button>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="complaints-state">
            <div className="complaints-empty-icon">▤</div>
            <h3>No complaints found</h3>
            <p>
              {isInspector
                ? "No complaints have been assigned to you yet."
                : search || statusFilter !== "ALL"
                  ? "Try changing your search or status filter."
                  : "Submitted complaints will appear here."}
            </p>

            {(search || statusFilter !== "ALL") && (
              <button
                type="button"
                className="complaints-reset-btn"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="complaints-table-wrap">
            <table className="complaints-table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Citizen</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredComplaints.map((complaint) => (
                  <tr key={complaint.id}>
                    <td>
                      <div className="complaints-id-cell">
                        <span className="complaints-id-icon">#</span>
                        <strong>{complaint.id}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="complaints-citizen-name">
                        {complaint.citizenName || "—"}
                      </span>
                    </td>

                    <td>
                      <span className="complaints-category">
                        {getIssueLabel(complaint.issueType)}
                      </span>
                    </td>

                    <td>
                      <span className="complaints-location">
                        {complaint.location || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`complaints-status ${getStatusClass(
                          complaint.status
                        )}`}
                      >
                        <span className="complaints-status-dot"></span>
                        {complaint.status?.replace("_", " ") || "UNKNOWN"}
                      </span>
                    </td>

                    <td>
                      <span className="complaints-date">
                        {complaint.createdAt
                          ? new Date(
                              complaint.createdAt
                            ).toLocaleDateString()
                          : "—"}
                      </span>
                    </td>

                    <td>
                      <div className="complaints-row-actions">
                        <button
                          type="button"
                          className="complaints-action-view"
                          onClick={() => handleView(complaint.id)}
                        >
                          View
                        </button>

                        {canManageComplaints && (
                          <button
                            type="button"
                            className="complaints-action-edit"
                            onClick={() => handleEdit(complaint)}
                          >
                            Edit
                          </button>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            className="complaints-action-delete"
                            onClick={() => handleDelete(complaint)}
                            aria-label={`Delete complaint ${complaint.id}`}
                          >
                            ×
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
      </div>

      {showDetails && selectedComplaint && (
        <div
          className="complaints-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseDetails();
            }
          }}
        >
          <div
            className="complaints-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-details-title"
          >
            <div className="complaints-modal-header">
              <div>
                <span className="complaints-eyebrow">
                  COMPLAINT PROFILE
                </span>
                <h2 id="complaint-details-title">
                  Complaint #{selectedComplaint.id}
                </h2>
              </div>

              <button
                type="button"
                className="complaints-close-btn"
                onClick={handleCloseDetails}
                aria-label="Close complaint details"
              >
                ×
              </button>
            </div>

            <div className="complaints-detail-status-row">
              <span
                className={`complaints-status ${getStatusClass(
                  selectedComplaint.status
                )}`}
              >
                <span className="complaints-status-dot"></span>
                {selectedComplaint.status?.replace("_", " ") || "UNKNOWN"}
              </span>

              <span className="complaints-detail-date">
                {selectedComplaint.createdAt
                  ? new Date(
                      selectedComplaint.createdAt
                    ).toLocaleString()
                  : "Date unavailable"}
              </span>
            </div>

            <div className="complaints-details-grid">
              <div className="complaints-detail-item">
                <span>Citizen Name</span>
                <strong>{selectedComplaint.citizenName || "—"}</strong>
              </div>

              <div className="complaints-detail-item">
                <span>Issue Category</span>
                <strong>
                  {getIssueLabel(selectedComplaint.issueType)}
                </strong>
              </div>

              <div className="complaints-detail-item full">
                <span>Complaint Location</span>
                <strong>{selectedComplaint.location || "—"}</strong>
              </div>

              <div className="complaints-detail-item full">
                <span>Description</span>
                <strong className="complaints-detail-description">
                  {selectedComplaint.description || "No description provided."}
                </strong>
              </div>
            </div>

            <div className="complaints-evidence-section">
              <div className="complaints-evidence-heading">
                <h3>Complaint Photographs</h3>
                <span>{complaintEvidence.length} files</span>
              </div>

              {detailsLoading ? (
                <p className="complaints-evidence-empty">
                  Loading evidence...
                </p>
              ) : complaintEvidence.length > 0 ? (
                <div className="complaints-evidence-list">
                  {complaintEvidence.map((evidence) => (
                    <div
                      className="complaints-evidence-item"
                      key={evidence.id}
                    >
                      <span className="complaints-evidence-icon">▧</span>
                      <div>
                        <strong>
                          {evidence.fileName || "Complaint photograph"}
                        </strong>
                        <small>
                          {evidence.evidenceType || "COMPLAINT"}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="complaints-evidence-empty">
                  No photographs uploaded for this complaint.
                </p>
              )}
            </div>

            {selectedComplaint.investigationFindings && (
              <div className="complaints-evidence-section">
                <h3>Inspector Investigation Findings</h3>
                <p className="complaints-detail-description">
                  {selectedComplaint.investigationFindings}
                </p>

                {selectedComplaint.investigationEvidenceUrl && (
                  <p>
                    Investigation evidence:{" "}
                    <a
                      href={selectedComplaint.investigationEvidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View evidence
                    </a>
                  </p>
                )}
              </div>
            )}

            {selectedComplaint.authorityRemarks && (
              <div className="complaints-evidence-section">
                <h3>Authority Remarks</h3>
                <p className="complaints-detail-description">
                  {selectedComplaint.authorityRemarks}
                </p>
              </div>
            )}

            {isInspector &&
              !["RESOLVED", "REJECTED"].includes(
                selectedComplaint.status
              ) && (
                <div className="complaints-evidence-section">
                  <h3>Submit Investigation Report</h3>
                  <p>
                    Record your findings after inspecting the reported issue.
                  </p>

                  <div className="complaints-field">
                    <label htmlFor="investigationFindings">
                      Investigation Findings *
                    </label>
                    <textarea
                      id="investigationFindings"
                      rows="5"
                      maxLength="2000"
                      value={investigationFindings}
                      onChange={(event) =>
                        setInvestigationFindings(event.target.value)
                      }
                      placeholder="Describe what you inspected, observations, and action taken..."
                    />
                    <small>
                      {investigationFindings.length}/2000 characters
                    </small>
                  </div>

                  <div className="complaints-field">
                    <label htmlFor="investigationEvidenceUrl">
                      Investigation Evidence URL (Optional)
                    </label>
                    <input
                      id="investigationEvidenceUrl"
                      type="url"
                      maxLength="500"
                      value={investigationEvidenceUrl}
                      onChange={(event) =>
                        setInvestigationEvidenceUrl(event.target.value)
                      }
                      placeholder="Paste the uploaded evidence URL"
                    />
                  </div>

                  <button
                    type="button"
                    className="complaints-primary-btn"
                    onClick={handleSubmitInvestigation}
                    disabled={investigationSaving}
                  >
                    {investigationSaving
                      ? "Submitting..."
                      : "Submit Investigation to Authority"}
                  </button>
                </div>
              )}

            {isAuthority &&
              selectedComplaint.status === "UNDER_REVIEW" && (
                <div className="complaints-evidence-section">
                  <h3>Authority Review</h3>
                  <p>
                    Review the inspector's findings before deciding the
                    complaint outcome.
                  </p>

                  <div className="complaints-field">
                    <label htmlFor="authorityRemarks">
                      Authority Remarks *
                    </label>
                    <textarea
                      id="authorityRemarks"
                      rows="4"
                      maxLength="1000"
                      value={authorityRemarks}
                      onChange={(event) =>
                        setAuthorityRemarks(event.target.value)
                      }
                      placeholder="Enter your review remarks and decision reasoning..."
                    />
                  </div>

                  <div className="complaints-form-footer">
                    <button
                      type="button"
                      className="complaints-cancel-btn"
                      disabled={reviewSaving}
                      onClick={() => handleAuthorityReview(false)}
                    >
                      {reviewSaving
                        ? "Submitting..."
                        : "Request Further Investigation"}
                    </button>

                    <button
                      type="button"
                      className="complaints-primary-btn"
                      disabled={reviewSaving}
                      onClick={() => handleAuthorityReview(true)}
                    >
                      {reviewSaving
                        ? "Submitting..."
                        : "Approve & Resolve"}
                    </button>
                  </div>
                </div>
              )}

            <div className="complaints-modal-footer">
              {canManageComplaints && (
                <button
                  type="button"
                  className="complaints-cancel-btn"
                  onClick={() => handleEdit(selectedComplaint)}
                >
                  Edit Complaint
                </button>
              )}

              <button
                type="button"
                className="complaints-primary-btn"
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

export default Complaints;
