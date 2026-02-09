// UPS Rate Provider

import { RateProvider, HttpClient } from '../interfaces';
import { RateRequest, RateQuote } from '../../domain/models';
import { rateRequestSchema } from '../../domain/schemas';
import { UPSAuthService, UPSAuthConfig } from './auth';
import { transformToUPSRequest, transformFromUPSResponse } from './transformer';
import { UPSRateResponse } from './types';
import { upsRateResponseSchema, upsErrorResponseSchema } from './schemas';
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
    baseUrl: string;
    timeoutMs?: number;
}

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

    // Get rates (retry on 401)
    async getRates(request: RateRequest): Promise<RateQuote[]> {
        this.validateRequest(request);
        const upsRequest = transformToUPSRequest(request);

        try {
            const token = await this.authService.getToken();
            const response = await this.callRatingAPI(upsRequest, token.accessToken);
            return transformFromUPSResponse(response);
        } catch (error) {
            if (error instanceof AuthenticationError) {
                this.authService.invalidateToken();
                const freshToken = await this.authService.getToken();
                const response = await this.callRatingAPI(upsRequest, freshToken.accessToken);
                return transformFromUPSResponse(response);
            }
            throw error;
        }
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
            const response = await this.httpClient.request<unknown>({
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

            const parsedResponse = upsRateResponseSchema.safeParse(response.data);

            if (!parsedResponse.success) {
                const parsedError = upsErrorResponseSchema.safeParse(response.data);
                if (parsedError.success) {
                    const firstError = parsedError.data.response.errors[0];
                    const errorMessage = `${firstError.code}: ${firstError.message}`;

                    if (response.status === 400) {
                        throw new ValidationError(errorMessage, [{
                            code: firstError.code,
                            message: firstError.message,
                            field: 'UPS API'
                        }]);
                    }
                    throw new CarrierApiError(errorMessage, { carrier: 'UPS' });
                }

                const validationErrors = parsedResponse.error.errors.map(e => ({
                    field: e.path.join('.'),
                    message: e.message,
                    code: e.code
                }));

                throw new MalformedResponseError(
                    'Invalid response structure',
                    { carrier: 'UPS', validationErrors }
                );
            }

            if (!parsedResponse.data.RateResponse?.RatedShipment) {
                throw new MalformedResponseError(
                    'Missing RatedShipment',
                    { carrier: 'UPS' }
                );
            }

            return parsedResponse.data;
        } catch (error: any) {
            if (error instanceof ZodError) {
                const validationErrors = error.errors.map(e => ({
                    field: e.path.join('.'),
                    message: e.message,
                    code: e.code
                }));

                throw new MalformedResponseError(
                    'Invalid response structure',
                    { carrier: 'UPS', validationErrors }
                );
            }

            if (error instanceof ValidationError ||
                error instanceof MalformedResponseError ||
                error instanceof AuthenticationError ||
                error instanceof RateLimitError ||
                error instanceof TimeoutError ||
                error instanceof CarrierApiError
            ) {
                throw error;
            }

            if (error.status === 401 || error.status === 403) {
                throw new AuthenticationError('Unauthorized', 'UPS', error);
            }

            if (error.status === 429) {
                throw new RateLimitError('Rate limit exceeded', { carrier: 'UPS', originalError: error });
            }

            throw new CarrierApiError(
                `UPS API error: ${(error as Error).message}`,
                { carrier: 'UPS', originalError: error as Error }
            );
        }
    }
}
