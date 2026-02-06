/**
 * UPS Authentication Service
 * 
 * Implements OAuth 2.0 Client Credentials flow for UPS API.
 * Handles token acquisition, caching, and automatic refresh.
 */

import { AuthProvider, HttpClient } from '../interfaces';
import { AuthToken } from '../../domain/models';
import { TokenCache } from '../../auth/token-cache';
import { AuthenticationError } from '../../errors';
import { UPSTokenResponse } from './types';

export interface UPSAuthConfig {
    clientId: string;
    clientSecret: string;
    tokenUrl: string;
    refreshBufferSeconds?: number;
}

/**
 * UPS OAuth 2.0 authentication service
 */
export class UPSAuthService implements AuthProvider {
    private readonly tokenCache: TokenCache;
    private readonly config: UPSAuthConfig;
    private readonly httpClient: HttpClient;

    constructor(config: UPSAuthConfig, httpClient: HttpClient) {
        this.config = config;
        this.httpClient = httpClient;
        this.tokenCache = new TokenCache({
            refreshBufferSeconds: config.refreshBufferSeconds,
        });
    }

    /** Get a valid access token (from cache or fresh) */
    async getToken(): Promise<AuthToken> {
        const cachedToken = this.tokenCache.get();
        if (cachedToken) {
            return cachedToken;
        }

        const token = await this.fetchToken();
        this.tokenCache.set(token);
        return token;
    }

    invalidateToken(): void {
        this.tokenCache.clear();
    }

    hasValidToken(): boolean {
        return this.tokenCache.hasValidToken();
    }

    private async fetchToken(): Promise<AuthToken> {
        try {
            const credentials = Buffer.from(
                `${this.config.clientId}:${this.config.clientSecret}`
            ).toString('base64');

            const response = await this.httpClient.request<UPSTokenResponse>({
                method: 'POST',
                url: this.config.tokenUrl,
                headers: {
                    'Authorization': `Basic ${credentials}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: 'grant_type=client_credentials',
            });

            const data = response.data;

            if (!data.access_token || !data.expires_in) {
                throw new AuthenticationError(
                    'Invalid token response from UPS',
                    'UPS'
                );
            }

            const expiresAt = new Date(Date.now() + data.expires_in * 1000);

            return {
                accessToken: data.access_token,
                tokenType: data.token_type || 'Bearer',
                expiresIn: data.expires_in,
                expiresAt,
                scope: data.scope,
            };
        } catch (error) {
            if (error instanceof AuthenticationError) {
                throw error;
            }
            throw new AuthenticationError(
                `Failed to authenticate with UPS: ${(error as Error).message}`,
                'UPS',
                error as Error
            );
        }
    }
}
