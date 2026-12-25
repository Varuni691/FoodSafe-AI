
package food_safety_backend.dto;

import java.util.List;
import java.util.Map;

public class AiGradeResponse {

    private String predicted_grade;

    private Map<String, Double> grade_probabilities;

    private List<ShapFeature> top_shap_features;

    private String model;

    private String explainability;

    private String prediction_scope;

    public static class ShapFeature {

        private String feature;
        private double contribution;

        public ShapFeature() {
        }

        public String getFeature() {
            return feature;
        }

        public void setFeature(String feature) {
            this.feature = feature;
        }

        public double getContribution() {
            return contribution;
        }

        public void setContribution(double contribution) {
            this.contribution = contribution;
        }
    }

    public AiGradeResponse() {
    }

    public String getPredicted_grade() {
        return predicted_grade;
    }

    public void setPredicted_grade(String predicted_grade) {
        this.predicted_grade = predicted_grade;
    }

    public Map<String, Double> getGrade_probabilities() {
        return grade_probabilities;
    }

    public void setGrade_probabilities(
            Map<String, Double> grade_probabilities) {
        this.grade_probabilities = grade_probabilities;
    }

    public List<ShapFeature> getTop_shap_features() {
        return top_shap_features;
    }

    public void setTop_shap_features(
            List<ShapFeature> top_shap_features) {
        this.top_shap_features = top_shap_features;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public String getExplainability() {
        return explainability;
    }

    public void setExplainability(String explainability) {
        this.explainability = explainability;
    }

    public String getPrediction_scope() {
        return prediction_scope;
    }

    public void setPrediction_scope(String prediction_scope) {
        this.prediction_scope = prediction_scope;
    }
}
