import { MedicineCategory, type MedicineInventoryItem } from '../types/inventory.ts';
import { addDaysIso } from '../utils/date.ts';
import { CLINIC_IDS } from './clinicsSeed.ts';

interface SeedItemTemplate {
  readonly id: string;
  readonly clinicId: string;
  readonly name: string;
  readonly genericCode: string;
  readonly category: MedicineCategory;
  readonly unit: string;
  readonly currentStock: number;
  readonly coldChainRequired: boolean;
  readonly lotNumber: string;
  readonly expiryOffsetDays: number;
  readonly dailyDispenseHistory: readonly number[];
}

const INVENTORY_TEMPLATES: readonly SeedItemTemplate[] = [
  {
    id: 'inv-01',
    clinicId: CLINIC_IDS.RIVERBEND,
    name: 'Artemether-Lumefantrine 20/120mg',
    genericCode: 'WHO-P01BF01',
    category: MedicineCategory.ANTIMALARIAL,
    unit: 'courses',
    currentStock: 82,
    coldChainRequired: false,
    lotNumber: 'AL-2604B',
    expiryOffsetDays: 195,
    dailyDispenseHistory: [11, 12, 14, 13, 15, 14, 16, 17, 15, 18, 19, 17, 20, 21],
  },
  {
    id: 'inv-02',
    clinicId: CLINIC_IDS.HIGHLAND,
    name: 'Insulin Glargine 100 IU/mL',
    genericCode: 'WHO-A10AE04',
    category: MedicineCategory.CHRONIC_CARE,
    unit: 'vials',
    currentStock: 26,
    coldChainRequired: true,
    lotNumber: 'IG-2611C',
    expiryOffsetDays: 34,
    dailyDispenseHistory: [4, 5, 4, 5, 6, 5, 4, 5, 6, 5, 6, 5, 6, 5],
  },
  {
    id: 'inv-03',
    clinicId: CLINIC_IDS.HIGHLAND,
    name: 'Oxytocin 10 IU/mL Injection',
    genericCode: 'WHO-H01BB02',
    category: MedicineCategory.MATERNAL_CHILD,
    unit: 'ampoules',
    currentStock: 18,
    coldChainRequired: true,
    lotNumber: 'OX-2608A',
    expiryOffsetDays: 142,
    dailyDispenseHistory: [3, 4, 3, 5, 4, 4, 5, 4, 5, 6, 4, 5, 6, 5],
  },
  {
    id: 'inv-04',
    clinicId: CLINIC_IDS.SUNCREST,
    name: 'Oral Rehydration Salts (Low Osm.)',
    genericCode: 'WHO-A07CA01',
    category: MedicineCategory.REHYDRATION,
    unit: 'sachets',
    currentStock: 190,
    coldChainRequired: false,
    lotNumber: 'ORS-2610K',
    expiryOffsetDays: 280,
    dailyDispenseHistory: [24, 26, 25, 29, 31, 28, 30, 33, 35, 32, 36, 38, 35, 39],
  },
  {
    id: 'inv-05',
    clinicId: CLINIC_IDS.RIVERBEND,
    name: 'Amoxicillin 500mg Dispersible',
    genericCode: 'WHO-J01CA04',
    category: MedicineCategory.ANTIBIOTIC,
    unit: 'packs',
    currentStock: 0,
    coldChainRequired: false,
    lotNumber: 'AMX-2602F',
    expiryOffsetDays: 210,
    dailyDispenseHistory: [14, 15, 13, 16, 15, 14, 17, 16, 15, 14, 16, 15, 14, 12],
  },
  {
    id: 'inv-06',
    clinicId: CLINIC_IDS.CEDAR,
    name: 'Amoxicillin 500mg Dispersible',
    genericCode: 'WHO-J01CA04',
    category: MedicineCategory.ANTIBIOTIC,
    unit: 'packs',
    currentStock: 420,
    coldChainRequired: false,
    lotNumber: 'AMX-2619M',
    expiryOffsetDays: 310,
    dailyDispenseHistory: [15, 16, 14, 15, 17, 16, 15, 14, 16, 15, 17, 16, 15, 16],
  },
  {
    id: 'inv-07',
    clinicId: CLINIC_IDS.CEDAR,
    name: 'Metformin Hydrochloride 500mg',
    genericCode: 'WHO-A10BA02',
    category: MedicineCategory.CHRONIC_CARE,
    unit: 'bottles',
    currentStock: 112,
    coldChainRequired: false,
    lotNumber: 'MET-2605P',
    expiryOffsetDays: 240,
    dailyDispenseHistory: [9, 10, 11, 10, 12, 11, 10, 11, 12, 11, 13, 12, 11, 12],
  },
  {
    id: 'inv-08',
    clinicId: CLINIC_IDS.SUNCREST,
    name: 'Zinc Sulfate 20mg Pediatric',
    genericCode: 'WHO-A12CB01',
    category: MedicineCategory.MATERNAL_CHILD,
    unit: 'blisters',
    currentStock: 260,
    coldChainRequired: false,
    lotNumber: 'ZN-2607E',
    expiryOffsetDays: 28,
    dailyDispenseHistory: [5, 6, 5, 4, 6, 5, 5, 6, 5, 4, 5, 6, 5, 5],
  },
  {
    id: 'inv-09',
    clinicId: CLINIC_IDS.HIGHLAND,
    name: 'Ceftriaxone 1g IV Powder',
    genericCode: 'WHO-J01DD04',
    category: MedicineCategory.ANTIBIOTIC,
    unit: 'vials',
    currentStock: 154,
    coldChainRequired: false,
    lotNumber: 'CEF-2612R',
    expiryOffsetDays: 265,
    dailyDispenseHistory: [6, 7, 5, 6, 7, 6, 8, 7, 6, 7, 6, 7, 7, 6],
  },
  {
    id: 'inv-10',
    clinicId: CLINIC_IDS.RIVERBEND,
    name: 'Epinephrine 1mg/mL Emergency',
    genericCode: 'WHO-C01CA24',
    category: MedicineCategory.EMERGENCY,
    unit: 'ampoules',
    currentStock: 48,
    coldChainRequired: false,
    lotNumber: 'EPI-2609H',
    expiryOffsetDays: 175,
    dailyDispenseHistory: [1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 2, 1, 2, 1],
  },
  {
    id: 'inv-11',
    clinicId: CLINIC_IDS.CEDAR,
    name: 'Artemether-Lumefantrine 20/120mg',
    genericCode: 'WHO-P01BF01',
    category: MedicineCategory.ANTIMALARIAL,
    unit: 'courses',
    currentStock: 340,
    coldChainRequired: false,
    lotNumber: 'AL-2615N',
    expiryOffsetDays: 290,
    dailyDispenseHistory: [10, 11, 10, 12, 11, 10, 11, 12, 11, 10, 12, 11, 11, 12],
  },
  {
    id: 'inv-12',
    clinicId: CLINIC_IDS.SUNCREST,
    name: 'Paracetamol 500mg Tablets',
    genericCode: 'WHO-N02BE01',
    category: MedicineCategory.EMERGENCY,
    unit: 'packs',
    currentStock: 510,
    coldChainRequired: false,
    lotNumber: 'PCM-2620T',
    expiryOffsetDays: 360,
    dailyDispenseHistory: [18, 20, 19, 21, 19, 20, 22, 21, 20, 19, 21, 20, 22, 21],
  },
];

/** Instantiates WHO Essential Medicine seed items anchored to the reference date. */
export function createSeedInventoryItems(referenceDate: Date): readonly MedicineInventoryItem[] {
  const isoNow = referenceDate.toISOString();
  return INVENTORY_TEMPLATES.map(({ expiryOffsetDays, ...template }) => ({
    ...template,
    expiryDate: addDaysIso(referenceDate, expiryOffsetDays),
    lastUpdatedAt: isoNow,
  }));
}
