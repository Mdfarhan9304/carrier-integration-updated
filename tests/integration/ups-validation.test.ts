import { UPSRateProvider, UPSRateProviderConfig } from '../../src/carriers/ups/rate-provider';
import { HttpClient } from '../../src/carriers/interfaces';
import { MalformedResponseError } from '../../src/errors';
import { RateRequest } from '../../src/domain/models';

describe('UPS Validation', () => {
    let provider: UPSRateProvider;
    let mockHttpClient: jest.Mocked<HttpClient>;

    const config: UPSRateProviderConfig = {
        baseUrl: 'https://api.ups.com',
        clientId: 'test-client',
        clientSecret: 'test-secret',
        tokenUrl: 'https://api.ups.com/token',
    };

    const mockRequest: RateRequest = {
        origin: {
            street1: '123 Origin St',
            city: 'Origin City',
            state: 'OS',
            postalCode: '12345',
            country: 'US',
        },
        destination: {
            street1: '456 Dest St',
            city: 'Dest City',
            state: 'DS',
            postalCode: '67890',
            country: 'US',
        },
        packages: [{
            weight: { value: 10, unit: 'LBS' },
            dimensions: { length: 10, width: 10, height: 10, unit: 'IN' },
        }],
    };

    beforeEach(() => {
        mockHttpClient = {
            request: jest.fn(),
        };
        provider = new UPSRateProvider(config, mockHttpClient);
    });

    it('should throw MalformedResponseError with validation details when response schema is invalid', async () => {
        // Mock token response
        mockHttpClient.request.mockResolvedValueOnce({
            data: {
                access_token: 'test-token',
                token_type: 'Bearer',
                expires_in: 3600,
            },
            status: 200,
            statusText: 'OK',
            headers: {},
        });

        // Mock invalid rate response (missing ResponseStatus)
        mockHttpClient.request.mockResolvedValueOnce({
            data: {
                RateResponse: {
                    Response: {
                        // ResponseStatus is missing
                    },
                    RatedShipment: []
                },
            },
            status: 200,
            statusText: 'OK',
            headers: {},
        });

        try {
            await provider.getRates(mockRequest);
            fail('Should have thrown MalformedResponseError');
        } catch (error: any) {
            expect(error).toBeInstanceOf(MalformedResponseError);
            expect(error.validationErrors).toBeDefined();
            expect(error.validationErrors.length).toBeGreaterThan(0);
        }
    });

    it('should catch Zod validation errors', async () => {
        // Mock token response
        mockHttpClient.request.mockResolvedValueOnce({
            data: {
                access_token: 'test-token',
                token_type: 'Bearer',
                expires_in: 3600,
            },
            status: 200,
            statusText: 'OK',
            headers: {},
        });

        // Mock completely invalid response
        mockHttpClient.request.mockResolvedValueOnce({
            data: {
                InvalidRoot: true
            },
            status: 200,
            statusText: 'OK',
            headers: {},
        });

        try {
            await provider.getRates(mockRequest);
            fail('Should have thrown MalformedResponseError');
        } catch (error: any) {
            expect(error).toBeInstanceOf(MalformedResponseError);
            expect(error.validationErrors).toBeDefined();
            expect(error.validationErrors.length).toBeGreaterThan(0);
        }
    });
});
