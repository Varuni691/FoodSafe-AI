
package food_safety_backend.dto;

public class DashboardSummary {

    private long totalVendors;
    private long totalComplaints;
    private long totalInspections;
    private long totalRiskAssessments;
    private long highRiskAssessments;

    private long pendingInvestigationsOver24Hours;
    private long overdueInvestigationsOver48Hours;
    private long authorityReviewsOver24Hours;

    public DashboardSummary(
            long totalVendors,
            long totalComplaints,
            long totalInspections,
            long totalRiskAssessments,
            long highRiskAssessments,
            long pendingInvestigationsOver24Hours,
            long overdueInvestigationsOver48Hours,
            long authorityReviewsOver24Hours) {

        this.totalVendors = totalVendors;
        this.totalComplaints = totalComplaints;
        this.totalInspections = totalInspections;
        this.totalRiskAssessments = totalRiskAssessments;
        this.highRiskAssessments = highRiskAssessments;

        this.pendingInvestigationsOver24Hours =
                pendingInvestigationsOver24Hours;
        this.overdueInvestigationsOver48Hours =
                overdueInvestigationsOver48Hours;
        this.authorityReviewsOver24Hours =
                authorityReviewsOver24Hours;
    }

    public long getTotalVendors() {
        return totalVendors;
    }

    public long getTotalComplaints() {
        return totalComplaints;
    }

    public long getTotalInspections() {
        return totalInspections;
    }

    public long getTotalRiskAssessments() {
        return totalRiskAssessments;
    }

    public long getHighRiskAssessments() {
        return highRiskAssessments;
    }

    public long getPendingInvestigationsOver24Hours() {
        return pendingInvestigationsOver24Hours;
    }

    public long getOverdueInvestigationsOver48Hours() {
        return overdueInvestigationsOver48Hours;
    }

    public long getAuthorityReviewsOver24Hours() {
        return authorityReviewsOver24Hours;
    }
}
