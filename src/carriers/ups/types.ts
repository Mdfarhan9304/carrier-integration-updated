import { z } from 'zod';
import {
    upsTokenRequestSchema,
    upsTokenResponseSchema,
    upsRateRequestSchema,
    upsShipperSchema,
    upsShipToSchema,
    upsShipFromSchema,
    upsAddressSchema,
    upsPaymentDetailsSchema,
    upsPackageSchema,
    upsRateResponseSchema,
    upsAlertSchema,
    upsRatedShipmentSchema,
    upsChargeSchema,
    upsItemizedChargeSchema,
    upsTaxChargeSchema,
    upsRatedPackageSchema,
    upsErrorResponseSchema,
} from './schemas';


export type UPSTokenRequest = z.infer<typeof upsTokenRequestSchema>;
export type UPSTokenResponse = z.infer<typeof upsTokenResponseSchema>;

// Rate API Request Types

export type UPSRateRequest = z.infer<typeof upsRateRequestSchema>;
export type UPSShipper = z.infer<typeof upsShipperSchema>;
export type UPSShipTo = z.infer<typeof upsShipToSchema>;
export type UPSShipFrom = z.infer<typeof upsShipFromSchema>;
export type UPSAddressType = z.infer<typeof upsAddressSchema>;
export type UPSPaymentDetails = z.infer<typeof upsPaymentDetailsSchema>;
export type UPSPackage = z.infer<typeof upsPackageSchema>;

// Rate API Response Types

export type UPSRateResponse = z.infer<typeof upsRateResponseSchema>;
export type UPSAlert = z.infer<typeof upsAlertSchema>;
export type UPSRatedShipment = z.infer<typeof upsRatedShipmentSchema>;
export type UPSCharge = z.infer<typeof upsChargeSchema>;
export type UPSItemizedCharge = z.infer<typeof upsItemizedChargeSchema>;
export type UPSTaxCharge = z.infer<typeof upsTaxChargeSchema>;
export type UPSRatedPackage = z.infer<typeof upsRatedPackageSchema>;
export type UPSErrorResponse = z.infer<typeof upsErrorResponseSchema>;

// ============================================================================
// Service Code Mapping
// ============================================================================

export const UPS_SERVICE_CODES: Record<string, { name: string; level: string }> = {
    // Domestic
    '01': { name: 'UPS Next Day Air', level: 'NEXT_DAY_AIR' },
    '02': { name: 'UPS 2nd Day Air', level: 'TWO_DAY_AIR' },
    '03': { name: 'UPS Ground', level: 'GROUND' },
    // International
    '11': { name: 'UPS Standard', level: 'GROUND' },
    '65': { name: 'UPS Saver', level: 'EXPRESS' },
    // Freight
    '17': { name: 'UPS Freight LTL', level: 'GROUND' },
};

// ============================================================================
// Itemized Charge Code Mapping
// ============================================================================

export const UPS_CHARGE_CODES: Record<string, string> = {
    '100': 'ADDITIONAL HANDLING',
    '110': 'COD',
    '250': 'FUEL SURCHARGE',
    '253': 'RESIDENTIAL',
    '290': 'SATURDAY DELIVERY',
    '500': 'LIFT GATE DELIVERY',
};
