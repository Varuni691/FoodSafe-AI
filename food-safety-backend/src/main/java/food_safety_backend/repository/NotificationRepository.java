package food_safety_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import food_safety_backend.entity.Notification;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findByRecipient_IdOrderByCreatedAtDesc(
            Long recipientId
    );

    Optional<Notification> findByIdAndRecipient_Id(
            Long notificationId,
            Long recipientId
    );

    long countByRecipient_IdAndReadStatusFalse(Long recipientId);
}