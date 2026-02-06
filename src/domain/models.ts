export interface Address {
    name?: string;
    company?: string;
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone?: string;
    email?: string;
}

export interface Package {
    weight: {
        value: number;
        unit: WeightUnit;
    };
    dimensions: {
        length: number;
        width: number;
        height: number;
        unit: DimensionUnit;
    };
    description?: string;
    declaredValue?: {
        amount: number;
        currency: string;
    };
}

export type WeightUnit = 'LBS' | 'KGS';
export type DimensionUnit = 'IN' | 'CM';

export type ServiceLevel =
    | 'GROUND'
    | 'EXPRESS'
    | 'EXPRESS_PLUS'
    | 'NEXT_DAY_AIR'
    | 'NEXT_DAY_AIR_SAVER'
    | 'TWO_DAY_AIR'
    | 'THREE_DAY_SELECT';

export interface RateRequest {
    requestId?: string;
    origin: Address;
    destination: Address;
    packages: Package[];
    serviceLevels?: ServiceLevel[];
    shipDate?: string;
    includeNegotiatedRates?: boolean;
}

export interface RateQuote {
    carrier: string;
    serviceCode: string;
    serviceName: string;
    serviceLevel: ServiceLevel;
    totalCharge: Money;
    charges: ChargeBreakdown[];
    estimatedDeliveryDate?: string;
    transitDays?: number;
    guaranteed: boolean;
    metadata?: Record<string, unknown>;
}

export interface Money {
    amount: number;
    currency: string;
}

export interface ChargeBreakdown {
    type: ChargeType;
    description: string;
    amount: Money;
}

export type ChargeType =
    | 'BASE'
    | 'FUEL_SURCHARGE'
    | 'RESIDENTIAL_SURCHARGE'
    | 'DELIVERY_AREA_SURCHARGE'
    | 'INSURANCE'
    | 'OTHER';

export interface AuthToken {
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    expiresAt: Date;
    scope?: string;
}
