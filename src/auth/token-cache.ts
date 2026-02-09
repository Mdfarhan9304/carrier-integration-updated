import { AuthToken } from '../domain/models';

export interface TokenCacheConfig {
    refreshBufferSeconds?: number;
}

// Concurrency-safe token cache
export class TokenCache {
    private cachedToken: AuthToken | null = null;
    private readonly refreshBufferSeconds: number;
    private refreshPromise: Promise<AuthToken> | null = null;

    constructor(config: TokenCacheConfig = {}) {
        this.refreshBufferSeconds = config.refreshBufferSeconds ?? 300;
    }

    get(): AuthToken | null {
        if (!this.cachedToken) return null;
        if (this.isExpired(this.cachedToken)) {
            this.cachedToken = null;
            return null;
        }
        return this.cachedToken;
    }

    set(token: AuthToken): void {
        this.cachedToken = token;
    }

    clear(): void {
        this.cachedToken = null;
        this.refreshPromise = null;
    }

    hasValidToken(): boolean {
        return this.get() !== null;
    }

    // Get token, refresh if needed (mutex pattern)
    async getOrRefresh(fetchFn: () => Promise<AuthToken>): Promise<AuthToken> {
        const cached = this.get();
        if (cached) return cached;

        if (this.refreshPromise) return this.refreshPromise;

        this.refreshPromise = this.executeRefresh(fetchFn);

        try {
            return await this.refreshPromise;
        } finally {
            this.refreshPromise = null;
        }
    }

    isRefreshing(): boolean {
        return this.refreshPromise !== null;
    }

    private async executeRefresh(fetchFn: () => Promise<AuthToken>): Promise<AuthToken> {
        const token = await fetchFn();
        this.set(token);
        return token;
    }

    private isExpired(token: AuthToken): boolean {
        const now = new Date();
        const bufferMs = this.refreshBufferSeconds * 1000;
        const expiresAtWithBuffer = new Date(token.expiresAt.getTime() - bufferMs);
        return now >= expiresAtWithBuffer;
    }

    getTimeUntilExpiry(): number {
        const token = this.cachedToken;
        if (!token) return 0;
        const now = new Date();
        const diffMs = token.expiresAt.getTime() - now.getTime();
        return Math.max(0, Math.floor(diffMs / 1000));
    }
}
