
package food_safety_backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import food_safety_backend.entity.RiskAssessment;
import food_safety_backend.entity.Vendor;
import food_safety_backend.repository.RiskAssessmentRepository;
import food_safety_backend.repository.VendorRepository;

@Service
public class RiskAssessmentService {

    private final RiskAssessmentRepository riskAssessmentRepository;
    private final VendorRepository vendorRepository;

    public RiskAssessmentService(
            RiskAssessmentRepository riskAssessmentRepository,
            VendorRepository vendorRepository) {

        this.riskAssessmentRepository = riskAssessmentRepository;
        this.vendorRepository = vendorRepository;
    }

    // Create a risk assessment
    public RiskAssessment createRiskAssessment(
            RiskAssessment riskAssessment,
            Long vendorId) {

        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Vendor not found with ID: " + vendorId));

        if (riskAssessment.getRiskScore() == null
                || riskAssessment.getRiskScore() < 0
                || riskAssessment.getRiskScore() > 100) {

            throw new IllegalArgumentException(
                    "Risk score must be between 0 and 100.");
        }

        riskAssessment.setVendor(vendor);

        return riskAssessmentRepository.save(riskAssessment);
    }

    // Retrieve all risk assessments
    public List<RiskAssessment> getAllRiskAssessments() {
        return riskAssessmentRepository.findAll();
    }

    // Retrieve a risk assessment by ID
    public Optional<RiskAssessment> getRiskAssessmentById(Long id) {
        return riskAssessmentRepository.findById(id);
    }

    // Retrieve risk assessments by vendor ID
    public List<RiskAssessment> getRiskAssessmentsByVendorId(Long vendorId) {

        if (!vendorRepository.existsById(vendorId)) {
            throw new IllegalArgumentException(
                    "Vendor not found with ID: " + vendorId);
        }

        return riskAssessmentRepository.findByVendorId(vendorId);
    }

    // Delete a risk assessment
    public boolean deleteRiskAssessment(Long id) {

        if (!riskAssessmentRepository.existsById(id)) {
            return false;
        }

        riskAssessmentRepository.deleteById(id);
        return true;
    }
}
