# UPS Carrier Integration System

A production-quality TypeScript backend for carrier rate shopping, implementing UPS Rating API integration with extensible architecture.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Enhancements](#enhancements)
- [Usage](#usage)
- [Running Tests](#running-tests)
- [Adding a New Carrier](#adding-a-new-carrier)
- [Error Handling](#error-handling)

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

# Run CLI demo
npm run demo

# Build
npm run build
```

## Project Structure

```
ups-assignment/
├── src/
│   ├── domain/           # Core domain models
│   │   ├── models.ts     # RateRequest, RateQuote, Address, Package
│   │   ├── schemas.ts    # Zod validation schemas
│   │   └── mappers.ts    # RateMapper interface
│   ├── carriers/         # Carrier abstractions & implementations
│   │   ├── interfaces.ts # Carrier, RateProvider, AuthProvider
│   │   ├── registry.ts   # CarrierRegistry
│   │   └── ups/          # UPS implementation
│   │       ├── auth.ts   # OAuth service
│   │       ├── rate-provider.ts
│   │       ├── transformer.ts  # UPSRateMapper
│   │       ├── schemas.ts      # Zod response validation
│   │       └── types.ts  # UPS-specific types
│   ├── http/             # HTTP client abstraction
│   │   └── client.ts     # MockHttpClient
│   ├── auth/             # Auth utilities
│   │   └── token-cache.ts  # Concurrency-safe cache
│   └── errors/           # Error classes
│       └── index.ts      # Typed errors with retryable flag
├── tests/
│   └── integration/
│       ├── ups-auth.test.ts
│       ├── ups-rate.test.ts
│       ├── ups-validation.test.ts
│       ├── token-concurrency.test.ts
│       └── error-handling.test.ts
├── demo.ts               # CLI demo
├── package.json
├── tsconfig.json
├── jest.config.js
└── .env.example
```

## Enhancements

The following production-quality enhancements have been implemented:

### 1. Zod Runtime Validation

All API responses are validated at runtime using Zod schemas, replacing unsafe type assertions.

```typescript
// src/carriers/ups/schemas.ts
export const upsRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: upsResponseStatusSchema,
    }),
    RatedShipment: z.array(upsRatedShipmentSchema).optional(),
  }),
});

// Usage in rate-provider.ts
const parsed = upsRateResponseSchema.safeParse(response.data);
if (!parsed.success) {
  throw new MalformedResponseError('Invalid response', {
    validationErrors: parsed.error.errors
  });
}
```

### 2. Explicit Domain Mappers

Formal `RateMapper` interface for type-safe transformations between domain and carrier formats.

```typescript
// src/domain/mappers.ts
export interface RateMapper<TCarrierRequest, TCarrierResponse> {
  fromDomain(request: RateRequest): TCarrierRequest;
  toDomain(response: TCarrierResponse): RateQuote[];
}

// src/carriers/ups/transformer.ts
export class UPSRateMapper implements RateMapper<UPSRateRequest, UPSRateResponse> {
  fromDomain(request: RateRequest): UPSRateRequest { ... }
  toDomain(response: UPSRateResponse): RateQuote[] { ... }
}
```

### 3. Token Concurrency Safety

Promise-based mutex pattern prevents thundering herd on concurrent token requests.

```typescript
// src/auth/token-cache.ts
async getOrRefresh(fetchFn: () => Promise<AuthToken>): Promise<AuthToken> {
  if (this.refreshPromise) return this.refreshPromise;  // Reuse in-flight
  this.refreshPromise = this.executeRefresh(fetchFn);
  try {
    return await this.refreshPromise;
  } finally {
    this.refreshPromise = null;
  }
}
```

### 4. Retry on 401

Automatic token refresh and retry on authentication failure.

```typescript
// src/carriers/ups/rate-provider.ts
async getRates(request: RateRequest): Promise<RateQuote[]> {
  try {
    const token = await this.authService.getToken();
    return await this.callRatingAPI(request, token);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      this.authService.invalidateToken();
      const freshToken = await this.authService.getToken();
      return await this.callRatingAPI(request, freshToken);
    }
    throw error;
  }
}
```

### 5. Retryable Error Flag

All errors have a `retryable` boolean for smart retry decisions.

```typescript
// src/errors/index.ts
export class CarrierError extends Error {
  public readonly retryable: boolean;
}

// Retryable: RateLimitError, CarrierApiError, TimeoutError
// Not retryable: AuthenticationError, ValidationError, MalformedResponseError
```

### 6. CLI Demo

Interactive demo to showcase rate shopping.

```bash
npm run demo

# Output:
# ┌────────────────────────┬───────────┬────────────┐
# │ Service                │ Cost      │ Transit    │
# ├────────────────────────┼───────────┼────────────┤
# │ UPS Ground             │ $25.99    │ 5 days     │
# │ UPS 2nd Day Air        │ $45.50    │ 2 days     │
# │ UPS Next Day Air       │ $78.25    │ 1 days     │
# └────────────────────────┴───────────┴────────────┘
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
# Run all tests (43 tests)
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
   - 401 Authentication errors with retry
   - 429 Rate limiting
   - 5xx Server errors
   - Request timeouts
   - Malformed JSON responses

4. **Validation** (`ups-validation.test.ts`)
   - Zod schema validation errors
   - MalformedResponseError with validation details

5. **Concurrency** (`token-concurrency.test.ts`)
   - Concurrent token requests coalesce
   - Refresh status tracking

## Adding a New Carrier

Adding a new carrier (e.g., FedEx) requires **zero changes** to existing code:

```bash
mkdir -p src/carriers/fedex
```

Create these files implementing the standard interfaces:

1. `types.ts` - Carrier-specific types
2. `schemas.ts` - Zod validation schemas
3. `auth.ts` - Implements `AuthProvider`
4. `transformer.ts` - Implements `RateMapper`
5. `rate-provider.ts` - Implements `RateProvider`
6. `index.ts` - Factory function

Then register:

```typescript
registry.register('FEDEX', createFedExCarrierFactory(config));
```

## Error Handling

All errors extend `CarrierError` with structured information:

| Error Class | Status | Retryable | When Thrown |
|------------|--------|-----------|-------------|
| `AuthenticationError` | 401 | ❌ | Invalid credentials |
| `RateLimitError` | 429 | ✅ | API rate limit exceeded |
| `CarrierApiError` | 5xx | ✅ | Carrier server errors |
| `TimeoutError` | 408 | ✅ | Request timed out |
| `MalformedResponseError` | 502 | ❌ | Invalid JSON or schema |
| `ValidationError` | 400 | ❌ | Invalid input data |
| `CarrierNotFoundError` | 404 | ❌ | Carrier not registered |

```typescript
try {
  const quotes = await ups.rateProvider.getRates(request);
} catch (error) {
  if (error.retryable) {
    // Implement retry logic
  }
  if (error instanceof RateLimitError) {
    console.log(`Retry after ${error.retryAfter} seconds`);
  }
}
```

## License

MIT
