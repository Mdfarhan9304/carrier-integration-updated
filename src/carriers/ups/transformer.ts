// UPS Rate Mapper

import {
    RateRequest,
    RateQuote,
    Address,
    Package,
    ServiceLevel,
    ChargeType,
    ChargeBreakdown,
} from '../../domain/models';
import { RateMapper } from '../../domain/mappers';
import {
    UPSRateRequest,
    UPSRateResponse,
    UPSAddressType,
    UPSPackage,
    UPSRatedShipment,
    UPS_SERVICE_CODES,
    UPS_CHARGE_CODES,
    UPSShipper,
    UPSShipTo,
    UPSShipFrom,
} from './types';

// Implements RateMapper interface
export class UPSRateMapper implements RateMapper<UPSRateRequest, UPSRateResponse> {

    fromDomain(request: RateRequest): UPSRateRequest {
        const shipper = this.transformToUPSShipper(request.origin);
        const shipTo = this.transformToUPSShipTo(request.destination);
        const shipFrom = this.transformToUPSShipFrom(request.origin);
        const packages = request.packages.map(pkg => this.transformToUPSPackage(pkg));

        const upsRequest: UPSRateRequest = {
            RateRequest: {
                Request: {
                    RequestOption: 'Shop',
                    TransactionReference: request.requestId
                        ? { CustomerContext: request.requestId }
                        : undefined,
                },
                PickupType: { Code: '01', Description: 'Daily Pickup' },
                CustomerClassification: { Code: '00', Description: 'Rates Associated with Shipper Number' },
                Shipment: {
                    Shipper: shipper,
                    ShipTo: shipTo,
                    ShipFrom: shipFrom,
                    Package: packages,
                },
            },
        };

        if (request.includeNegotiatedRates) {
            upsRequest.RateRequest.Shipment.ShipmentRatingOptions = { NegotiatedRatesIndicator: '' };
        }

        if (request.shipDate) {
            const dateStr = request.shipDate.replace(/-/g, '');
            upsRequest.RateRequest.Shipment.DeliveryTimeInformation = {
                PackageBillType: '03',
                Pickup: { Date: dateStr },
            };
        }

        return upsRequest;
    }

    toDomain(response: UPSRateResponse): RateQuote[] {
        const ratedShipments = response.RateResponse?.RatedShipment || [];
        return ratedShipments.map(shipment => this.transformRatedShipment(shipment));
    }

    private transformToUPSShipper(address: Address): UPSShipper {
        return {
            Name: address.name || address.company || 'Shipper',
            AttentionName: address.name,
            Phone: address.phone ? { Number: address.phone } : undefined,
            EMailAddress: address.email,
            Address: this.transformToUPSAddress(address),
        };
    }

    private transformToUPSShipTo(address: Address): UPSShipTo {
        return {
            Name: address.name || address.company || 'Receiver',
            AttentionName: address.name,
            Phone: address.phone ? { Number: address.phone } : undefined,
            EMailAddress: address.email,
            Address: this.transformToUPSAddress(address),
        };
    }

    private transformToUPSShipFrom(address: Address): UPSShipFrom {
        return {
            Name: address.name || address.company || 'Shipper',
            AttentionName: address.name,
            Phone: address.phone ? { Number: address.phone } : undefined,
            Address: this.transformToUPSAddress(address),
        };
    }

    private transformToUPSAddress(address: Address): UPSAddressType {
        const addressLines: string[] = [address.street1];
        if (address.street2) addressLines.push(address.street2);

        return {
            AddressLine: addressLines,
            City: address.city,
            StateProvinceCode: address.state,
            PostalCode: address.postalCode,
            CountryCode: address.country,
        };
    }

