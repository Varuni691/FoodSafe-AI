
import { useState } from "react";
import api from "../services/api";

function Register({ onRegisterSuccess, onSwitchToLogin }) {
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (event) => {
        event.preventDefault();

        try {
            setLoading(true);
            setMessage("");

            const response = await api.post("/auth/register", {
                fullName,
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

            onRegisterSuccess(response.data);

        } catch (error) {
            console.error("Registration error:", error);

            setMessage(
                error.response?.data?.message ||
                error.response?.data?.messages?.email ||
                "Unable to create account. Please check your details."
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
                        JOIN THE FOODSAFE COMMUNITY
                    </span>

                    <h2>
                        Your voice can
                        <span> make a difference.</span>
                    </h2>

                    <p>
                        Help create safer food environments
                        by reporting concerns and supporting
                        responsible food safety practices.
                    </p>

                    <div className="auth-feature-list">
                        <div>
                            <span>✓</span>
                            Report food safety concerns
                        </div>
                        <div>
                            <span>✓</span>
                            Track your submitted complaints
                        </div>
                        <div>
                            <span>✓</span>
                            Support safer communities
                        </div>
                    </div>
                </div>

                <div className="auth-showcase-footer">
                    Together for Better Food Safety
                </div>
            </section>

            <section className="auth-form-section">
                <form className="auth-card premium-auth-card" onSubmit={handleRegister}>

                    <div className="auth-mobile-brand">
                        <span>✦</span> FoodSafe
                    </div>

                    <div className="auth-heading">
                        <span className="auth-small-label">
                            GET STARTED
                        </span>

                        <h2>Create your account</h2>

                        <p>
                            Register as a citizen and become
                            part of the FoodSafe community.
                        </p>
                    </div>

                    <div className="auth-field">
                        <label htmlFor="register-name">
                            Full Name
                        </label>

                        <input
                            id="register-name"
                            type="text"
                            placeholder="Enter your full name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            autoComplete="name"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="register-email">
                            Email Address
                        </label>

                        <input
                            id="register-email"
                            type="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="register-password">
                            Create Password
                        </label>

                        <input
                            id="register-password"
                            type="password"
                            placeholder="Minimum 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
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
                        {loading ? "Creating account..." : "Create Account"}
                        {!loading && <span>→</span>}
                    </button>

                    <div className="auth-switch">
                        Already have an account?

                        <button
                            type="button"
                            onClick={onSwitchToLogin}
                        >
                            Sign in
                        </button>
                    </div>

                    <div className="auth-security-note">
                        <span>◆</span>
                        Your account is protected by secure authentication
                    </div>

                </form>
            </section>
        </div>
    );
}

export default Register;
