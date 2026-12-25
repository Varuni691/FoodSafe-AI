
import { useEffect, useState } from "react";
import api from "../services/api";

function QRVerification() {
    const [vendorList, setVendorList] = useState([]);
    const [selectedVendor, setSelectedVendor] = useState("");
    const [qrImage, setQrImage] = useState("");
    const [loading, setLoading] = useState(false);
    const [vendorsLoading, setVendorsLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [verification, setVerification] = useState(null);
    const [verifying, setVerifying] = useState(false);

    const fetchVendors = async () => {
        try {
            setVendorsLoading(true);
            setMessage("");
            const response = await api.get("/vendors");
            const records = Array.isArray(response.data)
                ? response.data
                : response.data?.value || [];
            setVendorList(records);
        } catch (error) {
            console.error("Error fetching vendors:", error);
            setMessage("Unable to load vendors.");
        } finally {
            setVendorsLoading(false);
        }
    };

    useEffect(() => {
        fetchVendors();
    }, []);

    useEffect(() => {
        return () => {
            if (qrImage) URL.revokeObjectURL(qrImage);
        };
    }, [qrImage]);

    const generateQRCode = async () => {
        if (!selectedVendor) {
            setMessage("Please select a vendor first.");
            return;
        }

        try {
            setLoading(true);
            setMessage("");
            setVerification(null);
            setQrImage("");

            const response = await api.get(
                `/vendors/${selectedVendor}/qr-code`,
                { responseType: "blob" }
            );

            setQrImage(URL.createObjectURL(response.data));
            setMessage("QR code generated successfully!");
        } catch (error) {
            console.error("QR generation error:", error);
            setMessage("Unable to generate QR code. Please check the backend endpoint.");
        } finally {
            setLoading(false);
        }
    };

    const downloadQRCode = () => {
        if (!qrImage) return;
        const link = document.createElement("a");
        link.href = qrImage;
        link.download = `vendor-${selectedVendor}-qr-code.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const openVerification = async () => {
        if (!selectedVendor) return;

        try {
            setVerifying(true);
            setMessage("");
            const response = await api.get(`/vendors/${selectedVendor}/verify`);
            setVerification(response.data);
            setMessage("Vendor verification details loaded.");
        } catch (error) {
            console.error("Verification error:", error);
            setMessage("Unable to retrieve vendor verification details.");
        } finally {
            setVerifying(false);
        }
    };

    const selectedVendorData = vendorList.find(
        vendor => String(vendor.id) === String(selectedVendor)
    );

    return (
        <div className="page-container qr-page">
            <div className="qr-heading">
                <div>
                    <span className="qr-eyebrow">TRUST & TRANSPARENCY</span>
                    <h1>QR Verification</h1>
                    <p>Create a scannable vendor identity code and review registration details.</p>
                </div>
                <button className="qr-refresh" onClick={fetchVendors} disabled={vendorsLoading}>
                    ↻ {vendorsLoading ? "Refreshing..." : "Refresh vendors"}
                </button>
            </div>

            {message && <div className="qr-alert"><span>ⓘ</span>{message}<button onClick={() => setMessage("")}>×</button></div>}

            <div className="qr-layout">
                <section className="qr-generator-card">
                    <div className="qr-card-top">
                        <span className="qr-main-icon">▦</span>
                        <span className="qr-step-label">VENDOR QR GENERATOR</span>
                    </div>
                    <h2>Generate a verification code</h2>
                    <p className="qr-description">Select a vendor to create a unique QR code that can be shared with customers and visitors.</p>

                    <div className="qr-field">
                        <label htmlFor="qr-vendor">Select vendor</label>
                        <select id="qr-vendor" value={selectedVendor} onChange={e => {
                            setSelectedVendor(e.target.value);
                            setQrImage("");
                            setVerification(null);
                            setMessage("");
                        }}>
                            <option value="">Choose a vendor</option>
                            {vendorList.map(vendor => (
                                <option key={vendor.id} value={vendor.id}>{vendor.vendorName} — ID {vendor.id}</option>
                            ))}
                        </select>
                    </div>

                    {selectedVendorData && (
                        <div className="qr-selected-vendor">
                            <div className="qr-vendor-avatar">{(selectedVendorData.vendorName || "V").charAt(0).toUpperCase()}</div>
                            <div><strong>{selectedVendorData.vendorName}</strong><small>{selectedVendorData.businessName || "Business name not provided"}</small></div>
                            <span className="qr-selected-check">✓</span>
                        </div>
                    )}

                    <button className="qr-generate-btn" onClick={generateQRCode} disabled={loading || !selectedVendor}>
                        {loading ? "Generating QR code..." : "▦ Generate QR code"}
                    </button>
                    {vendorList.length === 0 && !vendorsLoading && <p className="qr-help-text">No vendors are currently available.</p>}
                </section>

                <section className="qr-preview-card">
                    <div className="qr-preview-heading">
                        <div><span className="qr-eyebrow">DIGITAL IDENTITY</span><h2>QR code preview</h2></div>
                        <span className={`qr-live-tag ${qrImage ? "qr-ready" : ""}`}>{qrImage ? "Generated" : "Awaiting QR"}</span>
                    </div>

                    <div className={`qr-image-stage ${qrImage ? "has-qr" : ""}`}>
                        {qrImage ? (
                            <img src={qrImage} alt={`QR code for vendor ${selectedVendor}`} />
                        ) : (
                            <div className="qr-placeholder">
                                <span>▦</span>
                                <strong>Your QR code will appear here</strong>
                                <small>Select a vendor and generate its code.</small>
                            </div>
                        )}
                    </div>

                    {qrImage && (
                        <>
                            <p className="qr-generated-caption">Vendor ID: <strong>{selectedVendor}</strong></p>
                            <div className="qr-action-buttons">
                                <button className="qr-download-btn" onClick={downloadQRCode}>↓ Download QR code</button>
                                <button className="qr-verify-btn" onClick={openVerification} disabled={verifying}>{verifying ? "Checking..." : "✓ Verify vendor"}</button>
                            </div>
                        </>
                    )}
                </section>
            </div>

            {verification && (
                <section className="qr-verification-result">
                    <div className="qr-result-heading"><div><span className="qr-eyebrow">VERIFICATION RESULT</span><h2>Vendor information</h2></div><span className="qr-result-check">✓ Verified details retrieved</span></div>
                    <div className="qr-result-grid">
                        <div><small>Vendor name</small><strong>{verification.vendorName || "N/A"}</strong></div>
                        <div><small>Business name</small><strong>{verification.businessName || "N/A"}</strong></div>
                        <div><small>Registration status</small><strong>{verification.registrationStatus || "N/A"}</strong></div>
                        <div><small>Hygiene rating</small><strong>{verification.hygieneRating ?? "N/A"}</strong></div>
                    </div>
                </section>
            )}

            <section className="qr-how-card">
                <div><span className="qr-eyebrow">QUICK GUIDE</span><h2>How QR verification works</h2><p>A simple way to make vendor registration information accessible.</p></div>
                <div className="qr-steps">
                    <div><span>01</span><strong>Select vendor</strong><small>Choose a vendor from the registered list.</small></div>
                    <div><span>02</span><strong>Generate code</strong><small>Create the vendor's unique QR image.</small></div>
                    <div><span>03</span><strong>Share or download</strong><small>Save the code for display or sharing.</small></div>
                    <div><span>04</span><strong>Verify details</strong><small>Review registration and hygiene information.</small></div>
                </div>
            </section>
        </div>
    );
}

export default QRVerification;
