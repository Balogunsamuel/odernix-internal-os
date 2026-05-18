import { length } from "zod/v4";

// Business constants
export const MARKET_RATE_PER_BLOCK = 800;
export const PRODUCTION_DAILY_TARGET = 260;

// Role hierarchy
export const ROLE_HIERARCHY = {
  STAFF: 1,
  ADMIN: 2,
  MD: 3,
} as const;

// Sites
export const SITES = ['Bastion', 'Bastion 2', 'Terrazza', 'Office', 'Terrazza', 'Other'] as const;
export type Site = typeof SITES[number];

// Departments
export const DEPARTMENTS = [
  'Business Development',
  'Projects/Operations',
  'Corporate Services (Admin / HR)',
  'Operations Oversight',
  'Management',
] as const;
export type Department = typeof DEPARTMENTS[number];

// Material units
export const MATERIAL_UNITS = [
  'bags',
  'pieces',
  'kg',
  'tons',
  'liters',
  'length',
  'square meters',
  'numbers',
  'cubic meters',
  'trips',
  'bundles',
  'rolls',
] as const;
export type MaterialUnit = typeof MATERIAL_UNITS[number];
