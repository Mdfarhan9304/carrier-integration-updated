
export interface UPSTokenRequest {
    grant_type: 'client_credentials';
    scope?: string;
}

export interface UPSTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope?: string;
    issued_at?: string;
    client_id?: string;
    status?: string;
}

// Rating API Request Types

export interface UPSRateRequest {
    RateRequest: {
        Request: {
            RequestOption?: string;
            SubVersion?: string;
            TransactionReference?: {
                CustomerContext?: string;
                TransactionIdentifier?: string;
            };
        };
        PickupType?: {
            Code: string;
            Description?: string;
        };
        CustomerClassification?: {
            Code: string;
            Description?: string;
        };
        Shipment: {
            Shipper: UPSShipper;
            ShipTo: UPSShipTo;
            ShipFrom: UPSShipFrom;
            PaymentDetails?: UPSPaymentDetails;
            Service?: {
                Code: string;
                Description?: string;
            };
            NumOfPieces?: string;
            Package: UPSPackage | UPSPackage[];
            ShipmentRatingOptions?: {
                NegotiatedRatesIndicator?: string;
                FRSShipmentIndicator?: string;
                RateChartIndicator?: string;
                TPFCNegotiatedRatesIndicator?: string;
                UserLevelDiscountIndicator?: string;
            };
            DeliveryTimeInformation?: {
                PackageBillType: string;
                Pickup?: {
                    Date: string;
                    Time?: string;
                };
            };
            InvoiceLineTotal?: {
                CurrencyCode: string;
                MonetaryValue: string;
            };
            ShipmentTotalWeight?: {
                UnitOfMeasurement: {
                    Code: string;
                    Description?: string;
                };
                Weight: string;
            };
        };
    };
}

export interface UPSShipper {
    Name?: string;
    AttentionName?: string;
    ShipperNumber?: string;
    TaxIdentificationNumber?: string;
    Phone?: {
        Number: string;
        Extension?: string;
    };
    FaxNumber?: string;
    EMailAddress?: string;
    Address: UPSAddressType;
}

export interface UPSShipTo {
    Name?: string;
    AttentionName?: string;
    Phone?: {
        Number: string;
        Extension?: string;
    };
    FaxNumber?: string;
    EMailAddress?: string;
    Address: UPSAddressType;
    ResidentialAddressIndicator?: string;
}

export interface UPSShipFrom {
    Name?: string;
    AttentionName?: string;
    Phone?: {
        Number: string;
        Extension?: string;
    };
    FaxNumber?: string;
    Address: UPSAddressType;
}

export interface UPSAddressType {
    AddressLine: string | string[];
    City: string;
    StateProvinceCode?: string;
    PostalCode: string;
    CountryCode: string;
    ResidentialAddressIndicator?: string;
}

export interface UPSPaymentDetails {
    ShipmentCharge: {
        Type: string;
        BillShipper?: {
            AccountNumber?: string;
            CreditCard?: {
                Type: string;
                Number: string;
                ExpirationDate: string;
                SecurityCode: string;
                Address?: UPSAddressType;
            };
        };
        BillReceiver?: {
            AccountNumber: string;
            Address?: UPSAddressType;
        };
        BillThirdParty?: {
            AccountNumber: string;
            Address?: UPSAddressType;
        };
    }[];
}

