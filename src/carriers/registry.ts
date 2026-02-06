import { Carrier, CarrierFactory, HttpClient } from './interfaces';
import { CarrierNotFoundError } from '../errors';

export class CarrierRegistry {
    private carriers: Map<string, Carrier> = new Map();
    private factories: Map<string, CarrierFactory> = new Map();

    constructor(private readonly httpClient: HttpClient) { }

    register(carrierId: string, factory: CarrierFactory): void {
        const normalizedId = carrierId.toUpperCase();
        this.factories.set(normalizedId, factory);
        this.carriers.delete(normalizedId);
    }

    get(carrierId: string): Carrier {
        const normalizedId = carrierId.toUpperCase();

        if (this.carriers.has(normalizedId)) {
            return this.carriers.get(normalizedId)!;
        }

        const factory = this.factories.get(normalizedId);
        if (!factory) {
            throw new CarrierNotFoundError(carrierId);
        }

        const carrier = factory(this.httpClient);
        this.carriers.set(normalizedId, carrier);
        return carrier;
    }

    has(carrierId: string): boolean {
        return this.factories.has(carrierId.toUpperCase());
    }

    getRegisteredCarriers(): string[] {
        return Array.from(this.factories.keys());
    }

    async getRatesFromAll(request: import('../domain/models').RateRequest): Promise<import('../domain/models').RateQuote[]> {
        const carrierIds = this.getRegisteredCarriers();
        const allRates: import('../domain/models').RateQuote[] = [];
        const errors: Error[] = [];

        await Promise.all(
            carrierIds.map(async (carrierId) => {
                try {
                    const carrier = this.get(carrierId);
                    const rates = await carrier.rateProvider.getRates(request);
                    allRates.push(...rates);
                } catch (error) {
                    errors.push(error as Error);
                }
            })
        );

        return allRates;
    }
}
