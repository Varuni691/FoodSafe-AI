package food_safety_backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import food_safety_backend.entity.Notification;
import food_safety_backend.entity.User;
import food_safety_backend.repository.NotificationRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(
            NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public void send(
            User recipient,
            String title,
            String message,
            String type,
            Long complaintId) {

        Notification notification = new Notification();

        notification.setRecipient(recipient);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRelatedComplaintId(complaintId);

        notificationRepository.save(notification);
    }

    public List<Notification> getMyNotifications(Long userId) {
        return notificationRepository
                .findByRecipient_IdOrderByCreatedAtDesc(userId);
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository
                .countByRecipient_IdAndReadStatusFalse(userId);
    }

    @Transactional
    public boolean markAsRead(Long notificationId, Long userId) {

        return notificationRepository
                .findByIdAndRecipient_Id(notificationId, userId)
                .map(notification -> {
                    notification.setReadStatus(true);
                    return true;
                })
                .orElse(false);
    }

    @Transactional
    public int markAllAsRead(Long userId) {

        List<Notification> notifications =
                notificationRepository
                        .findByRecipient_IdOrderByCreatedAtDesc(userId);

        int updated = 0;

        for (Notification notification : notifications) {
            if (!notification.isReadStatus()) {
                notification.setReadStatus(true);
                updated++;
            }
        }

        return updated;
    }
}