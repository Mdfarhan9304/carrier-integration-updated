# UPS Carrier Integration System

A production-quality TypeScript backend for carrier rate shopping, implementing UPS Rating API integration with extensible architecture.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Usage](#usage)
- [Running Tests](#running-tests)
- [Adding a New Carrier](#adding-a-new-carrier)
- [Error Handling](#error-handling)
- [Future Improvements](#future-improvements)

## Architecture

### Design Goals

1. **Carrier Agnostic Core** - Internal models (RateRequest, RateQuote) are carrier-neutral
2. **Plugin Architecture** - Carriers are self-contained modules implementing base interfaces
3. **Transparent Auth** - Token acquisition and refresh happen automatically
4. **Strong Typing** - Full TypeScript with Zod runtime validation
5. **Testability** - HTTP layer is abstracted for easy mocking

### Key Design Decisions

```
┌─────────────────────────────────────────────────────────────────┐
│                         Application                              │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │  CarrierRegistry  │                        │
│                    └─────────┬─────────┘                        │
│         ┌────────────────────┼────────────────────┐             │
│         ▼                    ▼                    ▼             │
│   ┌───────────┐        ┌───────────┐        ┌───────────┐       │
│   │    UPS    │        │   FedEx   │        │   USPS    │       │
│   │  Carrier  │        │  Carrier  │        │  Carrier  │       │
│   └─────┬─────┘        └───────────┘        └───────────┘       │
│         │                                                        │
│   ┌─────▼─────┐                                                 │
│   │  Rate     │◄──── Implements RateProvider interface          │
│   │  Provider │                                                 │
│   └─────┬─────┘                                                 │
│         │                                                        │
│   ┌─────▼─────┐                                                 │
│   │  Auth     │◄──── Implements AuthProvider interface          │
│   │  Service  │                                                 │
│   └─────┬─────┘                                                 │
│         │                                                        │
│   ┌─────▼─────┐                                                 │
│   │   HTTP    │◄──── MockHttpClient for tests                   │
│   │  Client   │                                                 │
│   └───────────┘                                                 │
└─────────────────────────────────────────────────────────────────┘
```

- **Interfaces over implementations** - All carriers implement `Carrier`, `RateProvider`, `AuthProvider`
- **Request/Response Transformers** - Each carrier has dedicated transformers isolating API-specific formats
- **Token Caching** - Reusable `TokenCache` with configurable refresh buffer
- **Structured Errors** - Specific error classes for each failure mode

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Run tests
npm test

# Build
npm run build
```

## Project Structure

```
ups-assignment/
├── src/
│   ├── domain/           # Core domain models
│   │   ├── models.ts     # RateRequest, RateQuote, Address, Package
│   │   └── schemas.ts    # Zod validation schemas
│   ├── carriers/         # Carrier abstractions & implementations
│   │   ├── interfaces.ts # Carrier, RateProvider, AuthProvider
│   │   ├── registry.ts   # CarrierRegistry
│   │   └── ups/          # UPS implementation
│   │       ├── auth.ts   # OAuth service
│   │       ├── rate-provider.ts
│   │       ├── transformer.ts
│   │       └── types.ts  # UPS-specific types
│   ├── http/             # HTTP client abstraction
│   │   └── client.ts     # MockHttpClient
│   ├── auth/             # Auth utilities
│   │   └── token-cache.ts
│   └── errors/           # Error classes
│       └── index.ts
├── tests/
│   └── integration/
│       ├── ups-auth.test.ts
│       ├── ups-rate.test.ts
│       └── error-handling.test.ts
├── package.json
├── tsconfig.json
├── jest.config.js
└── .env.example
```

## Usage

```typescript
import {
  CarrierRegistry,
  MockHttpClient,
  createUPSCarrierFactory,
  RateRequest,
} from './src';

// Setup
const httpClient = new MockHttpClient();
const registry = new CarrierRegistry(httpClient);

// Register UPS carrier
registry.register('UPS', createUPSCarrierFactory({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  tokenUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
  baseUrl: 'https://onlinetools.ups.com',
}));

// Create rate request
const request: RateRequest = {
  origin: {
    street1: '123 Main St',
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US',
  },
  destination: {
    street1: '456 Oak Ave',
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US',
  },
  packages: [{
    weight: { value: 10, unit: 'LBS' },
    dimensions: { length: 12, width: 10, height: 8, unit: 'IN' },
  }],
};

// Get rates
const ups = registry.get('UPS');
const quotes = await ups.rateProvider.getRates(request);

// Quotes are normalized - same format regardless of carrier
console.log(quotes[0].serviceName);  // "UPS Ground"
console.log(quotes[0].totalCharge);  // { amount: 15.50, currency: 'USD' }
```

## Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm run test:watch
```

### Test Coverage

The test suite covers:

1. **Authentication** (`ups-auth.test.ts`)
   - Token acquisition
   - Token caching (no duplicate requests)
   - Token refresh on expiry
   - Credential header format

2. **Rate Shopping** (`ups-rate.test.ts`)
   - Request payload construction
   - Response parsing to normalized quotes
   - Negotiated rates preference
   - Input validation

3. **Error Handling** (`error-handling.test.ts`)
   - 401 Authentication errors
   - 429 Rate limiting
   - 5xx Server errors
   - Request timeouts
   - Malformed JSON responses

## Adding a New Carrier

Adding a new carrier (e.g., FedEx) requires **zero changes** to existing code:

### 1. Create Carrier Directory

```bash
mkdir -p src/carriers/fedex
```

### 2. Define Carrier-Specific Types

```typescript
// src/carriers/fedex/types.ts
export interface FedExRateRequest {
  // FedEx-specific request format
}

export interface FedExRateResponse {
  // FedEx-specific response format
}
```

### 3. Implement Auth Service

```typescript
// src/carriers/fedex/auth.ts
import { AuthProvider, HttpClient } from '../interfaces';
import { AuthToken } from '../../domain/models';

export class FedExAuthService implements AuthProvider {
  async getToken(): Promise<AuthToken> {
    // FedEx OAuth implementation
  }
  
  invalidateToken(): void { /* ... */ }
  hasValidToken(): boolean { /* ... */ }
}
```

### 4. Implement Transformers

```typescript
// src/carriers/fedex/transformer.ts
import { RateRequest, RateQuote } from '../../domain/models';
import { FedExRateRequest, FedExRateResponse } from './types';

export function transformToFedExRequest(request: RateRequest): FedExRateRequest {
  // Convert internal model to FedEx format
}

export function transformFromFedExResponse(response: FedExRateResponse): RateQuote[] {
  // Convert FedEx response to normalized quotes
}
```

### 5. Implement Rate Provider

```typescript
// src/carriers/fedex/rate-provider.ts
import { RateProvider } from '../interfaces';
import { RateRequest, RateQuote } from '../../domain/models';

export class FedExRateProvider implements RateProvider {
  async getRates(request: RateRequest): Promise<RateQuote[]> {
    // Validate, transform, call API, transform response
  }
}
```

### 6. Create Carrier Factory

```typescript
// src/carriers/fedex/index.ts
import { Carrier, CarrierFactory, HttpClient } from '../interfaces';

export function createFedExCarrierFactory(config: FedExConfig): CarrierFactory {
  return (httpClient: HttpClient): Carrier => {
    return new FedExCarrier(config, httpClient);
  };
}
```

### 7. Register the Carrier

```typescript
import { createFedExCarrierFactory } from './carriers/fedex';

registry.register('FEDEX', createFedExCarrierFactory(fedexConfig));
```

## Error Handling

All errors extend `CarrierError` with structured information:

| Error Class | Status | When Thrown |
|------------|--------|-------------|
| `AuthenticationError` | 401 | Invalid credentials, expired token |
| `RateLimitError` | 429 | API rate limit exceeded |
| `CarrierApiError` | 5xx | Carrier server errors |
| `TimeoutError` | 408 | Request timed out |
| `MalformedResponseError` | 502 | Invalid JSON or missing fields |
| `ValidationError` | 400 | Invalid input data |
| `CarrierNotFoundError` | 404 | Carrier not registered |

```typescript
try {
  const quotes = await ups.rateProvider.getRates(request);
} catch (error) {
  if (error instanceof RateLimitError) {
    console.log(`Retry after ${error.retryAfter} seconds`);
  } else if (error instanceof ValidationError) {
    console.log('Invalid fields:', error.validationErrors);
  }
}
```

## Future Improvements

With more time, the following enhancements could be made:

1. **Real HTTP Client** - Implement actual HTTP client with axios/fetch
2. **Retry Logic** - Automatic retries with exponential backoff
3. **Circuit Breaker** - Prevent cascading failures
4. **Caching** - Cache rate quotes for identical requests
5. **Logging** - Structured logging with correlation IDs
6. **Metrics** - Track API latency, error rates, cache hits
7. **Additional Operations** - Labels, tracking, address validation
8. **Rate Limiting** - Client-side rate limiting per carrier
9. **Webhook Support** - Tracking status webhooks
10. **Multi-Carrier Aggregation** - Parallel calls with best-rate selection

## License

MIT
