/**
 * UPS Carrier Implementation
 */

import { Carrier, CarrierConfig, HttpClient, CarrierFactory } from '../interfaces';
import { UPSRateProvider, UPSRateProviderConfig } from './rate-provider';
import { UPSAuthService } from './auth';

/**
 * UPS carrier configuration from environment
 */
export function getUPSConfig(): UPSRateProviderConfig {
    const clientId = process.env.UPS_CLIENT_ID;
    const clientSecret = process.env.UPS_CLIENT_SECRET;
    const baseUrl = process.env.UPS_API_BASE_URL || 'https://onlinetools.ups.com';
    const tokenUrl = process.env.UPS_TOKEN_URL || `${baseUrl}/security/v1/oauth/token`;
    const refreshBuffer = process.env.TOKEN_REFRESH_BUFFER_SECONDS;

    if (!clientId || !clientSecret) {
        throw new Error('UPS_CLIENT_ID and UPS_CLIENT_SECRET must be set');
    }

    return {
        clientId,
        clientSecret,
        baseUrl,
        tokenUrl,
        refreshBufferSeconds: refreshBuffer ? parseInt(refreshBuffer, 10) : 300,
        timeoutMs: 30000,
    };
}

/**
 * UPS Carrier implementation
 */
export class UPSCarrier implements Carrier {
    readonly config: CarrierConfig;
    readonly rateProvider: UPSRateProvider;
    readonly authProvider: UPSAuthService;

    constructor(providerConfig: UPSRateProviderConfig, httpClient: HttpClient) {
        this.config = {
            carrierId: 'UPS',
            carrierName: 'United Parcel Service',
            baseUrl: providerConfig.baseUrl,
            timeoutMs: providerConfig.timeoutMs,
        };

        this.rateProvider = new UPSRateProvider(providerConfig, httpClient);
        this.authProvider = this.rateProvider.getAuthService();
    }
}

/**
 * Factory function to create UPS carrier
 * 
 * @param config - Optional config override (uses env vars if not provided)
 */
export function createUPSCarrierFactory(
    config?: UPSRateProviderConfig
): CarrierFactory {
    return (httpClient: HttpClient): Carrier => {
        const finalConfig = config || getUPSConfig();
        return new UPSCarrier(finalConfig, httpClient);
    };
}

// Re-export types for convenience
export { UPSRateProvider, UPSRateProviderConfig } from './rate-provider';
export { UPSAuthService, UPSAuthConfig } from './auth';
export * from './types';
