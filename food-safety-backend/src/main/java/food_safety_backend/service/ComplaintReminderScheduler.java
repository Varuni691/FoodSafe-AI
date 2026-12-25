
package food_safety_backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import food_safety_backend.entity.Complaint;
import food_safety_backend.entity.User;
import food_safety_backend.repository.ComplaintRepository;
import food_safety_backend.repository.UserRepository;

@Component
public class ComplaintReminderScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(ComplaintReminderScheduler.class);

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public ComplaintReminderScheduler(
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            NotificationService notificationService) {

        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void checkComplaintReminders() {

        LocalDateTime now = LocalDateTime.now();

        log.info("==============================================");
        log.info("Complaint reminder scheduler started at {}", now);

        List<User> admins =
                userRepository.findByRoleIgnoreCase("ADMIN");

        List<User> authorities =
                userRepository.findByRoleIgnoreCase("AUTHORITY");

        log.info("Admins found: {}, Authorities found: {}",
                admins.size(), authorities.size());

        log.info("Total complaints: {}", complaintRepository.count());

        // 1. Investigation reminder after 24 hours
        List<Complaint> investigationReminders =
                complaintRepository.findInvestigationReminders();

        log.info("24-hour investigation reminders found: {}",
                investigationReminders.size());

        for (Complaint complaint : investigationReminders) {

            Long complaintId = complaint.getId();
            User inspector = complaint.getAssignedInspector();

            if (inspector == null) {
                log.warn(
                        "Complaint #{} has no assigned inspector. Skipping reminder.",
                        complaintId);
                continue;
            }

            log.info("Sending 24-hour reminder for complaint #{}",
                    complaintId);

            notificationService.send(
                    inspector,
                    "Investigation Reminder",
                    "Reminder: complaint #" + complaintId
                            + " has been pending investigation for 24 hours. "
                            + "Please investigate and submit your findings.",
                    "INVESTIGATION_REMINDER",
                    complaintId);

            for (User admin : admins) {
                notificationService.send(
                        admin,
                        "Pending Investigation Reminder",
                        "Complaint #" + complaintId
                                + " has been pending investigation for 24 hours. "
                                + "Assigned inspector: "
                                + inspector.getFullName() + ".",
                        "INVESTIGATION_REMINDER",
                        complaintId);
            }

            complaint.setInvestigationReminderSentAt(now);
            complaintRepository.save(complaint);

            log.info("24-hour reminder saved for complaint #{}",
                    complaintId);
        }

        // 2. Escalation after 48 hours
        List<Complaint> overdueComplaints =
                complaintRepository.findOverdueComplaints();

        log.info("48-hour escalations found: {}",
                overdueComplaints.size());

        for (Complaint complaint : overdueComplaints) {

            Long complaintId = complaint.getId();
            User inspector = complaint.getAssignedInspector();

            if (inspector == null) {
                log.warn(
                        "Complaint #{} has no assigned inspector. Skipping escalation.",
                        complaintId);
                continue;
            }

            log.info("Sending 48-hour escalation for complaint #{}",
                    complaintId);

            for (User admin : admins) {
                notificationService.send(
                        admin,
                        "Complaint Overdue - Escalation",
                        "Complaint #" + complaintId
                                + " has exceeded the 48-hour investigation deadline. "
                                + "Assigned inspector: "
                                + inspector.getFullName()
                                + ". Immediate attention is required.",
                        "COMPLAINT_ESCALATED",
                        complaintId);
            }

            for (User authority : authorities) {
                notificationService.send(
                        authority,
                        "Complaint Overdue - Escalation",
                        "Complaint #" + complaintId
                                + " has exceeded the 48-hour investigation deadline. "
                                + "Please review the delay and take necessary action.",
                        "COMPLAINT_ESCALATED",
                        complaintId);
            }

            complaint.setEscalationSentAt(now);
            complaintRepository.save(complaint);

            log.info("48-hour escalation saved for complaint #{}",
                    complaintId);
        }

        // 3. Authority review reminder after 24 hours
        List<Complaint> authorityReminders =
                complaintRepository.findAuthorityReviewReminders();

        log.info("Authority review reminders found: {}",
                authorityReminders.size());

        for (Complaint complaint : authorityReminders) {

            Long complaintId = complaint.getId();

            log.info("Sending authority review reminder for complaint #{}",
                    complaintId);

            for (User authority : authorities) {
                notificationService.send(
                        authority,
                        "Authority Review Reminder",
                        "Complaint #" + complaintId
                                + " has been awaiting authority review for 24 hours. "
                                + "Please review the investigation report.",
                        "AUTHORITY_REVIEW_REMINDER",
                        complaintId);
            }

            for (User admin : admins) {
                notificationService.send(
                        admin,
                        "Authority Review Pending",
                        "Complaint #" + complaintId
                                + " has been awaiting authority review for 24 hours.",
                        "AUTHORITY_REVIEW_REMINDER",
                        complaintId);
            }

            complaint.setAuthorityReminderSentAt(now);
            complaintRepository.save(complaint);

            log.info("Authority review reminder saved for complaint #{}",
                    complaintId);
        }

        log.info("Complaint reminder scheduler finished.");
        log.info("==============================================");
    }
}
