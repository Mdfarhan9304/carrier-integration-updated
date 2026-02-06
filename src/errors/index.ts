/**
 * Error Classes for Carrier Integration System
 * 
 * Structured, meaningful errors for various failure scenarios.
 */

/**
 * Base error class for all carrier-related errors
 */
export class CarrierError extends Error {
    public readonly code: string;
    public readonly carrier?: string;
    public readonly statusCode?: number;
    public readonly originalError?: Error;

    constructor(
        message: string,
        options: {
            code: string;
            carrier?: string;
            statusCode?: number;
            originalError?: Error;
        }
    ) {
        super(message);
        this.name = 'CarrierError';
        this.code = options.code;
        this.carrier = options.carrier;
        this.statusCode = options.statusCode;
        this.originalError = options.originalError;

        // Maintains proper stack trace for where error was thrown
        Error.captureStackTrace(this, this.constructor);
    }

    toJSON() {
        return {
            name: this.name,
            message: this.message,
            code: this.code,
            carrier: this.carrier,
            statusCode: this.statusCode,
        };
    }
}

/**
 * Authentication failure (401)
 */
export class AuthenticationError extends CarrierError {
    constructor(message: string, carrier?: string, originalError?: Error) {
        super(message, {
            code: 'AUTH_FAILED',
            carrier,
            statusCode: 401,
            originalError,
        });
        this.name = 'AuthenticationError';
    }
}

/**
 * Rate limiting error (429)
 */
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
        });
        this.name = 'RateLimitError';
        this.retryAfter = options.retryAfter;
    }
}

/**
 * Carrier API error (5xx)
 */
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
        });
        this.name = 'CarrierApiError';
    }
}

/**
 * Input validation error
 */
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

/**
 * Request timeout error
 */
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
        });
        this.name = 'TimeoutError';
        this.timeoutMs = options.timeoutMs;
    }
}

/**
 * Malformed response from carrier
 */
export class MalformedResponseError extends CarrierError {
    public readonly responseBody?: string;

    constructor(
        message: string,
        options: {
            carrier?: string;
            responseBody?: string;
            originalError?: Error;
        } = {}
    ) {
        super(message, {
            code: 'MALFORMED_RESPONSE',
            carrier: options.carrier,
            statusCode: 502,
            originalError: options.originalError,
        });
        this.name = 'MalformedResponseError';
        this.responseBody = options.responseBody;
    }
}

/**
 * Carrier not found in registry
 */
export class CarrierNotFoundError extends CarrierError {
    constructor(carrierName: string) {
        super(`Carrier '${carrierName}' is not registered`, {
            code: 'CARRIER_NOT_FOUND',
            carrier: carrierName,
            statusCode: 404,
        });
        this.name = 'CarrierNotFoundError';
    }
}
