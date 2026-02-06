import { z } from 'zod';

export const weightUnitSchema = z.enum(['LBS', 'KGS']);

export const dimensionUnitSchema = z.enum(['IN', 'CM']);

export const serviceLevelSchema = z.enum([
    'GROUND',
    'EXPRESS',
    'EXPRESS_PLUS',
    'NEXT_DAY_AIR',
    'NEXT_DAY_AIR_SAVER',
    'TWO_DAY_AIR',
    'THREE_DAY_SELECT'
]);

export const addressSchema = z.object({
    name: z.string().optional(),
    company: z.string().optional(),
    street1: z.string().min(1, 'Street address is required'),
    street2: z.string().optional(),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    postalCode: z.string().min(1, 'Postal code is required'),
    country: z.string().length(2, 'Country must be 2-letter ISO code'),
    phone: z.string().optional(),
    email: z.string().email().optional(),
});

export const weightSchema = z.object({
    value: z.number().positive('Weight must be positive'),
    unit: weightUnitSchema,
});

export const dimensionsSchema = z.object({
    length: z.number().positive('Length must be positive'),
    width: z.number().positive('Width must be positive'),
    height: z.number().positive('Height must be positive'),
    unit: dimensionUnitSchema,
});

export const declaredValueSchema = z.object({
    amount: z.number().nonnegative('Declared value cannot be negative'),
    currency: z.string().length(3, 'Currency must be 3-letter ISO code'),
});

export const packageSchema = z.object({
    weight: weightSchema,
    dimensions: dimensionsSchema,
    description: z.string().optional(),
    declaredValue: declaredValueSchema.optional(),
});

export const rateRequestSchema = z.object({
    requestId: z.string().optional(),
    origin: addressSchema,
    destination: addressSchema,
    packages: z.array(packageSchema).min(1, 'At least one package is required'),
    serviceLevels: z.array(serviceLevelSchema).optional(),
    shipDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ship date must be YYYY-MM-DD format').optional(),
    includeNegotiatedRates: z.boolean().optional(),
});

export const moneySchema = z.object({
    amount: z.number(),
    currency: z.string().length(3, 'Currency must be 3-letter ISO code'),
});

export const chargeTypeSchema = z.enum([
    'BASE',
    'FUEL_SURCHARGE',
    'RESIDENTIAL_SURCHARGE',
    'DELIVERY_AREA_SURCHARGE',
    'INSURANCE',
    'OTHER'
]);

export const chargeBreakdownSchema = z.object({
    type: chargeTypeSchema,
    description: z.string(),
    amount: moneySchema,
});

export const rateQuoteSchema = z.object({
    carrier: z.string(),
    serviceCode: z.string(),
    serviceName: z.string(),
    serviceLevel: serviceLevelSchema,
    totalCharge: moneySchema,
    charges: z.array(chargeBreakdownSchema),
    estimatedDeliveryDate: z.string().optional(),
    transitDays: z.number().int().positive().optional(),
    guaranteed: z.boolean(),
    metadata: z.record(z.unknown()).optional(),
});

export type AddressInput = z.infer<typeof addressSchema>;
export type PackageInput = z.infer<typeof packageSchema>;
export type RateRequestInput = z.infer<typeof rateRequestSchema>;
