#!/usr/bin/env npx ts-node

// CLI Demo - Rate Shopping

import { MockHttpClient } from './src/http/client';
import { UPSRateProvider } from './src/carriers/ups/rate-provider';
import { RateRequest } from './src/domain/models';

async function main() {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  📦 Carrier Integration Demo - UPS Rate Shopping');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const httpClient = new MockHttpClient();

    httpClient.mockResponse('/oauth/token', {
        status: 200,
        data: { access_token: 'demo-token', token_type: 'Bearer', expires_in: 3600 },
        reusable: true,
    });

    httpClient.mockResponse('/api/rating', {
        status: 200,
        data: {
            RateResponse: {
                Response: { ResponseStatus: { Code: '1', Description: 'Success' } },
                RatedShipment: [
                    {
                        Service: { Code: '03', Description: 'UPS Ground' },
                        TotalCharges: { MonetaryValue: '25.99', CurrencyCode: 'USD' },
                        TransportationCharges: { MonetaryValue: '22.50', CurrencyCode: 'USD' },
                        ServiceOptionsCharges: { MonetaryValue: '3.49', CurrencyCode: 'USD' },
                        BillingWeight: { Weight: '10', UnitOfMeasurement: { Code: 'LBS' } },
                        GuaranteedDelivery: { BusinessDaysInTransit: '5' },
                    },
                    {
                        Service: { Code: '02', Description: 'UPS 2nd Day Air' },
                        TotalCharges: { MonetaryValue: '45.50', CurrencyCode: 'USD' },
                        TransportationCharges: { MonetaryValue: '40.00', CurrencyCode: 'USD' },
                        ServiceOptionsCharges: { MonetaryValue: '5.50', CurrencyCode: 'USD' },
                        BillingWeight: { Weight: '10', UnitOfMeasurement: { Code: 'LBS' } },
                        GuaranteedDelivery: { BusinessDaysInTransit: '2' },
                    },
                    {
                        Service: { Code: '01', Description: 'UPS Next Day Air' },
                        TotalCharges: { MonetaryValue: '78.25', CurrencyCode: 'USD' },
                        TransportationCharges: { MonetaryValue: '70.00', CurrencyCode: 'USD' },
                        ServiceOptionsCharges: { MonetaryValue: '8.25', CurrencyCode: 'USD' },
                        BillingWeight: { Weight: '10', UnitOfMeasurement: { Code: 'LBS' } },
                        GuaranteedDelivery: { BusinessDaysInTransit: '1' },
                    },
                ],
            },
        },
    });

    const rateProvider = new UPSRateProvider({
        clientId: 'demo-client',
        clientSecret: 'demo-secret',
        tokenUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
        baseUrl: 'https://onlinetools.ups.com',
    }, httpClient);

    const request: RateRequest = {
        origin: { street1: '123 Main St', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
        destination: { street1: '456 Oak Ave', city: 'Los Angeles', state: 'CA', postalCode: '90001', country: 'US' },
        packages: [{ weight: { value: 10, unit: 'LBS' }, dimensions: { length: 12, width: 10, height: 8, unit: 'IN' } }],
    };

    console.log('📍 Origin:      New York, NY 10001');
    console.log('📍 Destination: Los Angeles, CA 90001');
    console.log('📦 Package:     10 lbs, 12x10x8 in\n');
    console.log('Fetching rates...\n');

    try {
        const quotes = await rateProvider.getRates(request);

        console.log('┌────────────────────────┬───────────┬────────────┐');
        console.log('│ Service                │ Cost      │ Transit    │');
        console.log('├────────────────────────┼───────────┼────────────┤');

        for (const quote of quotes) {
            const service = quote.serviceName.padEnd(22);
            const cost = `$${quote.totalCharge.amount.toFixed(2)}`.padEnd(9);
            const transit = quote.transitDays ? `${quote.transitDays} days` : 'N/A';
            console.log(`│ ${service} │ ${cost} │ ${transit.padEnd(10)} │`);
        }

        console.log('└────────────────────────┴───────────┴────────────┘\n');
        console.log(`✅ Found ${quotes.length} rate options`);
    } catch (error) {
        console.error('❌ Error:', (error as Error).message);
    }
}

main().catch(console.error);
