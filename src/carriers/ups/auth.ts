// UPS OAuth 2.0 Auth Service

import { AuthProvider, HttpClient } from '../interfaces';
import { AuthToken } from '../../domain/models';
import { TokenCache } from '../../auth/token-cache';
import { AuthenticationError } from '../../errors';
import { UPSTokenResponse } from './types';
import { upsTokenResponseSchema } from './schemas';

export interface UPSAuthConfig {
    clientId: string;
    clientSecret: string;
    tokenUrl: string;
    refreshBufferSeconds?: number;
}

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

    // Get token (concurrency-safe)
    async getToken(): Promise<AuthToken> {
        return this.tokenCache.getOrRefresh(() => this.fetchToken());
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

            const response = await this.httpClient.request<unknown>({
                method: 'POST',
                url: this.config.tokenUrl,
                headers: {
                    'Authorization': `Basic ${credentials}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: 'grant_type=client_credentials',
            });

            const parseResult = upsTokenResponseSchema.safeParse(response.data);

            if (!parseResult.success) {
                throw new AuthenticationError('Invalid token response', 'UPS');
            }

            const data = parseResult.data;
            const expiresAt = new Date(Date.now() + data.expires_in * 1000);

            return {
                accessToken: data.access_token,
                tokenType: data.token_type || 'Bearer',
                expiresIn: data.expires_in,
                expiresAt,
                scope: data.scope,
            };
        } catch (error) {
            if (error instanceof AuthenticationError) throw error;
            throw new AuthenticationError(
                `UPS auth failed: ${(error as Error).message}`,
                'UPS',
                error as Error
            );
        }
    }
}