export interface UPSPackage {
    PackagingType: {
        Code: string;
        Description?: string;
    };
    Dimensions?: {
        UnitOfMeasurement: {
            Code: string;
            Description?: string;
        };
        Length: string;
        Width: string;
        Height: string;
    };
    DimWeight?: {
        UnitOfMeasurement: {
            Code: string;
            Description?: string;
        };
        Weight: string;
    };
    PackageWeight: {
        UnitOfMeasurement: {
            Code: string;
            Description?: string;
        };
        Weight: string;
    };
    Commodity?: {
        FreightClass: string;
        NMFC?: {
            PrimeCode: string;
            SubCode?: string;
        };
    };
    LargePackageIndicator?: string;
    PackageServiceOptions?: {
        DeliveryConfirmation?: {
            DCISType: string;
        };
        DeclaredValue?: {
            CurrencyCode: string;
            MonetaryValue: string;
        };
        COD?: {
            CODFundsCode: string;
            CODAmount: {
                CurrencyCode: string;
                MonetaryValue: string;
            };
        };
        AccessPointCOD?: {
            CurrencyCode: string;
            MonetaryValue: string;
        };
        ShipperDeclaredValue?: {
            CurrencyCode: string;
            MonetaryValue: string;
        };
        ShipperReleaseIndicator?: string;
        ProactiveIndicator?: string;
        RefrigerationIndicator?: string;
        Insurance?: {
            BasicFlexibleParcelIndicator?: string;
            ExtendedFlexibleParcelIndicator?: string;
        };
        UPSPremiumCareIndicator?: string;
        HazMat?: {
            PackageIdentifier?: string;
            QValue?: string;
            OverPackedIndicator?: string;
            AllPackedInOneIndicator?: string;
            HazMatChemicalRecord?: {
                ChemicalRecordIdentifier?: string;
                ClassDivisionNumber?: string;
                IDNumber?: string;
                TransportationMode?: string;
                RegulationSet?: string;
                EmergencyPhone?: string;
                EmergencyContact?: string;
                ReportableQuantity?: string;
                SubRiskClass?: string;
                PackagingGroupType?: string;
                Quantity?: string;
                UOM?: string;
                PackagingInstructionCode?: string;
                ProperShippingName?: string;
                TechnicalName?: string;
                AdditionalDescription?: string;
                PackagingType?: string;
                HazardLabelRequired?: string;
                PackagingTypeQuantity?: string;
                CommodityRegulatedLevelCode?: string;
                TransportCategory?: string;
                TunnelRestrictionCode?: string;
            }[];
        };
        DryIce?: {
            RegulationSet: string;
            DryIceWeight: {
                UnitOfMeasurement: {
                    Code: string;
                    Description?: string;
                };
                Weight: string;
            };
            MedicalUseIndicator?: string;
            AuditRequired?: string;
        };
    };
    SimpleRate?: {
        Code: string;
        Description?: string;
    };
    OversizeIndicator?: string;
    MinimumBillableWeightIndicator?: string;
}

// ============================================================================
// Rating API Response Types
// ============================================================================

export interface UPSRateResponse {
    RateResponse: {
        Response: {
            ResponseStatus: {
                Code: string;
                Description: string;
            };
            Alert?: UPSAlert[];
            TransactionReference?: {
                CustomerContext?: string;
                TransactionIdentifier?: string;
            };
        };
        RatedShipment: UPSRatedShipment[];
    };
}

export interface UPSAlert {
    Code: string;
    Description: string;
}

