import type { FloorOccupancy, Reservation, SeatingPreference } from '../types/luxora.ts';

export interface TableMarker {
  id: string;
  cx: number;
  cy: number;
  shape: 'round' | 'rect' | 'booth';
  w?: number;
  h?: number;
  r?: number;
}

export interface FloorZoneDefinition {
  id: SeatingPreference;
  label: string;
  shortLabel: string;
  totalTables: number;
  maxPartySize: number;
  acoustics: string;
  vantage: string;
  description: string;
  // Architectural SVG zone region bounds (in 760x440 viewBox)
  region: {
    x: number;
    y: number;
    width: number;
    height: number;
    rx: number;
  };
  tables: TableMarker[];
}

export const FLOOR_ZONES: FloorZoneDefinition[] = [
  {
    id: 'window_gallery',
    label: 'Window Oceanfront Gallery',
    shortLabel: 'Window',
    totalTables: 5,
    maxPartySize: 6,
    acoustics: 'Balanced · Horizon Breeze',
    vantage: 'Floor-to-Ceiling Indian Ocean View',
    description:
      'Seated directly along our north-facing panoramic glass wall overlooking Galle Face Green and sunset surf.',
    region: { x: 24, y: 42, width: 472, height: 84, rx: 12 },
    tables: [
      { id: 'W1', cx: 74, cy: 84, shape: 'round', r: 16 },
      { id: 'W2', cx: 164, cy: 84, shape: 'round', r: 16 },
      { id: 'W3', cx: 256, cy: 84, shape: 'round', r: 16 },
      { id: 'W4', cx: 348, cy: 84, shape: 'round', r: 16 },
      { id: 'W5', cx: 438, cy: 84, shape: 'round', r: 16 },
    ],
  },
  {
    id: 'skyline_terrace',
    label: 'Skyline Ocean Terrace',
    shortLabel: 'Terrace',
    totalTables: 6,
    maxPartySize: 8,
    acoustics: 'Open-Air · Ocean Breeze',
    vantage: '28th-Floor Alfresco Waterfront Deck',
    description:
      'Elevated open-air dining deck framed by travertine planters and warm candlelight above the Colombo skyline.',
    region: { x: 516, y: 42, width: 220, height: 246, rx: 12 },
    tables: [
      { id: 'T1', cx: 576, cy: 92, shape: 'round', r: 17 },
      { id: 'T2', cx: 676, cy: 92, shape: 'round', r: 17 },
      { id: 'T3', cx: 576, cy: 165, shape: 'rect', w: 40, h: 28 },
      { id: 'T4', cx: 676, cy: 165, shape: 'rect', w: 40, h: 28 },
      { id: 'T5', cx: 576, cy: 238, shape: 'round', r: 17 },
      { id: 'T6', cx: 676, cy: 238, shape: 'round', r: 17 },
    ],
  },
  {
    id: 'private_chef_table',
    label: "Chef's Atelier Table",
    shortLabel: "Chef's Pass",
    totalTables: 2,
    maxPartySize: 10,
    acoustics: 'Culinary Theatre · Front Row',
    vantage: 'Open Charcoal Grill & Plating Pass',
    description:
      'Intimate marble-top counters steps from the Executive Chef’s pass with live course finishing commentary.',
    region: { x: 24, y: 146, width: 158, height: 142, rx: 12 },
    tables: [
      { id: 'C1', cx: 103, cy: 194, shape: 'rect', w: 94, h: 26 },
      { id: 'C2', cx: 103, cy: 246, shape: 'rect', w: 94, h: 26 },
    ],
  },
  {
    id: 'main_dining',
    label: 'Main Dining Salon',
    shortLabel: 'Main Salon',
    totalTables: 8,
    maxPartySize: 12,
    acoustics: 'Vibrant Five-Star Salon',
    vantage: 'Grand Brass Chandelier & Piano Lounge',
    description:
      'The architectural heart of LUXORA beneath sculpted brass lighting with plush upholstered dining chairs.',
    region: { x: 198, y: 146, width: 298, height: 142, rx: 12 },
    tables: [
      { id: 'M1', cx: 242, cy: 186, shape: 'round', r: 15 },
      { id: 'M2', cx: 312, cy: 186, shape: 'rect', w: 38, h: 24 },
      { id: 'M3', cx: 382, cy: 186, shape: 'rect', w: 38, h: 24 },
      { id: 'M4', cx: 452, cy: 186, shape: 'round', r: 15 },
      { id: 'M5', cx: 242, cy: 248, shape: 'round', r: 15 },
      { id: 'M6', cx: 312, cy: 248, shape: 'rect', w: 38, h: 24 },
      { id: 'M7', cx: 382, cy: 248, shape: 'rect', w: 38, h: 24 },
      { id: 'M8', cx: 452, cy: 248, shape: 'round', r: 15 },
    ],
  },
  {
    id: 'quiet_corner',
    label: 'Quiet Corner Alcove',
    shortLabel: 'Quiet Corner',
    totalTables: 4,
    maxPartySize: 4,
    acoustics: 'Hushed · Acoustic Drapery',
    vantage: 'Secluded Curved Silk Booths',
    description:
      'Low-lit acoustic booths designed for private conversation, unhurried tête-à-têtes, and quiet reflection.',
    region: { x: 24, y: 306, width: 286, height: 96, rx: 12 },
    tables: [
      { id: 'Q1', cx: 68, cy: 356, shape: 'booth', w: 42, h: 28 },
      { id: 'Q2', cx: 134, cy: 356, shape: 'booth', w: 42, h: 28 },
      { id: 'Q3', cx: 200, cy: 356, shape: 'booth', w: 42, h: 28 },
      { id: 'Q4', cx: 266, cy: 356, shape: 'booth', w: 42, h: 28 },
    ],
  },
  {
    id: 'wine_cellar_alcove',
    label: 'Private Cellar Alcove',
    shortLabel: 'Wine Cellar',
    totalTables: 3,
    maxPartySize: 8,
    acoustics: 'Intimate Vault · Candlelit',
    vantage: 'Glass-Walled Vintage Reserve Collection',
    description:
      'Temperature-controlled sanctuary surrounded by curated Grand Cru vintages and rare Ceylon botanical infusions.',
    region: { x: 516, y: 306, width: 220, height: 96, rx: 12 },
    tables: [
      { id: 'V1', cx: 562, cy: 356, shape: 'round', r: 16 },
      { id: 'V2', cx: 626, cy: 356, shape: 'rect', w: 44, h: 26 },
      { id: 'V3', cx: 690, cy: 356, shape: 'round', r: 16 },
    ],
  },
];

