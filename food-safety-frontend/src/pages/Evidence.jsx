
import { useEffect, useState } from "react";
import api from "../services/api";

function Evidence() {
    const [evidenceList, setEvidenceList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState("ALL");
    const [selectedEvidence, setSelectedEvidence] = useState(null);
    const [message, setMessage] = useState("");
    const [previewUrl, setPreviewUrl] = useState("");
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    const fetchEvidence = async () => {
        try {
            setLoading(true);
            setMessage("");
            const response = await api.get("/evidence");
            const records = Array.isArray(response.data)
                ? response.data
                : response.data?.value || [];
            setEvidenceList(records);
        } catch (error) {
            console.error("Error loading evidence:", error);
            setMessage("Unable to load evidence records.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvidence();
    }, []);

    useEffect(() => {
        if (!selectedEvidence) {
            setPreviewUrl("");
            setPreviewError("");
            return;
        }

        let imageUrl = "";
        let cancelled = false;

        const fetchImage = async () => {
            try {
                setPreviewLoading(true);
                setPreviewError("");
                setPreviewUrl("");

                const response = await api.get(
                    `/evidence/${selectedEvidence.id}/image`,
                    { responseType: "blob" }
                );

                if (cancelled) return;
                imageUrl = URL.createObjectURL(response.data);
                setPreviewUrl(imageUrl);
            } catch (error) {
                console.error("Image preview error:", error);
                if (!cancelled) setPreviewError("Unable to display uploaded image.");
            } finally {
                if (!cancelled) setPreviewLoading(false);
            }
        };

        fetchImage();

        return () => {
            cancelled = true;
            if (imageUrl) URL.revokeObjectURL(imageUrl);
        };
    }, [selectedEvidence]);

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this evidence?")) return;

        try {
            await api.delete(`/evidence/${id}`);
            setMessage("Evidence deleted successfully!");
            setSelectedEvidence(null);
            await fetchEvidence();
        } catch (error) {
            console.error("Delete error:", error);
            setMessage("Unable to delete evidence.");
        }
    };

    const filteredEvidence = evidenceList.filter(item => {
        const text = search.toLowerCase();
        const matchesSearch =
            String(item.id).includes(text) ||
            (item.fileName || "").toLowerCase().includes(text) ||
            String(item.complaintId || "").includes(text) ||
            String(item.vendorId || "").includes(text) ||
            String(item.inspectionId || "").includes(text);

        return matchesSearch &&
            (filterType === "ALL" || item.evidenceType === filterType);
    });

    const typeClass = type =>
        `evidence-type-badge evidence-type-${(type || "other").toLowerCase()}`;

    const formatDate = date =>
        date ? new Date(date).toLocaleString() : "-";

    return (
        <div className="page-container evidence-page">
            <div className="evidence-heading">
                <div>
                    <span className="evidence-eyebrow">DOCUMENTATION & PROOF</span>
                    <h1>Evidence Management</h1>
                    <p>Access, review and manage food safety evidence submitted across the platform.</p>
                </div>
                <button className="evidence-refresh" onClick={fetchEvidence} disabled={loading}>
                    ↻ {loading ? "Refreshing..." : "Refresh records"}
                </button>
            </div>

            {message && <div className="evidence-alert"><span>ⓘ</span>{message}<button onClick={() => setMessage("")}>×</button></div>}

            <div className="evidence-stats">
                <div className="evidence-stat-card"><span className="evidence-stat-icon">▧</span><div><small>Total evidence</small><strong>{evidenceList.length}</strong></div></div>
                <div className="evidence-stat-card"><span className="evidence-stat-icon evidence-icon-blue">▤</span><div><small>Complaint records</small><strong>{evidenceList.filter(x => x.evidenceType === "COMPLAINT").length}</strong></div></div>
                <div className="evidence-stat-card"><span className="evidence-stat-icon evidence-icon-green">✓</span><div><small>Inspection records</small><strong>{evidenceList.filter(x => x.evidenceType === "INSPECTION").length}</strong></div></div>
                <div className="evidence-stat-card"><span className="evidence-stat-icon evidence-icon-amber">⌂</span><div><small>Vendor records</small><strong>{evidenceList.filter(x => x.evidenceType === "VENDOR").length}</strong></div></div>
            </div>

            <section className="evidence-record-panel">
                <div className="evidence-panel-heading">
                    <div><span className="evidence-eyebrow">EVIDENCE LIBRARY</span><h2>Uploaded records</h2><p>Search by file name or related record ID.</p></div>
                    <span className="evidence-record-count">{filteredEvidence.length} records</span>
                </div>

                <div className="evidence-toolbar">
                    <div className="evidence-search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, filename or related ID..." /></div>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)} aria-label="Filter evidence type">
                        <option value="ALL">All evidence types</option>
                        <option value="COMPLAINT">Complaint</option>
                        <option value="INSPECTION">Inspection</option>
                        <option value="VENDOR">Vendor</option>
                    </select>
                </div>

                {loading ? <div className="evidence-empty">Loading evidence records...</div> :
                    filteredEvidence.length === 0 ? (
                        <div className="evidence-empty"><span>▧</span><h3>No evidence records found</h3><p>Try another search term or evidence type.</p></div>
                    ) : (
                        <div className="evidence-table-wrap">
                            <table className="evidence-table">
                                <thead><tr><th>ID</th><th>File</th><th>Type</th><th>Complaint</th><th>Vendor</th><th>Inspection</th><th>Uploaded by</th><th>Uploaded at</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {filteredEvidence.map(item => (
                                        <tr key={item.id}>
                                            <td><strong className="evidence-id">#{item.id}</strong></td>
                                            <td><div className="evidence-file-cell"><span className="evidence-file-icon">▧</span><span title={item.fileName}>{item.fileName || "Untitled file"}</span></div></td>
                                            <td><span className={typeClass(item.evidenceType)}>{item.evidenceType || "OTHER"}</span></td>
                                            <td>{item.complaintId ?? "—"}</td>
                                            <td>{item.vendorId ?? "—"}</td>
                                            <td>{item.inspectionId ?? "—"}</td>
                                            <td>{item.uploadedBy || "—"}</td>
                                            <td>{formatDate(item.uploadedAt)}</td>
                                            <td><div className="evidence-actions"><button className="evidence-view-btn" onClick={() => setSelectedEvidence(item)}>View</button><button className="evidence-delete-btn" onClick={() => handleDelete(item.id)}>Delete</button></div></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
            </section>

            {selectedEvidence && (
                <div className="evidence-modal-backdrop" onClick={() => setSelectedEvidence(null)}>
                    <section className="evidence-detail-modal" onClick={e => e.stopPropagation()}>
                        <div className="evidence-modal-heading">
                            <div><span className="evidence-eyebrow">FILE INFORMATION</span><h2>Evidence details</h2><p>Record #{selectedEvidence.id}</p></div>
                            <button onClick={() => setSelectedEvidence(null)} aria-label="Close details">×</button>
                        </div>

                        <div className="evidence-detail-grid">
                            <div><small>File name</small><strong>{selectedEvidence.fileName || "—"}</strong></div>
                            <div><small>Evidence type</small><span className={typeClass(selectedEvidence.evidenceType)}>{selectedEvidence.evidenceType || "OTHER"}</span></div>
                            <div><small>Complaint ID</small><strong>{selectedEvidence.complaintId ?? "—"}</strong></div>
                            <div><small>Vendor ID</small><strong>{selectedEvidence.vendorId ?? "—"}</strong></div>
                            <div><small>Inspection ID</small><strong>{selectedEvidence.inspectionId ?? "—"}</strong></div>
                            <div><small>Uploaded by</small><strong>{selectedEvidence.uploadedBy || "—"}</strong></div>
                            <div><small>Uploaded at</small><strong>{formatDate(selectedEvidence.uploadedAt)}</strong></div>
                        </div>

                        <div className="evidence-preview-section">
                            <div><h3>Uploaded image</h3><p>Preview of the stored evidence file.</p></div>
                            <div className="evidence-image-stage">
                                {previewLoading && <p>Loading image preview...</p>}
                                {previewError && <p className="evidence-preview-error">{previewError}</p>}
                                {previewUrl && <img src={previewUrl} alt={selectedEvidence.fileName || "Uploaded evidence"} />}
                                {!previewLoading && !previewError && !previewUrl && <p>Image preview is not available.</p>}
                            </div>
                        </div>

                        <div className="evidence-path"><small>Stored file path</small><p>{selectedEvidence.filePath || "Not provided"}</p></div>
                        <div className="evidence-modal-actions"><button className="evidence-close-btn" onClick={() => setSelectedEvidence(null)}>Close details</button></div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default Evidence;
