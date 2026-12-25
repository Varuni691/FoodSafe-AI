
import { useEffect, useState } from "react";
import api from "../services/api";
import "./NotificationBell.css";

function NotificationBell() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);

    const fetchNotifications = async () => {
        try {
            const [notificationsResponse, countResponse] =
                await Promise.all([
                    api.get("/notifications"),
                    api.get("/notifications/unread-count")
                ]);

            setNotifications(
                Array.isArray(notificationsResponse.data)
                    ? notificationsResponse.data
                    : []
            );

            const countData = countResponse.data;

            setUnreadCount(
                typeof countData === "number"
                    ? countData
                    : Number(
                        countData?.unreadCount ??
                        countData?.count ??
                        0
                    )
            );
        } catch (error) {
            console.error("Notification loading error:", error);
        }
    };

    useEffect(() => {
        fetchNotifications();

        const interval = setInterval(fetchNotifications, 4000);

        return () => clearInterval(interval);
    }, []);

    const markAsRead = async (notification) => {
        if (notification.readStatus) return;

        try {
            await api.put(`/notifications/${notification.id}/read`);
            await fetchNotifications();
        } catch (error) {
            console.error("Unable to mark notification as read:", error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.put("/notifications/read-all");
            await fetchNotifications();
        } catch (error) {
            console.error("Unable to mark all as read:", error);
        }
    };

    return (
        <div className="notification-wrapper">
            <button
                className="notification-bell"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Notifications"
                title="Notifications"
            >
                <span>🔔</span>

                {unreadCount > 0 && (
                    <span className="notification-count">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div
                        className="notification-overlay"
                        onClick={() => setIsOpen(false)}
                    />

                    <div className="notification-panel">
                        <div className="notification-header">
                            <div>
                                <h3>Notifications</h3>
                                <p>
                                    {unreadCount} unread notification(s)
                                </p>
                            </div>

                            <button
                                className="notification-close"
                                onClick={() => setIsOpen(false)}
                            >
                                ×
                            </button>
                        </div>

                        {unreadCount > 0 && (
                            <button
                                className="mark-all-read"
                                onClick={markAllAsRead}
                            >
                                Mark all as read
                            </button>
                        )}

                        <div className="notification-list">
                            {notifications.length === 0 ? (
                                <div className="notification-empty">
                                    <span>🔔</span>
                                    <p>No notifications yet</p>
                                </div>
                            ) : (
                                notifications.map((notification) => (
                                    <button
                                        key={notification.id}
                                        className={`notification-item ${
                                            notification.readStatus
                                                ? "read"
                                                : "unread"
                                        }`}
                                        onClick={() => markAsRead(notification)}
                                    >
                                        <span className="notification-dot" />

                                        <span className="notification-content">
                                            <strong>
                                                {notification.title}
                                            </strong>

                                            <span>
                                                {notification.message}
                                            </span>

                                            <small>
                                                {notification.createdAt
                                                    ? new Date(
                                                        notification.createdAt
                                                    ).toLocaleString()
                                                    : ""}
                                            </small>
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default NotificationBell;
