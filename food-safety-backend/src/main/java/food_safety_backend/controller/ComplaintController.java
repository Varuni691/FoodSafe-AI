
package food_safety_backend.controller;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import food_safety_backend.entity.Complaint;
import food_safety_backend.entity.User;
import food_safety_backend.repository.UserRepository;
import food_safety_backend.service.ComplaintService;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;
    private final UserRepository userRepository;

    public ComplaintController(
            ComplaintService complaintService,
            UserRepository userRepository) {

        this.complaintService = complaintService;
        this.userRepository = userRepository;
    }

    // Citizen, Admin and Authority can submit complaints
    @PostMapping
    @PreAuthorize("hasAnyRole('CITIZEN', 'ADMIN', 'AUTHORITY')")
    public ResponseEntity<Complaint> createComplaint(
            @Valid @RequestBody Complaint complaint,
            @AuthenticationPrincipal UserDetails userDetails) {

        User loggedInUser = userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        Complaint savedComplaint =
                complaintService.createComplaint(complaint, loggedInUser);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedComplaint);
    }

    // Admin and Authority can view all complaints
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public List<Complaint> getAllComplaints() {
        return complaintService.getAllComplaints();
    }

    // Citizens can view only their own complaints
    @GetMapping("/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<List<Complaint>> getMyComplaints(
            @AuthenticationPrincipal UserDetails userDetails) {

        User loggedInUser = userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        return ResponseEntity.ok(
                complaintService.getCitizenComplaints(loggedInUser.getId()));
    }

    // Inspector can view only assigned complaints
    @GetMapping("/assigned")
    @PreAuthorize("hasRole('INSPECTOR')")
    public ResponseEntity<List<Complaint>> getAssignedComplaints(
            @AuthenticationPrincipal UserDetails userDetails) {

        User inspector = userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new RuntimeException("Inspector not found"));

        return ResponseEntity.ok(
                complaintService.getAssignedComplaints(inspector.getId()));
    }

    // Inspector submits investigation findings
    @PutMapping("/{id}/investigation")
    @PreAuthorize("hasRole('INSPECTOR')")
    public ResponseEntity<Complaint> submitInvestigation(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User inspector = userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new RuntimeException("Inspector not found"));

        Complaint updated = complaintService.submitInvestigation(
                id,
                inspector,
                request.get("findings"),
                request.get("evidenceUrl")
        );

        return ResponseEntity.ok(updated);
    }

    // Authority approves or requests further investigation
    @PutMapping("/{id}/review")
    @PreAuthorize("hasRole('AUTHORITY')")
    public ResponseEntity<Complaint> reviewComplaint(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request) {

        Object approvedValue = request.get("approved");
        Object remarksValue = request.get("remarks");

        if (!(approvedValue instanceof Boolean)
                || !(remarksValue instanceof String)) {

            return ResponseEntity.badRequest().build();
        }

        Complaint reviewed = complaintService.reviewComplaint(
                id,
                (Boolean) approvedValue,
                (String) remarksValue
        );

        return ResponseEntity.ok(reviewed);
    }

    // Admin and Authority can view any complaint by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<Complaint> getComplaintById(
            @PathVariable Long id) {

        return complaintService.getComplaintById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Admin and Authority can update complaint details
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<Complaint> updateComplaint(
            @PathVariable Long id,
            @Valid @RequestBody Complaint complaint) {

        return complaintService.updateComplaint(id, complaint)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Only Admin and Authority can delete complaints
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    public ResponseEntity<Void> deleteComplaint(
            @PathVariable Long id) {

        boolean deleted = complaintService.deleteComplaint(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
