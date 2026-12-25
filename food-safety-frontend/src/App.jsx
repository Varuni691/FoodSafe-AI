import { useEffect, useState } from "react";
import api from "./services/api";

import Login from "./pages/Login";
import Register from "./pages/Register";

import Vendors from "./pages/Vendors";
import Complaints from "./pages/Complaints";
import Evidence from "./pages/Evidence";
import Inspection from "./pages/Inspection";
import RiskAssessment from "./pages/RiskAssessment";
import QRVerification from "./pages/QRVerification";
import AIPrediction from "./pages/AIPrediction";
import AIImageAnalysis from "./pages/AIImageAnalysis";
import NotificationBell from "./components/NotificationBell";
import "./App.css";

// ==========================================
// PUBLIC VENDOR QR VERIFICATION
// ==========================================

function PublicVendorVerification({ vendorId }) {
    const [vendor, setVendor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchVendor = async () => {
            try {
                setLoading(true);
                setError("");

                const backendUrl =
                    `${window.location.protocol}//${window.location.hostname}:8080`;

                const response = await fetch(
                    `${backendUrl}/api/vendors/${vendorId}/verify`
                );

                if (!response.ok) {
                    throw new Error(
                        response.status === 404
                            ? "Vendor not found."
                            : "Unable to verify vendor."
                    );
                }

                setVendor(await response.json());
            } catch (err) {
                console.error("Vendor verification error:", err);
                setError(err.message || "Unable to load vendor details.");
            } finally {
                setLoading(false);
            }
        };

        fetchVendor();
    }, [vendorId]);

    if (loading) {
        return (
            <div style={publicStyles.page}>
                <div style={publicStyles.card}>
                    <h2>FoodSafe Vendor Verification</h2>
                    <p>Loading vendor details...</p>
                </div>
            </div>
        );
    }

    if (error || !vendor) {
        return (
            <div style={publicStyles.page}>
                <div style={publicStyles.card}>
                    <h2>FoodSafe Vendor Verification</h2>
                    <p style={{ color: "#dc2626" }}>
                        {error || "Vendor details not available."}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div style={publicStyles.page}>
            <div style={publicStyles.card}>
                <div style={publicStyles.logo}>🛡️</div>
                <h1>FoodSafe</h1>

                <p style={publicStyles.subtitle}>
                    Public Vendor Verification
                </p>

                <div style={publicStyles.status}>
                    {vendor.registrationStatus || "UNKNOWN"}
                </div>

                <h2 style={publicStyles.vendorName}>
                    {vendor.vendorName || "Vendor"}
                </h2>

                <div style={publicStyles.details}>
                    <p><strong>Vendor ID:</strong> {vendor.id ?? vendorId}</p>
                    <p><strong>Business Name:</strong> {vendor.businessName || "N/A"}</p>
                    <p><strong>License Number:</strong> {vendor.licenseNumber || "N/A"}</p>
                    <p><strong>Address:</strong> {vendor.address || "N/A"}</p>
                    <p><strong>Hygiene Rating:</strong> {vendor.hygieneRating ?? "N/A"}</p>
                </div>

                <p style={publicStyles.footer}>
                    Verified using the FoodSafe Food Safety Compliance Platform.
                </p>
            </div>
        </div>
    );
}

// ==========================================
// PUBLIC VERIFICATION STYLES
// ==========================================

