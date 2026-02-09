/**
 * Error Handling Integration Tests
 * 
 * Tests for various error scenarios: 401, 429, 500, timeouts, malformed JSON.
 */

import { MockHttpClient } from '../../src/http/client';
import { UPSRateProvider } from '../../src/carriers/ups/rate-provider';
import { RateRequest } from '../../src/domain/models';
import {
    AuthenticationError,
    RateLimitError,
    CarrierApiError,
    TimeoutError,
    MalformedResponseError,
} from '../../src/errors';

describe('Error Handling', () => {
    let httpClient: MockHttpClient;
    let rateProvider: UPSRateProvider;

    const mockConfig = {
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        tokenUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
        baseUrl: 'https://onlinetools.ups.com',
        timeoutMs: 5000,
    };

    const validRateRequest: RateRequest = {
        origin: {
            street1: '123 Main St',
            city: 'New York',
            state: 'NY',
            postalCode: '10001',
            country: 'US',
        },
        destination: {
            street1: '456 Oak Ave',
            city: 'Los Angeles',
            state: 'CA',
            postalCode: '90001',
            country: 'US',
        },
        packages: [
            {
                weight: { value: 10, unit: 'LBS' },
                dimensions: { length: 12, width: 10, height: 8, unit: 'IN' },
            },
        ],
    };

    const mockTokenResponse = {
        access_token: 'mock-token',
        token_type: 'Bearer',
        expires_in: 3600,
    };

    beforeEach(() => {
        httpClient = new MockHttpClient();
        rateProvider = new UPSRateProvider(mockConfig, httpClient);
    });

    afterEach(() => {
        httpClient.clearMocks();
    });

    describe('Authentication Errors (401)', () => {
        it('should throw AuthenticationError on 401 during token acquisition', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 401,
                errorMessage: 'Invalid client credentials',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(AuthenticationError);
        });

        it('should throw AuthenticationError on 401 during rate request after retry', async () => {
            // Arrange - token + two 401s (first triggers retry, second fails)
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 401,
                errorMessage: 'Token expired',
            });
            httpClient.mockResponse('/api/rating', {
                status: 401,
                errorMessage: 'Token still invalid',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(AuthenticationError);
        });

        it('should include carrier information in AuthenticationError', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 401,
                errorMessage: 'Invalid credentials',
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected AuthenticationError');
            } catch (error) {
                expect(error).toBeInstanceOf(AuthenticationError);
                const authError = error as AuthenticationError;
                expect(authError.code).toBe('AUTH_FAILED');
                expect(authError.statusCode).toBe(401);
            }
        });
    });

    describe('Rate Limiting Errors (429)', () => {
        it('should throw RateLimitError on 429 response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 429,
                errorMessage: 'Too many requests',
                retryAfter: 60,
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(RateLimitError);
        });

        it('should include retryAfter in RateLimitError', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 429,
                errorMessage: 'Rate limit exceeded',
                retryAfter: 120,
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected RateLimitError');
            } catch (error) {
                expect(error).toBeInstanceOf(RateLimitError);
                const rateLimitError = error as RateLimitError;
                expect(rateLimitError.retryAfter).toBe(120);
                expect(rateLimitError.code).toBe('RATE_LIMITED');
            }
        });
    });

    describe('Server Errors (5xx)', () => {
        it('should throw CarrierApiError on 500 response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 500,
                errorMessage: 'Internal server error',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(CarrierApiError);
        });

        it('should throw CarrierApiError on 502 response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 502,
                errorMessage: 'Bad gateway',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(CarrierApiError);
        });

        it('should throw CarrierApiError on 503 response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 503,
                errorMessage: 'Service unavailable',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(CarrierApiError);
        });

        it('should include status code in CarrierApiError', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 503,
                errorMessage: 'Service unavailable',
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected CarrierApiError');
            } catch (error) {
                expect(error).toBeInstanceOf(CarrierApiError);
                const apiError = error as CarrierApiError;
                expect(apiError.statusCode).toBe(503);
                expect(apiError.code).toBe('CARRIER_API_ERROR');
            }
        });
    });

    describe('Timeout Errors', () => {
        it('should throw TimeoutError when request times out', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                shouldTimeout: true,
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(TimeoutError);
        });

        it('should include timeout duration in TimeoutError', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                shouldTimeout: true,
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected TimeoutError');
            } catch (error) {
                expect(error).toBeInstanceOf(TimeoutError);
                const timeoutError = error as TimeoutError;
                expect(timeoutError.code).toBe('TIMEOUT');
                expect(timeoutError.timeoutMs).toBeDefined();
            }
        });
    });

    describe('Malformed Response Errors', () => {
        it('should throw MalformedResponseError for invalid JSON', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                malformedJson: '{ invalid json }}}',
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(MalformedResponseError);
        });

        it('should throw MalformedResponseError for missing required fields', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: {
                    RateResponse: {
                        Response: { ResponseStatus: { Code: '1' } },
                        // Missing RatedShipment
                    },
                },
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(MalformedResponseError);
        });

        it('should include response body in MalformedResponseError when available', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: mockTokenResponse,
                reusable: true,
            });
            httpClient.mockResponse('/api/rating', {
                malformedJson: 'not valid json at all',
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected MalformedResponseError');
            } catch (error) {
                expect(error).toBeInstanceOf(MalformedResponseError);
                const malformedError = error as MalformedResponseError;
                expect(malformedError.code).toBe('MALFORMED_RESPONSE');
                expect(malformedError.responseBody).toBe('not valid json at all');
            }
        });
    });

    describe('Error Serialization', () => {
        it('should serialize errors to JSON properly', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 401,
                errorMessage: 'Invalid credentials',
            });

            // Act & Assert
            try {
                await rateProvider.getRates(validRateRequest);
                fail('Expected error');
            } catch (error) {
                const authError = error as AuthenticationError;
                const json = authError.toJSON();

                expect(json).toHaveProperty('name', 'AuthenticationError');
                expect(json).toHaveProperty('code', 'AUTH_FAILED');
                expect(json).toHaveProperty('statusCode', 401);
                expect(json).toHaveProperty('message');
            }
        });
    });
});
