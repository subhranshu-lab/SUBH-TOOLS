export type ImagePreset = {
  id: string;
  width: number;
  height: number;
  maxKB: number;
};

export type ExamSpec = {
  slug: string;
  name: string;
  shortName: string;
  photo?: {
    widthPx: number;
    heightPx: number;
    minKB: number;
    maxKB: number;
  };
  signature?: {
    widthPx: number;
    heightPx: number;
    minKB: number;
    maxKB: number;
  };
  pdf?: {
    maxKB: number;
    docs: string[];
  };
  ageRule?: {
    min: number;
    max: number;
    asOn: string;
  };
  sourceUrl: string;
  lastChecked: string;
  isExample: boolean;
};

export const exams: ExamSpec[] = [
  {
    slug: "ssc-cgl",
    name: "SSC Combined Graduate Level Examination",
    shortName: "SSC CGL",
    photo: { widthPx: 200, heightPx: 230, minKB: 20, maxKB: 50 },
    signature: { widthPx: 140, heightPx: 60, minKB: 10, maxKB: 20 },
    pdf: { maxKB: 200, docs: ["Photo ID", "Signed declaration"] },
    ageRule: { min: 18, max: 32, asOn: "2026-01-01" },
    sourceUrl: "https://ssc.gov.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
  {
    slug: "ibps-po",
    name: "IBPS Probationary Officer",
    shortName: "IBPS PO",
    photo: { widthPx: 300, heightPx: 200, minKB: 20, maxKB: 50 },
    signature: { widthPx: 160, heightPx: 70, minKB: 10, maxKB: 25 },
    pdf: { maxKB: 300, docs: ["Photo", "Signature", "Identity proof"] },
    ageRule: { min: 20, max: 30, asOn: "2026-08-01" },
    sourceUrl: "https://www.ibps.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
  {
    slug: "rrb-ntpc",
    name: "Railway Recruitment Board Non-Technical Popular Categories",
    shortName: "RRB NTPC",
    photo: { widthPx: 320, heightPx: 240, minKB: 20, maxKB: 50 },
    signature: { widthPx: 140, heightPx: 60, minKB: 10, maxKB: 40 },
    pdf: {
      maxKB: 250,
      docs: ["Photo ID", "Signature", "Category certificate"],
    },
    ageRule: { min: 18, max: 33, asOn: "2026-07-01" },
    sourceUrl: "https://www.rrbcdg.gov.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
  {
    slug: "neet-ug",
    name: "National Eligibility cum Entrance Test (UG)",
    shortName: "NEET UG",
    photo: { widthPx: 413, heightPx: 531, minKB: 10, maxKB: 100 },
    signature: { widthPx: 140, heightPx: 60, minKB: 10, maxKB: 50 },
    pdf: {
      maxKB: 500,
      docs: ["Passport photo", "Signature", "Category certificate"],
    },
    ageRule: { min: 17, max: 25, asOn: "2026-12-31" },
    sourceUrl: "https://neet.nta.nic.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
  {
    slug: "jee-main",
    name: "Joint Entrance Examination (Main)",
    shortName: "JEE Main",
    photo: { widthPx: 300, heightPx: 400, minKB: 10, maxKB: 200 },
    signature: { widthPx: 160, heightPx: 80, minKB: 4, maxKB: 30 },
    pdf: {
      maxKB: 300,
      docs: ["Photo", "Signature", "PwD certificate if applicable"],
    },
    ageRule: { min: 17, max: 25, asOn: "2026-10-31" },
    sourceUrl: "https://jeemain.nta.nic.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
  {
    slug: "upsc-cse",
    name: "Civil Services Examination",
    shortName: "UPSC CSE",
    photo: { widthPx: 350, heightPx: 350, minKB: 20, maxKB: 100 },
    signature: { widthPx: 300, heightPx: 80, minKB: 10, maxKB: 50 },
    pdf: { maxKB: 500, docs: ["Photo ID", "Photo", "Signature"] },
    ageRule: { min: 21, max: 32, asOn: "2026-08-01" },
    sourceUrl: "https://upsc.gov.in/",
    lastChecked: "2026-11-19",
    isExample: true,
  },
];

export const EXAMPLE_PHOTO_PRESETS: ImagePreset[] = [
  { id: "200x230-50kb", width: 200, height: 230, maxKB: 50 },
  { id: "100x120-20kb", width: 100, height: 120, maxKB: 20 },
  { id: "350x450-100kb", width: 350, height: 450, maxKB: 100 },
];

export const EXAMPLE_SIGNATURE_PRESETS: ImagePreset[] = [
  { id: "140x60-20kb", width: 140, height: 60, maxKB: 20 },
  { id: "200x80-30kb", width: 200, height: 80, maxKB: 30 },
];
