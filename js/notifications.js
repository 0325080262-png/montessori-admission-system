(() => {
  "use strict";

  if (!window.OSMS_STORAGE) {
    throw new Error("Load js/storage.js before js/notifications.js.");
  }

  const storage = window.OSMS_STORAGE;

  function getForParent(parentId) {
    return storage.getData("notifications")
      .filter((notification) => notification.parentId === parentId)
      .sort((first, second) =>
        String(second.createdAt || "").localeCompare(String(first.createdAt || ""))
      );
  }

  function markRead(notificationId, parentId) {
    const notification = storage.getData("notifications").find(
      (item) => item.id === notificationId && item.parentId === parentId
    );

    if (!notification || notification.isRead) return false;

    notification.isRead = true;
    return storage.updateData("notifications", notification);
  }

  function markAllRead(parentId) {
    const notifications = storage.getData("notifications");
    let changed = false;

    notifications.forEach((notification) => {
      if (notification.parentId === parentId && !notification.isRead) {
        notification.isRead = true;
        changed = true;
      }
    });

    if (changed) storage.saveData("notifications", notifications);
    return changed;
  }

  function getUnreadCount(parentId) {
    return getForParent(parentId).filter((notification) => !notification.isRead).length;
  }

  window.OSMS_NOTIFICATIONS = Object.freeze({
    getForParent,
    getUnreadCount,
    markRead,
    markAllRead
  });
})();
