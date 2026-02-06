import { RateRequest, RateQuote, AuthToken } from '../domain/models';

export interface CarrierConfig {
    carrierId: string;
    carrierName: string;
    baseUrl: string;
    timeoutMs?: number;
    [key: string]: unknown;
}

export interface RateProvider {
    getRates(request: RateRequest): Promise<RateQuote[]>;
}

export interface AuthProvider {
    getToken(): Promise<AuthToken>;
    invalidateToken(): void;
    hasValidToken(): boolean;
}

export interface HttpResponse<T = unknown> {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    data: T;
}

export interface HttpRequestOptions {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    headers?: Record<string, string>;
    body?: unknown;
    timeoutMs?: number;
}

export interface HttpClient {
    request<T = unknown>(options: HttpRequestOptions): Promise<HttpResponse<T>>;
}

export interface Carrier {
    readonly config: CarrierConfig;
    readonly rateProvider: RateProvider;
    readonly authProvider: AuthProvider;
}

export type CarrierFactory = (httpClient: HttpClient) => Carrier;
