
package food_safety_backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@Entity
@Table(name = "complaints")
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Citizen name is required.")
    @Size(max = 100, message = "Citizen name cannot exceed 100 characters.")
    @Column(nullable = false)
    private String citizenName;

    @NotBlank(message = "Issue type is required.")
    @Pattern(
        regexp = "^(UNCOVERED_FOOD|IMPROPER_WASTE|POOR_HANDLING|MISSING_PPE|OTHER)$",
        message = "Please select a valid complaint issue type."
    )
    @Column(nullable = false)
    private String issueType;

    @NotBlank(message = "Complaint description is required.")
    @Size(max = 1000, message = "Description cannot exceed 1000 characters.")
    @Column(nullable = false, length = 1000)
    private String description;

    @NotBlank(message = "Complaint location is required.")
    @Size(max = 255, message = "Location cannot exceed 255 characters.")
    private String location;

    private String imageUrl;

    @Pattern(
        regexp = "^(PENDING|IN_PROGRESS|UNDER_REVIEW|RESOLVED|REJECTED)$",
        message = "Invalid complaint status."
    )
    @Column(nullable = false)
    private String status = "PENDING";

    private LocalDateTime createdAt;

    // Inspector investigation findings
    @Size(max = 2000)
    @Column(length = 2000)
    private String investigationFindings;

    // Supporting investigation evidence URL
    private String investigationEvidenceUrl;

    // Authority review remarks
    @Size(max = 1000)
    @Column(length = 1000)
    private String authorityRemarks;

    // Authority review completion time
    private LocalDateTime reviewedAt;

    // AUTOMATION TRACKING FIELDS

    // Start of current investigation stage
    private LocalDateTime investigationStartedAt;

    // Time when 24-hour inspector reminder was sent
    private LocalDateTime investigationReminderSentAt;

    // Time when 48-hour escalation was sent
    private LocalDateTime escalationSentAt;

    // Start of current authority review stage
    private LocalDateTime authorityReviewStartedAt;

    // Time when authority review reminder was sent
    private LocalDateTime authorityReminderSentAt;

    // Citizen who submitted the complaint
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "citizen_id")
    @JsonIgnore
    private User submittedBy;

    // Automatically assigned inspector
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "assigned_inspector_id")
    @JsonIgnoreProperties({"password"})
    private User assignedInspector;

    public Complaint() {
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getCitizenName() {
        return citizenName;
    }

    public void setCitizenName(String citizenName) {
        this.citizenName = citizenName;
    }

    public String getIssueType() {
        return issueType;
    }

    public void setIssueType(String issueType) {
        this.issueType = issueType;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getInvestigationFindings() {
        return investigationFindings;
    }

    public void setInvestigationFindings(String investigationFindings) {
        this.investigationFindings = investigationFindings;
    }

    public String getInvestigationEvidenceUrl() {
        return investigationEvidenceUrl;
    }

    public void setInvestigationEvidenceUrl(String investigationEvidenceUrl) {
        this.investigationEvidenceUrl = investigationEvidenceUrl;
    }

    public String getAuthorityRemarks() {
        return authorityRemarks;
    }

    public void setAuthorityRemarks(String authorityRemarks) {
        this.authorityRemarks = authorityRemarks;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public LocalDateTime getInvestigationStartedAt() {
        return investigationStartedAt;
    }

    public void setInvestigationStartedAt(LocalDateTime investigationStartedAt) {
        this.investigationStartedAt = investigationStartedAt;
    }

    public LocalDateTime getInvestigationReminderSentAt() {
        return investigationReminderSentAt;
    }

    public void setInvestigationReminderSentAt(LocalDateTime investigationReminderSentAt) {
        this.investigationReminderSentAt = investigationReminderSentAt;
    }

    public LocalDateTime getEscalationSentAt() {
        return escalationSentAt;
    }

    public void setEscalationSentAt(LocalDateTime escalationSentAt) {
        this.escalationSentAt = escalationSentAt;
    }

    public LocalDateTime getAuthorityReviewStartedAt() {
        return authorityReviewStartedAt;
    }

    public void setAuthorityReviewStartedAt(LocalDateTime authorityReviewStartedAt) {
        this.authorityReviewStartedAt = authorityReviewStartedAt;
    }

    public LocalDateTime getAuthorityReminderSentAt() {
        return authorityReminderSentAt;
    }

    public void setAuthorityReminderSentAt(LocalDateTime authorityReminderSentAt) {
        this.authorityReminderSentAt = authorityReminderSentAt;
    }

    public User getSubmittedBy() {
        return submittedBy;
    }

    public void setSubmittedBy(User submittedBy) {
        this.submittedBy = submittedBy;
    }

    public User getAssignedInspector() {
        return assignedInspector;
    }

    public void setAssignedInspector(User assignedInspector) {
        this.assignedInspector = assignedInspector;
    }
}
