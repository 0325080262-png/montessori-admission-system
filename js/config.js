// Shared settings for the Kingdom Montessori School prototype.
window.OSMS_CONFIG = {
  school: {
    name: "Kingdom Montessori School",
    phone: "",
    email: "",
    address: "",
    admissionYear: new Date().getFullYear()
  },

  theme: {
    royalBlue: "#173F82",
    deepNavy: "#0B2451",
    gold: "#D8B44A",
    softCream: "#F5E7B4",
    forestGreen: "#477A5B",
    paleSage: "#EEF4EF"
  },

  classes: [
    { id: "CLS-CRECHE", name: "Crèche", category: "Early Childhood", capacity: 30, admissionOpen: true },
    { id: "CLS-NUR1", name: "Nursery 1", category: "Early Childhood", capacity: 30, admissionOpen: true },
    { id: "CLS-NUR2", name: "Nursery 2", category: "Early Childhood", capacity: 30, admissionOpen: true },
    { id: "CLS-KG1", name: "KG 1", category: "Early Childhood", capacity: 30, admissionOpen: true },
    { id: "CLS-KG2", name: "KG 2", category: "Early Childhood", capacity: 30, admissionOpen: true },

    { id: "CLS-P1", name: "Primary 1", category: "Primary", capacity: 30, admissionOpen: true },
    { id: "CLS-P2", name: "Primary 2", category: "Primary", capacity: 30, admissionOpen: true },
    { id: "CLS-P3", name: "Primary 3", category: "Primary", capacity: 30, admissionOpen: true },
    { id: "CLS-P4", name: "Primary 4", category: "Primary", capacity: 30, admissionOpen: true },
    { id: "CLS-P5", name: "Primary 5", category: "Primary", capacity: 30, admissionOpen: true },
    { id: "CLS-P6", name: "Primary 6", category: "Primary", capacity: 30, admissionOpen: true },

    { id: "CLS-JHS1", name: "JHS 1", category: "Junior High School", capacity: 30, admissionOpen: true },
    { id: "CLS-JHS2", name: "JHS 2", category: "Junior High School", capacity: 30, admissionOpen: true },
    { id: "CLS-JHS3", name: "JHS 3", category: "Junior High School", capacity: 30, admissionOpen: true }
  ],

  documents: {
    maxFileSizeBytes: 300 * 1024,
    allowedTypes: [
      "image/jpeg",
      "image/png",
      "application/pdf"
    ],
    required: [
      "Passport Photograph",
      "Birth Certificate",
      "Immunization Record"
    ],
    optional: [
      "Medical Report",
      "Previous School Report"
    ]
  }
};
