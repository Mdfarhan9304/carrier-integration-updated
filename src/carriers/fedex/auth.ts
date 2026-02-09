import { AuthProvider, HttpClient } from '../interfaces';

export class FedExAuthService implements AuthProvider {
    constructor(private httpClient: HttpClient) { }

    async getToken() {
        // FedEx auth logic here
        return {
            accessToken: 'fedex-token',
            expiresAt: new Date(Date.now() + 3600 * 1000),
        };
    }

    invalidateToken() { }
    hasValidToken() {
        return true;
    }
}
