/**
 * UPS Rate Shopping Integration Tests
 * 
 * Tests for rate request construction, response parsing, and normalization.
 */

import { MockHttpClient } from '../../src/http/client';
import { UPSRateProvider } from '../../src/carriers/ups/rate-provider';
import { RateRequest, RateQuote } from '../../src/domain/models';
import { ValidationError, MalformedResponseError } from '../../src/errors';

describe('UPS Rate Shopping', () => {
    let httpClient: MockHttpClient;
    let rateProvider: UPSRateProvider;

    const mockConfig = {
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        tokenUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
        baseUrl: 'https://onlinetools.ups.com',
        timeoutMs: 10000,
    };

    const validRateRequest: RateRequest = {
        requestId: 'test-request-123',
        origin: {
            name: 'Sender',
            street1: '123 Main St',
            city: 'New York',
            state: 'NY',
            postalCode: '10001',
            country: 'US',
        },
        destination: {
            name: 'Receiver',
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
        includeNegotiatedRates: true,
    };

    const mockTokenResponse = {
        access_token: 'mock-token',
        token_type: 'Bearer',
        expires_in: 3600,
    };

    const mockRateResponse = {
        RateResponse: {
            Response: {
                ResponseStatus: {
                    Code: '1',
                    Description: 'Success',
                },
            },
            RatedShipment: [
                {
                    Service: { Code: '03', Description: 'UPS Ground' },
                    BillingWeight: {
                        UnitOfMeasurement: { Code: 'LBS' },
                        Weight: '10',
                    },
                    TransportationCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '15.50',
                    },
                    ServiceOptionsCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '0.00',
                    },
                    TotalCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '15.50',
                    },
                    GuaranteedDelivery: {
                        BusinessDaysInTransit: '5',
                    },
                },
                {
                    Service: { Code: '02', Description: 'UPS 2nd Day Air' },
                    BillingWeight: {
                        UnitOfMeasurement: { Code: 'LBS' },
                        Weight: '10',
                    },
                    TransportationCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '28.00',
                    },
                    ServiceOptionsCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '2.50',
                    },
                    TotalCharges: {
                        CurrencyCode: 'USD',
                        MonetaryValue: '30.50',
                    },
                    NegotiatedRateCharges: {
                        TotalCharge: {
                            CurrencyCode: 'USD',
                            MonetaryValue: '27.50',
                        },
                    },
                    GuaranteedDelivery: {
                        BusinessDaysInTransit: '2',
                    },
                },
            ],
        },
    };

    beforeEach(() => {
        httpClient = new MockHttpClient();
        rateProvider = new UPSRateProvider(mockConfig, httpClient);

        // Setup default token mock
        httpClient.mockResponse('/oauth/token', {
            status: 200,
            data: mockTokenResponse,
            reusable: true,
        });
    });

    afterEach(() => {
        httpClient.clearMocks();
    });

    describe('Request Construction', () => {
        it('should construct correct UPS request payload', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            await rateProvider.getRates(validRateRequest);

            // Assert - Check the rate request (second request after auth)
            const requests = httpClient.getRequestLog();
            const rateRequest = requests.find((r) => r.url.includes('/api/rating'));
            expect(rateRequest).toBeDefined();

            const body = rateRequest?.body as any;
            expect(body.RateRequest).toBeDefined();
            expect(body.RateRequest.Shipment.Shipper.Address.City).toBe('New York');
            expect(body.RateRequest.Shipment.ShipTo.Address.City).toBe('Los Angeles');
            expect(body.RateRequest.Shipment.Package).toHaveLength(1);
            expect(body.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('10');
        });

        it('should include authorization header in rate request', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            await rateProvider.getRates(validRateRequest);

            // Assert
            const requests = httpClient.getRequestLog();
            const rateRequest = requests.find((r) => r.url.includes('/api/rating'));
            expect(rateRequest?.headers?.['Authorization']).toBe('Bearer mock-token');
        });

        it('should include negotiated rates indicator when requested', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            await rateProvider.getRates(validRateRequest);

            // Assert
            const requests = httpClient.getRequestLog();
            const rateRequest = requests.find((r) => r.url.includes('/api/rating'));
            const body = rateRequest?.body as any;
            expect(body.RateRequest.Shipment.ShipmentRatingOptions).toBeDefined();
        });

        it('should include ship date when provided', async () => {
            // Arrange
            const requestWithDate = {
                ...validRateRequest,
                shipDate: '2024-12-25',
            };
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            await rateProvider.getRates(requestWithDate);

            // Assert
            const requests = httpClient.getRequestLog();
            const rateRequest = requests.find((r) => r.url.includes('/api/rating'));
            const body = rateRequest?.body as any;
            expect(body.RateRequest.Shipment.DeliveryTimeInformation.Pickup.Date).toBe('20241225');
        });
    });

    describe('Response Parsing', () => {
        it('should parse UPS response to normalized RateQuotes', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            const quotes = await rateProvider.getRates(validRateRequest);

            // Assert
            expect(quotes).toHaveLength(2);
            expect(quotes[0].carrier).toBe('UPS');
            expect(quotes[0].serviceCode).toBe('03');
            expect(quotes[0].serviceName).toBe('UPS Ground');
            expect(quotes[0].serviceLevel).toBe('GROUND');
        });

        it('should parse total charges correctly', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            const quotes = await rateProvider.getRates(validRateRequest);

            // Assert
            expect(quotes[0].totalCharge.amount).toBe(15.50);
            expect(quotes[0].totalCharge.currency).toBe('USD');
        });

        it('should prefer negotiated rates when available', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            const quotes = await rateProvider.getRates(validRateRequest);

            // Assert - Second quote should use negotiated rate
            const airQuote = quotes.find((q) => q.serviceCode === '02');
            expect(airQuote?.totalCharge.amount).toBe(27.50); // Negotiated rate
        });

        it('should include transit days and guaranteed status', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            const quotes = await rateProvider.getRates(validRateRequest);

            // Assert
            expect(quotes[0].transitDays).toBe(5);
            expect(quotes[0].guaranteed).toBe(true);
        });

        it('should include charge breakdown', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: mockRateResponse,
                reusable: true,
            });

            // Act
            const quotes = await rateProvider.getRates(validRateRequest);

            // Assert
            expect(quotes[0].charges).toHaveLength(1); // Only base charge, no service options
            expect(quotes[0].charges[0].type).toBe('BASE');
            expect(quotes[0].charges[0].description).toBe('Transportation');
        });
    });

    describe('Input Validation', () => {
        it('should reject request without packages', async () => {
            // Arrange
            const invalidRequest = {
                ...validRateRequest,
                packages: [],
            };

            // Act & Assert
            await expect(rateProvider.getRates(invalidRequest)).rejects.toThrow(ValidationError);
        });

        it('should reject request with invalid address', async () => {
            // Arrange
            const invalidRequest = {
                ...validRateRequest,
                origin: {
                    ...validRateRequest.origin,
                    country: 'USA', // Should be 2 letters
                },
            };

            // Act & Assert
            await expect(rateProvider.getRates(invalidRequest)).rejects.toThrow(ValidationError);
        });

        it('should reject request with negative weight', async () => {
            // Arrange
            const invalidRequest = {
                ...validRateRequest,
                packages: [
                    {
                        weight: { value: -5, unit: 'LBS' as const },
                        dimensions: { length: 12, width: 10, height: 8, unit: 'IN' as const },
                    },
                ],
            };

            // Act & Assert
            await expect(rateProvider.getRates(invalidRequest)).rejects.toThrow(ValidationError);
        });

        it('should provide detailed validation error messages', async () => {
            // Arrange
            const invalidRequest = {
                ...validRateRequest,
                origin: {
                    ...validRateRequest.origin,
                    street1: '', // Required field
                },
            };

            // Act & Assert
            try {
                await rateProvider.getRates(invalidRequest);
                fail('Expected ValidationError');
            } catch (error) {
                expect(error).toBeInstanceOf(ValidationError);
                const validationError = error as ValidationError;
                expect(validationError.validationErrors.length).toBeGreaterThan(0);
                expect(validationError.validationErrors[0].field).toContain('origin');
            }
        });
    });

    describe('Malformed Response Handling', () => {
        it('should throw MalformedResponseError for invalid response structure', async () => {
            // Arrange
            httpClient.mockResponse('/api/rating', {
                status: 200,
                data: { invalid: 'response' },
                reusable: true,
            });

            // Act & Assert
            await expect(rateProvider.getRates(validRateRequest)).rejects.toThrow(MalformedResponseError);
        });
    });
});
