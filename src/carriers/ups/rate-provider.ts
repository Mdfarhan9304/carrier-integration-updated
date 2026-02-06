/**
 * UPS Rate Provider
 * Implements rate shopping against UPS Rating API.
 */

import { RateProvider, HttpClient } from '../interfaces';
import { RateRequest, RateQuote } from '../../domain/models';
import { rateRequestSchema } from '../../domain/schemas';
import { UPSAuthService, UPSAuthConfig } from './auth';
import { transformToUPSRequest, transformFromUPSResponse } from './transformer';
import { UPSRateResponse, UPSErrorResponse } from './types';
import {
    ValidationError,
    MalformedResponseError,
    CarrierApiError,
    AuthenticationError,
    RateLimitError,
    TimeoutError,
} from '../../errors';
import { ZodError } from 'zod';

export interface UPSRateProviderConfig extends UPSAuthConfig {
    /** UPS API base URL */
    baseUrl: string;
    /** Request timeout in ms (default: 30000) */
    timeoutMs?: number;
}

/**
 * UPS Rating API implementation
 */
export class UPSRateProvider implements RateProvider {
    private readonly config: UPSRateProviderConfig;
    private readonly httpClient: HttpClient;
    private readonly authService: UPSAuthService;

    constructor(config: UPSRateProviderConfig, httpClient: HttpClient) {
        this.config = config;
        this.httpClient = httpClient;
        this.authService = new UPSAuthService(
            {
                clientId: config.clientId,
                clientSecret: config.clientSecret,
                tokenUrl: config.tokenUrl,
                refreshBufferSeconds: config.refreshBufferSeconds,
            },
            httpClient
        );
    }

    /** Get shipping rates from UPS */
    async getRates(request: RateRequest): Promise<RateQuote[]> {
        this.validateRequest(request);
        const token = await this.authService.getToken();
        const upsRequest = transformToUPSRequest(request);
        const response = await this.callRatingAPI(upsRequest, token.accessToken);
        return transformFromUPSResponse(response);
    }

    getAuthService(): UPSAuthService {
        return this.authService;
    }

    private validateRequest(request: RateRequest): void {
        try {
            rateRequestSchema.parse(request);
        } catch (error) {
            if (error instanceof ZodError) {
                const details = error.errors.map((e) => ({
                    field: e.path.join('.'),
                    message: e.message,
                    code: e.code,
                }));
                throw new ValidationError('Invalid rate request', details);
            }
            throw error;
        }
    }

    private async callRatingAPI(
        upsRequest: ReturnType<typeof transformToUPSRequest>,
        accessToken: string
    ): Promise<UPSRateResponse> {
        const url = `${this.config.baseUrl}/api/rating/v1/Shop`;

        try {
            const response = await this.httpClient.request<UPSRateResponse>({
                method: 'POST',
                url,
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'transId': `rate-${Date.now()}`,
                    'transactionSrc': 'carrier-integration',
                },
                body: upsRequest,
                timeoutMs: this.config.timeoutMs || 30000,
            });

            if (!response.data?.RateResponse?.RatedShipment) {
                throw new MalformedResponseError(
                    'Invalid UPS rating response structure',
                    { carrier: 'UPS' }
                );
            }

            return response.data;
        } catch (error: any) {
            if (error.data?.response?.errors) {
                const upsError = error.data as UPSErrorResponse;
                const firstError = upsError.response.errors[0];
                const errorMessage = `${firstError.code}: ${firstError.message}`;

                if (error.status === 401 || error.status === 403) {
                    throw new AuthenticationError(errorMessage, 'UPS', error);
                }

                if (error.status === 429) {
                    throw new RateLimitError(errorMessage, { carrier: 'UPS', originalError: error });
                }

                if (error.status >= 400 && error.status < 500) {
                    throw new ValidationError(errorMessage, [{
                        code: firstError.code,
                        message: firstError.message,
                        field: 'UPS API'
                    }]);
                }
            }

            if (
                error instanceof ValidationError ||
                error instanceof MalformedResponseError ||
                error instanceof AuthenticationError ||
                error instanceof RateLimitError ||
                error instanceof TimeoutError ||
                error instanceof CarrierApiError
            ) {
                throw error;
            }

            throw new CarrierApiError(
                `UPS Rating API error: ${(error as Error).message}`,
                { carrier: 'UPS', originalError: error as Error }
            );
        }
    }
}