export interface ZoneAvailabilityStatus {
  zone: FloorZoneDefinition;
  bookedTables: number;
  availableTables: number;
  guestsBooked: number;
  partyExceedsLimit: boolean;
  availabilityState: 'available' | 'limited' | 'full' | 'party_too_large';
}

export function getZoneLabel(pref: SeatingPreference): string {
  return FLOOR_ZONES.find((z) => z.id === pref)?.label || pref.replace(/_/g, ' ');
}

export function computeZoneAvailability(
  occupancyDocs: FloorOccupancy[],
  ownReservations: Reservation[],
  date: string,
  timeSlot: string,
  partySize: number
): Map<SeatingPreference, ZoneAvailabilityStatus> {
  // Deduplicate live public occupancy records with user's own reservations for this date & slot
  const mergedByResId = new Map<
    string,
    { seatingPreference: SeatingPreference; guestsCount: number; status: string }
  >();

  for (const occ of occupancyDocs) {
    if (occ.date === date && occ.timeSlot === timeSlot) {
      mergedByResId.set(occ.reservationId, {
        seatingPreference: occ.seatingPreference,
        guestsCount: occ.guestsCount,
        status: occ.status,
      });
    }
  }

  for (const res of ownReservations) {
    if (res.date === date && res.timeSlot === timeSlot && !mergedByResId.has(res.id)) {
      mergedByResId.set(res.id, {
        seatingPreference: res.seatingPreference,
        guestsCount: res.guestsCount,
        status: res.status,
      });
    }
  }

  const counts = new Map<SeatingPreference, { tables: number; guests: number }>();
  for (const entry of mergedByResId.values()) {
    if (entry.status === 'cancelled' || entry.status === 'completed') continue;
    const prev = counts.get(entry.seatingPreference) || { tables: 0, guests: 0 };
    // Larger parties (7+) may require two joined tables in dining salons
    const tablesConsumed = entry.guestsCount >= 7 ? 2 : 1;
    prev.tables += tablesConsumed;
    prev.guests += entry.guestsCount;
    counts.set(entry.seatingPreference, prev);
  }

  const result = new Map<SeatingPreference, ZoneAvailabilityStatus>();
  for (const zone of FLOOR_ZONES) {
    const record = counts.get(zone.id) || { tables: 0, guests: 0 };
    const bookedTables = Math.min(zone.totalTables, record.tables);
    const availableTables = Math.max(0, zone.totalTables - bookedTables);
    const partyExceedsLimit = partySize > zone.maxPartySize;

    let availabilityState: ZoneAvailabilityStatus['availabilityState'] = 'available';
    if (partyExceedsLimit) {
      availabilityState = 'party_too_large';
    } else if (availableTables === 0) {
      availabilityState = 'full';
    } else if (availableTables === 1) {
      availabilityState = 'limited';
    }

    result.set(zone.id, {
      zone,
      bookedTables,
      availableTables,
      guestsBooked: record.guests,
      partyExceedsLimit,
      availabilityState,
    });
  }

  return result;
}
