// Carrier Error Classes

// Base carrier error
export class CarrierError extends Error {
    public readonly code: string;
    public readonly carrier?: string;
    public readonly statusCode?: number;
    public readonly originalError?: Error;
    public readonly retryable: boolean;

    constructor(
        message: string,
        options: {
            code: string;
            carrier?: string;
            statusCode?: number;
            originalError?: Error;
            retryable?: boolean;
        }
    ) {
        super(message);
        this.name = 'CarrierError';
        this.code = options.code;
        this.carrier = options.carrier;
        this.statusCode = options.statusCode;
        this.originalError = options.originalError;
        this.retryable = options.retryable ?? false;
        Error.captureStackTrace(this, this.constructor);
    }

    toJSON() {
        return {
            name: this.name,
            message: this.message,
            code: this.code,
            carrier: this.carrier,
            statusCode: this.statusCode,
            retryable: this.retryable,
        };
    }
}

// Auth failure (401)
export class AuthenticationError extends CarrierError {
    constructor(message: string, carrier?: string, originalError?: Error) {
        super(message, {
            code: 'AUTH_FAILED',
            carrier,
            statusCode: 401,
            originalError,
            retryable: false,
        });
        this.name = 'AuthenticationError';
    }
}

// Rate limit (429)
export class RateLimitError extends CarrierError {
    public readonly retryAfter?: number;

    constructor(
        message: string,
        options: {
            carrier?: string;
            retryAfter?: number;
            originalError?: Error;
        } = {}
    ) {
        super(message, {
            code: 'RATE_LIMITED',
            carrier: options.carrier,
            statusCode: 429,
            originalError: options.originalError,
            retryable: true,
        });
        this.name = 'RateLimitError';
        this.retryAfter = options.retryAfter;
    }
}

// Server error (5xx)
export class CarrierApiError extends CarrierError {
    constructor(
        message: string,
        options: {
            carrier?: string;
            statusCode?: number;
            originalError?: Error;
        } = {}
    ) {
        super(message, {
            code: 'CARRIER_API_ERROR',
            carrier: options.carrier,
            statusCode: options.statusCode ?? 500,
            originalError: options.originalError,
            retryable: true,
        });
        this.name = 'CarrierApiError';
    }
}

// Input validation error
export class ValidationError extends CarrierError {
    public readonly validationErrors: ValidationErrorDetail[];

    constructor(
        message: string,
        validationErrors: ValidationErrorDetail[] = [],
        originalError?: Error
    ) {
        super(message, {
            code: 'VALIDATION_ERROR',
            statusCode: 400,
            originalError,
            retryable: false,
        });
        this.name = 'ValidationError';
        this.validationErrors = validationErrors;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            validationErrors: this.validationErrors,
        };
    }
}

export interface ValidationErrorDetail {
    field: string;
    message: string;
    code?: string;
}

// Request timeout
export class TimeoutError extends CarrierError {
    public readonly timeoutMs: number;

    constructor(
        message: string,
        options: {
            carrier?: string;
            timeoutMs: number;
            originalError?: Error;
        }
    ) {
        super(message, {
            code: 'TIMEOUT',
            carrier: options.carrier,
            statusCode: 408,
            originalError: options.originalError,
            retryable: true,
        });
        this.name = 'TimeoutError';
        this.timeoutMs = options.timeoutMs;
    }
}

// Bad response format
export class MalformedResponseError extends CarrierError {
    public readonly responseBody?: string;
    public readonly validationErrors?: ValidationErrorDetail[];

    constructor(
        message: string,
        options: {
            carrier?: string;
            responseBody?: string;
            validationErrors?: ValidationErrorDetail[];
            originalError?: Error;
        } = {}
    ) {
        super(message, {
            code: 'MALFORMED_RESPONSE',
            carrier: options.carrier,
            statusCode: 502,
            originalError: options.originalError,
            retryable: false,
        });
        this.name = 'MalformedResponseError';
        this.responseBody = options.responseBody;
        this.validationErrors = options.validationErrors;
    }
}

// Carrier not found
export class CarrierNotFoundError extends CarrierError {
    constructor(carrierName: string) {
        super(`Carrier '${carrierName}' is not registered`, {
            code: 'CARRIER_NOT_FOUND',
            carrier: carrierName,
            statusCode: 404,
            retryable: false,
        });
        this.name = 'CarrierNotFoundError';
    }
}
