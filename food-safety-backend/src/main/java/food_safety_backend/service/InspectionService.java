
package food_safety_backend.service;

import java.util.List;
import java.util.Optional;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import food_safety_backend.entity.Inspection;
import food_safety_backend.entity.User;
import food_safety_backend.entity.Vendor;
import food_safety_backend.repository.InspectionRepository;
import food_safety_backend.repository.UserRepository;
import food_safety_backend.repository.VendorRepository;

@Service
public class InspectionService {

    private final InspectionRepository inspectionRepository;
    private final VendorRepository vendorRepository;
    private final UserRepository userRepository;

    public InspectionService(
            InspectionRepository inspectionRepository,
            VendorRepository vendorRepository,
            UserRepository userRepository) {

        this.inspectionRepository = inspectionRepository;
        this.vendorRepository = vendorRepository;
        this.userRepository = userRepository;
    }

    // Create an inspection
    public Inspection createInspection(Inspection inspection) {

        if (inspection.getVendor() == null
                || inspection.getVendor().getId() == null) {
            throw new IllegalArgumentException(
                    "A valid vendor ID is required.");
        }

        Long vendorId = inspection.getVendor().getId();

        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Vendor not found."));

        inspection.setVendor(vendor);

        assignInspector(inspection);

        return inspectionRepository.save(inspection);
    }

    // Assign an actual inspector account
    private void assignInspector(Inspection inspection) {

        if (inspection.getAssignedInspector() == null
                || inspection.getAssignedInspector().getId() == null) {
            throw new IllegalArgumentException(
                    "Please select a valid inspector account.");
        }

        Long inspectorId = inspection.getAssignedInspector().getId();

        User inspector = userRepository.findById(inspectorId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Inspector not found."));

        if (!"INSPECTOR".equalsIgnoreCase(inspector.getRole())) {
            throw new IllegalArgumentException(
                    "Selected user does not have the INSPECTOR role.");
        }

        inspection.setAssignedInspector(inspector);
        inspection.setInspectorName(inspector.getFullName());
    }

    // Retrieve all inspections
    public List<Inspection> getAllInspections() {
        return inspectionRepository.findAll();
    }

    // Retrieve an inspection by ID
    public Optional<Inspection> getInspectionById(Long id) {
        return inspectionRepository.findById(id);
    }

    // Retrieve inspections for a specific vendor
    public List<Inspection> getInspectionsByVendorId(Long vendorId) {

        if (!vendorRepository.existsById(vendorId)) {
            throw new IllegalArgumentException("Vendor not found.");
        }

        return inspectionRepository.findByVendorId(vendorId);
    }

    // Retrieve inspections assigned to a particular inspector
    public List<Inspection> getInspectionsByInspectorId(Long inspectorId) {

        User inspector = userRepository.findById(inspectorId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Inspector not found."));

        return inspectionRepository.findByAssignedInspector(inspector);
    }

    // Update an existing inspection (ADMIN and AUTHORITY)
    public Optional<Inspection> updateInspection(
            Long id, Inspection updatedInspection) {

        return inspectionRepository.findById(id)
                .map(existingInspection -> {

                    if (updatedInspection.getVendor() == null
                            || updatedInspection.getVendor().getId() == null) {
                        throw new IllegalArgumentException(
                                "A valid vendor ID is required.");
                    }

                    Long vendorId = updatedInspection.getVendor().getId();

                    Vendor vendor = vendorRepository.findById(vendorId)
                            .orElseThrow(() ->
                                    new IllegalArgumentException("Vendor not found."));

                    existingInspection.setVendor(vendor);

                    assignInspector(updatedInspection);

                    existingInspection.setAssignedInspector(
                            updatedInspection.getAssignedInspector());

                    existingInspection.setInspectorName(
                            updatedInspection.getAssignedInspector().getFullName());

                    existingInspection.setInspectionDate(
                            updatedInspection.getInspectionDate());

                    existingInspection.setObservations(
                            updatedInspection.getObservations());

                    existingInspection.setHygieneScore(
                            updatedInspection.getHygieneScore());

                    existingInspection.setStatus(
                            updatedInspection.getStatus());

                    return inspectionRepository.save(existingInspection);
                });
    }

    // Delete an inspection (ADMIN and AUTHORITY)
    public boolean deleteInspection(Long id) {

        if (!inspectionRepository.existsById(id)) {
            return false;
        }

        inspectionRepository.deleteById(id);

        return true;
    }

    // Inspector can update only their own assigned inspection
    public ResponseEntity<?> updateInspectorInspection(
            Long id, User inspector, Map<String, Object> request) {

        Inspection inspection = inspectionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inspection not found."));

        // Verify inspection ownership
        if (inspection.getAssignedInspector() == null
                || !inspection.getAssignedInspector().getId()
                        .equals(inspector.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to update this inspection.");
        }

        // Update observations
        if (request.containsKey("observations")) {

            Object observations = request.get("observations");

            if (!(observations instanceof String)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Observations must be text.");
            }

            inspection.setObservations((String) observations);
        }

        // Update hygiene score
        if (request.containsKey("hygieneScore")) {

            Object score = request.get("hygieneScore");

            if (!(score instanceof Number)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Hygiene score must be a number.");
            }

            double hygieneScore = ((Number) score).doubleValue();

            if (!Double.isFinite(hygieneScore)
                    || hygieneScore < 0
                    || hygieneScore > 100) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Hygiene score must be between 0 and 100.");
            }

            inspection.setHygieneScore(hygieneScore);
        }

        // Update inspection status
        if (request.containsKey("status")) {

            Object status = request.get("status");

            if (!(status instanceof String)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Status must be text.");
            }

            String newStatus = ((String) status).trim().toUpperCase();

            if (!List.of(
                    "SCHEDULED",
                    "IN_PROGRESS",
                    "COMPLETED",
                    "FAILED").contains(newStatus)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid inspection status.");
            }

            inspection.setStatus(newStatus);
        }

        return ResponseEntity.ok(
                inspectionRepository.save(inspection));
    }
}