    private transformToUPSPackage(pkg: Package): UPSPackage {
        const upsPackage: UPSPackage = {
            PackagingType: { Code: '02', Description: 'Package' },
            Dimensions: {
                UnitOfMeasurement: {
                    Code: pkg.dimensions.unit,
                    Description: pkg.dimensions.unit === 'IN' ? 'Inches' : 'Centimeters',
                },
                Length: pkg.dimensions.length.toString(),
                Width: pkg.dimensions.width.toString(),
                Height: pkg.dimensions.height.toString(),
            },
            PackageWeight: {
                UnitOfMeasurement: {
                    Code: pkg.weight.unit,
                    Description: pkg.weight.unit === 'LBS' ? 'Pounds' : 'Kilograms',
                },
                Weight: pkg.weight.value.toString(),
            },
        };

        if (pkg.declaredValue) {
            upsPackage.PackageServiceOptions = {
                DeclaredValue: {
                    CurrencyCode: pkg.declaredValue.currency,
                    MonetaryValue: pkg.declaredValue.amount.toString(),
                },
            };
        }

        return upsPackage;
    }

    private transformRatedShipment(shipment: UPSRatedShipment): RateQuote {
        const serviceCode = shipment.Service.Code;
        const serviceInfo = UPS_SERVICE_CODES[serviceCode] || {
            name: shipment.Service.Description || `UPS Service ${serviceCode}`,
            level: 'GROUND',
        };

        const useNegotiatedRates = !!shipment.NegotiatedRateCharges;
        const totalCharges = shipment.NegotiatedRateCharges?.TotalCharge || shipment.TotalCharges;
        const charges = this.buildChargeBreakdown(shipment, useNegotiatedRates);
        const { estimatedDeliveryDate, transitDays, guaranteed } = this.parseDeliveryInfo(shipment);

        return {
            carrier: 'UPS',
            serviceCode,
            serviceName: serviceInfo.name,
            serviceLevel: serviceInfo.level as ServiceLevel,
            totalCharge: {
                amount: parseFloat(totalCharges.MonetaryValue),
                currency: totalCharges.CurrencyCode,
            },
            charges,
            estimatedDeliveryDate,
            transitDays,
            guaranteed,
            metadata: {
                billingWeight: shipment.BillingWeight.Weight,
                billingWeightUnit: shipment.BillingWeight.UnitOfMeasurement.Code,
                ratingMethod: shipment.RatingMethod,
                rateChart: shipment.RateChart,
                alerts: shipment.RatedShipmentAlert,
                negotiatedRates: useNegotiatedRates,
                scheduledDeliveryDate: shipment.ScheduledDeliveryDate,
            },
        };
    }

