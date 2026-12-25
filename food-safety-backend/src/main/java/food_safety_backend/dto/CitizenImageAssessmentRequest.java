
package food_safety_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class CitizenImageAssessmentRequest {

    @Size(max = 255)
    private String imageFilename;

    @NotNull
    @Min(0)
    @Max(100)
    private Integer riskScore;

    @NotBlank
    @Pattern(regexp = "^(LOW|MEDIUM|HIGH)$")
    private String riskLevel;

    @Size(max = 3000)
    private String explanation;

    @Size(max = 2000)
    private String recommendation;

    private String componentScores;

    public String getImageFilename() {
        return imageFilename;
    }

    public void setImageFilename(String imageFilename) {
        this.imageFilename = imageFilename;
    }

    public Integer getRiskScore() {
        return riskScore;
    }

    public void setRiskScore(Integer riskScore) {
        this.riskScore = riskScore;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel) {
        this.riskLevel = riskLevel;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public String getRecommendation() {
        return recommendation;
    }

    public void setRecommendation(String recommendation) {
        this.recommendation = recommendation;
    }

    public String getComponentScores() {
        return componentScores;
    }

    public void setComponentScores(String componentScores) {
        this.componentScores = componentScores;
    }
}
