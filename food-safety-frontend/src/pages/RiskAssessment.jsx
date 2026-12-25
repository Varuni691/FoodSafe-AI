
import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AI_API = `${window.location.protocol}//${window.location.hostname}:8001`;

const initialManualForm = {
  vendorId: "",
  riskScore: "",
  riskLevel: "LOW",
  riskFactors: "",
  recommendations: "",
};

const initialAIForm = {
  borough: "Manhattan",
  cuisine: "Indian",
  inspection_type: "Cycle Inspection / Initial Inspection",
  violation_count: 3,
  critical_violation_count: 1,
  non_critical_violation_count: 2,
  inspection_year: 2026,
  inspection_month: 11,
  complaint_description: "Food was left uncovered near a waste bin.",
  violation_description:
    "Food must be protected from contamination and stored safely.",
};

const riskClass = (level) => {
  const value = String(level || "").toUpperCase();
  if (value === "HIGH") return "high";
  if (value === "MEDIUM") return "medium";
  return "low";
};

const pretty = (value) =>
  String(value ?? "")
    .replaceAll("_", " ")
    .replaceAll("-", " ");

const number = (value, digits = 2) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(digits) : "—";
};

/* RISK DISTRIBUTION DOUGHNUT CHART */
const RiskDistributionChart = ({ assessments = [] }) => {
  const counts = {
    HIGH: assessments.filter(
      (item) => String(item.riskLevel || "").toUpperCase() === "HIGH"
    ).length,
    MEDIUM: assessments.filter(
      (item) => String(item.riskLevel || "").toUpperCase() === "MEDIUM"
    ).length,
    LOW: assessments.filter(
      (item) => String(item.riskLevel || "").toUpperCase() === "LOW"
    ).length,
  };

  const total = counts.HIGH + counts.MEDIUM + counts.LOW;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { label: "High Risk", value: counts.HIGH, color: "#ef4444" },
    { label: "Medium Risk", value: counts.MEDIUM, color: "#f59e0b" },
    { label: "Low Risk", value: counts.LOW, color: "#10b981" },
  ];

  let offset = 0;

  return (
    <section className="ra-chart-card">
      <div className="ra-chart-heading">
        <div>
          <span className="ra-eyebrow">RISK OVERVIEW</span>
          <h2>Risk Distribution</h2>
          <p>Distribution of saved vendor risk assessments.</p>
        </div>
        <span className="ra-chart-total">{total} Records</span>
      </div>

      <div className="ra-chart-content">
        <div className="ra-donut-wrapper">
          <svg viewBox="0 0 110 110" className="ra-donut">
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="#e9edf2"
              strokeWidth="13"
            />

            {total > 0 &&
              segments.map((segment) => {
                const length = (segment.value / total) * circumference;
                const currentOffset = offset;
                offset += length;

                if (segment.value === 0) return null;

                return (
                  <circle
                    key={segment.label}
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="13"
                    strokeDasharray={`${length} ${circumference}`}
                    strokeDashoffset={-currentOffset}
                  />
                );
              })}
          </svg>

          <div className="ra-donut-center">
            <strong>{total}</strong>
            <span>Assessments</span>
          </div>
        </div>

        <div className="ra-chart-legend">
          {segments.map((segment) => (
            <div className="ra-legend-item" key={segment.label}>
              <span
                className="ra-legend-dot"
                style={{ backgroundColor: segment.color }}
              />
              <span>{segment.label}</span>
              <strong>{segment.value}</strong>
              <small>
                {total > 0
                  ? `${((segment.value / total) * 100).toFixed(1)}%`
                  : "0%"}
              </small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const RiskAssessment = () => {
  const [assessments, setAssessments] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [error, setError] = useState("");
  const [aiError, setAiError] = useState("");

  const [manualOpen, setManualOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterLevel, setFilterLevel] = useState("ALL");

  const [manualForm, setManualForm] = useState(initialManualForm);
  const [aiForm, setAiForm] = useState(initialAIForm);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [aiResult, setAiResult] = useState(null);

  const fetchAssessments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/risk-assessments");
      setAssessments(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Assessment fetch error:", err);
      setError("Unable to load assessments. Check the Spring Boot service.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchVendors = useCallback(async () => {
    try {
      const response = await api.get("/vendors");
      setVendors(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Vendor fetch error:", err);
    }
  }, []);

  useEffect(() => {
    fetchAssessments();
    fetchVendors();
  }, [fetchAssessments, fetchVendors]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const stats = useMemo(() => {
    const total = assessments.length;

    const high = assessments.filter(
      (a) => String(a.riskLevel || "").toUpperCase() === "HIGH"
    ).length;

    const medium = assessments.filter(
      (a) => String(a.riskLevel || "").toUpperCase() === "MEDIUM"
    ).length;

    const low = assessments.filter(
      (a) => String(a.riskLevel || "").toUpperCase() === "LOW"
    ).length;

    const average = total
      ? assessments.reduce(
          (sum, a) => sum + Number(a.riskScore || 0),
          0
        ) / total
      : 0;

    return { total, high, medium, low, average };
  }, [assessments]);

  const filteredAssessments = useMemo(() => {
    return assessments.filter((item) => {
      const vendor =
        item.vendor?.vendorName ||
        item.vendor?.businessName ||
        "Unknown Vendor";

      const matchesSearch =
        vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(item.riskLevel || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesLevel =
        filterLevel === "ALL" ||
        String(item.riskLevel || "").toUpperCase() === filterLevel;

      return matchesSearch && matchesLevel;
    });
  }, [assessments, searchTerm, filterLevel]);

  const changeManual = (event) => {
    const { name, value } = event.target;
    setManualForm((previous) => ({ ...previous, [name]: value }));
  };

  const changeAI = (event) => {
    const { name, value } = event.target;
    setAiForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    setAiResult(null);
    setAiError("");

    if (!file) {
      setImageFile(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setAiError("Please select a valid image file.");
      event.target.value = "";
      setImageFile(null);
      return;
    }

    setImageFile(file);
  };

  const resetManual = () => {
    setManualForm(initialManualForm);
    setEditingId(null);
    setManualOpen(false);
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();

    if (!manualForm.vendorId) {
      alert("Please select a vendor.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        riskScore: Number(manualForm.riskScore),
        riskLevel: manualForm.riskLevel,
        riskFactors: manualForm.riskFactors,
        recommendations: manualForm.recommendations,
      };

      if (editingId) {
        await api.put(`/risk-assessments/${editingId}`, payload);
      } else {
        await api.post(
          `/risk-assessments?vendorId=${manualForm.vendorId}`,
          payload
        );
      }

      alert(editingId ? "Assessment updated." : "Assessment created.");
      resetManual();
      await fetchAssessments();
    } catch (err) {
      console.error("Save assessment error:", err);
      alert(
        err.response?.data?.message ||
          "Unable to save assessment. Check the backend."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setManualForm({
      vendorId: item.vendor?.id || "",
      riskScore: item.riskScore ?? "",
      riskLevel: item.riskLevel || "LOW",
      riskFactors: item.riskFactors || "",
      recommendations: item.recommendations || "",
    });
    setManualOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this risk assessment?")) return;

    try {
      await api.delete(`/risk-assessments/${id}`);
      await fetchAssessments();
    } catch (err) {
      console.error("Delete error:", err);
      alert("Unable to delete assessment.");
    }
  };

  // MULTIMODAL AI ANALYSIS
  const handleAIAnalysis = async (event) => {
    event.preventDefault();

    if (!imageFile) {
      setAiError("Please upload an inspection image first.");
      return;
    }

    const critical = Number(aiForm.critical_violation_count);
    const nonCritical = Number(aiForm.non_critical_violation_count);
    const total = Number(aiForm.violation_count);

    if (
      critical < 0 ||
      nonCritical < 0 ||
      total < 0 ||
      critical + nonCritical > total
    ) {
      setAiError(
        "Please check violation counts. Critical plus non-critical violations cannot exceed total violations."
      );
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiResult(null);

    try {
      const data = new FormData();
      data.append("file", imageFile);

      Object.entries(aiForm).forEach(([key, value]) => {
        data.append(key, String(value));
      });

      const response = await fetch(
        `${AI_API}/multimodal-risk-assessment`,
        {
          method: "POST",
          body: data,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const detail = Array.isArray(result.detail)
          ? result.detail.map((item) => item.msg).join(", ")
          : result.detail || result.message;

        throw new Error(detail || `Request failed: ${response.status}`);
      }

      if (result.success === false) {
        throw new Error(result.message || "AI analysis was unsuccessful.");
      }

      setAiResult(result);
    } catch (err) {
      console.error("Multimodal AI error:", err);
      setAiError(
        err.message ||
          "Could not connect to the AI service. Check that port 8001 is running."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const saveAIResult = async () => {
    if (!aiResult) return;

    if (!manualForm.vendorId) {
      alert("Please select the vendor before saving the AI assessment.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        riskScore: Number(aiResult.risk_score),
        riskLevel: String(aiResult.risk_level || "LOW").toUpperCase(),
        riskFactors: JSON.stringify(
          {
            components: aiResult.components,
            excluded_components: aiResult.excluded_components,
            violation_analysis: aiResult.violation_analysis,
            complaint_analysis: aiResult.complaint_analysis,
            xgboost_grade_analysis: aiResult.xgboost_grade_analysis,
          },
          null,
          2
        ),
        recommendations:
          aiResult.recommendation ||
          "Review the AI assessment and verify findings.",
      };

      await api.post(
        `/risk-assessments?vendorId=${manualForm.vendorId}`,
        payload
      );

      alert("AI assessment saved successfully.");
      await fetchAssessments();
    } catch (err) {
      console.error("AI save error:", err);
      alert(
        err.response?.data?.message ||
          "Unable to save AI assessment. Check the backend."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderComponents = (components) => {
    if (!components || typeof components !== "object") {
      return <p className="ra-muted">No component details available.</p>;
    }

    return Object.entries(components).map(([key, value]) => (
      <div className="ra-component" key={key}>
        <div className="ra-component-top">
          <strong>{pretty(key)}</strong>
          <span>
            {value?.score !== undefined ? number(value.score) : "—"}
          </span>
        </div>

        <div className="ra-component-meta">
          {value?.weight !== undefined && (
            <span>Weight: {number(Number(value.weight) * 100, 1)}%</span>
          )}
          {value?.weighted_contribution !== undefined && (
            <span>
              Contribution: {number(value.weighted_contribution)}
            </span>
          )}
          {value?.status && <span>Status: {pretty(value.status)}</span>}
          {value?.reason && <span>{value.reason}</span>}
        </div>
      </div>
    ));
  };

  const renderJSON = (value) => (
    <pre className="ra-json">{JSON.stringify(value, null, 2)}</pre>
  );

  return (
    <div className="risk-page">
      <style>{`
        .risk-page {
          --ra-bg: #f5f7fb;
          --ra-card: #ffffff;
          --ra-ink: #18253b;
          --ra-muted: #738096;
          --ra-line: #e7ebf2;
          --ra-green: #12866b;
          --ra-green-dark: #086d58;
          --ra-green-soft: #e8f6f1;
          color: var(--ra-ink);
          width: 100%;
          min-width: 0;
          padding: clamp(14px, 2.5vw, 30px);
          background: var(--ra-bg);
          box-sizing: border-box;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
        }

        .risk-page * { box-sizing: border-box; }

        .ra-header {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:18px;
          flex-wrap:wrap;
          margin-bottom:24px;
        }

        .ra-eyebrow {
          display:inline-block;
          color:var(--ra-green);
          font-size:10px;
          font-weight:800;
          letter-spacing:1.6px;
          margin-bottom:8px;
        }

        .ra-header h1 {
          font-size:clamp(25px,3vw,34px);
          margin:0;
          letter-spacing:-1px;
          font-weight:800;
        }

        .ra-header p {
          color:var(--ra-muted);
          margin:8px 0 0;
          font-size:14px;
        }

        .ra-button {
          border:0;
          border-radius:10px;
          padding:11px 17px;
          font-weight:750;
          cursor:pointer;
          font-size:13px;
          transition:transform .18s, opacity .18s, background .18s;
        }

        .ra-button:hover { transform:translateY(-1px); }
        .ra-button:disabled {
          opacity:.55;
          cursor:not-allowed;
          transform:none;
        }

        .ra-primary {
          background:var(--ra-green);
          color:white;
        }

        .ra-primary:hover { background:var(--ra-green-dark); }
        .ra-secondary { background:#eef2f6; color:#34435a; }
        .ra-danger { background:#fff0ef; color:#c23b37; }

        .ra-stats {
          display:grid;
          grid-template-columns:repeat(5,minmax(0,1fr));
          gap:13px;
          margin-bottom:22px;
        }

        .ra-stat, .ra-card {
          background:var(--ra-card);
          border:1px solid var(--ra-line);
          border-radius:15px;
          box-shadow:0 4px 18px rgba(25,42,70,.035);
        }

        .ra-stat {
          padding:18px;
          min-width:0;
        }

        .ra-stat span {
          display:block;
          color:var(--ra-muted);
          font-size:12px;
          font-weight:650;
        }

        .ra-stat strong {
          display:block;
          margin-top:9px;
          font-size:27px;
          letter-spacing:-.7px;
        }

        .ra-high { color:#d34b4b; }
        .ra-medium { color:#bd811d; }
        .ra-low { color:#13866b; }

        .ra-card {
          padding:clamp(16px,2vw,24px);
          margin-bottom:22px;
          min-width:0;
        }

        .ra-card-heading {
          display:flex;
          justify-content:space-between;
          align-items:flex-start;
          gap:15px;
          flex-wrap:wrap;
          margin-bottom:19px;
        }

        .ra-card-heading h2 {
          margin:0;
          font-size:20px;
          letter-spacing:-.4px;
        }

        .ra-card-heading p {
          margin:7px 0 0;
          color:var(--ra-muted);
          font-size:13px;
          line-height:1.6;
        }

        .ra-chip {
          display:inline-flex;
          align-items:center;
          padding:7px 11px;
          border-radius:30px;
          background:var(--ra-green-soft);
          color:var(--ra-green-dark);
          font-size:10px;
          font-weight:800;
          letter-spacing:.5px;
        }

        /* RISK DISTRIBUTION CHART */

        .ra-chart-card {
          background:#ffffff;
          border:1px solid var(--ra-line);
          border-radius:15px;
          padding:clamp(16px,2vw,24px);
          margin-bottom:22px;
          box-shadow:0 4px 18px rgba(25,42,70,.035);
        }

        .ra-chart-heading {
          display:flex;
          justify-content:space-between;
          align-items:center;
          flex-wrap:wrap;
          gap:12px;
        }

        .ra-chart-heading h2 {
          margin:0;
          font-size:20px;
          letter-spacing:-.4px;
        }

        .ra-chart-heading p {
          margin:7px 0 0;
          color:var(--ra-muted);
          font-size:13px;
        }

        .ra-chart-total {
          background:var(--ra-green-soft);
          color:var(--ra-green-dark);
          border-radius:30px;
          padding:8px 13px;
          font-size:11px;
          font-weight:800;
        }

        .ra-chart-content {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:clamp(30px,8vw,100px);
          flex-wrap:wrap;
          padding:22px 10px 8px;
        }

        .ra-donut-wrapper {
          position:relative;
          width:190px;
          height:190px;
          flex-shrink:0;
        }

        .ra-donut {
          width:100%;
          height:100%;
          transform:rotate(-90deg);
        }

        .ra-donut-center {
          position:absolute;
          inset:0;
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
        }

        .ra-donut-center strong {
          font-size:32px;
          color:var(--ra-ink);
          letter-spacing:-1px;
        }

        .ra-donut-center span {
          font-size:11px;
          color:var(--ra-muted);
          margin-top:3px;
        }

        .ra-chart-legend {
          display:flex;
          flex-direction:column;
          gap:19px;
          min-width:220px;
        }

        .ra-legend-item {
          display:grid;
          grid-template-columns:12px 1fr auto auto;
          align-items:center;
          gap:11px;
          font-size:13px;
          color:#526078;
        }

        .ra-legend-dot {
          width:11px;
          height:11px;
          border-radius:50%;
        }

        .ra-legend-item strong {
          color:var(--ra-ink);
          font-size:14px;
        }

        .ra-legend-item small {
          color:var(--ra-muted);
          min-width:43px;
          text-align:right;
        }

        .ra-form-grid {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:16px;
        }

        .ra-field {
          min-width:0;
          display:flex;
          flex-direction:column;
          gap:7px;
        }

        .ra-field.full { grid-column:1/-1; }

        .ra-field label {
          font-size:12px;
          color:#43516a;
          font-weight:750;
        }

        .ra-field input,
        .ra-field select,
        .ra-field textarea,
        .ra-filter input,
        .ra-filter select,
        .ra-save-select {
          width:100%;
          min-width:0;
          padding:11px 12px;
          border:1px solid #dfe5ed;
          border-radius:9px;
          color:var(--ra-ink);
          background:white;
          font:inherit;
          font-size:13px;
          outline:none;
          transition:border .15s, box-shadow .15s;
        }

        .ra-field input:focus,
        .ra-field select:focus,
        .ra-field textarea:focus,
        .ra-filter input:focus,
        .ra-filter select:focus,
        .ra-save-select:focus {
          border-color:#36a58b;
          box-shadow:0 0 0 3px rgba(18,134,107,.1);
        }

        .ra-field textarea {
          resize:vertical;
          min-height:80px;
        }

        .ra-file-preview {
          display:flex;
          gap:14px;
          align-items:center;
          padding:12px;
          border:1px solid var(--ra-line);
          background:#f8fafc;
          border-radius:11px;
          margin-top:12px;
        }

        .ra-file-preview img {
          width:76px;
          height:68px;
          border-radius:8px;
          object-fit:cover;
        }

        .ra-file-preview strong {
          display:block;
          font-size:12px;
          overflow-wrap:anywhere;
        }

        .ra-file-preview span {
          display:block;
          color:var(--ra-muted);
          font-size:11px;
          margin-top:5px;
        }

        .ra-alert {
          padding:12px 14px;
          border-radius:10px;
          font-size:13px;
          margin:14px 0;
          line-height:1.5;
        }

        .ra-error {
          background:#fff0ef;
          border:1px solid #f4ceca;
          color:#a93232;
        }

        .ra-success {
          background:#eaf7f1;
          border:1px solid #ccebdd;
          color:#167453;
        }

        .ra-ai-submit { margin-top:19px; min-width:190px; }

        .ra-result {
          border-top:1px solid var(--ra-line);
          margin-top:24px;
          padding-top:22px;
        }

        .ra-result-top {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:12px;
          flex-wrap:wrap;
          margin-bottom:17px;
        }

        .ra-result-top h3 { margin:0; font-size:19px; }

        .ra-badge {
          display:inline-flex;
          border-radius:30px;
          padding:7px 12px;
          font-size:11px;
          font-weight:850;
          letter-spacing:.5px;
        }

        .ra-badge.high { background:#ffeded; color:#c33e3e; }
        .ra-badge.medium { background:#fff4df; color:#a86d10; }
        .ra-badge.low { background:#e8f6ef; color:#11734f; }

        .ra-score-panel {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:20px;
          flex-wrap:wrap;
          background:linear-gradient(120deg,#e9f7f2,#f5faf8);
          border:1px solid #d6eee4;
          border-radius:14px;
          padding:20px;
          margin-bottom:16px;
        }

        .ra-score-panel span {
          display:block;
          color:#557468;
          font-size:12px;
          font-weight:700;
        }

        .ra-score-panel strong {
          display:block;
          font-size:35px;
          color:#08765d;
          letter-spacing:-1px;
        }

        .ra-score-panel small {
          font-size:14px;
          color:#638778;
        }

        .ra-result-grid {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:14px;
          margin-top:16px;
        }

        .ra-result-box {
          min-width:0;
          border:1px solid var(--ra-line);
          border-radius:12px;
          padding:15px;
          background:#fff;
        }

        .ra-result-box h4 {
          font-size:13px;
          margin:0 0 12px;
        }

        .ra-component {
          border-top:1px solid #edf0f4;
          padding:11px 0;
        }

        .ra-component:first-child {
          border-top:0;
          padding-top:0;
        }

        .ra-component-top {
          display:flex;
          justify-content:space-between;
          gap:10px;
          font-size:12px;
        }

        .ra-component-top strong { text-transform:capitalize; }

        .ra-component-top span {
          color:var(--ra-green-dark);
          font-weight:800;
        }

        .ra-component-meta {
          display:flex;
          flex-wrap:wrap;
          gap:8px 13px;
          margin-top:7px;
          color:var(--ra-muted);
          font-size:11px;
        }

        .ra-recommendation {
          background:#f5f8fc;
          border:1px solid var(--ra-line);
          padding:15px;
          border-radius:12px;
          margin-top:14px;
        }

        .ra-recommendation strong { font-size:12px; }

        .ra-recommendation p {
          font-size:13px;
          color:#526078;
          margin:7px 0 0;
          line-height:1.6;
        }

        .ra-json {
          background:#111d2c;
          color:#d9e8ef;
          border-radius:9px;
          padding:13px;
          font-size:11px;
          line-height:1.55;
          overflow:auto;
          max-height:260px;
          white-space:pre-wrap;
          overflow-wrap:anywhere;
          margin:0;
        }

        .ra-save-row {
          display:grid;
          grid-template-columns:minmax(0,1fr) auto;
          gap:12px;
          align-items:end;
          margin-top:18px;
          padding:15px;
          background:#f7f9fc;
          border:1px solid var(--ra-line);
          border-radius:12px;
        }

        .ra-save-row label {
          font-size:12px;
          font-weight:750;
        }

        .ra-save-select {
          display:block;
          margin-top:8px;
        }

        .ra-disclaimer {
          font-size:11px;
          line-height:1.6;
          color:var(--ra-muted);
          margin:14px 0 0;
        }

        .ra-how {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:12px;
          margin-top:18px;
        }

        .ra-how-item {
          background:#f7f9fc;
          border:1px solid var(--ra-line);
          border-radius:11px;
          padding:13px;
        }

        .ra-how-item span {
          font-size:10px;
          color:var(--ra-green);
          font-weight:850;
        }

        .ra-how-item strong {
          display:block;
          font-size:12px;
          margin:6px 0;
        }

        .ra-how-item p {
          font-size:11px;
          line-height:1.5;
          color:var(--ra-muted);
          margin:0;
        }

        .ra-history-header {
          display:flex;
          justify-content:space-between;
          align-items:center;
          flex-wrap:wrap;
          gap:12px;
          margin-bottom:16px;
        }

        .ra-history-header h2 { margin:0; font-size:20px; }

        .ra-history-header p {
          color:var(--ra-muted);
          font-size:13px;
          margin:6px 0 0;
        }

        .ra-filter {
          display:flex;
          gap:10px;
          flex-wrap:wrap;
          margin-bottom:15px;
        }

        .ra-filter input { flex:1; min-width:180px; }
        .ra-filter select { width:auto; min-width:150px; }

        .ra-table-wrap {
          overflow-x:auto;
          border:1px solid var(--ra-line);
          border-radius:11px;
        }

        .ra-table {
          width:100%;
          border-collapse:collapse;
          min-width:780px;
          font-size:12px;
        }

        .ra-table th {
          background:#f6f8fb;
          color:#647187;
          text-align:left;
          font-size:10px;
          letter-spacing:.5px;
          text-transform:uppercase;
          padding:13px;
        }

        .ra-table td {
          padding:13px;
          border-top:1px solid #edf0f4;
          vertical-align:middle;
        }

        .ra-table tr:hover td { background:#fbfcfe; }

        .ra-actions {
          display:flex;
          gap:6px;
          flex-wrap:wrap;
        }

        .ra-actions button {
          border:0;
          border-radius:7px;
          padding:7px 9px;
          font-size:11px;
          font-weight:750;
          cursor:pointer;
          background:#edf3f7;
          color:#40516a;
        }

        .ra-actions .delete {
          background:#fff0ef;
          color:#bd3939;
        }

        .ra-muted { color:var(--ra-muted); font-size:12px; }
        .ra-empty {
          text-align:center;
          color:var(--ra-muted);
          padding:28px;
          font-size:13px;
        }

        .ra-modal-overlay {
          position:fixed;
          inset:0;
          z-index:1000;
          background:rgba(10,20,35,.55);
          display:flex;
          align-items:center;
          justify-content:center;
          padding:18px;
        }

        .ra-modal {
          width:min(600px,100%);
          max-height:85vh;
          overflow:auto;
          background:white;
          border-radius:16px;
          padding:22px;
          box-shadow:0 20px 70px rgba(0,0,0,.2);
        }

        .ra-modal-head {
          display:flex;
          justify-content:space-between;
          align-items:center;
          margin-bottom:16px;
        }

        .ra-modal-head h2 { margin:0; font-size:19px; }

        .ra-modal-head button {
          border:0;
          background:#edf1f5;
          border-radius:8px;
          width:32px;
          height:32px;
          cursor:pointer;
          font-size:20px;
        }

        .ra-modal p {
          font-size:13px;
          line-height:1.6;
          color:#536078;
          overflow-wrap:anywhere;
        }

        @media(max-width:900px) {
          .ra-stats {
            grid-template-columns:repeat(3,minmax(0,1fr));
          }
        }

        @media(max-width:600px) {
          .risk-page { padding:13px; }

          .ra-stats {
            grid-template-columns:repeat(2,minmax(0,1fr));
            gap:9px;
          }

          .ra-stat { padding:13px; }
          .ra-stat strong { font-size:23px; }

          .ra-form-grid,
          .ra-result-grid,
          .ra-how {
            grid-template-columns:1fr;
          }

          .ra-field.full { grid-column:auto; }
          .ra-save-row { grid-template-columns:1fr; }
          .ra-save-row .ra-button { width:100%; }
          .ra-header .ra-button { width:100%; }
          .ra-filter { flex-direction:column; }
          .ra-filter select { width:100%; }

          .ra-chart-content { gap:20px; }

          .ra-donut-wrapper {
            width:155px;
            height:155px;
          }

          .ra-chart-legend {
            width:100%;
            min-width:0;
          }
        }
      `}</style>

      <header className="ra-header">
        <div>
          <span className="ra-eyebrow">
            FOODSAFE / INTELLIGENT INSPECTION
          </span>
          <h1>Risk Assessment</h1>
          <p>
            Monitor vendor compliance and identify food safety risks using
            intelligent analysis.
          </p>
        </div>

        <button
          className="ra-button ra-primary"
          onClick={() => {
            setManualOpen(!manualOpen);
            setEditingId(null);
            setManualForm(initialManualForm);
          }}
        >
          {manualOpen ? "Close Form" : "+ New Assessment"}
        </button>
      </header>

      {error && <div className="ra-alert ra-error">{error}</div>}

      {/* STATISTICS */}
      <section className="ra-stats">
        <div className="ra-stat">
          <span>Total Assessments</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="ra-stat">
          <span>High Risk</span>
          <strong className="ra-high">{stats.high}</strong>
        </div>

        <div className="ra-stat">
          <span>Medium Risk</span>
          <strong className="ra-medium">{stats.medium}</strong>
        </div>

        <div className="ra-stat">
          <span>Low Risk</span>
          <strong className="ra-low">{stats.low}</strong>
        </div>

        <div className="ra-stat">
          <span>Average Risk Score</span>
          <strong>{number(stats.average, 1)}</strong>
        </div>
      </section>

      {/* RISK DISTRIBUTION CHART */}
      <RiskDistributionChart assessments={assessments} />

      {/* MULTIMODAL AI ASSESSMENT */}
      <section className="ra-card">
        <div className="ra-card-heading">
          <div>
            <span className="ra-eyebrow">AI POWERED ANALYSIS</span>
            <h2>Multimodal Risk Assessment</h2>
            <p>
              Analyze inspection images, complaints, violation descriptions
              and structured inspection information together.
            </p>
          </div>

          <span className="ra-chip">YOLO + BERT + XGBoost + SHAP</span>
        </div>

        <form onSubmit={handleAIAnalysis}>
          <div className="ra-form-grid">
            <div className="ra-field full">
              <label>Upload Food / Inspection Evidence Image *</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />

              {imagePreview && (
                <div className="ra-file-preview">
                  <img
                    src={imagePreview}
                    alt="Selected inspection evidence"
                  />
                  <div>
                    <strong>{imageFile?.name}</strong>
                    <span>
                      {(imageFile.size / 1024 / 1024).toFixed(2)} MB · Ready
                      for AI analysis
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="ra-field">
              <label>Borough</label>
              <select
                name="borough"
                value={aiForm.borough}
                onChange={changeAI}
              >
                <option>Manhattan</option>
                <option>Brooklyn</option>
                <option>Queens</option>
                <option>Bronx</option>
                <option>Staten Island</option>
              </select>
            </div>

            <div className="ra-field">
              <label>Cuisine</label>
              <input
                name="cuisine"
                value={aiForm.cuisine}
                onChange={changeAI}
                placeholder="Enter cuisine"
              />
            </div>

            <div className="ra-field full">
              <label>Inspection Type</label>
              <input
                name="inspection_type"
                value={aiForm.inspection_type}
                onChange={changeAI}
              />
            </div>

            <div className="ra-field">
              <label>Total Violations</label>
              <input
                type="number"
                min="0"
                name="violation_count"
                value={aiForm.violation_count}
                onChange={changeAI}
              />
            </div>

            <div className="ra-field">
              <label>Critical Violations</label>
              <input
                type="number"
                min="0"
                name="critical_violation_count"
                value={aiForm.critical_violation_count}
                onChange={changeAI}
              />
            </div>

            <div className="ra-field">
              <label>Non-Critical Violations</label>
              <input
                type="number"
                min="0"
                name="non_critical_violation_count"
                value={aiForm.non_critical_violation_count}
                onChange={changeAI}
              />
            </div>

            <div className="ra-field">
              <label>Inspection Year</label>
              <input
                type="number"
                min="2000"
                max="2100"
                name="inspection_year"
                value={aiForm.inspection_year}
                onChange={changeAI}
              />
            </div>

            <div className="ra-field">
              <label>Inspection Month</label>
              <select
                name="inspection_month"
                value={aiForm.inspection_month}
                onChange={changeAI}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {new Date(2000, index).toLocaleString("en", {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>
            </div>

            <div className="ra-field full">
              <label>Citizen Complaint Description</label>
              <textarea
                name="complaint_description"
                value={aiForm.complaint_description}
                onChange={changeAI}
                placeholder="Describe the reported food safety concern..."
              />
            </div>

            <div className="ra-field full">
              <label>Violation Description</label>
              <textarea
                name="violation_description"
                value={aiForm.violation_description}
                onChange={changeAI}
                placeholder="Describe the observed inspection violation..."
              />
            </div>
          </div>

          {aiError && <div className="ra-alert ra-error">{aiError}</div>}

          <button
            type="submit"
            className="ra-button ra-primary ra-ai-submit"
            disabled={aiLoading}
          >
            {aiLoading ? "Analyzing Evidence..." : "✦ Run AI Risk Assessment"}
          </button>
        </form>

        <div className="ra-how">
          <div className="ra-how-item">
            <span>01 / YOLO</span>
            <strong>Food Safety Detection</strong>
            <p>
              Identifies supported food safety and handling observations.
            </p>
          </div>

          <div className="ra-how-item">
            <span>02 / BERT</span>
            <strong>Text Classification</strong>
            <p>
              Classifies complaint categories and violation severity.
            </p>
          </div>

          <div className="ra-how-item">
            <span>03 / XGBOOST</span>
            <strong>Grade Prediction</strong>
            <p>
              Predicts historical inspection grades separately from risk.
            </p>
          </div>
        </div>

        {aiResult && (
          <div className="ra-result">
            <div className="ra-result-top">
              <div>
                <span className="ra-eyebrow">ANALYSIS COMPLETED</span>
                <h3>AI Assessment Result</h3>
              </div>

              <span className={`ra-badge ${riskClass(aiResult.risk_level)}`}>
                {aiResult.risk_level || "UNKNOWN"} RISK
              </span>
            </div>

            <div className="ra-score-panel">
              <div>
                <span>Overall Multimodal Risk Score</span>
                <strong>
                  {number(aiResult.risk_score)}
                  <small> / 100</small>
                </strong>
              </div>

              <span className={`ra-badge ${riskClass(aiResult.risk_level)}`}>
                {aiResult.risk_level}
              </span>
            </div>

            <div className="ra-recommendation">
              <strong>✦ Inspection Recommendation</strong>
              <p>
                {aiResult.recommendation || "Review the AI findings."}
              </p>
            </div>

            <div className="ra-result-grid">
              <div className="ra-result-box">
                <h4>Model Contributions</h4>
                {renderComponents(aiResult.components)}
              </div>

              <div className="ra-result-box">
                <h4>Excluded Components</h4>
                {renderComponents(aiResult.excluded_components)}
              </div>
            </div>

            {aiResult.image_analysis && (
              <div className="ra-result-box" style={{ marginTop: 14 }}>
                <h4>YOLO Image Analysis</h4>
                {renderJSON(aiResult.image_analysis)}
              </div>
            )}

            {aiResult.complaint_analysis && (
              <div className="ra-result-box" style={{ marginTop: 14 }}>
                <h4>Complaint BERT Classification</h4>
                <p className="ra-muted">
                  Category:{" "}
                  <strong>
                    {pretty(aiResult.complaint_analysis.predicted_category)}
                  </strong>
                  {" · "}
                  Confidence:{" "}
                  <strong>
                    {number(
                      Number(aiResult.complaint_analysis.confidence) * 100,
                      2
                    )}%
                  </strong>
                </p>
                {renderJSON(aiResult.complaint_analysis)}
              </div>
            )}

            {aiResult.violation_analysis && (
              <div className="ra-result-box" style={{ marginTop: 14 }}>
                <h4>Violation BERT Classification</h4>
                <p className="ra-muted">
                  Predicted Severity:{" "}
                  <strong>
                    {aiResult.violation_analysis.predicted_severity}
                  </strong>
                  {" · "}
                  Confidence:{" "}
                  <strong>
                    {number(
                      Number(aiResult.violation_analysis.confidence) * 100,
                      2
                    )}%
                  </strong>
                </p>
                {renderJSON(aiResult.violation_analysis)}
              </div>
            )}

            {aiResult.xgboost_grade_analysis && (
              <div className="ra-result-box" style={{ marginTop: 14 }}>
                <h4>XGBoost Historical Inspection Grade</h4>
                <p className="ra-muted">
                  Predicted Grade:{" "}
                  <strong>
                    {aiResult.xgboost_grade_analysis.predicted_grade || "—"}
                  </strong>
                </p>
                {renderJSON(aiResult.xgboost_grade_analysis)}
              </div>
            )}

            {aiResult.structured_inspection && (
              <div className="ra-result-box" style={{ marginTop: 14 }}>
                <h4>Structured Inspection Information</h4>
                {renderJSON(aiResult.structured_inspection)}
              </div>
            )}

            <div className="ra-save-row">
              <label>
                Select vendor to save this assessment

                <select
                  className="ra-save-select"
                  value={manualForm.vendorId}
                  onChange={(event) =>
                    setManualForm((previous) => ({
                      ...previous,
                      vendorId: event.target.value,
                    }))
                  }
                >
                  <option value="">Select Vendor</option>

                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.vendorName || vendor.businessName} (ID:{" "}
                      {vendor.id})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="ra-button ra-primary"
                onClick={saveAIResult}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save AI Assessment"}
              </button>
            </div>

            <p className="ra-disclaimer">
              Inspector review required. AI predictions are decision-support
              results and must be verified through physical inspection.
              Unavailable detections do not prove the absence of hazards.
              Model limitations and risk-score validation requirements should
              be considered before operational decisions.
            </p>
          </div>
        )}
      </section>

      {/* MANUAL ASSESSMENT */}
      {manualOpen && (
        <section className="ra-card">
          <div className="ra-card-heading">
            <div>
              <span className="ra-eyebrow">ASSESSMENT MANAGEMENT</span>
              <h2>{editingId ? "Update Assessment" : "Create Assessment"}</h2>
            </div>
          </div>

          <form onSubmit={handleManualSubmit}>
            <div className="ra-form-grid">
              <div className="ra-field">
                <label>Vendor *</label>
                <select
                  name="vendorId"
                  value={manualForm.vendorId}
                  onChange={changeManual}
                  required
                >
                  <option value="">Select Vendor</option>

                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.vendorName || vendor.businessName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ra-field">
                <label>Risk Score (0–100) *</label>
                <input
                  type="number"
                  name="riskScore"
                  min="0"
                  max="100"
                  value={manualForm.riskScore}
                  onChange={changeManual}
                  required
                />
              </div>

              <div className="ra-field">
                <label>Risk Level *</label>
                <select
                  name="riskLevel"
                  value={manualForm.riskLevel}
                  onChange={changeManual}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>

              <div className="ra-field full">
                <label>Risk Factors</label>
                <textarea
                  name="riskFactors"
                  value={manualForm.riskFactors}
                  onChange={changeManual}
                />
              </div>

              <div className="ra-field full">
                <label>Recommendations</label>
                <textarea
                  name="recommendations"
                  value={manualForm.recommendations}
                  onChange={changeManual}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button
                type="submit"
                className="ra-button ra-primary"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Assessment"
                    : "Create Assessment"}
              </button>

              <button
                type="button"
                className="ra-button ra-secondary"
                onClick={resetManual}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ASSESSMENT HISTORY */}
      <section className="ra-card">
        <div className="ra-history-header">
          <div>
            <span className="ra-eyebrow">RECORDS & MONITORING</span>
            <h2>Assessment History</h2>
            <p>Review and manage saved vendor risk assessments.</p>
          </div>

          <button
            className="ra-button ra-secondary"
            onClick={fetchAssessments}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        <div className="ra-filter">
          <input
            placeholder="Search vendor or risk level..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={filterLevel}
            onChange={(event) => setFilterLevel(event.target.value)}
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>
        </div>

        {loading ? (
          <div className="ra-empty">Loading assessments...</div>
        ) : filteredAssessments.length === 0 ? (
          <div className="ra-empty">No assessments found.</div>
        ) : (
          <div className="ra-table-wrap">
            <table className="ra-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Vendor</th>
                  <th>Risk Score</th>
                  <th>Risk Level</th>
                  <th>Recommendation</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAssessments.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>

                    <td>
                      {item.vendor?.vendorName ||
                        item.vendor?.businessName ||
                        "Unknown Vendor"}
                    </td>

                    <td>
                      <strong>{number(item.riskScore, 1)}</strong>
                    </td>

                    <td>
                      <span className={`ra-badge ${riskClass(item.riskLevel)}`}>
                        {item.riskLevel || "UNKNOWN"}
                      </span>
                    </td>

                    <td>{item.recommendations || "—"}</td>

                    <td>
                      <div className="ra-actions">
                        <button onClick={() => setSelectedAssessment(item)}>
                          View
                        </button>

                        <button onClick={() => handleEdit(item)}>
                          Edit
                        </button>

                        <button
                          className="delete"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* DETAILS MODAL */}
      {selectedAssessment && (
        <div
          className="ra-modal-overlay"
          onClick={() => setSelectedAssessment(null)}
        >
          <div className="ra-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ra-modal-head">
              <h2>Assessment Details</h2>
              <button onClick={() => setSelectedAssessment(null)}>×</button>
            </div>

            <p>
              <strong>Assessment ID:</strong> {selectedAssessment.id}
            </p>

            <p>
              <strong>Vendor:</strong>{" "}
              {selectedAssessment.vendor?.vendorName ||
                selectedAssessment.vendor?.businessName ||
                "Unknown"}
            </p>

            <p>
              <strong>Risk Score:</strong> {selectedAssessment.riskScore}
            </p>

            <p>
              <strong>Risk Level:</strong> {selectedAssessment.riskLevel}
            </p>

            <p><strong>Risk Factors:</strong></p>

            <pre className="ra-json">
              {selectedAssessment.riskFactors || "No risk factors recorded."}
            </pre>

            <p><strong>Recommendations:</strong></p>

            <p>
              {selectedAssessment.recommendations ||
                "No recommendations recorded."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RiskAssessment;
