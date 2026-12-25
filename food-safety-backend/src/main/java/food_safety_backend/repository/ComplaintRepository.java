
package food_safety_backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import food_safety_backend.entity.Complaint;

@Repository
public interface ComplaintRepository
        extends JpaRepository<Complaint, Long> {

    List<Complaint> findBySubmittedBy_Id(Long userId);

    List<Complaint> findByAssignedInspector_IdOrderByCreatedAtDesc(
            Long inspectorId);

    long countByAssignedInspector_IdAndStatusIn(
            Long inspectorId,
            Collection<String> statuses);

    // Scheduler: 24-hour investigation reminders
    @Query(value = """
            SELECT *
            FROM complaints
            WHERE status IN ('PENDING', 'IN_PROGRESS')
              AND assigned_inspector_id IS NOT NULL
              AND investigation_started_at <= DATE_SUB(NOW(), INTERVAL 24 HOUR)
              AND investigation_reminder_sent_at IS NULL
            """, nativeQuery = true)
    List<Complaint> findInvestigationReminders();

    // Scheduler: 48-hour investigation escalation
    @Query(value = """
            SELECT *
            FROM complaints
            WHERE status IN ('PENDING', 'IN_PROGRESS')
              AND assigned_inspector_id IS NOT NULL
              AND investigation_started_at <= DATE_SUB(NOW(), INTERVAL 48 HOUR)
              AND escalation_sent_at IS NULL
            """, nativeQuery = true)
    List<Complaint> findOverdueComplaints();

    // Scheduler: Authority review reminders
    @Query(value = """
            SELECT *
            FROM complaints
            WHERE status = 'UNDER_REVIEW'
              AND authority_review_started_at <= DATE_SUB(NOW(), INTERVAL 24 HOUR)
              AND authority_reminder_sent_at IS NULL
            """, nativeQuery = true)
    List<Complaint> findAuthorityReviewReminders();

    // Dashboard: all investigations pending for more than 24 hours
    @Query(value = """
            SELECT COUNT(*)
            FROM complaints
            WHERE status IN ('PENDING', 'IN_PROGRESS')
              AND assigned_inspector_id IS NOT NULL
              AND investigation_started_at <= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            """, nativeQuery = true)
    long countPendingInvestigationsOver24Hours();

    // Dashboard: all investigations overdue beyond 48 hours
    @Query(value = """
            SELECT COUNT(*)
            FROM complaints
            WHERE status IN ('PENDING', 'IN_PROGRESS')
              AND assigned_inspector_id IS NOT NULL
              AND investigation_started_at <= DATE_SUB(NOW(), INTERVAL 48 HOUR)
            """, nativeQuery = true)
    long countOverdueInvestigationsOver48Hours();

    // Dashboard: complaints awaiting Authority review beyond 24 hours
    @Query(value = """
            SELECT COUNT(*)
            FROM complaints
            WHERE status = 'UNDER_REVIEW'
              AND authority_review_started_at <= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            """, nativeQuery = true)
    long countAuthorityReviewsOver24Hours();
}
