
package food_safety_backend.dto;

import java.time.LocalDateTime;

import food_safety_backend.entity.CitizenImageAssessment;

public class CitizenImageAssessmentResponse {

    private Long id;
    private String imageFilename;
    private Double riskScore;
    private String riskLevel;
    private String explanation;
    private String recommendation;
    private String componentScores;
    private LocalDateTime assessedAt;

    public CitizenImageAssessmentResponse(
            CitizenImageAssessment assessment) {

        this.id = assessment.getId();
        this.imageFilename = assessment.getImageFilename();
        this.riskScore = assessment.getRiskScore();
        this.riskLevel = assessment.getRiskLevel();
        this.explanation = assessment.getExplanation();
        this.recommendation = assessment.getRecommendation();
        this.componentScores = assessment.getComponentScores();
        this.assessedAt = assessment.getAssessedAt();
    }

    public Long getId() {
        return id;
    }

    public String getImageFilename() {
        return imageFilename;
    }

    public Double getRiskScore() {
        return riskScore;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public String getExplanation() {
        return explanation;
    }

    public String getRecommendation() {
        return recommendation;
    }

    public String getComponentScores() {
        return componentScores;
    }

    public LocalDateTime getAssessedAt() {
        return assessedAt;
    }
}
