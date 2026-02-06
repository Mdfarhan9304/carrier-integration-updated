/**
 * UPS Authentication Integration Tests
 * 
 * Tests for OAuth token acquisition, caching, and refresh logic.
 */

import { MockHttpClient } from '../../src/http/client';
import { UPSAuthService } from '../../src/carriers/ups/auth';
import { AuthenticationError } from '../../src/errors';

describe('UPS Authentication', () => {
    let httpClient: MockHttpClient;
    let authService: UPSAuthService;

    const mockConfig = {
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        tokenUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
        refreshBufferSeconds: 60, // 1 minute buffer for testing
    };

    beforeEach(() => {
        httpClient = new MockHttpClient();
        authService = new UPSAuthService(mockConfig, httpClient);
    });

    afterEach(() => {
        httpClient.clearMocks();
    });

    describe('Token Acquisition', () => {
        it('should acquire a new token successfully', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'mock-access-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                    scope: 'read write',
                },
                reusable: true,
            });

            // Act
            const token = await authService.getToken();

            // Assert
            expect(token.accessToken).toBe('mock-access-token');
            expect(token.tokenType).toBe('Bearer');
            expect(token.expiresIn).toBe(3600);
            expect(token.expiresAt).toBeInstanceOf(Date);
            expect(token.scope).toBe('read write');
        });

        it('should send correct authorization header', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'mock-access-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: true,
            });

            // Act
            await authService.getToken();

            // Assert
            const request = httpClient.getLastRequest();
            expect(request).toBeDefined();
            expect(request?.headers?.['Authorization']).toMatch(/^Basic /);
            expect(request?.headers?.['Content-Type']).toBe('application/x-www-form-urlencoded');
            expect(request?.body).toBe('grant_type=client_credentials');
        });

        it('should throw AuthenticationError on 401 response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 401,
                errorMessage: 'Invalid credentials',
            });

            // Act & Assert
            await expect(authService.getToken()).rejects.toThrow(AuthenticationError);
        });

        it('should throw AuthenticationError on invalid response', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    // Missing required fields
                    token_type: 'Bearer',
                },
                reusable: true,
            });

            // Act & Assert
            await expect(authService.getToken()).rejects.toThrow(AuthenticationError);
        });
    });

    describe('Token Caching', () => {
        it('should return cached token on subsequent calls', async () => {
            // Arrange
            let tokenRequestCount = 0;
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'mock-access-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: false, // Only one token response
            });

            // Act - First call
            const token1 = await authService.getToken();
            tokenRequestCount = httpClient.getRequestLog().length;

            // Act - Second call (should use cache)
            const token2 = await authService.getToken();

            // Assert
            expect(token1.accessToken).toBe(token2.accessToken);
            expect(httpClient.getRequestLog().length).toBe(tokenRequestCount); // No new request
        });

        it('should report valid token status correctly', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'mock-access-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: true,
            });

            // Assert - No token initially
            expect(authService.hasValidToken()).toBe(false);

            // Act
            await authService.getToken();

            // Assert - Token now exists
            expect(authService.hasValidToken()).toBe(true);
        });

        it('should invalidate token when explicitly cleared', async () => {
            // Arrange
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'first-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: false,
            });

            // Act - Get first token
            const token1 = await authService.getToken();
            expect(authService.hasValidToken()).toBe(true);

            // Invalidate
            authService.invalidateToken();
            expect(authService.hasValidToken()).toBe(false);

            // Setup second token response
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'second-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: true,
            });

            // Get new token
            const token2 = await authService.getToken();

            // Assert
            expect(token1.accessToken).toBe('first-token');
            expect(token2.accessToken).toBe('second-token');
        });
    });

    describe('Token Expiry', () => {
        it('should fetch new token when cached token is within refresh buffer', async () => {
            // Arrange - Auth service with short expiry
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'short-lived-token',
                    token_type: 'Bearer',
                    expires_in: 30, // 30 seconds - less than 60 second buffer
                },
                reusable: false,
            });

            // First call
            await authService.getToken();

            // Since token expires within buffer, hasValidToken should return false
            // and next getToken should fetch a new one
            expect(authService.hasValidToken()).toBe(false);

            // Setup second token
            httpClient.mockResponse('/oauth/token', {
                status: 200,
                data: {
                    access_token: 'new-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                },
                reusable: true,
            });

            // Second call should fetch new token
            const token = await authService.getToken();
            expect(token.accessToken).toBe('new-token');
        });
    });
});