export interface UPSRatedShipment {
    Disclaimer?: {
        Code: string;
        Description: string;
    }[];
    Service: {
        Code: string;
        Description?: string;
    };
    RateChart?: string;
    RatedShipmentAlert?: UPSAlert[];
    BillableWeightCalculationMethod?: string;
    RatingMethod?: string;
    BillingWeight: {
        UnitOfMeasurement: {
            Code: string;
            Description?: string;
        };
        Weight: string;
    };
    TransportationCharges: UPSCharge;
    BaseServiceCharge?: UPSCharge;
    ServiceOptionsCharges: UPSCharge;
    TotalCharges: UPSCharge;
    TotalChargesWithTaxes?: UPSCharge;
    NegotiatedRateCharges?: {
        BaseServiceCharge?: UPSCharge;
        TransportationCharges?: UPSCharge;
        ItemizedCharges?: UPSItemizedCharge[];
        TaxCharges?: UPSTaxCharge[];
        TotalCharge: UPSCharge;
        TotalChargesWithTaxes?: UPSCharge;
    };
    FRSShipmentData?: {
        TransportationCharges: UPSCharge;
        FreightDensityRate?: {
            Density: string;
            TotalCubicFeet: string;
        };
        HandlingUnits?: {
            Quantity: string;
            Type: {
                Code: string;
                Description?: string;
            };
            Dimensions?: {
                UnitOfMeasurement: {
                    Code: string;
                    Description?: string;
                };
                Length: string;
                Width: string;
                Height: string;
            };
            AdjustedHeight?: {
                Value: string;
                UnitOfMeasurement: {
                    Code: string;
                    Description?: string;
                };
            };
        }[];
    };
    RatedPackage?: UPSRatedPackage[];
    TimeInTransit?: {
        PickupDate?: string;
        DocumentsOnlyIndicator?: string;
        PackageBillType?: string;
        ServiceSummary?: {
            Service?: {
                Description?: string;
            };
            EstimatedArrival?: {
                Arrival?: {
                    Date: string; // YYYYMMDD
                    Time?: string; // HHMMSS
                };
                BusinessDaysInTransit?: string;
                Pickup?: {
                    Date?: string;
                    Time?: string;
                };
                DayOfWeek?: string;
                CustomerCenterCutoff?: string;
                DelayCount?: string;
                HolidayCount?: string;
                RestDays?: string;
                TotalTransitDays?: string;
            };
            SaturdayDelivery?: string;
            SaturdayDeliveryDisclaimer?: string;
            SundayDelivery?: string;
            SundayDeliveryDisclaimer?: string;
            GuaranteeIndicator?: string;
            Disclaimer?: string;
        };
        AutoDutyCode?: string;
    };
    GuaranteedDelivery?: {
        BusinessDaysInTransit?: string;
        DeliveryByTime?: string;
    };
    ScheduledDeliveryDate?: string;
    RoarRatedIndicator?: string;
}

export interface UPSCharge {
    CurrencyCode: string;
    MonetaryValue: string;
}

export interface UPSItemizedCharge {
    Code?: string;
    Description?: string;
    CurrencyCode: string;
    MonetaryValue: string;
    SubType?: string;
}

export interface UPSTaxCharge {
    Type?: string;
    MonetaryValue: string;
}

export interface UPSRatedPackage {
    TransportationCharges?: UPSCharge;
    BaseServiceCharge?: UPSCharge;
    ServiceOptionsCharges?: UPSCharge;
    TotalCharges?: UPSCharge;
    Weight?: string;
    BillingWeight?: {
        UnitOfMeasurement: {
            Code: string;
            Description?: string;
        };
        Weight: string;
    };
    Accessorial?: {
        Code: string;
        Description?: string;
    }[];
    ItemizedCharges?: UPSItemizedCharge[];
    NegotiatedCharges?: {
        BaseServiceCharge?: UPSCharge;
        TransportationCharges?: UPSCharge;
        ServiceOptionsCharges?: UPSCharge;
        ItemizedCharges?: UPSItemizedCharge[];
        TotalCharge?: UPSCharge;
    };
    SimpleRate?: {
        Code: string;
    };
    RateModifier?: {
        ModifierType: string;
        ModifierDesc?: string;
        Amount?: string;
    }[];
}

// ============================================================================
// Service Code Mapping
// ============================================================================

export const UPS_SERVICE_CODES: Record<string, { name: string; level: string }> = {
    // Domestic
    '01': { name: 'UPS Next Day Air', level: 'NEXT_DAY_AIR' },
    '02': { name: 'UPS 2nd Day Air', level: 'TWO_DAY_AIR' },
    '03': { name: 'UPS Ground', level: 'GROUND' },
    // International
    '11': { name: 'UPS Standard', level: 'GROUND' },
    '65': { name: 'UPS Saver', level: 'EXPRESS' },
    // Freight
    '17': { name: 'UPS Freight LTL', level: 'GROUND' },
};

// ============================================================================
// Itemized Charge Code Mapping
// ============================================================================

export const UPS_CHARGE_CODES: Record<string, string> = {
    '100': 'ADDITIONAL HANDLING',
    '110': 'COD',
    '250': 'FUEL SURCHARGE',
    '253': 'RESIDENTIAL',
    '290': 'SATURDAY DELIVERY',
    '500': 'LIFT GATE DELIVERY',
};

export interface UPSErrorResponse {
    response: {
        errors: {
            code: string;
            message: string;
        }[];
    };
}
