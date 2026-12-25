
import { useState } from "react";
import api from "../services/api";

function AIPrediction() {
    const [formData, setFormData] = useState({
        borough: "Manhattan",
        cuisine: "American",
        inspection_type: "Cycle Inspection / Initial Inspection",
        violation_count: 3,
        critical_violation_count: 2,
        non_critical_violation_count: 1,
        inspection_year: 2026,
        inspection_month: 10
    });

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData({
            ...formData,
            [name]: [
                "violation_count",
                "critical_violation_count",
                "non_critical_violation_count",
                "inspection_year",
                "inspection_month"
            ].includes(name) ? Number(value) : value
        });
    };

    const handlePrediction = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        setResult(null);

        try {
            const response = await api.post("/ai/predict-grade", formData);
            setResult(response.data);
        } catch (err) {
            console.error("AI prediction error:", err);
            setError(
                err.response?.data?.message ||
                "Prediction failed. Please check the AI service and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const probabilities = Object.entries(result?.grade_probabilities || {});
    const features = result?.top_shap_features || [];

    const formatLabel = value =>
        value.replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase());

    return (
        <div className="page-container ai-prediction-page">
            <div className="ai-prediction-heading">
                <div>
                    <span className="ai-prediction-eyebrow">INTELLIGENT FOOD SAFETY</span>
                    <h1>AI Grade Prediction</h1>
                    <p>Explore a predicted inspection grade using inspection details and machine learning.</p>
                </div>
                <div className="ai-heading-mark"><span>✳</span><small>AI POWERED</small></div>
            </div>

            {error && <div className="ai-prediction-alert"><span>ⓘ</span>{error}</div>}

            <div className="ai-prediction-layout">
                <section className="ai-prediction-form-card">
                    <div className="ai-form-heading">
                        <div><span className="ai-prediction-eyebrow">INPUT PARAMETERS</span><h2>Inspection details</h2><p>Enter the information used by the prediction model.</p></div>
                        <span className="ai-form-number">01</span>
                    </div>

                    <form onSubmit={handlePrediction}>
                        <div className="ai-input-section">
                            <h3><span>⌖</span> Location & inspection</h3>
                            <div className="ai-input-grid">
                                <div className="ai-field">
                                    <label htmlFor="borough">Borough</label>
                                    <input id="borough" name="borough" value={formData.borough} onChange={handleChange} required />
                                </div>
                                <div className="ai-field">
                                    <label htmlFor="cuisine">Cuisine</label>
                                    <input id="cuisine" name="cuisine" value={formData.cuisine} onChange={handleChange} required />
                                </div>
                                <div className="ai-field ai-field-wide">
                                    <label htmlFor="inspection_type">Inspection type</label>
                                    <input id="inspection_type" name="inspection_type" value={formData.inspection_type} onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <div className="ai-input-section">
                            <h3><span>▤</span> Violation information</h3>
                            <div className="ai-input-grid">
                                <div className="ai-field">
                                    <label htmlFor="violation_count">Total violations</label>
                                    <input id="violation_count" type="number" min="0" name="violation_count" value={formData.violation_count} onChange={handleChange} required />
                                </div>
                                <div className="ai-field">
                                    <label htmlFor="critical_violation_count">Critical violations</label>
                                    <input id="critical_violation_count" type="number" min="0" name="critical_violation_count" value={formData.critical_violation_count} onChange={handleChange} required />
                                </div>
                                <div className="ai-field">
                                    <label htmlFor="non_critical_violation_count">Non-critical violations</label>
                                    <input id="non_critical_violation_count" type="number" min="0" name="non_critical_violation_count" value={formData.non_critical_violation_count} onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <div className="ai-input-section">
                            <h3><span>◷</span> Inspection period</h3>
                            <div className="ai-input-grid">
                                <div className="ai-field">
                                    <label htmlFor="inspection_year">Inspection year</label>
                                    <input id="inspection_year" type="number" min="2000" max="2100" name="inspection_year" value={formData.inspection_year} onChange={handleChange} required />
                                </div>
                                <div className="ai-field">
                                    <label htmlFor="inspection_month">Inspection month (1–12)</label>
                                    <input id="inspection_month" type="number" min="1" max="12" name="inspection_month" value={formData.inspection_month} onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <button className="ai-predict-button" type="submit" disabled={loading}>
                            {loading ? <><span className="ai-spinner"></span> Analysing inspection...</> : "✳  Predict inspection grade"}
                        </button>
                        <p className="ai-form-note">Review the entered values before running the prediction.</p>
                    </form>
                </section>

                <aside className="ai-side-card">
                    <div className="ai-side-icon">✳</div>
                    <span className="ai-prediction-eyebrow">MODEL INSIGHT</span>
                    <h2>Understand the prediction</h2>
                    <p>The model evaluates the supplied inspection information and returns a predicted historical inspection grade.</p>
                    <div className="ai-side-divider"></div>
                    <div className="ai-side-point"><span>01</span><div><strong>Inspection inputs</strong><small>Location, cuisine, inspection type and violation counts.</small></div></div>
                    <div className="ai-side-point"><span>02</span><div><strong>Grade prediction</strong><small>The model estimates the likely inspection grade.</small></div></div>
                    <div className="ai-side-point"><span>03</span><div><strong>Explainability</strong><small>Feature contributions help interpret the model output.</small></div></div>
                    <div className="ai-side-note">AI predictions are model-generated estimates and should support—not replace—professional inspection decisions.</div>
                </aside>
            </div>

            {result && (
                <section className="ai-result-section">
                    <div className="ai-result-heading">
                        <div><span className="ai-prediction-eyebrow">MODEL OUTPUT</span><h2>Prediction results</h2><p>Results generated from the submitted inspection details.</p></div>
                        <span className="ai-result-tag">✓ Prediction complete</span>
                    </div>

                    <div className="ai-result-overview">
                        <div className="ai-grade-card">
                            <small>PREDICTED GRADE</small>
                            <strong>{result.predicted_grade ?? "—"}</strong>
                            <span>Model-estimated grade</span>
                        </div>
                        <div className="ai-model-info">
                            <div><small>Model</small><strong>{result.model || "Not specified"}</strong></div>
                            <div><small>Explainability</small><strong>{result.explainability || "Not specified"}</strong></div>
                            <div><small>Prediction scope</small><strong>{result.prediction_scope || "Not specified"}</strong></div>
                        </div>
                    </div>

                    <div className="ai-result-grid">
                        <div className="ai-result-card">
                            <div className="ai-result-card-heading"><div><span className="ai-prediction-eyebrow">PROBABILITY DISTRIBUTION</span><h3>Grade probabilities</h3></div><span>％</span></div>
                            {probabilities.length ? probabilities.map(([grade, probability]) => {
                                const percent = Math.max(0, Math.min(100, Number(probability) * 100));
                                return (
                                    <div className="ai-probability-row" key={grade}>
                                        <div><strong>Grade {grade}</strong><span>{percent.toFixed(2)}%</span></div>
                                        <div className="ai-progress-track"><div style={{ width: `${percent}%` }}></div></div>
                                    </div>
                                );
                            }) : <p className="ai-no-data">No grade probabilities were returned.</p>}
                        </div>

                        <div className="ai-result-card">
                            <div className="ai-result-card-heading"><div><span className="ai-prediction-eyebrow">MODEL EXPLANATION</span><h3>Top SHAP contributions</h3></div><span>✳</span></div>
                            {features.length ? (
                                <div className="ai-feature-list">
                                    {features.map((item, index) => (
                                        <div className="ai-feature-row" key={`${item.feature}-${index}`}>
                                            <span className="ai-feature-index">{String(index + 1).padStart(2, "0")}</span>
                                            <div><strong>{formatLabel(item.feature || "Feature")}</strong><small>Contribution: {item.contribution ?? "—"}</small></div>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="ai-no-data">No SHAP feature contributions were returned.</p>}
                        </div>
                    </div>

                    <div className="ai-scope-note"><span>ⓘ</span><p>{result.prediction_scope || "This is a model-generated estimate based on the supplied inputs. It is not a substitute for an official inspection result."}</p></div>
                </section>
            )}
        </div>
    );
}

export default AIPrediction;
