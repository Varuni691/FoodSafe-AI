
package food_safety_backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "risk_assessments")
public class RiskAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @ManyToOne(optional = false)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @NotNull(message = "Risk score is required.")
    @Min(value = 0, message = "Risk score cannot be below 0.")
    @Max(value = 100, message = "Risk score cannot exceed 100.")
    @Column(nullable = false)
    private Integer riskScore;

    @NotBlank(message = "Risk level is required.")
    @Pattern(
        regexp = "^(LOW|MEDIUM|HIGH)$",
        message = "Risk level must be LOW, MEDIUM, or HIGH."
    )
    @Column(nullable = false)
    private String riskLevel;

    @NotBlank(message = "Risk factors are required.")
    @Size(max = 2000, message = "Risk factors cannot exceed 2000 characters.")
    @Column(length = 2000)
    private String riskFactors;

    private LocalDateTime assessedAt;

    public RiskAssessment() {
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

    public Vendor getVendor() {
        return vendor;
    }

    public void setVendor(Vendor vendor) {
        this.vendor = vendor;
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

    public String getRiskFactors() {
        return riskFactors;
    }

    public void setRiskFactors(String riskFactors) {
        this.riskFactors = riskFactors;
    }

    public LocalDateTime getAssessedAt() {
        return assessedAt;
    }
}