const publicStyles = {
    page: {
        minHeight: "100vh",
        backgroundColor: "#f1f5f2",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif"
    },
    card: {
        backgroundColor: "#ffffff",
        width: "100%",
        maxWidth: "480px",
        padding: "30px",
        borderRadius: "16px",
        boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
        textAlign: "center",
        boxSizing: "border-box"
    },
    logo: { fontSize: "42px" },
    subtitle: { color: "#647b6c", marginBottom: "25px" },
    status: {
        display: "inline-block",
        backgroundColor: "#dcfce7",
        color: "#166534",
        padding: "9px 20px",
        borderRadius: "20px",
        fontWeight: "bold",
        marginBottom: "15px"
    },
    vendorName: { color: "#1e293b", marginBottom: "20px" },
    details: {
        textAlign: "left",
        backgroundColor: "#f5f8f5",
        padding: "15px",
        borderRadius: "10px",
        lineHeight: "1.8",
        overflowWrap: "anywhere"
    },
    footer: {
        color: "#64748b",
        fontSize: "13px",
        marginTop: "25px"
    }
};

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
    // --------------------------------------
    // AUTHENTICATION STATE
    // --------------------------------------

    const [user, setUser] = useState(() => {
        const savedUser = sessionStorage.getItem("user");

        if (!savedUser) return null;

        try {
            return JSON.parse(savedUser);
        } catch {
            sessionStorage.removeItem("user");
            return null;
        }
    });

    const [authPage, setAuthPage] = useState("login");
    const [activePage, setActivePage] = useState("Dashboard");

    // --------------------------------------
    // DASHBOARD DATA
    // --------------------------------------

    const [summary, setSummary] = useState({
        totalVendors: 0,
        totalComplaints: 0,
        totalInspections: 0,
        totalRiskAssessments: 0,
        highRiskAssessments: 0,
        pendingInvestigationsOver24Hours: 0,
        overdueInvestigationsOver48Hours: 0,
        authorityReviewsOver24Hours: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // --------------------------------------
    // PUBLIC QR VERIFICATION ROUTE
    // --------------------------------------

    const vendorMatch = window.location.pathname.match(
        /^\/verify-vendor\/(\d+)\/?$/
    );

    if (vendorMatch) {
        return (
            <PublicVendorVerification vendorId={vendorMatch[1]} />
        );
    }

    // --------------------------------------
    // LOGIN SUCCESS
    // --------------------------------------

    const handleLoginSuccess = (userData) => {
        setUser(userData);
        setActivePage("Dashboard");
    };

    // --------------------------------------
    // LOGOUT
    // --------------------------------------

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        setUser(null);
        setAuthPage("login");
        setActivePage("Dashboard");
    };

    // --------------------------------------
    // FETCH DASHBOARD SUMMARY
    // --------------------------------------

    const fetchDashboardSummary = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/dashboard/summary");
            setSummary(response.data);
        } catch (err) {
            console.error("Dashboard API Error:", err);
            setError("Unable to load dashboard data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const role = String(user?.role || "")
            .replace("ROLE_", "")
            .toUpperCase();

        if (user && role !== "CITIZEN") {
            fetchDashboardSummary();
        }
    }, [user]);

    // --------------------------------------
    // AUTHENTICATION PAGES
    // --------------------------------------

    if (!user) {
        return authPage === "login" ? (
            <Login
                onLoginSuccess={handleLoginSuccess}
                onSwitchToRegister={() => setAuthPage("register")}
            />
        ) : (
            <Register
                onRegisterSuccess={handleLoginSuccess}
                onSwitchToLogin={() => setAuthPage("login")}
            />
        );
    }

    // --------------------------------------
    // NORMALIZED USER ROLE
    // --------------------------------------

    const normalizedRole = String(user.role || "")
        .replace("ROLE_", "")
        .toUpperCase();

    const isInspector = normalizedRole === "INSPECTOR";
    const isAdmin = normalizedRole === "ADMIN";
    const isVendor = normalizedRole === "VENDOR";
    const isCitizen = normalizedRole === "CITIZEN";

    const canUseAIImageAnalysis =
        isCitizen || isVendor || isInspector;

    // ======================================
    // CITIZEN PORTAL
    // ======================================

    if (isCitizen) {
        return (
            <div className="app-container citizen-container">
                <main className="main-content">
                    <header className="topbar">
                        <div className="topbar-heading">
                            <p className="topbar-eyebrow">
                                FOODSAFE WORKSPACE
                            </p>
                            <h2>Citizen Portal</h2>
                            <p className="topbar-description">
                                Your contribution makes food safer.
                            </p>
                        </div>

                        <div className="profile">
                            <NotificationBell />

                            <div className="profile-avatar">
                                {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="profile-details">
                                <strong>{user.fullName}</strong>
                                <p>{user.role}</p>
                            </div>

                            <button
                                className="logout-button"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </div>
                    </header>

                    <section className="dashboard dashboard-premium">
                        <div className="welcome-section premium-welcome">
                            <div className="welcome-content">
                                <span className="welcome-tag">
                                    ✦ CITIZEN COMMUNITY
                                </span>

                                <h1>
                                    Welcome back,{" "}
                                    {user.fullName?.split(" ")[0]}!
                                </h1>

                                <p>
                                    Thank you for helping us maintain food
                                    safety and hygiene standards in our
                                    community.
                                </p>

                                <button
                                    className="welcome-action"
                                    onClick={() => setActivePage("Complaints")}
                                >
                                    Report a Food Safety Issue →
                                </button>
                            </div>

                            <div className="welcome-decoration">
                                <div className="welcome-circle circle-one"></div>
                                <div className="welcome-circle circle-two"></div>
                                <div className="welcome-shield">🛡️</div>
                                <span className="welcome-decoration-label">
                                    SAFER FOOD. HEALTHIER COMMUNITIES.
                                </span>
                            </div>
                        </div>

                        {activePage === "Dashboard" ? (
                            <>
                                <div className="dashboard-section-heading">
                                    <div>
                                        <span className="section-eyebrow">
                                            YOUR ACCOUNT
                                        </span>
                                        <h2>Citizen Information</h2>
                                        <p>Your FoodSafe account details.</p>
                                    </div>
                                </div>

                                <div className="content-card premium-content-card">
                                    <div className="panel-heading">
                                        <div className="panel-icon">👤</div>
                                        <div>
                                            <h3>Your Citizen Account</h3>
                                            <span>Account information</span>
                                        </div>
                                    </div>

                                    <p><strong>Name:</strong> {user.fullName}</p>
                                    <p><strong>Email:</strong> {user.email}</p>
                                    <p><strong>Role:</strong> {user.role}</p>
                                </div>

                                <div className="dashboard-section-heading">
                                    <div>
                                        <span className="section-eyebrow">
                                            COMMUNITY CONTRIBUTION
                                        </span>
                                        <h2>Food Safety Matters!</h2>
                                        <p>
                                            Your reports help improve food
                                            safety standards.
                                        </p>
                                    </div>
                                </div>

                                <div className="content-card premium-content-card">
                                    <div className="panel-heading">
                                        <div className="panel-icon">✦</div>
                                        <div>
                                            <h3>Citizen Services</h3>
                                            <span>
                                                Report issues and check visible
                                                food condition
                                            </span>
                                        </div>
                                    </div>

                                    <p>
                                        Submit a food safety complaint, track
                                        your reports, or use AI image analysis
                                        to check for visible signs of food
                                        quality concerns.
                                    </p>

                                    <button
                                        className="welcome-action"
                                        onClick={() => setActivePage("Complaints")}
                                    >
                                        Open Complaints →
                                    </button>

                                    <button
                                        className="welcome-action"
                                        style={{ marginTop: "12px" }}
                                        onClick={() =>
                                            setActivePage("AI Image Analysis")
                                        }
                                    >
                                        🧪 Analyze Food Image →
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="content-card premium-content-card">
                                <button
                                    className="welcome-action"
                                    onClick={() => setActivePage("Dashboard")}
                                >
                                    ← Back to Citizen Home
                                </button>

                                {activePage === "AI Image Analysis" ? (
                                    <AIImageAnalysis userRole={normalizedRole} />
                                ) : activePage === "Complaints" ? (
                                    <Complaints />
                                ) : (
                                    <div className="page-placeholder">
                                        <h2>Page not available</h2>
                                        <p>
                                            This page is not available in the
                                            Citizen Portal.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                </main>
            </div>
        );
    }

    // ======================================
    // MAIN MENU
    // ======================================

    const menuItems = [
        { name: "Dashboard", icon: "📊" },
        { name: "Vendors", icon: "🏪" },
        { name: "Complaints", icon: "📢" },
        { name: "Inspections", icon: "🔍" },
        { name: "Risk Assessments", icon: "⚠️" },
        { name: "Evidence", icon: "📷" },
        { name: "QR Verification", icon: "🔳" },
        { name: "AI Prediction", icon: "🤖" },

        ...(canUseAIImageAnalysis
            ? [{ name: "AI Image Analysis", icon: "🧪" }]
            : [])
    ];

    // ======================================
    // DASHBOARD SUMMARY CARDS
    // ======================================

    const summaryCards = [
        {
            title: "Total Vendors",
            value: summary.totalVendors,
            icon: "🏪"
        },
        {
            title: "Total Complaints",
            value: summary.totalComplaints,
            icon: "📢"
        },
        {
            title: "Total Inspections",
            value: summary.totalInspections,
            icon: "🔍"
        },
        {
            title: "High Risk Assessments",
            value: summary.highRiskAssessments,
            icon: "⚠️"
        }
    ];

    // ======================================
    // ADMIN OVERDUE INDICATORS
    // ======================================

    const overdueCards = [
        {
            title: "Investigation Pending",
            subtitle: "Pending for more than 24 hours",
            value: summary.pendingInvestigationsOver24Hours,
            icon: "⏳",
            color: "#d97706",
            background: "#fff7ed"
        },
        {
            title: "Critical Overdue",
            subtitle: "Investigation pending beyond 48 hours",
            value: summary.overdueInvestigationsOver48Hours,
            icon: "🚨",
            color: "#dc2626",
            background: "#fef2f2"
        },
        {
            title: "Authority Review Pending",
            subtitle: "Awaiting review for more than 24 hours",
            value: summary.authorityReviewsOver24Hours,
            icon: "⚖️",
            color: "#7c3aed",
            background: "#f5f3ff"
        }
    ];

    // ======================================
    // MAIN APPLICATION LAYOUT
    // ======================================

    return (
        <div className="app-container">
            <aside className="sidebar">
                <div className="brand">
                    <div className="brand-icon">🛡️</div>
                    <div>
                        <h2>FoodSafe</h2>
                        <p>FOOD SAFETY PLATFORM</p>
                    </div>
                </div>

                <div className="menu-section">
                    <p className="menu-heading">WORKSPACE</p>

                    {menuItems.map((item) => (
                        <button
                            key={item.name}
                            className={`menu-item ${
                                activePage === item.name ? "active" : ""
                            }`}
                            onClick={() => setActivePage(item.name)}
                        >
                            <span className="menu-icon">{item.icon}</span>
                            <span>{item.name}</span>

                            {activePage === item.name && (
                                <span className="menu-active-indicator"></span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="sidebar-footer">
                    <div className="sidebar-footer-icon">✦</div>
                    <div>
                        <strong>Smart Food Safety</strong>
                        <p>AI-powered compliance</p>
                    </div>
                </div>
            </aside>

            <main className="main-content">
                <header className="topbar">
                    <div className="topbar-heading">
                        <p className="topbar-eyebrow">
                            FOODSAFE WORKSPACE
                        </p>
                        <h2>{activePage}</h2>
                        <p className="topbar-description">
                            Food Safety Compliance & Risk-Based Inspection
                        </p>
                    </div>

                    <div className="profile">
                        <NotificationBell />

                        <div className="profile-avatar">
                            {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div className="profile-details">
                            <strong>{user.fullName}</strong>
                            <p>{user.role}</p>
                        </div>

                        <button
                            className="logout-button"
                            onClick={handleLogout}
                        >
                            ↗ Logout
                        </button>
                    </div>
                </header>

                {activePage === "Dashboard" ? (
                    <section className="dashboard dashboard-premium">
                        <div className="welcome-section premium-welcome">
                            <div className="welcome-content">
                                <span className="welcome-tag">
                                    ✦ FOOD SAFETY MANAGEMENT
                                </span>

                                <h1>
                                    Welcome back,{" "}
                                    {user.fullName?.split(" ")[0]}!
                                </h1>

                                <p>
                                    Your central workspace for monitoring food
                                    safety, managing vendors and identifying
                                    potential risks.
                                </p>

                                <button
                                    className="welcome-action"
                                    onClick={() => setActivePage("Inspections")}
                                >
                                    Explore Inspections <span>→</span>
                                </button>
                            </div>

                            <div className="welcome-decoration">
                                <div className="welcome-circle circle-one"></div>
                                <div className="welcome-circle circle-two"></div>
                                <div className="welcome-shield">🛡️</div>
                                <span className="welcome-decoration-label">
                                    SAFER FOOD. HEALTHIER COMMUNITIES.
                                </span>
                            </div>
                        </div>

                        <div className="dashboard-section-heading">
                            <div>
                                <span className="section-eyebrow">
                                    AT A GLANCE
                                </span>
                                <h2>Platform Overview</h2>
                                <p>
                                    Key food safety statistics across your
                                    platform.
                                </p>
                            </div>
                        </div>

                        {loading && (
                            <div className="dashboard-message">
                                <span className="loading-dot"></span>
                                Loading dashboard statistics...
                            </div>
                        )}

                        {error && (
                            <div className="dashboard-error">{error}</div>
                        )}

                        {!loading && !error && (
                            <div className="summary-grid summary-grid-premium">
                                {summaryCards.map((card, index) => (
                                    <div
                                        className={`summary-card premium-summary-card summary-tone-${index}`}
                                        key={card.title}
                                    >
                                        <div className="summary-card-top">
                                            <div className="card-icon">
                                                {card.icon}
                                            </div>
                                            <span className="summary-card-number">
                                                0{index + 1}
                                            </span>
                                        </div>

                                        <div className="summary-card-bottom">
                                            <p>{card.title}</p>
                                            <h2>
                                                {Number(card.value ?? 0)
                                                    .toLocaleString("en-IN")}
                                            </h2>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {isAdmin && !loading && !error && (
                            <div style={{ marginTop: "35px" }}>
                                <div className="dashboard-section-heading">
                                    <div>
                                        <span className="section-eyebrow">
                                            ATTENTION REQUIRED
                                        </span>
                                        <h2>
                                            Complaint Follow-up & Escalations
                                        </h2>
                                        <p>
                                            Monitor investigations and Authority
                                            reviews that have exceeded their
                                            expected timelines.
                                        </p>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
                                        gap: "20px",
                                        marginTop: "20px"
                                    }}
                                >
                                    {overdueCards.map((item) => (
                                        <div
                                            key={item.title}
                                            style={{
                                                background: "#ffffff",
                                                border: "1px solid #e5e7eb",
                                                borderLeft: `5px solid ${item.color}`,
                                                borderRadius: "16px",
                                                padding: "22px",
                                                boxShadow:
                                                    "0 5px 18px rgba(15, 23, 42, 0.05)",
                                                minWidth: 0,
                                                boxSizing: "border-box"
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    gap: "10px"
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        fontSize: "28px",
                                                        background: item.background,
                                                        width: "48px",
                                                        height: "48px",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        borderRadius: "12px",
                                                        flexShrink: 0
                                                    }}
                                                >
                                                    {item.icon}
                                                </div>

                                                <span
                                                    style={{
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        color: item.color,
                                                        background: item.background,
                                                        padding: "7px 10px",
                                                        borderRadius: "20px",
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {Number(item.value ?? 0) > 0
                                                        ? "ACTION NEEDED"
                                                        : "ON TRACK"}
                                                </span>
                                            </div>

                                            <h2
                                                style={{
                                                    fontSize: "34px",
                                                    margin: "18px 0 5px",
                                                    color: "#172033"
                                                }}
                                            >
                                                {Number(item.value ?? 0)
                                                    .toLocaleString("en-IN")}
                                            </h2>

                                            <h3
                                                style={{
                                                    fontSize: "16px",
                                                    margin: "0 0 8px",
                                                    color: "#263449"
                                                }}
                                            >
                                                {item.title}
                                            </h3>

                                            <p
                                                style={{
                                                    fontSize: "13px",
                                                    color: "#64748b",
                                                    margin: 0,
                                                    lineHeight: "1.5"
                                                }}
                                            >
                                                {item.subtitle}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="dashboard-section-heading overview-heading">
                            <div>
                                <span className="section-eyebrow">
                                    YOUR CONTROL CENTRE
                                </span>
                                <h2>Compliance Overview</h2>
                                <p>
                                    Understand the purpose and risk levels of
                                    your platform.
                                </p>
                            </div>
                        </div>

                        <div className="content-grid premium-content-grid">
                            <div className="content-card premium-content-card overview-card">
                                <div className="panel-heading">
                                    <div className="panel-icon">✦</div>
                                    <div>
                                        <h3>About FoodSafe</h3>
                                        <span>
                                            Integrated food safety management
                                        </span>
                                    </div>
                                </div>

                                <p>
                                    FoodSafe brings citizens, food vendors and
                                    inspectors together through an AI-powered
                                    food safety compliance and risk-based
                                    inspection platform.
                                </p>

                                <div className="overview-features">
                                    <div>
                                        <span>01</span>
                                        <p>Vendor compliance monitoring</p>
                                    </div>
                                    <div>
                                        <span>02</span>
                                        <p>Complaint and inspection management</p>
                                    </div>
                                    <div>
                                        <span>03</span>
                                        <p>AI-assisted risk identification</p>
                                    </div>
                                </div>
                            </div>

                            <div className="content-card premium-content-card risk-overview-card">
                                <div className="panel-heading">
                                    <div className="panel-icon risk-panel-icon">
                                        ◈
                                    </div>
                                    <div>
                                        <h3>Risk Classification</h3>
                                        <span>Food safety risk categories</span>
                                    </div>
                                </div>

                                <p>
                                    Risk levels help inspectors understand
                                    the priority of food safety concerns.
                                </p>

                                <div className="risk-list">
                                    <div className="risk-item premium-risk-item">
                                        <span className="risk-dot low"></span>
                                        <div>
                                            <strong>Low Risk</strong>
                                            <p>Acceptable hygiene conditions</p>
                                        </div>
                                        <span className="risk-level-label low-label">
                                            LOW
                                        </span>
                                    </div>

                                    <div className="risk-item premium-risk-item">
                                        <span className="risk-dot medium"></span>
                                        <div>
                                            <strong>Medium Risk</strong>
                                            <p>Requires attention and monitoring</p>
                                        </div>
                                        <span className="risk-level-label medium-label">
                                            MEDIUM
                                        </span>
                                    </div>

                                    <div className="risk-item premium-risk-item">
                                        <span className="risk-dot high"></span>
                                        <div>
                                            <strong>High Risk</strong>
                                            <p>Requires priority inspection</p>
                                        </div>
                                        <span className="risk-level-label high-label">
                                            HIGH
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                ) : activePage === "Vendors" ? (
                    <Vendors />
                ) : activePage === "Complaints" ? (
                    <Complaints />
                ) : activePage === "Evidence" ? (
                    <Evidence />
                ) : activePage === "Inspections" ? (
                    <Inspection />
                ) : activePage === "Risk Assessments" ? (
                    <RiskAssessment />
                ) : activePage === "QR Verification" ? (
                    <QRVerification />
                ) : activePage === "AI Prediction" ? (
                    <AIPrediction />
                ) : activePage === "AI Image Analysis" &&
                  canUseAIImageAnalysis ? (
                    <AIImageAnalysis userRole={normalizedRole} />
                ) : (
                    <section className="page-placeholder">
                        <div className="placeholder-icon">🚧</div>
                        <h2>{activePage}</h2>
                        <p>
                            This module is not available for your account
                            or has not been connected yet.
                        </p>
                        <button
                            onClick={() => setActivePage("Dashboard")}
                        >
                            Back to Dashboard
                        </button>
                    </section>
                )}
            </main>
        </div>
    );
}

export default App;