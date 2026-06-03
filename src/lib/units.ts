/**
 * Unit Conversion & Price Utilities
 *
 * Storage Strategy:
 * - Weight: stored in grams (g). 1 kg = 1000 g
 * - Volume: stored in milliliters (mL). 1 L = 1000 mL
 * - Count:  stored in units (unit). No conversion needed
 * - Prices: stored in paise (1 INR = 100 paise) as NUMERIC(20,6) in DB
 *           Displayed as ₹ in UI
 */

export type WeightUnit = "g" | "kg";
export type VolumeUnit = "mL" | "L";
export type CountUnit = "unit";
export type SupportedUnit = WeightUnit | VolumeUnit | CountUnit;

export type UnitDimension = "weight" | "volume" | "count";

/** Map each unit to its base unit conversion factor (multiply to get base unit value) */
export const UNIT_TO_BASE: Record<SupportedUnit, number> = {
  g: 1,
  kg: 1000,
  mL: 1,
  L: 1000,
  unit: 1,
};

/** Base unit for each dimension */
export const BASE_UNITS: Record<UnitDimension, SupportedUnit> = {
  weight: "g",
  volume: "mL",
  count: "unit",
};

/** Which dimension each unit belongs to */
export const UNIT_DIMENSION: Record<SupportedUnit, UnitDimension> = {
  g: "weight",
  kg: "weight",
  mL: "volume",
  L: "volume",
  unit: "count",
};

/** Human-readable labels */
export const UNIT_LABELS: Record<SupportedUnit, string> = {
  g: "grams (g)",
  kg: "kilograms (kg)",
  mL: "milliliters (mL)",
  L: "liters (L)",
  unit: "units (count)",
};

/** Short labels */
export const UNIT_SHORT: Record<SupportedUnit, string> = {
  g: "g",
  kg: "kg",
  mL: "mL",
  L: "L",
  unit: "unit",
};

/**
 * Convert a quantity from any supported unit to its base unit.
 * e.g. toBaseUnit(2, 'kg') => 2000 (grams)
 */
export function toBaseUnit(quantity: number, unit: SupportedUnit): number {
  return quantity * UNIT_TO_BASE[unit];
}

/**
 * Convert a quantity from base unit to any supported unit.
 * e.g. fromBaseUnit(2000, 'kg') => 2 (kilograms)
 */
export function fromBaseUnit(baseQuantity: number, unit: SupportedUnit): number {
  return baseQuantity / UNIT_TO_BASE[unit];
}

/**
 * Get all units compatible with a given base unit.
 * e.g. getCompatibleUnits('g') => ['g', 'kg']
 */
export function getCompatibleUnits(baseUnit: SupportedUnit): SupportedUnit[] {
  const dimension = UNIT_DIMENSION[baseUnit];
  return (Object.keys(UNIT_DIMENSION) as SupportedUnit[]).filter(
    (u) => UNIT_DIMENSION[u] === dimension
  );
}

/**
 * Calculate the price per ordered unit, given base unit price (in paise).
 *
 * base_price is price per 1 base unit (e.g., price per 1 gram in paise)
 * Returns price per 1 ordered_unit in paise.
 *
 * e.g. if base price is 5 paise/g, price per kg = 5 * 1000 = 5000 paise/kg
 */
export function getPricePerUnit(
  basePricePaise: number,
  orderedUnit: SupportedUnit
): number {
  return basePricePaise * UNIT_TO_BASE[orderedUnit];
}

/**
 * Calculate total price for an order item.
 * orderedQuantity: in orderedUnit
 * basePricePaise: price per 1 base unit in paise
 * Returns total in paise.
 */
export function calculateTotalPrice(
  orderedQuantity: number,
  orderedUnit: SupportedUnit,
  basePricePaise: number
): number {
  const baseQty = toBaseUnit(orderedQuantity, orderedUnit);
  return baseQty * basePricePaise;
}

/**
 * Format paise as INR string.
 * e.g. 123456 paise => "₹1,234.56"
 */
export function formatINR(paise: number): string {
  const inr = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(inr);
}

/**
 * Convert INR to paise (for storing in DB).
 */
export function inrToPaise(inr: number): number {
  return Math.round(inr * 100);
}

/**
 * Convert paise to INR number.
 */
export function paiseToInr(paise: number): number {
  return paise / 100;
}

/**
 * Format a quantity with its unit label.
 */
export function formatQuantity(quantity: number, unit: SupportedUnit): string {
  const formatted = Number.isInteger(quantity)
    ? quantity.toString()
    : quantity.toFixed(4).replace(/\.?0+$/, "");
  return `${formatted} ${UNIT_SHORT[unit]}`;
}

/**
 * All units available for selection.
 */
export const ALL_UNITS: SupportedUnit[] = ["g", "kg", "mL", "L", "unit"];

/**
 * Units grouped by dimension for UI display.
 */
export const UNIT_GROUPS = [
  {
    dimension: "weight" as UnitDimension,
    label: "Weight",
    units: ["g", "kg"] as SupportedUnit[],
  },
  {
    dimension: "volume" as UnitDimension,
    label: "Volume",
    units: ["mL", "L"] as SupportedUnit[],
  },
  {
    dimension: "count" as UnitDimension,
    label: "Count",
    units: ["unit"] as SupportedUnit[],
  },
];
