
package food_safety_backend.controller;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import food_safety_backend.entity.Inspection;
import food_safety_backend.entity.User;
import food_safety_backend.repository.UserRepository;
import food_safety_backend.repository.VendorRepository;
import food_safety_backend.service.InspectionService;

@RestController
@RequestMapping("/api/inspections")
public class InspectionController {

    private final InspectionService inspectionService;
    private final VendorRepository vendorRepository;
    private final UserRepository userRepository;

    public InspectionController(
            InspectionService inspectionService,
            VendorRepository vendorRepository,
            UserRepository userRepository) {

        this.inspectionService = inspectionService;
        this.vendorRepository = vendorRepository;
        this.userRepository = userRepository;
    }

    // POST: Create an inspection
    // ADMIN and AUTHORITY can create inspections
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<?> createInspection(
            @Valid @RequestBody Inspection inspection) {

        if (inspection.getVendor() == null
                || inspection.getVendor().getId() == null
                || !vendorRepository.existsById(
                        inspection.getVendor().getId())) {

            return ResponseEntity.badRequest()
                    .body("A valid existing vendor ID is required.");
        }

        Inspection savedInspection =
                inspectionService.createInspection(inspection);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedInspection);
    }

    // GET: Retrieve all inspections
    // ADMIN and AUTHORITY only
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public List<Inspection> getAllInspections() {
        return inspectionService.getAllInspections();
    }

    // GET: Retrieve inspections assigned to logged-in inspector
    @GetMapping("/my")
    @PreAuthorize("hasRole('INSPECTOR')")
    public ResponseEntity<?> getMyInspections(
            @AuthenticationPrincipal UserDetails userDetails) {

        User inspector = userRepository
                .findByEmail(userDetails.getUsername())
                .orElse(null);

        if (inspector == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Inspector account not found.");
        }

        return ResponseEntity.ok(
                inspectionService.getInspectionsByInspectorId(
                        inspector.getId()));
    }

    // GET: Retrieve an inspection by ID
    // ADMIN and AUTHORITY only
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<Inspection> getInspectionById(
            @PathVariable Long id) {

        return inspectionService.getInspectionById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // GET: Retrieve inspections for a vendor
    // ADMIN and AUTHORITY only
    @GetMapping("/vendor/{vendorId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public List<Inspection> getInspectionsByVendorId(
            @PathVariable Long vendorId) {

        return inspectionService.getInspectionsByVendorId(vendorId);
    }
    // GET: Retrieve registered inspector accounts
@GetMapping("/inspectors")
@PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
public List<Map<String, Object>> getInspectors() {

    return userRepository.findByRoleIgnoreCase("INSPECTOR")
            .stream()
            .map(user -> Map.<String, Object>of(
                    "id", user.getId(),
                    "fullName", user.getFullName(),
                    "email", user.getEmail()
            ))
            .collect(Collectors.toList());
}

    // PUT: Update an inspection
    // ADMIN and AUTHORITY only
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<?> updateInspection(
            @PathVariable Long id,
            @Valid @RequestBody Inspection inspection) {

        if (inspection.getVendor() == null
                || inspection.getVendor().getId() == null
                || !vendorRepository.existsById(
                        inspection.getVendor().getId())) {

            return ResponseEntity.badRequest()
                    .body("A valid existing vendor ID is required.");
        }

        return inspectionService.updateInspection(id, inspection)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // PUT: Inspector updates their own assigned inspection
    @PutMapping("/{id}/inspector-update")
    @PreAuthorize("hasRole('INSPECTOR')")
    public ResponseEntity<?> updateMyInspection(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User inspector = userRepository
                .findByEmail(userDetails.getUsername())
                .orElse(null);

        if (inspector == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Inspector account not found.");
        }

        return inspectionService.updateInspectorInspection(
                id, inspector, request);
    }


    // DELETE: Delete an inspection
    // ADMIN and AUTHORITY only
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<Void> deleteInspection(
            @PathVariable Long id) {

        if (inspectionService.deleteInspection(id)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
