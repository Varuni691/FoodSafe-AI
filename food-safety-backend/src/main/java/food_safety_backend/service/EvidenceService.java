
package food_safety_backend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import food_safety_backend.entity.Evidence;
import food_safety_backend.repository.EvidenceRepository;

@Service
public class EvidenceService {

    private final EvidenceRepository evidenceRepository;

    public EvidenceService(EvidenceRepository evidenceRepository) {
        this.evidenceRepository = evidenceRepository;
    }

    // Save a new evidence record
    public Evidence saveEvidence(Evidence evidence) {
        return evidenceRepository.save(evidence);
    }

    // Retrieve all evidence records
    public List<Evidence> getAllEvidence() {
        return evidenceRepository.findAll();
    }

    // Retrieve evidence by ID
    public Optional<Evidence> getEvidenceById(Long id) {
        return evidenceRepository.findById(id);
    }

    // Retrieve evidence linked to a vendor
    public List<Evidence> getEvidenceByVendorId(Long vendorId) {
        return evidenceRepository.findByVendorId(vendorId);
    }

    // Retrieve evidence linked to a complaint
    public List<Evidence> getEvidenceByComplaintId(Long complaintId) {
        return evidenceRepository.findByComplaintId(complaintId);
    }

    // Retrieve evidence linked to an inspection
    public List<Evidence> getEvidenceByInspectionId(Long inspectionId) {
        return evidenceRepository.findByInspectionId(inspectionId);
    }

    // Delete evidence record and its physical image
    public boolean deleteEvidence(Long id) {

        Optional<Evidence> optionalEvidence =
                evidenceRepository.findById(id);

        if (optionalEvidence.isEmpty()) {
            return false;
        }

        Evidence evidence = optionalEvidence.get();

        try {
            Path filePath = Paths.get(evidence.getFilePath())
                    .toAbsolutePath()
                    .normalize();

            // Delete the image file if it exists
            Files.deleteIfExists(filePath);

            // Delete the database record
            evidenceRepository.delete(evidence);

            return true;

        } catch (IOException exception) {
            throw new RuntimeException(
                    "Unable to delete evidence image file.",
                    exception
            );
        }
    }
}
