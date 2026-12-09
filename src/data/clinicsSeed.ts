import { AccessCondition, type Clinic } from '../types/inventory.ts';

/** Canonical identifiers for baseline remote clinics, ensuring referential consistency across seeds. */
export const CLINIC_IDS = {
  HIGHLAND: 'clinic-highland',
  RIVERBEND: 'clinic-riverbend',
  CEDAR: 'clinic-cedar',
  SUNCREST: 'clinic-suncrest',
} as const;

/** Baseline remote clinics represented in the MedReach last-mile healthcare network. */
export const SEED_CLINICS: readonly Clinic[] = [
  {
    id: CLINIC_IDS.HIGHLAND,
    name: 'Highland Valley Clinic',
    region: 'Northern Ridge',
    catchmentPopulation: 14200,
    distanceKm: 118,
    baseLeadTimeDays: 5,
    accessCondition: AccessCondition.SEASONAL_DELAY,
    coldChainCapable: true,
    coordinatorName: 'Dr. Amara Osei',
  },
  {
    id: CLINIC_IDS.RIVERBEND,
    name: 'Riverbend Health Outpost',
    region: 'East Basin',
    catchmentPopulation: 8600,
    distanceKm: 164,
    baseLeadTimeDays: 6,
    accessCondition: AccessCondition.AIR_ONLY,
    coldChainCapable: true,
    coordinatorName: 'Nurse Mateo Cruz',
  },
  {
    id: CLINIC_IDS.CEDAR,
    name: 'Cedar Ridge Health Post',
    region: 'West Plateau',
    catchmentPopulation: 11400,
    distanceKm: 76,
    baseLeadTimeDays: 3,
    accessCondition: AccessCondition.CLEAR,
    coldChainCapable: true,
    coordinatorName: 'CHW Priya Nair',
  },
  {
    id: CLINIC_IDS.SUNCREST,
    name: 'Suncrest Mobile Unit',
    region: 'South Corridor',
    catchmentPopulation: 6300,
    distanceKm: 95,
    baseLeadTimeDays: 4,
    accessCondition: AccessCondition.SEASONAL_DELAY,
    coldChainCapable: false,
    coordinatorName: 'Kofi Mensah, PharmT',
  },
];
