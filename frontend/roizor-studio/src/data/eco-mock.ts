/*
 * Statement 4 sample data for the Switchover page: ten discontinuation events shaped like the answer key's planted
 * cases (6 exact, 2 re-certification, 1 with no qualifying part, 1 more exact event on the same line in the same week),
 * each with its shortlist, its two near-misses and the lines it hits. Made-up figures, stable across reloads.
 *
 * To show a real run instead, replace these with what research/results.json and the clean tables hold: events map to
 * the `events` record type, and each line's switch points and moves to the `switches` record type.
 */

export type FailedSpec = "family" | "dimension" | "rating" | "material";
export type CaseTag = "multi_level" | "recert" | "late_substitute" | "quality_hold" | "same_line";
export type EventStatus = "awaiting" | "approved" | "none";

export type Candidate = {
  part: string;
  supplier: string;
  unitCost: number;
  leadDays: number;
  recert: boolean;
  /** The catalogue's spec text, as written */
  spec: string;
  /** Written free-form: the rules couldn't read it, the agent did */
  freeForm: boolean;
  reason: string;
};

export type Rejected = { part: string; failed: FailedSpec; spec: string; why: string };

export type LineSetup = {
  line: string;
  plant: string;
  batchHours: number;
  /** Scheduled batches from the notice date to the end of the 90 days */
  batches: number;
  /** Batch numbers start here (the first batch on or after notice_date) */
  firstBatch: number;
  /** Units of the old part one batch uses in normal conditions */
  usePerBatch: number;
  onHand: number;
  qualityHold: number;
  safety: number;
  onOrder: number;
  /** The batch index (0-based) whose day is last_delivery_date: on_order arrives at its start */
  onOrderAt: number;
  /** The batch index of the first batch dated on or after the substitute's expected arrival */
  arrivalAt: number;
};

export type EcoEvent = {
  id: string;
  part: string;
  family: string;
  oldUnitCost: number;
  notice: string;
  lastDelivery: string;
  tags: CaseTag[];
  status: EventStatus;
  substitute: string | null;
  needsRecert: boolean;
  /** Products whose BOM holds the part, with the level it sits at and its use per unit over every path */
  products: { id: string; depth: number; usePerUnit: number; certs: string[] }[];
  shortlist: Candidate[];
  rejected: Rejected[];
  /** Active candidates checked in all; the rest fail two or more specs */
  checked: number;
  agentNote: string;
  lines: LineSetup[];
};

export type Scenario = { id: number; label: string; mult: number; defect: number; /** Batches the substitute is late, for late_substitute events */ delay: number };

export const scenarios: Scenario[] = [
  { id: 0, label: "Scenario 0 · normal", mult: 1, defect: 0, delay: 0 },
  { id: 12, label: "Scenario 12 · high use", mult: 1.14, defect: 0.03, delay: 0 },
  { id: 27, label: "Scenario 27 · late substitute", mult: 1.04, defect: 0.01, delay: 5 },
  { id: 41, label: "Scenario 41 · low use", mult: 0.86, defect: 0.02, delay: 0 },
];

export const tagLabel: Record<CaseTag, string> = {
  multi_level: "multi_level",
  recert: "recert",
  late_substitute: "late_substitute",
  quality_hold: "quality_hold",
  same_line: "same_line",
};

export const tagHint: Record<CaseTag, string> = {
  multi_level: "The part is used in several products at different BOM levels",
  recert: "The only qualifying substitute needs re-certification (+30 days)",
  late_substitute: "The substitute is delayed in some scenarios",
  quality_hold: "Part of the old stock is on quality hold and never usable",
  same_line: "Two events hit the same line in the same week",
};

const line = (l: Partial<LineSetup> & Pick<LineSetup, "line" | "plant">): LineSetup => ({
  batchHours: 8,
  batches: 40,
  firstBatch: 12,
  usePerBatch: 120,
  onHand: 2400,
  qualityHold: 0,
  safety: 360,
  onOrder: 600,
  onOrderAt: 6,
  arrivalAt: 14,
  ...l,
});

