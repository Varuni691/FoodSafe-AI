
import { useEffect, useState } from "react";
import "./AIImageAnalysis.css";

const API_BASE_URL =
    `${window.location.protocol}//${window.location.hostname}:8080/api`;

const MODEL_SECTIONS = [
    {
        key: "safety",
        title: "Food Safety Detection",
        subtitle: "Identifies potential food safety and handling issues",
        icon: "🛡️",
    },
    {
        key: "quality",
        title: "Food Quality & Freshness",
        subtitle: "Classifies supported fruit and meat freshness categories",
        icon: "🥬",
    },
    {
        key: "waste",
        title: "Food Waste Detection",
        subtitle: "Identifies waste-related objects",
        icon: "♻️",
    },
];

function getStoredRole(userRole) {
    if (userRole) {
        return String(userRole).replace("ROLE_", "").toUpperCase();
    }

    try {
        const user = JSON.parse(sessionStorage.getItem("user") || "{}");
        return String(user.role || "")
            .replace("ROLE_", "")
            .toUpperCase();
    } catch {
        return "";
    }
}

function AIImageAnalysis({ userRole }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [assessmentHistory, setAssessmentHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");

    const normalizedRole = getStoredRole(userRole);
    const isCitizen = normalizedRole === "CITIZEN";
    const isInspector = normalizedRole === "INSPECTOR";

    const roleGuidance = {
        CITIZEN: {
            eyebrow: "FOODSAFE / CITIZEN FOOD CHECK",
            description:
                "Upload a food photograph to check for visible signs of food quality concerns and potential safety issues.",
            uploadTitle: "Upload a Food Image",
            uploadDescription:
                "Select a photograph of the food you want to analyze.",
            noteTitle: "Helpful Food Safety Guidance",
            note:
                "Use the AI result as preliminary guidance. If food looks or smells unusual, avoid consuming it and seek appropriate advice.",
        },
        INSPECTOR: {
            eyebrow: "FOODSAFE / INTELLIGENT INSPECTION",
            description:
                "Upload food inspection photographs and analyze them using three specialized YOLOv8 models.",
            uploadTitle: "Upload Inspection Image",
            uploadDescription:
                "Select a photograph captured during a food safety inspection.",
            noteTitle: "Inspector Review Required",
            note:
                "AI predictions are decision-support results. Confirm findings through physical inspection and professional judgment.",
        },
    };

    const guidance =
        roleGuidance[normalizedRole] || roleGuidance.INSPECTOR;

    // Authenticated request helper.
    const authenticatedFetch = async (endpoint, options = {}) => {
        const token = sessionStorage.getItem("token");

        if (!token) {
            throw new Error("Your session has expired. Please log in again.");
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                ...options.headers,
            },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.message ||
                data.detail ||
                "The request failed. Please try again."
            );
        }

        return data;
    };

    // Load saved assessment history only for citizens.
    useEffect(() => {
        if (!isCitizen) {
            setAssessmentHistory([]);
            return;
        }

        let active = true;

        const loadHistory = async () => {
            setHistoryLoading(true);
            setHistoryError("");

            try {
                const data = await authenticatedFetch(
                    "/citizen/image-assessments"
                );

                if (active) {
                    setAssessmentHistory(
                        Array.isArray(data) ? data : []
                    );
                }
            } catch (err) {
                if (active) {
                    setHistoryError(
                        err.message || "Unable to load assessment history."
                    );
                }
            } finally {
                if (active) {
                    setHistoryLoading(false);
                }
            }
        };

        loadHistory();

        return () => {
            active = false;
        };
    }, [isCitizen]);

    // Clean up the selected image preview URL.
    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    const handleFileChange = (event) => {
        const selected = event.target.files?.[0];

        setError("");
        setResult(null);

        if (!selected) return;

        if (!selected.type.startsWith("image/")) {
            setFile(null);
            setPreview("");
            setError("Please select a valid image.");
            return;
        }

        setFile(selected);
        setPreview(URL.createObjectURL(selected));
    };

    const handleAnalyze = async () => {
        if (!file) {
            setError("Please select an image before starting analysis.");
            return;
        }

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            // First: obtain the three YOLO model results and annotated images.
            const detectionData = await authenticatedFetch(
                "/ai/image-analysis",
                {
                    method: "POST",
                    body: formData,
                }
            );

            if (!detectionData.success || !detectionData.analysis) {
                throw new Error(
                    "The image detection service returned an invalid response."
                );
            }

            let savedAssessment = null;

            // Second: citizens receive a multimodal risk score,
            // which Spring Boot saves against their authenticated account.
            if (isCitizen) {
                const assessmentFormData = new FormData();
                assessmentFormData.append("file", file);

                savedAssessment = await authenticatedFetch(
                    "/citizen/image-assessments/analyze",
                    {
                        method: "POST",
                        body: assessmentFormData,
                    }
                );

                // Refresh citizen history after successful saving.
                const history = await authenticatedFetch(
                    "/citizen/image-assessments"
                );

                setAssessmentHistory(
                    Array.isArray(history) ? history : []
                );
            }

            setResult({
                ...detectionData,
                savedAssessment,
            });

        } catch (err) {
            console.error("FoodSafe AI Image Analysis Error:", err);

            setError(
                err.message ||
                "Unable to complete image analysis. Please check the backend and AI services."
            );
        } finally {
            setLoading(false);
        }
    };

    const getImageSource = (section) => {
        if (!section?.annotated_image_base64) return "";

        return `data:${section.annotated_image_mime_type || "image/jpeg"};base64,${section.annotated_image_base64}`;
    };

    const formatConfidence = (confidence) => {
        const value = Number(confidence);

        if (!Number.isFinite(value)) return "N/A";

        return `${(value * 100).toFixed(2)}%`;
    };

    const formatDate = (dateValue) => {
        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return dateValue;

        return date.toLocaleString();
    };

    const handleReset = () => {
        setFile(null);
        setPreview("");
        setResult(null);
        setError("");

        const input = document.getElementById("foodsafe-ai-image");

        if (input) {
            input.value = "";
        }
    };

    const handleRefreshHistory = async () => {
        if (!isCitizen) return;

        setHistoryLoading(true);
        setHistoryError("");

        try {
            const history = await authenticatedFetch(
                "/citizen/image-assessments"
            );

            setAssessmentHistory(
                Array.isArray(history) ? history : []
            );
        } catch (err) {
            setHistoryError(
                err.message || "Unable to refresh assessment history."
            );
        } finally {
            setHistoryLoading(false);
        }
    };

    const analysis = result?.analysis || {};
    const savedAssessment = result?.savedAssessment;

    const totalDetections = MODEL_SECTIONS.reduce(
        (total, section) =>
            total +
            Number(analysis[section.key]?.detection_count || 0),
        0
    );

    // Parse the complete AI response stored in the database.
    let assessmentDetails = {};

    try {
        assessmentDetails = savedAssessment?.componentScores
            ? JSON.parse(savedAssessment.componentScores)
            : {};
    } catch {
        assessmentDetails = {};
    }

    const components = assessmentDetails.components || {};
    const excludedComponents =
        assessmentDetails.excluded_components || {};

    const riskScore = savedAssessment?.riskScore;
    const riskLevel = savedAssessment?.riskLevel;

    return (
        <section className="ai-image-page">

            {/* PAGE HEADER */}

            <div className="ai-image-header">
                <div>
                    <span className="ai-image-eyebrow">
                        {guidance.eyebrow}
                    </span>

                    <h1>AI Image Analysis</h1>

                    <p>{guidance.description}</p>
                </div>

                <div className="ai-image-status">
                    <span className="ai-status-dot"></span>
                    YOLOv8 AI Service
                </div>
            </div>

            {/* MODEL INFORMATION */}

            <div className="ai-image-info-grid">
                <div className="ai-image-info-card">
                    <span>🛡️</span>
                    <div>
                        <strong>Safety Detection</strong>
                        <small>Food safety observations</small>
                    </div>
                </div>

                <div className="ai-image-info-card">
                    <span>🥬</span>
                    <div>
                        <strong>Quality Detection</strong>
                        <small>Freshness classification</small>
                    </div>
                </div>

                <div className="ai-image-info-card">
                    <span>♻️</span>
                    <div>
                        <strong>Waste Detection</strong>
                        <small>Waste-related objects</small>
                    </div>
                </div>
            </div>

            {/* UPLOAD WORKSPACE */}

            <div className="ai-image-workspace">

                <div className="ai-image-upload-panel">
                    <div className="ai-image-panel-heading">
                        <div>
                            <span className="ai-image-step">
                                STEP 01
                            </span>

                            <h2>{guidance.uploadTitle}</h2>

                            <p>{guidance.uploadDescription}</p>
                        </div>
                    </div>

                    <label
                        className={`ai-image-dropzone ${
                            preview ? "has-image" : ""
                        }`}
                        htmlFor="foodsafe-ai-image"
                    >
                        {preview ? (
                            <img
                                src={preview}
                                alt="Selected food image"
                                className="ai-image-preview"
                            />
                        ) : (
                            <div className="ai-image-empty">
                                <span className="ai-image-upload-icon">
                                    ↑
                                </span>

                                <strong>
                                    Choose a food photograph
                                </strong>

                                <span>
                                    Click here to browse your device
                                </span>

                                <small>
                                    Supported image formats: JPG, PNG, WEBP
                                </small>
                            </div>
                        )}
                    </label>

                    <input
                        id="foodsafe-ai-image"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        hidden
                    />

                    {file && (
                        <div className="ai-image-file-info">
                            <span>📄</span>

                            <div>
                                <strong>{file.name}</strong>
                                <small>
                                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                                </small>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="ai-image-error" role="alert">
                            <strong>Analysis Error</strong>
                            <p>{error}</p>
                        </div>
                    )}

                    <div className="ai-image-actions">
                        <button
                            type="button"
                            className="ai-image-analyze-btn"
                            onClick={handleAnalyze}
                            disabled={!file || loading}
                        >
                            {loading
                                ? "Analyzing Image..."
                                : "✦ Analyze with AI"}
                        </button>

                        <button
                            type="button"
                            className="ai-image-reset-btn"
                            onClick={handleReset}
                            disabled={
                                loading ||
                                (!file && !result && !error)
                            }
                        >
                            Reset
                        </button>
                    </div>

                    {loading && (
                        <div className="ai-image-loading">
                            <span className="ai-image-spinner"></span>

                            <div>
                                <strong>
                                    AI analysis in progress
                                </strong>

                                <small>
                                    Running safety, quality, waste and
                                    multimodal risk analysis...
                                </small>
                            </div>
                        </div>
                    )}
                </div>

                {/* HOW IT WORKS */}

                <div className="ai-image-process-panel">
                    <span className="ai-image-step">
                        HOW IT WORKS
                    </span>

                    <h2>Three-model analysis</h2>

                    {MODEL_SECTIONS.map((section, index) => (
                        <div
                            className="ai-image-process-item"
                            key={section.key}
                        >
                            <span className="ai-image-process-number">
                                0{index + 1}
                            </span>

                            <div>
                                <strong>{section.title}</strong>
                                <p>{section.subtitle}</p>
                            </div>
                        </div>
                    ))}

                    <div className="ai-image-process-note">
                        <strong>{guidance.noteTitle}</strong>
                        <p>{guidance.note}</p>
                    </div>
                </div>
            </div>

            {/* CITIZEN MULTIMODAL RISK SCORE */}

            {isCitizen && savedAssessment && (
                <div
                    className="ai-image-results"
                    style={{ marginTop: "28px" }}
                >
                    <div className="ai-image-results-heading">
                        <div>
                            <span className="ai-image-step">
                                MULTIMODAL ASSESSMENT
                            </span>

                            <h2>Food Safety Risk Assessment</h2>

                            <p>
                                Your AI-generated assessment has been
                                saved to your account.
                            </p>
                        </div>

                        <span className="ai-image-success">
                            ✓ Saved Successfully
                        </span>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(180px, 1fr))",
                            gap: "16px",
                            marginTop: "20px",
                        }}
                    >
                        <div className="ai-image-info-card">
                            <div>
                                <small>Multimodal Risk Score</small>
                                <strong style={{ fontSize: "28px" }}>
                                    {Number(riskScore).toFixed(2)} / 100
                                </strong>
                            </div>
                        </div>

                        <div className="ai-image-info-card">
                            <div>
                                <small>Risk Classification</small>
                                <strong style={{ fontSize: "24px" }}>
                                    {riskLevel}
                                </strong>
                            </div>
                        </div>

                        <div className="ai-image-info-card">
                            <div>
                                <small>Assessment ID</small>
                                <strong style={{ fontSize: "24px" }}>
                                    #{savedAssessment.id}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: "22px" }}>
                        <h3>AI Recommendation</h3>
                        <p>
                            {savedAssessment.recommendation ||
                                "No recommendation was returned."}
                        </p>
                    </div>

                    <div style={{ marginTop: "22px" }}>
                        <h3>Risk Score Components</h3>

                        {Object.keys(components).length > 0 ? (
                            <div className="ai-image-detection-table-wrap">
                                <table className="ai-image-detection-table">
                                    <thead>
                                        <tr>
                                            <th>Component</th>
                                            <th>Score</th>
                                            <th>Weight</th>
                                            <th>Weighted Contribution</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {Object.entries(components).map(
                                            ([key, value]) => (
                                                <tr key={key}>
                                                    <td>
                                                        <strong>{key.replaceAll("_", " ")}</strong>
                                                    </td>
                                                    <td>
                                                        {Number(value.score).toFixed(2)}
                                                    </td>
                                                    <td>
                                                        {(Number(value.weight) * 100).toFixed(0)}%
                                                    </td>
                                                    <td>
                                                        {Number(
                                                            value.weighted_contribution
                                                        ).toFixed(2)}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p>
                                Component breakdown is not available in
                                this assessment response.
                            </p>
                        )}

                        {Object.keys(excludedComponents).length > 0 && (
                            <div style={{ marginTop: "16px" }}>
                                <h4>Excluded Components</h4>

                                {Object.entries(excludedComponents).map(
                                    ([key, value]) => (
                                        <p key={key}>
                                            <strong>{key.replaceAll("_", " ")}:</strong>{" "}
                                            {typeof value === "string"
                                                ? value
                                                : value?.reason || "Not available"}
                                        </p>
                                    )
                                )}
                            </div>
                        )}
                    </div>

                    <p style={{ marginTop: "18px", fontSize: "13px" }}>
                        Assessment date: {formatDate(savedAssessment.assessedAt)}
                    </p>

                    <div className="ai-image-disclaimer">
                        <strong>Important</strong>
                        <p>
                            This score is an AI-generated decision-support
                            estimate based on available image and inspection
                            information. It does not certify that food is
                            safe to consume or replace laboratory testing
                            and professional food safety inspection.
                        </p>
                    </div>
                </div>
            )}

            {/* IMAGE DETECTION RESULTS */}

            {result && (
                <div className="ai-image-results">

                    <div className="ai-image-results-heading">
                        <div>
                            <span className="ai-image-step">
                                STEP 02
                            </span>

                            <h2>AI Image Detection Results</h2>

                            <p>
                                Analysis completed for {result.filename}
                            </p>
                        </div>

                        <span className="ai-image-success">
                            ✓ Analysis Completed
                        </span>
                    </div>

                    {/* SUMMARY */}

                    <div className="ai-image-summary-grid">
                        <div>
                            <span>Image Width</span>
                            <strong>
                                {result.image_size?.width ?? "—"} px
                            </strong>
                        </div>

                        <div>
                            <span>Image Height</span>
                            <strong>
                                {result.image_size?.height ?? "—"} px
                            </strong>
                        </div>

                        <div>
                            <span>Total Detections</span>
                            <strong>{totalDetections}</strong>
                        </div>

                        <div>
                            <span>Detection Threshold</span>
                            <strong>
                                {result.confidence_threshold != null
                                    ? `${(
                                        result.confidence_threshold * 100
                                    ).toFixed(0)}%`
                                    : "Not provided"}
                            </strong>
                        </div>
                    </div>

                    {/* MODEL RESULTS */}

                    <div className="ai-image-model-results">
                        {MODEL_SECTIONS.map((section) => {
                            const modelResult =
                                analysis[section.key] || {};

                            const detections =
                                modelResult.detections || [];

                            const annotatedImage =
                                getImageSource(modelResult);

                            return (
                                <article
                                    className="ai-image-model-card"
                                    key={section.key}
                                >
                                    <div className="ai-image-model-heading">
                                        <div className="ai-image-model-title">
                                            <span>{section.icon}</span>

                                            <div>
                                                <h3>{section.title}</h3>
                                                <p>{section.subtitle}</p>
                                            </div>
                                        </div>

                                        <span className="ai-image-detection-count">
                                            {modelResult.detection_count ??
                                                detections.length}{" "}
                                            detections
                                        </span>
                                    </div>

                                    {annotatedImage && (
                                        <div className="ai-image-annotated-wrap">
                                            <img
                                                src={annotatedImage}
                                                alt={`${section.title} annotated result`}
                                            />
                                        </div>
                                    )}

                                    <div className="ai-image-detection-list">
                                        <h4>Detected Objects</h4>

                                        {detections.length > 0 ? (
                                            <div className="ai-image-detection-table-wrap">
                                                <table className="ai-image-detection-table">
                                                    <thead>
                                                        <tr>
                                                            <th>Detected Label</th>
                                                            <th>Confidence</th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {detections.map(
                                                            (detection, index) => (
                                                                <tr
                                                                    key={`${detection.label}-${index}`}
                                                                >
                                                                    <td>
                                                                        <strong>
                                                                            {detection.label}
                                                                        </strong>
                                                                    </td>

                                                                    <td>
                                                                        <span className="ai-image-confidence">
                                                                            {formatConfidence(
                                                                                detection.confidence
                                                                            )}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <p className="ai-image-no-detection">
                                                No objects detected above the
                                                configured confidence threshold.
                                            </p>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {/* DISCLAIMER */}

                    <div className="ai-image-disclaimer">
                        <strong>Important food safety notes</strong>

                        <ul>
                            {(result.notes || []).map((note, index) => (
                                <li key={index}>{note}</li>
                            ))}
                        </ul>

                        <p>
                            These results are based on visible image features
                            and AI model predictions. They cannot confirm
                            that food is safe to eat or detect invisible
                            pathogens, toxins or chemical contamination.
                            Do not rely on this analysis alone to decide
                            whether food is safe for consumption.
                        </p>
                    </div>
                </div>
            )}

            {/* CITIZEN ASSESSMENT HISTORY */}

            {isCitizen && (
                <div
                    className="ai-image-results"
                    style={{ marginTop: "28px" }}
                >
                    <div className="ai-image-results-heading">
                        <div>
                            <span className="ai-image-step">
                                YOUR RECORDS
                            </span>

                            <h2>Assessment History</h2>

                            <p>
                                Previously saved food safety assessments
                                from your account.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="ai-image-reset-btn"
                            onClick={handleRefreshHistory}
                            disabled={historyLoading}
                        >
                            {historyLoading ? "Refreshing..." : "↻ Refresh"}
                        </button>
                    </div>

                    {historyError && (
                        <div className="ai-image-error" role="alert">
                            {historyError}
                        </div>
                    )}

                    {historyLoading ? (
                        <p>Loading your assessment history...</p>
                    ) : assessmentHistory.length > 0 ? (
                        <div className="ai-image-detection-table-wrap">
                            <table className="ai-image-detection-table">
                                <thead>
                                    <tr>
                                        <th>Assessment ID</th>
                                        <th>Image</th>
                                        <th>Risk Score</th>
                                        <th>Risk Level</th>
                                        <th>Recommendation</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {assessmentHistory.map((item) => (
                                        <tr key={item.id}>
                                            <td>#{item.id}</td>

                                            <td>
                                                {item.imageFilename || "Image"}
                                            </td>

                                            <td>
                                                <strong>
                                                    {Number(item.riskScore).toFixed(2)}
                                                </strong>
                                            </td>

                                            <td>
                                                <strong>{item.riskLevel}</strong>
                                            </td>

                                            <td>
                                                {item.recommendation || "—"}
                                            </td>

                                            <td>
                                                {formatDate(item.assessedAt)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="ai-image-no-detection">
                            You have no saved assessments yet. Upload an
                            image and analyze it to create your first record.
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}

export default AIImageAnalysis;
