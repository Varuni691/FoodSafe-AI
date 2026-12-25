
package food_safety_backend.service;

import org.springframework.stereotype.Service;

import food_safety_backend.dto.DashboardSummary;
import food_safety_backend.repository.VendorRepository;
import food_safety_backend.repository.ComplaintRepository;
import food_safety_backend.repository.InspectionRepository;
import food_safety_backend.repository.RiskAssessmentRepository;

@Service
public class DashboardService {

    private final VendorRepository vendorRepository;
    private final ComplaintRepository complaintRepository;
    private final InspectionRepository inspectionRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;

    public DashboardService(
            VendorRepository vendorRepository,
            ComplaintRepository complaintRepository,
            InspectionRepository inspectionRepository,
            RiskAssessmentRepository riskAssessmentRepository) {

        this.vendorRepository = vendorRepository;
        this.complaintRepository = complaintRepository;
        this.inspectionRepository = inspectionRepository;
        this.riskAssessmentRepository = riskAssessmentRepository;
    }

    public DashboardSummary getDashboardSummary() {

        long totalVendors = vendorRepository.count();

        long totalComplaints = complaintRepository.count();

        long totalInspections = inspectionRepository.count();

        long totalRiskAssessments = riskAssessmentRepository.count();

        long highRiskAssessments =
                riskAssessmentRepository.countByRiskLevelIgnoreCase("HIGH");

        long pendingInvestigationsOver24Hours =
                complaintRepository.countPendingInvestigationsOver24Hours();

        long overdueInvestigationsOver48Hours =
                complaintRepository.countOverdueInvestigationsOver48Hours();

        long authorityReviewsOver24Hours =
                complaintRepository.countAuthorityReviewsOver24Hours();

        return new DashboardSummary(
                totalVendors,
                totalComplaints,
                totalInspections,
                totalRiskAssessments,
                highRiskAssessments,
                pendingInvestigationsOver24Hours,
                overdueInvestigationsOver48Hours,
                authorityReviewsOver24Hours
        );
    }
}
