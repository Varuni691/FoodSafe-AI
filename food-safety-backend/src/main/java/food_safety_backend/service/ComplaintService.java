
package food_safety_backend.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import food_safety_backend.entity.Complaint;
import food_safety_backend.entity.User;
import food_safety_backend.repository.ComplaintRepository;
import food_safety_backend.repository.UserRepository;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private static final Set<String> ACTIVE_STATUSES =
            Set.of("PENDING", "IN_PROGRESS", "UNDER_REVIEW");

    public ComplaintService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            NotificationService notificationService) {

        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    // Create complaint and automatically assign an inspector
    @Transactional
    public Complaint createComplaint(Complaint complaint, User citizen) {

        complaint.setSubmittedBy(citizen);
        complaint.setCitizenName(citizen.getFullName());
        complaint.setStatus("PENDING");

        Complaint savedComplaint = complaintRepository.save(complaint);

        List<User> inspectors =
                userRepository.findByRoleIgnoreCase("INSPECTOR");

        User assignedInspector = inspectors.stream()
                .min(Comparator.comparingLong(inspector ->
                        complaintRepository
                                .countByAssignedInspector_IdAndStatusIn(
                                        inspector.getId(),
                                        ACTIVE_STATUSES)))
                .orElse(null);

        if (assignedInspector != null) {
            savedComplaint.setAssignedInspector(assignedInspector);
            savedComplaint.setInvestigationStartedAt(LocalDateTime.now());
            savedComplaint =
                    complaintRepository.save(savedComplaint);
        }

        Long complaintId = savedComplaint.getId();

        List<User> administrators =
                userRepository.findByRoleIgnoreCase("ADMIN");

        for (User admin : administrators) {
            notificationService.send(
                    admin,
                    "New Food Safety Complaint",
                    "Complaint #" + complaintId
                            + " submitted by " + citizen.getFullName()
                            + ". Location: " + savedComplaint.getLocation(),
                    "NEW_COMPLAINT",
                    complaintId);
        }

        List<User> authorities =
                userRepository.findByRoleIgnoreCase("AUTHORITY");

        for (User authority : authorities) {
            notificationService.send(
                    authority,
                    "New Food Safety Complaint",
                    "Complaint #" + complaintId
                            + " requires review. Location: "
                            + savedComplaint.getLocation(),
                    "NEW_COMPLAINT",
                    complaintId);
        }

        for (User inspector : inspectors) {

            boolean isAssigned = assignedInspector != null
                    && assignedInspector.getId().equals(inspector.getId());

            String title = isAssigned
                    ? "New Complaint Assigned to You"
                    : "New Food Safety Complaint";

            String message = isAssigned
                    ? "You have been assigned complaint #"
                            + complaintId + ". Location: "
                            + savedComplaint.getLocation()
                    : "New complaint #" + complaintId
                            + " was submitted. Assigned inspector: "
                            + (assignedInspector == null
                                    ? "Not assigned"
                                    : assignedInspector.getFullName());

            notificationService.send(
                    inspector,
                    title,
                    message,
                    isAssigned ? "COMPLAINT_ASSIGNED" : "NEW_COMPLAINT",
                    complaintId);
        }

        return savedComplaint;
    }

    public List<Complaint> getAllComplaints() {
        return complaintRepository.findAll();
    }

    public List<Complaint> getCitizenComplaints(Long userId) {
        return complaintRepository.findBySubmittedBy_Id(userId);
    }

    public List<Complaint> getAssignedComplaints(Long inspectorId) {
        return complaintRepository
                .findByAssignedInspector_IdOrderByCreatedAtDesc(inspectorId);
    }

    public Optional<Complaint> getComplaintById(Long id) {
        return complaintRepository.findById(id);
    }

    // Inspector submits investigation findings for authority review
    @Transactional
    public Complaint submitInvestigation(
            Long complaintId,
            User inspector,
            String findings,
            String evidenceUrl) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Complaint not found."));

        if (complaint.getAssignedInspector() == null
                || !complaint.getAssignedInspector().getId()
                        .equals(inspector.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not assigned to this complaint.");
        }

        if ("RESOLVED".equals(complaint.getStatus())
                || "REJECTED".equals(complaint.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This complaint is already closed.");
        }

        if (findings == null || findings.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Investigation findings are required.");
        }

        if (findings.length() > 2000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Investigation findings cannot exceed 2000 characters.");
        }

        complaint.setInvestigationFindings(findings.trim());
        complaint.setInvestigationEvidenceUrl(evidenceUrl);
        complaint.setAuthorityRemarks(null);
        complaint.setReviewedAt(null);
        complaint.setStatus("UNDER_REVIEW");

        // Stop investigation reminders and start authority review timer
        complaint.setInvestigationStartedAt(null);
        complaint.setInvestigationReminderSentAt(null);
        complaint.setEscalationSentAt(null);
        complaint.setAuthorityReviewStartedAt(LocalDateTime.now());
        complaint.setAuthorityReminderSentAt(null);

        Complaint savedComplaint = complaintRepository.save(complaint);

        List<User> authorities =
                userRepository.findByRoleIgnoreCase("AUTHORITY");

        for (User authority : authorities) {
            notificationService.send(
                    authority,
                    "Complaint Investigation Submitted",
                    "Complaint #" + complaintId
                            + " has been investigated by "
                            + inspector.getFullName()
                            + " and is waiting for your review.",
                    "COMPLAINT_UNDER_REVIEW",
                    complaintId);
        }

        List<User> admins =
                userRepository.findByRoleIgnoreCase("ADMIN");

        for (User admin : admins) {
            notificationService.send(
                    admin,
                    "Investigation Report Submitted",
                    "Investigation findings submitted for complaint #"
                            + complaintId
                            + ". The complaint is awaiting authority review.",
                    "COMPLAINT_UNDER_REVIEW",
                    complaintId);
        }

        return savedComplaint;
    }

    // Authority approves or requests further investigation
    @Transactional
    public Complaint reviewComplaint(
            Long complaintId,
            boolean approved,
            String remarks) {

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Complaint not found."));

        if (!"UNDER_REVIEW".equals(complaint.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only complaints awaiting authority review can be reviewed.");
        }

        if (remarks == null || remarks.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Authority remarks are required.");
        }

        if (remarks.length() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Authority remarks cannot exceed 1000 characters.");
        }

        complaint.setAuthorityRemarks(remarks.trim());
        complaint.setReviewedAt(LocalDateTime.now());

        // End the authority review reminder cycle
        complaint.setAuthorityReviewStartedAt(null);
        complaint.setAuthorityReminderSentAt(null);

        if (approved) {
            complaint.setStatus("RESOLVED");
            complaint.setInvestigationStartedAt(null);
            complaint.setInvestigationReminderSentAt(null);
            complaint.setEscalationSentAt(null);
        } else {
            complaint.setStatus("IN_PROGRESS");

            // Restart the investigation reminder cycle
            complaint.setInvestigationStartedAt(LocalDateTime.now());
            complaint.setInvestigationReminderSentAt(null);
            complaint.setEscalationSentAt(null);
        }

        Complaint savedComplaint = complaintRepository.save(complaint);

        User citizen = complaint.getSubmittedBy();

        if (citizen != null) {

            String citizenTitle = approved
                    ? "Your Complaint Has Been Resolved"
                    : "Your Complaint Needs Further Investigation";

            String citizenMessage = approved
                    ? "Your complaint #" + complaintId
                            + " has been reviewed and resolved. Authority remarks: "
                            + remarks.trim()
                    : "Your complaint #" + complaintId
                            + " requires further investigation. "
                            + "Please check the latest status.";

            notificationService.send(
                    citizen,
                    citizenTitle,
                    citizenMessage,
                    approved
                            ? "COMPLAINT_RESOLVED"
                            : "COMPLAINT_REINVESTIGATION",
                    complaintId);
        }

        if (!approved && complaint.getAssignedInspector() != null) {
            notificationService.send(
                    complaint.getAssignedInspector(),
                    "Further Investigation Required",
                    "Authority has requested further investigation "
                            + "for complaint #" + complaintId
                            + ". Remarks: " + remarks.trim(),
                    "COMPLAINT_REINVESTIGATION",
                    complaintId);
        }

        List<User> admins =
                userRepository.findByRoleIgnoreCase("ADMIN");

        for (User admin : admins) {
            notificationService.send(
                    admin,
                    approved
                            ? "Complaint Resolved"
                            : "Further Investigation Requested",
                    approved
                            ? "Authority approved and resolved complaint #"
                                    + complaintId + "."
                            : "Authority requested further investigation for complaint #"
                                    + complaintId + ".",
                    approved
                            ? "COMPLAINT_RESOLVED"
                            : "COMPLAINT_REINVESTIGATION",
                    complaintId);
        }

        return savedComplaint;
    }

    // Update complaint details without allowing direct status changes
    @Transactional
    public Optional<Complaint> updateComplaint(
            Long id,
            Complaint updatedComplaint) {

        return complaintRepository.findById(id)
                .map(existingComplaint -> {

                    existingComplaint.setIssueType(
                            updatedComplaint.getIssueType());

                    existingComplaint.setDescription(
                            updatedComplaint.getDescription());

                    existingComplaint.setLocation(
                            updatedComplaint.getLocation());

                    existingComplaint.setImageUrl(
                            updatedComplaint.getImageUrl());

                    return complaintRepository.save(existingComplaint);
                });
    }

    // Delete complaint
    public boolean deleteComplaint(Long id) {

        if (!complaintRepository.existsById(id)) {
            return false;
        }

        complaintRepository.deleteById(id);
        return true;
    }
}
