
package food_safety_backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import food_safety_backend.entity.Vendor;
import food_safety_backend.repository.VendorRepository;
import food_safety_backend.repository.InspectionRepository;
import food_safety_backend.repository.RiskAssessmentRepository;
import food_safety_backend.repository.EvidenceRepository;

@Service
public class VendorService {

    private final VendorRepository vendorRepository;
    private final InspectionRepository inspectionRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final EvidenceRepository evidenceRepository;

    public VendorService(
            VendorRepository vendorRepository,
            InspectionRepository inspectionRepository,
            RiskAssessmentRepository riskAssessmentRepository,
            EvidenceRepository evidenceRepository) {

        this.vendorRepository = vendorRepository;
        this.inspectionRepository = inspectionRepository;
        this.riskAssessmentRepository = riskAssessmentRepository;
        this.evidenceRepository = evidenceRepository;
    }

    // Register a new vendor
    public Vendor registerVendor(Vendor vendor) {
        return vendorRepository.save(vendor);
    }

    // Retrieve all vendors
    public List<Vendor> getAllVendors() {
        return vendorRepository.findAll();
    }

    // Retrieve vendor by ID
    public Vendor getVendorById(Long id) {
        return vendorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Vendor not found"
                ));
    }

    // Update vendor details
    public Vendor updateVendor(Long id, Vendor updatedVendor) {

        Vendor existingVendor = getVendorById(id);

        existingVendor.setVendorName(updatedVendor.getVendorName());
        existingVendor.setBusinessName(updatedVendor.getBusinessName());
        existingVendor.setPhone(updatedVendor.getPhone());
        existingVendor.setAddress(updatedVendor.getAddress());
        existingVendor.setLicenseNumber(updatedVendor.getLicenseNumber());
        existingVendor.setRegistrationStatus(
                updatedVendor.getRegistrationStatus());
        existingVendor.setHygieneRating(updatedVendor.getHygieneRating());

        return vendorRepository.save(existingVendor);
    }

    // Delete vendor safely
    public void deleteVendor(Long id) {

        Vendor vendor = getVendorById(id);

        if (inspectionRepository.existsByVendorId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete vendor because inspection records exist."
            );
        }

        if (riskAssessmentRepository.existsByVendorId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete vendor because risk assessment records exist."
            );
        }

        if (evidenceRepository.existsByVendorId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete vendor because evidence records exist."
            );
        }

        vendorRepository.delete(vendor);
    }
}