export const events: EcoEvent[] = [
  {
    id: "EV-03",
    part: "P-0421",
    family: "Fasteners",
    oldUnitCost: 11.8,
    notice: "2026-12-03",
    lastDelivery: "2026-12-15",
    tags: ["multi_level", "late_substitute"],
    status: "awaiting",
    substitute: "P-1187",
    needsRecert: false,
    products: [
      { id: "PR-012", depth: 3, usePerUnit: 6, certs: ["ISO-9001"] },
      { id: "PR-027", depth: 2, usePerUnit: 4, certs: ["ISO-9001", "CE"] },
      { id: "PR-033", depth: 4, usePerUnit: 2, certs: ["ISO-9001"] },
    ],
    shortlist: [
      { part: "P-1187", supplier: "S-14", unitCost: 12.4, leadDays: 21, recert: false, spec: "Hex flange bolt. Dims (mm): 40.00 x 12.00 x 8.00, tol ±0.05. Rating 12 kN. Material: steel. Certs: ISO-9001|CE.", freeForm: false, reason: "Lowest unit_cost of the qualifying parts; has every cert PR-012, PR-027 and PR-033 need" },
      { part: "P-0952", supplier: "S-09", unitCost: 12.4, leadDays: 28, recert: false, spec: "flange bolt, about 40 long by 12 by 8 mm (±0.05), good for 11.5 kN, plain steel – ISO 9001 and CE marked", freeForm: true, reason: "Same cost, but 7 days longer lead time: ranked second on the lead-time tie-break" },
      { part: "P-1290", supplier: "S-21", unitCost: 13.1, leadDays: 14, recert: false, spec: "Hex flange bolt. Dims (mm): 40.02 x 11.97 x 8.00, tol ±0.05. Rating 1.2 t-f. Material: steel. Certs: ISO-9001|CE.", freeForm: false, reason: "Qualifies (1.2 tf = 11.77 kN ≥ 10 kN after conversion) but costs more" },
    ],
    rejected: [
      { part: "P-1203", failed: "rating", spec: "Hex flange bolt. Dims (mm): 40.00 x 12.00 x 8.00, tol ±0.05. Rating 9.5 kN. Material: steel.", why: "9.5 kN is below the original's 10 kN" },
      { part: "P-0866", failed: "material", spec: "Hex flange bolt. Dims (mm): 40.00 x 12.00 x 8.00, tol ±0.05. Rating 12 kN. Material: stainless.", why: "stainless is not exactly steel" },
    ],
    checked: 148,
    agentNote: "1 candidate was free-form (P-0952); the agent read it, checked it against the BOM graph and kept it second on lead time. Stopped with a ranked shortlist of 3.",
    lines: [
      line({ line: "L03", plant: "Plant A · Pune", usePerBatch: 130, onHand: 2900, qualityHold: 0, safety: 390, onOrder: 520, arrivalAt: 15 }),
      line({ line: "L07", plant: "Plant C · Hosur", usePerBatch: 96, onHand: 2350, qualityHold: 0, safety: 300, onOrder: 380, arrivalAt: 15, batchHours: 6 }),
    ],
  },
  {
    id: "EV-01",
    part: "P-0214",
    family: "Bearings",
    oldUnitCost: 23.5,
    notice: "2026-12-01",
    lastDelivery: "2026-12-12",
    tags: ["multi_level"],
    status: "approved",
    substitute: "P-0740",
    needsRecert: false,
    products: [
      { id: "PR-004", depth: 2, usePerUnit: 2, certs: ["ISO-9001"] },
      { id: "PR-019", depth: 3, usePerUnit: 4, certs: ["ISO-9001"] },
    ],
    shortlist: [{ part: "P-0740", supplier: "S-04", unitCost: 22.9, leadDays: 18, recert: false, spec: "Deep-groove ball bearing. Dims (mm): 35.00 x 72.00 x 17.00, tol ±0.02. Rating 25.5 kN. Material: chrome steel. Certs: ISO-9001.", freeForm: false, reason: "The only qualifying part, and cheaper than the original" }],
    rejected: [
      { part: "P-0781", failed: "dimension", spec: "Deep-groove ball bearing. Dims (mm): 35.00 x 72.00 x 17.04, tol ±0.02. Rating 25.5 kN. Material: chrome steel.", why: "width 17.04 is outside 17.00 ± 0.02" },
      { part: "P-0402", failed: "family", spec: "Taper roller bearing. Dims (mm): 35.00 x 72.00 x 17.00, tol ±0.02. Rating 30 kN. Material: chrome steel.", why: "part_family is Taper bearings, not Bearings" },
    ],
    checked: 162,
    agentNote: "All candidates were readable by the rules; the agent confirmed the one qualifying part and stopped.",
    lines: [line({ line: "L02", plant: "Plant A · Pune", usePerBatch: 64, onHand: 1500, safety: 200, onOrder: 300, arrivalAt: 11 }), line({ line: "L06", plant: "Plant B · Chennai", usePerBatch: 80, onHand: 1720, safety: 250, onOrder: 240, arrivalAt: 11 })],
  },
  {
    id: "EV-02",
    part: "P-0377",
    family: "Seals",
    oldUnitCost: 4.2,
    notice: "2026-12-02",
    lastDelivery: "2026-12-10",
    tags: ["quality_hold"],
    status: "approved",
    substitute: "P-0391",
    needsRecert: false,
    products: [{ id: "PR-008", depth: 2, usePerUnit: 8, certs: ["ISO-9001"] }],
    shortlist: [{ part: "P-0391", supplier: "S-09", unitCost: 4.05, leadDays: 12, recert: false, spec: "O-ring seal. Dims (mm): 52.00 x 3.00, tol ±0.08. Rating 16 bar. Material: NBR. Certs: ISO-9001.", freeForm: false, reason: "Cheapest qualifying part" }],
    rejected: [
      { part: "P-0350", failed: "material", spec: "O-ring seal. Dims (mm): 52.00 x 3.00, tol ±0.08. Rating 16 bar. Material: FKM.", why: "FKM is not exactly NBR" },
      { part: "P-0399", failed: "rating", spec: "O-ring seal. Dims (mm): 52.00 x 3.00, tol ±0.08. Rating 140 psi. Material: NBR.", why: "140 psi = 9.65 bar, below 10 bar" },
    ],
    checked: 151,
    agentNote: "No free-form text among the qualifying parts.",
    lines: [line({ line: "L09", plant: "Plant B · Chennai", usePerBatch: 210, onHand: 4300, qualityHold: 650, safety: 630, onOrder: 400, arrivalAt: 9 })],
  },
  {
    id: "EV-04",
    part: "P-0509",
    family: "Connectors",
    oldUnitCost: 7.6,
    notice: "2026-12-07",
    lastDelivery: "2026-12-16",
    tags: ["same_line"],
    status: "approved",
    substitute: "P-0577",
    needsRecert: false,
    products: [{ id: "PR-021", depth: 2, usePerUnit: 3, certs: ["UL"] }],
    shortlist: [{ part: "P-0577", supplier: "S-21", unitCost: 7.3, leadDays: 16, recert: false, spec: "4-pin connector. Dims (mm): 18.00 x 9.50 x 6.00, tol ±0.10. Rating 5 A. Material: brass. Certs: UL.", freeForm: false, reason: "Cheapest qualifying part" }],
    rejected: [
      { part: "P-0520", failed: "rating", spec: "4-pin connector. Dims (mm): 18.00 x 9.50 x 6.00, tol ±0.10. Rating 2 kN. Material: brass.", why: "a rating in kN can't stand in for one in A" },
      { part: "P-0561", failed: "dimension", spec: "4-pin connector. Dims (mm): 18.30 x 9.80 x 6.00, tol ±0.10. Rating 5 A. Material: brass.", why: "two dimensions outside ±0.10 count as one dimension failure" },
    ],
    checked: 139,
    agentNote: "Shares line L05 with EV-10 in the same week; both switch points were planned together.",
    lines: [line({ line: "L05", plant: "Plant B · Chennai", usePerBatch: 72, onHand: 1650, safety: 220, onOrder: 200, arrivalAt: 12 })],
  },
  {
    id: "EV-05",
    part: "P-0612",
    family: "Springs",
    oldUnitCost: 1.9,
    notice: "2026-12-04",
    lastDelivery: "2026-12-18",
    tags: ["recert"],
    status: "awaiting",
    substitute: "P-0655",
    needsRecert: true,
    products: [{ id: "PR-027", depth: 3, usePerUnit: 12, certs: ["ISO-9001", "ISO-13485"] }],
    shortlist: [{ part: "P-0655", supplier: "S-04", unitCost: 1.85, leadDays: 14, recert: true, spec: "compression spring, 22 mm free length, 8 mm OD, wire 1 mm (all ±0.05); takes 40 N; music wire; ISO 9001 only", freeForm: true, reason: "The only qualifying part; lacks ISO-13485 that PR-027 needs, so 30 recert days are added (44 days in all)" }],
    rejected: [
      { part: "P-0640", failed: "material", spec: "Compression spring. Dims (mm): 22.00 x 8.00 x 1.00, tol ±0.05. Rating 40 N. Material: stainless.", why: "stainless is not exactly music wire" },
      { part: "P-0671", failed: "dimension", spec: "Compression spring. Dims (mm): 22.06 x 8.00 x 1.00, tol ±0.05. Rating 40 N. Material: music wire.", why: "free length 22.06 is outside 22.00 ± 0.05" },
    ],
    checked: 144,
    agentNote: "The qualifying part is written free-form; the agent read it, found the missing ISO-13485 through the BOM graph and flagged re-certification.",
    lines: [line({ line: "L05", plant: "Plant B · Chennai", usePerBatch: 300, onHand: 9800, safety: 900, onOrder: 1200, onOrderAt: 8, arrivalAt: 26, batches: 44 })],
  },
  {
    id: "EV-06",
    part: "P-0688",
    family: "Bearings",
    oldUnitCost: 18.2,
    notice: "2026-12-08",
    lastDelivery: "2026-12-19",
    tags: ["quality_hold", "late_substitute"],
    status: "approved",
    substitute: "P-0702",
    needsRecert: false,
    products: [{ id: "PR-030", depth: 2, usePerUnit: 2, certs: ["ISO-9001"] }],
    shortlist: [{ part: "P-0702", supplier: "S-14", unitCost: 17.6, leadDays: 20, recert: false, spec: "Needle bearing. Dims (mm): 20.00 x 26.00 x 16.00, tol ±0.02. Rating 18 kN. Material: chrome steel. Certs: ISO-9001.", freeForm: false, reason: "Cheapest qualifying part" }],
    rejected: [
      { part: "P-0715", failed: "rating", spec: "Needle bearing. Dims (mm): 20.00 x 26.00 x 16.00, tol ±0.02. Rating 15 kN. Material: chrome steel.", why: "15 kN is below 16 kN" },
      { part: "P-0730", failed: "material", spec: "Needle bearing. Dims (mm): 20.00 x 26.00 x 16.00, tol ±0.02. Rating 18 kN. Material: ceramic.", why: "ceramic is not chrome steel" },
    ],
    checked: 158,
    agentNote: "Quality hold of 420 units is left out of usable stock; it is never released.",
    lines: [line({ line: "L11", plant: "Plant C · Hosur", usePerBatch: 48, onHand: 1500, qualityHold: 420, safety: 150, onOrder: 120, arrivalAt: 13 })],
  },
  {
    id: "EV-07",
    part: "P-0733",
    family: "Seals",
    oldUnitCost: 6.4,
    notice: "2026-12-05",
    lastDelivery: "2026-12-14",
    tags: ["recert", "multi_level"],
    status: "awaiting",
    substitute: "P-0749",
    needsRecert: true,
    products: [
      { id: "PR-015", depth: 2, usePerUnit: 4, certs: ["ISO-9001", "ATEX"] },
      { id: "PR-038", depth: 4, usePerUnit: 2, certs: ["ISO-9001"] },
    ],
    shortlist: [{ part: "P-0749", supplier: "S-21", unitCost: 6.1, leadDays: 10, recert: true, spec: "Lip seal. Dims (mm): 30.00 x 42.00 x 7.00, tol ±0.05. Rating 0.5 MPa. Material: NBR. Certs: ISO-9001.", freeForm: false, reason: "The only qualifying part; lacks ATEX that PR-015 needs: 10 + 30 = 40 days" }],
    rejected: [
      { part: "P-0760", failed: "family", spec: "Wiper seal. Dims (mm): 30.00 x 42.00 x 7.00, tol ±0.05. Rating 0.5 MPa. Material: NBR.", why: "part_family is Wipers, not Seals" },
      { part: "P-0712", failed: "rating", spec: "Lip seal. Dims (mm): 30.00 x 42.00 x 7.00, tol ±0.05. Rating 3 bar. Material: NBR.", why: "3 bar = 0.3 MPa, below 0.4 MPa" },
    ],
    checked: 151,
    agentNote: "Rating compared after converting bar to MPa and rounding to 6 decimals.",
    lines: [line({ line: "L04", plant: "Plant A · Pune", usePerBatch: 90, onHand: 3700, safety: 270, onOrder: 300, arrivalAt: 22, batches: 44 })],
  },
  {
    id: "EV-08",
    part: "P-0918",
    family: "Connectors",
    oldUnitCost: 9.9,
    notice: "2026-12-06",
    lastDelivery: "2026-12-17",
    tags: [],
    status: "none",
    substitute: null,
    needsRecert: false,
    products: [{ id: "PR-022", depth: 2, usePerUnit: 2, certs: ["UL"] }],
    shortlist: [],
    rejected: [
      { part: "P-0940", failed: "rating", spec: "8-pin connector. Dims (mm): 24.00 x 10.00 x 6.00, tol ±0.10. Rating 3 kN. Material: brass.", why: "a rating in kN can't stand in for one in A" },
      { part: "P-0611", failed: "material", spec: "8-pin connector. Dims (mm): 24.00 x 10.00 x 6.00, tol ±0.10. Rating 8 A. Material: phosphor bronze.", why: "phosphor bronze is not exactly brass" },
    ],
    checked: 139,
    agentNote: "No active part passes every hard spec. Reported as none qualifies; left out of scrap and stoppage. Suggested next step: an RFQ to approved suppliers.",
    lines: [],
  },
  {
    id: "EV-09",
    part: "P-1022",
    family: "Fasteners",
    oldUnitCost: 0.85,
    notice: "2026-12-09",
    lastDelivery: "2026-12-21",
    tags: [],
    status: "awaiting",
    substitute: "P-1048",
    needsRecert: false,
    products: [{ id: "PR-010", depth: 3, usePerUnit: 16, certs: ["ISO-9001"] }],
    shortlist: [{ part: "P-1048", supplier: "S-09", unitCost: 0.82, leadDays: 9, recert: false, spec: "Socket cap screw. Dims (mm): 16.00 x 5.00, tol ±0.03. Rating 8.8 class → 640 MPa. Material: steel. Certs: ISO-9001.", freeForm: false, reason: "Cheapest qualifying part" }],
    rejected: [
      { part: "P-1031", failed: "dimension", spec: "Socket cap screw. Dims (mm): 16.05 x 5.00, tol ±0.03. Rating 640 MPa. Material: steel.", why: "length 16.05 outside 16.00 ± 0.03" },
      { part: "P-1066", failed: "material", spec: "Socket cap screw. Dims (mm): 16.00 x 5.00, tol ±0.03. Rating 640 MPa. Material: titanium.", why: "titanium is not exactly steel" },
    ],
    checked: 148,
    agentNote: "No free-form text among the qualifying parts.",
    lines: [line({ line: "L01", plant: "Plant A · Pune", usePerBatch: 640, onHand: 13800, safety: 1920, onOrder: 1600, arrivalAt: 8 }), line({ line: "L10", plant: "Plant C · Hosur", usePerBatch: 480, onHand: 9700, safety: 1440, onOrder: 1000, arrivalAt: 8 })],
  },
  {
    id: "EV-10",
    part: "P-1104",
    family: "Springs",
    oldUnitCost: 2.6,
    notice: "2026-12-08",
    lastDelivery: "2026-12-20",
    tags: ["same_line"],
    status: "approved",
    substitute: "P-1139",
    needsRecert: false,
    products: [{ id: "PR-021", depth: 3, usePerUnit: 6, certs: ["UL"] }],
    shortlist: [{ part: "P-1139", supplier: "S-14", unitCost: 2.45, leadDays: 15, recert: false, spec: "Torsion spring. Dims (mm): 14.00 x 6.00 x 0.80, tol ±0.04. Rating 0.6 N·m. Material: music wire. Certs: UL.", freeForm: false, reason: "Cheapest qualifying part" }],
    rejected: [
      { part: "P-1150", failed: "dimension", spec: "Torsion spring. Dims (mm): 14.00 x 6.06 x 0.80, tol ±0.04. Rating 0.6 N·m. Material: music wire.", why: "OD 6.06 outside 6.00 ± 0.04" },
      { part: "P-1121", failed: "family", spec: "Extension spring. Dims (mm): 14.00 x 6.00 x 0.80, tol ±0.04. Rating 0.6 N·m. Material: music wire.", why: "part_family is Extension springs" },
    ],
    checked: 144,
    agentNote: "Same line and week as EV-04 (L05); both are tracked together in the day-by-day plan.",
    lines: [line({ line: "L05", plant: "Plant B · Chennai", usePerBatch: 144, onHand: 3300, safety: 430, onOrder: 300, arrivalAt: 12 })],
  },
];

