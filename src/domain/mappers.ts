// Domain Mapper Interfaces

import { RateRequest, RateQuote } from './models';

// Maps domain request to carrier format
export interface RequestMapper<TCarrierRequest> {
    fromDomain(domainRequest: RateRequest): TCarrierRequest;
}

// Maps carrier response to domain
export interface ResponseMapper<TCarrierResponse> {
    toDomain(carrierResponse: TCarrierResponse): RateQuote[];
}

// Combined request + response mapper
export interface RateMapper<TCarrierRequest, TCarrierResponse>
    extends RequestMapper<TCarrierRequest>, ResponseMapper<TCarrierResponse> { }
