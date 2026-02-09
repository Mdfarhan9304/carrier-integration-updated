import { TokenCache } from '../../src/auth/token-cache';
import { AuthToken } from '../../src/domain/models';

describe('Token Cache Concurrency', () => {
    let tokenCache: TokenCache;
    let fetchCount: number;

    const createToken = (): AuthToken => ({
        accessToken: `token-${fetchCount}`,
        tokenType: 'Bearer',
        expiresIn: 3600,
        expiresAt: new Date(Date.now() + 3600 * 1000),
    });

    beforeEach(() => {
        tokenCache = new TokenCache({ refreshBufferSeconds: 300 });
        fetchCount = 0;
    });

    it('should only call fetch once for concurrent requests', async () => {
        const fetchFn = jest.fn(async () => {
            fetchCount++;
            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 50));
            return createToken();
        });

        // Fire multiple concurrent requests
        const promises = [
            tokenCache.getOrRefresh(fetchFn),
            tokenCache.getOrRefresh(fetchFn),
            tokenCache.getOrRefresh(fetchFn),
        ];

        const results = await Promise.all(promises);

        // All should get the same token
        expect(results[0].accessToken).toBe(results[1].accessToken);
        expect(results[1].accessToken).toBe(results[2].accessToken);

        // Fetch should only be called once
        expect(fetchFn).toHaveBeenCalledTimes(1);
    });

    it('should return cached token without fetching', async () => {
        const token = createToken();
        tokenCache.set(token);

        const fetchFn = jest.fn(async () => createToken());
        const result = await tokenCache.getOrRefresh(fetchFn);

        expect(result.accessToken).toBe(token.accessToken);
        expect(fetchFn).not.toHaveBeenCalled();
    });

    it('should report refresh status correctly', async () => {
        const fetchFn = jest.fn(async () => {
            await new Promise(resolve => setTimeout(resolve, 100));
            return createToken();
        });

        expect(tokenCache.isRefreshing()).toBe(false);

        const promise = tokenCache.getOrRefresh(fetchFn);
        expect(tokenCache.isRefreshing()).toBe(true);

        await promise;
        expect(tokenCache.isRefreshing()).toBe(false);
    });

    it('should allow new fetch after previous completes', async () => {
        const fetchFn = jest.fn(async () => {
            fetchCount++;
            return createToken();
        });

        await tokenCache.getOrRefresh(fetchFn);
        tokenCache.clear();
        await tokenCache.getOrRefresh(fetchFn);

        expect(fetchFn).toHaveBeenCalledTimes(2);
    });
});
