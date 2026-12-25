
package food_safety_backend.dto;

public class ComplaintClassificationResponse {

    private String predicted_category;
    private double score;
    private String model;
    private String classification_scope;

    public ComplaintClassificationResponse() {
    }

    public String getPredicted_category() {
        return predicted_category;
    }

    public void setPredicted_category(String predicted_category) {
        this.predicted_category = predicted_category;
    }

    public double getScore() {
        return score;
    }

    public void setScore(double score) {
        this.score = score;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public String getClassification_scope() {
        return classification_scope;
    }

    public void setClassification_scope(String classification_scope) {
        this.classification_scope = classification_scope;
    }
}
