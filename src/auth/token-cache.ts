import { AuthToken } from '../domain/models';

export interface TokenCacheConfig {
    refreshBufferSeconds?: number;
}

export class TokenCache {
    private cachedToken: AuthToken | null = null;
    private readonly refreshBufferSeconds: number;

    constructor(config: TokenCacheConfig = {}) {
        this.refreshBufferSeconds = config.refreshBufferSeconds ?? 300;
    }

    get(): AuthToken | null {
        if (!this.cachedToken) {
            return null;
        }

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
    }

    hasValidToken(): boolean {
        return this.get() !== null;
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
