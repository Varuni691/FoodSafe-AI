
package food_safety_backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "citizen_image_assessments")
public class CitizenImageAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(length = 255)
    private String imageFilename;

    @Column(nullable = false)
    private Double riskScore;

    @Column(nullable = false, length = 20)
    private String riskLevel;

    @Column(length = 3000)
    private String explanation;

    @Column(length = 2000)
    private String recommendation;

    @Column(columnDefinition = "TEXT")
    private String componentScores;

    @Column(nullable = false)
    private LocalDateTime assessedAt;

    public CitizenImageAssessment() {
    }

    @PrePersist
    protected void onCreate() {
        if (assessedAt == null) {
            assessedAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getImageFilename() {
        return imageFilename;
    }

    public void setImageFilename(String imageFilename) {
        this.imageFilename = imageFilename;
    }

    public Double getRiskScore() {
        return riskScore;
    }

    public void setRiskScore(Double riskScore) {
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

    public LocalDateTime getAssessedAt() {
        return assessedAt;
    }
}
