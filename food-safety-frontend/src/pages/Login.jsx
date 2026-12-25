
import { useState } from "react";
import api from "../services/api";

function Login({ onLoginSuccess, onSwitchToRegister }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event) => {
        event.preventDefault();

        try {
            setLoading(true);
            setMessage("");

            const response = await api.post("/auth/login", {
                email,
                password,
            });

            sessionStorage.setItem("token", response.data.token);

            sessionStorage.setItem(
                "user",
                JSON.stringify({
                    userId: response.data.userId,
                    fullName: response.data.fullName,
                    email: response.data.email,
                    role: response.data.role,
                })
            );

            onLoginSuccess(response.data);

        } catch (error) {
            console.error("Login error:", error);

            setMessage(
                error.response?.data?.message ||
                "Invalid email or password."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-layout">

            <section className="auth-showcase">
                <div className="auth-brand">
                    <div className="auth-brand-icon">✦</div>
                    <div>
                        <h1>FoodSafe</h1>
                        <span>FOOD SAFETY PLATFORM</span>
                    </div>
                </div>

                <div className="auth-showcase-content">
                    <span className="auth-eyebrow">
                        SAFER FOOD. HEALTHIER COMMUNITIES.
                    </span>

                    <h2>
                        Building a safer
                        <span> food future.</span>
                    </h2>

                    <p>
                        An intelligent platform for food safety
                        compliance, vendor monitoring and
                        risk-based inspections.
                    </p>

                    <div className="auth-feature-list">
                        <div>
                            <span>✓</span>
                            AI-powered food safety insights
                        </div>
                        <div>
                            <span>✓</span>
                            Smart inspections and risk monitoring
                        </div>
                        <div>
                            <span>✓</span>
                            Transparent vendor verification
                        </div>
                    </div>
                </div>

                <div className="auth-showcase-footer">
                    Intelligent Food Safety Compliance
                </div>
            </section>

            <section className="auth-form-section">
                <form className="auth-card premium-auth-card" onSubmit={handleLogin}>

                    <div className="auth-mobile-brand">
                        <span>✦</span> FoodSafe
                    </div>

                    <div className="auth-heading">
                        <span className="auth-small-label">
                            WELCOME BACK
                        </span>

                        <h2>Sign in to your account</h2>

                        <p>
                            Enter your credentials to continue
                            to your FoodSafe workspace.
                        </p>
                    </div>

                    <div className="auth-field">
                        <label htmlFor="login-email">
                            Email Address
                        </label>

                        <input
                            id="login-email"
                            type="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="login-password">
                            Password
                        </label>

                        <input
                            id="login-password"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    {message && (
                        <div className="auth-error" role="alert">
                            {message}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="auth-submit-button"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Sign In"}
                        {!loading && <span>→</span>}
                    </button>

                    <div className="auth-switch">
                        Don't have an account?

                        <button
                            type="button"
                            onClick={onSwitchToRegister}
                        >
                            Create an account
                        </button>
                    </div>

                    <div className="auth-security-note">
                        <span>◆</span>
                        Secure access to the FoodSafe platform
                    </div>

                </form>
            </section>
        </div>
    );
}

export default Login;