/** Statement 4's research question, over the 50 scenarios (sample figures, as research/eval.py would report them) */
export const research = [
  { id: "fixed_rule", label: "Fixed rule (baseline)", scrap: 186400, stoppage: 212, zeroPairs: 0.81, note: "Switches when usable stock hits safety stock: leaves safety stock as scrap, and stops lines when the substitute is late" },
  { id: "plan_once", label: "Optimise once on scenario 0", scrap: 41200, stoppage: 96, zeroPairs: 0.91, note: "Good on normal days; can't react to higher use or a late substitute" },
  { id: "replan_daily", label: "Re-plan every day", scrap: 33900, stoppage: 18, zeroPairs: 0.98, note: "Moves within the limits as use, defects and delays come in" },
] as const;

/** The pass test, as research/eval.py computes it (sample figures) */
export const passTest = [
  { label: "Right substitute", value: "9 of 10", need: "at least 8 of 10, null where nothing qualifies", ok: true },
  { label: "Never a part that fails a hard spec", value: "0 parts", need: "0", ok: true },
  { label: "Scrap vs the fixed rule", value: "18%", need: "at most 50%", ok: true },
  { label: "Zero-stoppage scenario × line pairs", value: "98%", need: "at least 90%", ok: true },
  { label: "Moves within limits", value: "100%", need: "every move", ok: true },
] as const;
