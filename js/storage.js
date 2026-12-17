(() => {
  "use strict";

  if (!window.OSMS_CONFIG) {
    throw new Error("Load js/config.js before js/storage.js.");
  }

  const KEYS = {
    parents: "osms_parents",
    applications: "osms_applications",
    classes: "osms_classes",
    admin: "osms_admin",
    settings: "osms_settings",
    notifications: "osms_notifications",
    session: "osms_session"
  };

  const DEFAULTS = {
    parents: [],
    applications: [],
    classes: window.OSMS_CONFIG.classes,
    admin: null,
    settings: {
      school: window.OSMS_CONFIG.school,
      admissionsOpen: true
    },
    notifications: [],
    session: {
      parentId: null,
      adminId: null
    }
  };

  function checkKey(key) {
    if (!Object.prototype.hasOwnProperty.call(KEYS, key)) {
      throw new Error(`Unknown storage key: ${key}`);
    }
  }

  function copyDefault(key) {
    return JSON.parse(JSON.stringify(DEFAULTS[key]));
  }

  function getData(key) {
    checkKey(key);

    try {
      const savedValue = window.localStorage.getItem(KEYS[key]);

      if (savedValue === null) {
        return copyDefault(key);
      }

      return JSON.parse(savedValue);
    } catch (error) {
      console.error(`Could not read "${key}" from Local Storage:`, error);
      return copyDefault(key);
    }
  }

  function saveData(key, data) {
    checkKey(key);

    try {
      window.localStorage.setItem(KEYS[key], JSON.stringify(data));
      return true;
    } catch (error) {
      if (
        error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED"
      ) {
        throw new Error(
          "Browser storage is full. Remove some uploaded files and try again."
        );
      }

      throw error;
    }
  }

  function updateData(key, updatedRecord) {
    const records = getData(key);

    if (!Array.isArray(records) || !updatedRecord.id) {
      return false;
    }

    const index = records.findIndex(
      (record) => record.id === updatedRecord.id
    );

    if (index === -1) {
      return false;
    }

    records[index] = {
      ...records[index],
      ...updatedRecord,
      id: records[index].id
    };

    saveData(key, records);
    return true;
  }

  function deleteData(key, recordId) {
    const records = getData(key);

    if (!Array.isArray(records)) {
      return false;
    }

    const remainingRecords = records.filter(
      (record) => record.id !== recordId
    );

    if (remainingRecords.length === records.length) {
      return false;
    }

    saveData(key, remainingRecords);
    return true;
  }

  function generateUniqueId(prefix) {
    const randomPart =
      window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID().replace(/-/g, "")
        : `${Date.now()}${Math.random().toString(16).slice(2)}`;

    return `${prefix}-${randomPart}`;
  }

  function generateApplicationReference() {
    const year = window.OSMS_CONFIG.school.admissionYear;
    const applications = getData("applications");

    const usedNumbers = applications
      .map((application) => application.referenceNumber)
      .filter((reference) => reference?.startsWith(`ADM-${year}-`))
      .map((reference) => Number(reference.split("-").pop()))
      .filter(Number.isFinite);

    let nextNumber = Math.max(0, ...usedNumbers) + 1;
    let reference = `ADM-${year}-${String(nextNumber).padStart(4, "0")}`;

    while (
      applications.some(
        (application) => application.referenceNumber === reference
      )
    ) {
      nextNumber += 1;
      reference = `ADM-${year}-${String(nextNumber).padStart(4, "0")}`;
    }

    return reference;
  }

  function getParentById(parentId) {
    return getData("parents").find((parent) => parent.id === parentId) || null;
  }

  function getApplicationById(applicationId) {
    return (
      getData("applications").find(
        (application) => application.id === applicationId
      ) || null
    );
  }

  function getApplicationsByParent(parentId) {
    return getData("applications").filter(
      (application) => application.parentId === parentId
    );
  }

  function getApplicationsByStatus(status) {
    return getData("applications").filter(
      (application) => application.status === status
    );
  }

  function getClassById(classId) {
    return (
      getData("classes").find((schoolClass) => schoolClass.id === classId) ||
      null
    );
  }

  function getApprovedCountByClass(className) {
    return getData("applications").filter(
      (application) =>
        application.status === "Approved" &&
        application.child?.classAppliedFor === className
    ).length;
  }

  function getAvailableVacancies(classIdOrName) {
    const schoolClass = getData("classes").find(
      (item) => item.id === classIdOrName || item.name === classIdOrName
    );

    if (!schoolClass) {
      return 0;
    }

    const capacity = Number(schoolClass.capacity) || 0;
    const approvedCount = getApprovedCountByClass(schoolClass.name);

    return Math.max(0, capacity - approvedCount);
  }

  function createNotification(notificationData) {
    const notification = {
      id: generateUniqueId("NOT"),
      parentId: notificationData.parentId,
      applicationId: notificationData.applicationId || null,
      message: notificationData.message,
      createdAt: new Date().toISOString(),
      isRead: false
    };

    const notifications = getData("notifications");
    notifications.push(notification);
    saveData("notifications", notifications);

    return notification;
  }

  window.OSMS_STORAGE = Object.freeze({
    getData,
    saveData,
    updateData,
    deleteData,
    generateUniqueId,
    generateApplicationReference,
    getParentById,
    getApplicationById,
    getApplicationsByParent,
    getApplicationsByStatus,
    getClassById,
    getApprovedCountByClass,
    getAvailableVacancies,
    createNotification
  });
})();