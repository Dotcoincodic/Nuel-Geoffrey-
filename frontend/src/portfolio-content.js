export const PORTFOLIO_PROJECT_CATEGORIES = [
  { id: "murals", title: "Murals & Large-Scale Art" },
  { id: "sculptures", title: "Sculptures & 3D Art" },
  { id: "installations", title: "Art Installations" },
  { id: "branding", title: "Branding & Visual Projects" },
  { id: "collaborations", title: "Selected Projects & Collaborations" },
  { id: "canvas-of-courage", title: "Canvas of Courage" },
];

export const PORTFOLIO_GALLERY_CATEGORIES = [
  ...PORTFOLIO_PROJECT_CATEGORIES.filter(
    ({ id }) => id !== "canvas-of-courage",
  ),
  { id: "canvas-of-courage", title: "Canvas of Courage" },
  { id: "artist-profile", title: "Artist Profile" },
  { id: "recognition", title: "Recognition & Milestones" },
];

export const OFFICIAL_BIOGRAPHY =
  "Nuel Geoffrey is a Nigerian visual artist, art director, singer-songwriter, and creative entrepreneur from Abia State, Nigeria. A self-taught artist, his journey began in childhood, growing from a simple love for drawing into a lifelong pursuit of artistic expression and creative innovation.\n\nHis work spans visual art, murals, portraiture, and creative direction, driven by a belief that art is more than decoration. To him, it is a powerful tool for storytelling, cultural expression, business, and community development.\n\nNuel has attempted two Guinness World Records: Most Faces Painted in One Hour and Largest Drawing by an Individual Made Entirely by Mouth, through his ambitious project, Canvas of Courage.\n\nIn 2026, he was recognized by Future Awards Africa for Creative Excellence, marking a significant milestone in his creative journey.";

export const DEFAULT_RECOGNITIONS = [
  {
    id: "future-awards-africa-2026",
    kind: "recognition",
    title: "Creative Excellence",
    organisation: "Future Awards Africa",
    year: "2026",
    description:
      "Recognized for Creative Excellence and contributions to the arts.",
    referenceUrl: "",
    image: "",
    published: true,
  },
  {
    id: "canvas-of-courage-faces-attempt",
    kind: "record-attempt",
    title: "Most Faces Painted in One Hour",
    organisation: "Guinness World Records",
    year: "2025",
    description: "Record attempt undertaken through For PEACE & UNITY.",
    referenceUrl: "",
    image: "",
    published: true,
  },
  {
    id: "canvas-of-courage-mouth-drawing-attempt",
    kind: "record-attempt",
    title: "Largest Drawing by an Individual Made Entirely by Mouth",
    organisation: "Guinness World Records",
    year: "2026",
    description: "Record attempt undertaken for Peace and Unity",
    referenceUrl: "",
    image: "",
    published: true,
  },
  {
    id: "people-of-abia-creative-icon-2026",
    kind: "recognition",
    title: "Creative Icon of the Year",
    organisation: "People Of Abia",
    year: "2026",
    description: "Nominated for 2026 People Of Abia Creative Icon of the Year.",
    referenceUrl: "",
    image: "",
    published: true,
  },
];