    private buildChargeBreakdown(shipment: UPSRatedShipment, useNegotiatedRates: boolean): ChargeBreakdown[] {
        const charges: ChargeBreakdown[] = [];
        const itemizedCharges = useNegotiatedRates ? shipment.NegotiatedRateCharges?.ItemizedCharges : undefined;

        if (itemizedCharges && itemizedCharges.length > 0) {
            for (const item of itemizedCharges) {
                charges.push({
                    type: this.mapChargeCodeToType(item.Code),
                    description: item.Description || UPS_CHARGE_CODES[item.Code || ''] || 'Charge',
                    amount: { amount: parseFloat(item.MonetaryValue), currency: item.CurrencyCode },
                });
            }
        } else {
            const baseCharge = useNegotiatedRates
                ? shipment.NegotiatedRateCharges?.BaseServiceCharge
                : shipment.BaseServiceCharge;

            if (baseCharge) {
                charges.push({
                    type: 'BASE',
                    description: 'Base Service Charge',
                    amount: { amount: parseFloat(baseCharge.MonetaryValue), currency: baseCharge.CurrencyCode },
                });
            } else {
                const transportCharges = useNegotiatedRates
                    ? shipment.NegotiatedRateCharges?.TransportationCharges
                    : shipment.TransportationCharges;

                if (transportCharges) {
                    charges.push({
                        type: 'BASE',
                        description: 'Transportation',
                        amount: { amount: parseFloat(transportCharges.MonetaryValue), currency: transportCharges.CurrencyCode },
                    });
                }
            }

            const serviceOptionsValue = parseFloat(shipment.ServiceOptionsCharges.MonetaryValue);
            if (serviceOptionsValue > 0) {
                charges.push({
                    type: 'OTHER',
                    description: 'Service Options',
                    amount: { amount: serviceOptionsValue, currency: shipment.ServiceOptionsCharges.CurrencyCode },
                });
            }
        }

        if (shipment.RatedPackage) {
            for (const pkg of shipment.RatedPackage) {
                const pkgItemized = useNegotiatedRates ? pkg.NegotiatedCharges?.ItemizedCharges : pkg.ItemizedCharges;
                if (pkgItemized) {
                    for (const item of pkgItemized) {
                        const existingCharge = charges.find(
                            (c) => c.type === this.mapChargeCodeToType(item.Code) &&
                                c.description === (item.Description || UPS_CHARGE_CODES[item.Code || ''])
                        );
                        if (!existingCharge) {
                            charges.push({
                                type: this.mapChargeCodeToType(item.Code),
                                description: item.Description || UPS_CHARGE_CODES[item.Code || ''] || 'Package Charge',
                                amount: { amount: parseFloat(item.MonetaryValue), currency: item.CurrencyCode },
                            });
                        }
                    }
                }
            }
        }

        return charges;
    }

    private mapChargeCodeToType(code?: string): ChargeType {
        if (!code) return 'OTHER';
        if (['250'].includes(code)) return 'FUEL_SURCHARGE';
        if (['253', '530'].includes(code)) return 'RESIDENTIAL_SURCHARGE';
        if (['540', '544', '190', '310'].includes(code)) return 'DELIVERY_AREA_SURCHARGE';
        if (['220', '300'].includes(code)) return 'INSURANCE';
        return 'OTHER';
    }

    private parseDeliveryInfo(shipment: UPSRatedShipment): {
        estimatedDeliveryDate?: string;
        transitDays?: number;
        guaranteed: boolean;
    } {
        let estimatedDeliveryDate: string | undefined;
        let transitDays: number | undefined;
        let guaranteed = false;

        if (shipment.GuaranteedDelivery) {
            guaranteed = true;
            if (shipment.GuaranteedDelivery.BusinessDaysInTransit) {
                transitDays = parseInt(shipment.GuaranteedDelivery.BusinessDaysInTransit, 10);
            }
        }

        if (shipment.TimeInTransit?.ServiceSummary) {
            const serviceSummary = shipment.TimeInTransit.ServiceSummary;
            if (serviceSummary.GuaranteeIndicator === '1') guaranteed = true;

            if (serviceSummary.EstimatedArrival) {
                const arrival = serviceSummary.EstimatedArrival;
                if (arrival.Arrival?.Date) {
                    const date = arrival.Arrival.Date;
                    estimatedDeliveryDate = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
                }
                if (arrival.BusinessDaysInTransit) {
                    transitDays = parseInt(arrival.BusinessDaysInTransit, 10);
                } else if (arrival.TotalTransitDays) {
                    transitDays = parseInt(arrival.TotalTransitDays, 10);
                }
            }
        }

        if (!estimatedDeliveryDate && shipment.ScheduledDeliveryDate) {
            const date = shipment.ScheduledDeliveryDate;
            if (date.length === 8) {
                estimatedDeliveryDate = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
            }
        }

        return { estimatedDeliveryDate, transitDays, guaranteed };
    }
}

// Legacy exports
const defaultMapper = new UPSRateMapper();
export function transformToUPSRequest(request: RateRequest): UPSRateRequest {
    return defaultMapper.fromDomain(request);
}
export function transformFromUPSResponse(response: UPSRateResponse): RateQuote[] {
    return defaultMapper.toDomain(response);
}
