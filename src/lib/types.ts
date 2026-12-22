export type Role = "SALESMAN" | "SUPERVISOR";

export interface SessionUser {
  employeeId: string;
  name: string;
  role: Role;
  salesforce?: string;
  tipe?: "TR" | "TG";
}

export interface SalesmanMeta {
  kodeSales: string;
  namaSales: string;
  salesforce: string;
  tipe: "TR" | "TG";
}

export interface DmpRow {
  kodeOutlet: string;
  namaOutlet: string;
  top: number;
  alamat: string;
  namaChannel: string;
  rayon: string;
  slsno: string;
  salesman: string;
  tim: string;
  statusRegister: string;
  hari: string;
}

export interface OutletTotal {
  all: number;
  d5: number;
  d6: number;
  d8: number;
  d16: number;
  p: Record<string, number>;
}

export interface SalesLbpSummary {
  omset: number;
  div5: number;
  div6: number;
  div8: number;
  div16: number;
  retur: number;
  ecByWeek: Record<string, number>;
  ecTotal: number;
  iptProdByWeek: Record<string, number>;
  iptInvByWeek: Record<string, number>;
  iptProdTotal: number;
  iptInvTotal: number;
}

export interface SalesVirSummary {
  totalVisits: number;
  flagFinalSum: number;
  virPct: number;
  byWeek: Record<string, { total: number; valid: number }>;
  reasons: Record<string, number>;
}

export interface ReturRow {
  kodeSales: string;
  tanggal: string;
  week: string;
  noOutlet: string;
  namaOutlet: string;
  pcode: string;
  namaProduk: string;
  qtyPcs: number;
  hargaBruto: number;
}

export interface ParetoOutletItem {
  key: string;
  noOutlet: string;
  namaOutlet: string;
  channel: string;
  kodeSales: string;
  salesman: string;
  tim: string;
  total: number;
  byWeek: Record<string, number>;
  subbrands: Record<string, Record<string, number>>;
}

export interface ProductMeta {
  pcode: string;
  namaProduk: string;
  divisi: string;
}

export interface SalesTarget {
  omset: number;
  div5: number;
  div6: number;
  div8: number;
  div16: number;
  oa: number;
  ec: number;
  ipt: number;
}

export interface PromoColumnConfig {
  id: string;
  label: string;
  pcodes: string[];
}

export interface ProgramBerjalanRow {
  id: string;
  channel: string;
  product: string;
  pengambilan: string;
  harga: number;
  potongan: number;
  hargaNet: number;
  catatan?: string;
}

export type MonitoringStatus = "PLANNED" | "ON_GOING" | "CLOSING";

export interface MonitoringProgramItem {
  id: string;
  title: string;
  subtitle: string;
  channel: string;
  targetValue: number;
  actualValue: number;
  unit: string;
  status: MonitoringStatus;
  priority: number;
  pcode?: string;
  dueDate?: string;
}

export interface IncentiveTier {
  minPct: number;
  amount: number;
}

export interface IncentiveRules {
  salesM245TR: IncentiveTier[];
  salesM245TG: IncentiveTier[];
  divTR: IncentiveTier[];
  divTG: IncentiveTier[];
  ecTR: IncentiveTier[];
  ecTG: IncentiveTier[];
  virMinPct: number;
  virAmount: number;
}

export interface UploadHistoryItem {
  id: string;
  type: "LBP" | "DMP" | "EDI_FLAG";
  fileName: string;
  uploadedAt: string;
  rowsProcessed: number;
  status: "Success" | "Error";
  note?: string;
}

export interface DataMeta {
  cabang: string;
  periode: string;
  tahun: string;
  weeks: string[];
  lastUpdateDate: string;
  flagLastDate: string;
  hke: number;
  hka: number;
}

export interface WemPosStore {
  meta: DataMeta;
  salesmen: SalesmanMeta[];
  dmpRows: DmpRow[];
  outletTotals: Record<string, OutletTotal>;
  salesLbpSummary: Record<string, SalesLbpSummary>;
  salesVirSummary: Record<string, SalesVirSummary>;
  returRows: ReturRow[];
  paretoOutlets: ParetoOutletItem[];
  products: ProductMeta[];
  targets: Record<string, SalesTarget>;
  promoColumns: PromoColumnConfig[];
  programBerjalan: ProgramBerjalanRow[];
  monitoringPrograms: MonitoringProgramItem[];
  incentiveRules: IncentiveRules;
  uploadHistory: UploadHistoryItem[];
}

export interface SalesmanOmsetRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  target: number;
  actual: number;
  pct: number;
  target110: number;
  avgPerWeek: number;
  kekuranganClosing: number;
  rank: number;
}

export interface CategoryMetric {
  target: number;
  actual: number;
  gap: number;
  pct: number;
  incentive: number;
}

export interface SalesmanCategoryRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  div5: CategoryMetric;
  div6: CategoryMetric;
  div8: CategoryMetric;
  div16: CategoryMetric;
  avgPct: number;
  rank: number;
}

export interface SalesmanOaRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  cbCover: number;
  targetOa: number;
  actualOa: number;
  gap: number;
  pct: number;
  rank: number;
}

export interface OaDetailRow {
  no: number;
  kodeOutlet: string;
  namaOutlet: string;
  top: number;
  alamat: string;
  namaChannel: string;
  rayon: string;
  statusRegister: string;
  oaAll: number;
  oa5: number;
  oa6: number;
  oa8: number;
  oa16: number;
  promoValues: Record<string, number>;
  isActive: boolean;
  missingCount: number;
  missingLabels: string[];
}

export interface SalesmanEcRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  cbCover: number;
  targetEc: number;
  actualEc: number;
  pct: number;
  byWeek: Record<string, number>;
  rank: number;
}

export interface SalesmanIptRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  targetIpt: number;
  actualIpt: number;
  pct: number;
  byWeek: Record<string, number>;
  prodTotal: number;
  invTotal: number;
  rank: number;
}

export interface SalesmanVirRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  totalVisits: number;
  flagFinalSum: number;
  actualVir: number;
  byWeek: Record<string, { total: number; valid: number; pct: number }>;
  rank: number;
}

export interface SalesmanReturRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  totalRetur: number;
  itemCount: number;
  rank: number;
}

export interface SalesmanIncentiveRow {
  kodeSales: string;
  salesman: string;
  tim: string;
  tipe: "TR" | "TG";
  salesM245: number;
  salesCoffee: number;
  salesCereal: number;
  salesInstantFood: number;
  salesHomeCare: number;
  effectiveCall: number;
  vir: number;
  total: number;
  rank: number;
}
