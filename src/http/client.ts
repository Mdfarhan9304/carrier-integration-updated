/**
 * HTTP Client Implementation
 * 
 * Provides both a mock client for testing and interface for real implementations.
 */

import {
    HttpClient,
    HttpRequestOptions,
    HttpResponse,
} from '../carriers/interfaces';
import {
    TimeoutError,
    CarrierApiError,
    RateLimitError,
    AuthenticationError,
    MalformedResponseError,
} from '../errors';

/**
 * Mock HTTP client for testing
 * 
 * Allows registering mock responses for specific URL patterns.
 */
export class MockHttpClient implements HttpClient {
    private mockResponses: Map<string, MockResponseConfig[]> = new Map();
    private requestLog: HttpRequestOptions[] = [];

    /**
     * Register a mock response for a URL pattern
     */
    mockResponse(urlPattern: string, response: MockResponseConfig): void {
        const existing = this.mockResponses.get(urlPattern) || [];
        existing.push(response);
        this.mockResponses.set(urlPattern, existing);
    }

    /**
     * Clear all mock responses
     */
    clearMocks(): void {
        this.mockResponses.clear();
        this.requestLog = [];
    }

    /**
     * Get all requests that were made
     */
    getRequestLog(): HttpRequestOptions[] {
        return [...this.requestLog];
    }

    /**
     * Get the last request that was made
     */
    getLastRequest(): HttpRequestOptions | undefined {
        return this.requestLog[this.requestLog.length - 1];
    }

    async request<T = unknown>(options: HttpRequestOptions): Promise<HttpResponse<T>> {
        // Log the request
        this.requestLog.push({ ...options });

        // Find matching mock response
        for (const [pattern, responses] of this.mockResponses.entries()) {
            if (options.url.includes(pattern)) {
                const response = responses.shift();
                if (!response) continue;

                // Re-add for reusable mocks
                if (response.reusable) {
                    responses.push(response);
                }

                // Simulate delay
                if (response.delayMs) {
                    await new Promise((resolve) => setTimeout(resolve, response.delayMs));
                }

                // Simulate timeout
                if (response.shouldTimeout) {
                    throw new TimeoutError('Request timed out', {
                        timeoutMs: options.timeoutMs || 30000,
                    });
                }

                // Handle different status codes
                const status = response.status || 200;

                if (status === 401) {
                    throw new AuthenticationError(
                        response.errorMessage || 'Authentication failed'
                    );
                }

                if (status === 429) {
                    throw new RateLimitError(
                        response.errorMessage || 'Rate limit exceeded',
                        { retryAfter: response.retryAfter }
                    );
                }

                if (status >= 500) {
                    throw new CarrierApiError(
                        response.errorMessage || 'Carrier API error',
                        { statusCode: status }
                    );
                }

                // Check for malformed response
                if (response.malformedJson) {
                    throw new MalformedResponseError('Failed to parse response JSON', {
                        responseBody: response.malformedJson,
                    });
                }

                return {
                    status,
                    statusText: response.statusText || 'OK',
                    headers: response.headers || {},
                    data: response.data as T,
                };
            }
        }

        // No mock found - return 404
        throw new CarrierApiError(`No mock response configured for ${options.url}`, {
            statusCode: 404,
        });
    }
}

/**
 * Configuration for a mock response
 */
export interface MockResponseConfig {
    status?: number;
    statusText?: string;
    headers?: Record<string, string>;
    data?: unknown;
    delayMs?: number;
    shouldTimeout?: boolean;
    errorMessage?: string;
    retryAfter?: number;
    malformedJson?: string;
    reusable?: boolean;
}
