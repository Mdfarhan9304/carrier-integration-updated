import { z } from 'zod';

// ============================================================================
// Shared Types
// ============================================================================

export const upsAddressSchema = z.object({
    AddressLine: z.union([z.string(), z.array(z.string())]),
    City: z.string(),
    StateProvinceCode: z.string().optional(),
    PostalCode: z.string(),
    CountryCode: z.string(),
    ResidentialAddressIndicator: z.string().optional(),
});

export const upsUnitOfMeasurementSchema = z.object({
    Code: z.string(),
    Description: z.string().optional(),
});

export const upsWeightSchema = z.object({
    UnitOfMeasurement: upsUnitOfMeasurementSchema,
    Weight: z.string(),
});

export const upsDimensionsSchema = z.object({
    UnitOfMeasurement: upsUnitOfMeasurementSchema,
    Length: z.string(),
    Width: z.string(),
    Height: z.string(),
});

export const upsChargeSchema = z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
});

export const upsItemizedChargeSchema = z.object({
    Code: z.string().optional(),
    Description: z.string().optional(),
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
    SubType: z.string().optional(),
});

export const upsTaxChargeSchema = z.object({
    Type: z.string().optional(),
    MonetaryValue: z.string(),
});

export const upsAlertSchema = z.object({
    Code: z.string(),
    Description: z.string(),
});

export const upsTransactionReferenceSchema = z.object({
    CustomerContext: z.string().optional(),
    TransactionIdentifier: z.string().optional(),
});

export const upsResponseStatusSchema = z.object({
    Code: z.string(),
    Description: z.string(),
});

// ============================================================================
// Request Types
// ============================================================================

export const upsShipperSchema = z.object({
    Name: z.string().optional(),
    AttentionName: z.string().optional(),
    ShipperNumber: z.string().optional(),
    TaxIdentificationNumber: z.string().optional(),
    Phone: z.object({
        Number: z.string(),
        Extension: z.string().optional(),
    }).optional(),
    FaxNumber: z.string().optional(),
    EMailAddress: z.string().optional(),
    Address: upsAddressSchema,
});

export const upsShipToSchema = z.object({
    Name: z.string().optional(),
    AttentionName: z.string().optional(),
    Phone: z.object({
        Number: z.string(),
        Extension: z.string().optional(),
    }).optional(),
    FaxNumber: z.string().optional(),
    EMailAddress: z.string().optional(),
    Address: upsAddressSchema,
    ResidentialAddressIndicator: z.string().optional(),
});

export const upsShipFromSchema = z.object({
    Name: z.string().optional(),
    AttentionName: z.string().optional(),
    Phone: z.object({
        Number: z.string(),
        Extension: z.string().optional(),
    }).optional(),
    FaxNumber: z.string().optional(),
    Address: upsAddressSchema,
});

export const upsPaymentDetailsSchema = z.object({
    ShipmentCharge: z.array(z.object({
        Type: z.string(),
        BillShipper: z.object({
            AccountNumber: z.string().optional(),
            CreditCard: z.object({
                Type: z.string(),
                Number: z.string(),
                ExpirationDate: z.string(),
                SecurityCode: z.string(),
                Address: upsAddressSchema.optional(),
            }).optional(),
        }).optional(),
        BillReceiver: z.object({
            AccountNumber: z.string(),
            Address: upsAddressSchema.optional(),
        }).optional(),
        BillThirdParty: z.object({
            AccountNumber: z.string(),
            Address: upsAddressSchema.optional(),
        }).optional(),
    })),
});

export const upsPackageSchema = z.object({
    PackagingType: z.object({
        Code: z.string(),
        Description: z.string().optional(),
    }),
    Dimensions: upsDimensionsSchema.optional(),
    DimWeight: upsWeightSchema.optional(),
    PackageWeight: upsWeightSchema,
    Commodity: z.object({
        FreightClass: z.string(),
        NMFC: z.object({
            PrimeCode: z.string(),
            SubCode: z.string().optional(),
        }).optional(),
    }).optional(),
    LargePackageIndicator: z.string().optional(),
    PackageServiceOptions: z.object({
        DeliveryConfirmation: z.object({
            DCISType: z.string(),
        }).optional(),
        DeclaredValue: upsChargeSchema.optional(),
        COD: z.object({
            CODFundsCode: z.string(),
            CODAmount: upsChargeSchema,
        }).optional(),
        AccessPointCOD: upsChargeSchema.optional(),
        ShipperDeclaredValue: upsChargeSchema.optional(),
        ShipperReleaseIndicator: z.string().optional(),
        ProactiveIndicator: z.string().optional(),
        RefrigerationIndicator: z.string().optional(),
        Insurance: z.object({
            BasicFlexibleParcelIndicator: z.string().optional(),
            ExtendedFlexibleParcelIndicator: z.string().optional(),
        }).optional(),
        UPSPremiumCareIndicator: z.string().optional(),
        HazMat: z.object({
            PackageIdentifier: z.string().optional(),
            QValue: z.string().optional(),
            OverPackedIndicator: z.string().optional(),
            AllPackedInOneIndicator: z.string().optional(),
            HazMatChemicalRecord: z.array(z.object({
                ChemicalRecordIdentifier: z.string().optional(),
                ClassDivisionNumber: z.string().optional(),
                IDNumber: z.string().optional(),
                TransportationMode: z.string().optional(),
                RegulationSet: z.string().optional(),
                EmergencyPhone: z.string().optional(),
                EmergencyContact: z.string().optional(),
                ReportableQuantity: z.string().optional(),
                SubRiskClass: z.string().optional(),
                PackagingGroupType: z.string().optional(),
                Quantity: z.string().optional(),
                UOM: z.string().optional(),
                PackagingInstructionCode: z.string().optional(),
                ProperShippingName: z.string().optional(),
                TechnicalName: z.string().optional(),
                AdditionalDescription: z.string().optional(),
                PackagingType: z.string().optional(),
                HazardLabelRequired: z.string().optional(),
                PackagingTypeQuantity: z.string().optional(),
                CommodityRegulatedLevelCode: z.string().optional(),
                TransportCategory: z.string().optional(),
                TunnelRestrictionCode: z.string().optional(),
            })).optional(),
        }).optional(),
        DryIce: z.object({
            RegulationSet: z.string(),
            DryIceWeight: upsWeightSchema,
            MedicalUseIndicator: z.string().optional(),
            AuditRequired: z.string().optional(),
        }).optional(),
    }).optional(),
    SimpleRate: z.object({
        Code: z.string(),
        Description: z.string().optional(),
    }).optional(),
    OversizeIndicator: z.string().optional(),
    MinimumBillableWeightIndicator: z.string().optional(),
});

export const upsRateRequestSchema = z.object({
    RateRequest: z.object({
        Request: z.object({
            RequestOption: z.string().optional(),
            SubVersion: z.string().optional(),
            TransactionReference: upsTransactionReferenceSchema.optional(),
        }),
        PickupType: z.object({
            Code: z.string(),
            Description: z.string().optional(),
        }).optional(),
        CustomerClassification: z.object({
            Code: z.string(),
            Description: z.string().optional(),
        }).optional(),
        Shipment: z.object({
            Shipper: upsShipperSchema,
            ShipTo: upsShipToSchema,
            ShipFrom: upsShipFromSchema,
            PaymentDetails: upsPaymentDetailsSchema.optional(),
            Service: z.object({
                Code: z.string(),
                Description: z.string().optional(),
            }).optional(),
            NumOfPieces: z.string().optional(),
            Package: z.union([upsPackageSchema, z.array(upsPackageSchema)]),
            ShipmentRatingOptions: z.object({
                NegotiatedRatesIndicator: z.string().optional(),
                FRSShipmentIndicator: z.string().optional(),
                RateChartIndicator: z.string().optional(),
                TPFCNegotiatedRatesIndicator: z.string().optional(),
                UserLevelDiscountIndicator: z.string().optional(),
            }).optional(),
            DeliveryTimeInformation: z.object({
                PackageBillType: z.string(),
                Pickup: z.object({
                    Date: z.string(),
                    Time: z.string().optional(),
                }).optional(),
            }).optional(),
            InvoiceLineTotal: upsChargeSchema.optional(),
            ShipmentTotalWeight: upsWeightSchema.optional(),
        }),
    }),
});

// ============================================================================
// Response Types
// ============================================================================

export const upsRatedPackageSchema = z.object({
    TransportationCharges: upsChargeSchema.optional(),
    BaseServiceCharge: upsChargeSchema.optional(),
    ServiceOptionsCharges: upsChargeSchema.optional(),
    TotalCharges: upsChargeSchema.optional(),
    Weight: z.string().optional(),
    BillingWeight: upsWeightSchema.optional(),
    Accessorial: z.array(z.object({
        Code: z.string(),
        Description: z.string().optional(),
    })).optional(),
    ItemizedCharges: z.array(upsItemizedChargeSchema).optional(),
    NegotiatedCharges: z.object({
        BaseServiceCharge: upsChargeSchema.optional(),
        TransportationCharges: upsChargeSchema.optional(),
        ServiceOptionsCharges: upsChargeSchema.optional(),
        ItemizedCharges: z.array(upsItemizedChargeSchema).optional(),
        TotalCharge: upsChargeSchema.optional(),
    }).optional(),
    SimpleRate: z.object({
        Code: z.string(),
    }).optional(),
    RateModifier: z.array(z.object({
        ModifierType: z.string(),
        ModifierDesc: z.string().optional(),
        Amount: z.string().optional(),
    })).optional(),
});

export const upsRatedShipmentSchema = z.object({
    Disclaimer: z.array(z.object({
        Code: z.string(),
        Description: z.string(),
    })).optional(),
    Service: z.object({
        Code: z.string(),
        Description: z.string().optional(),
    }),
    RateChart: z.string().optional(),
    RatedShipmentAlert: z.array(upsAlertSchema).optional(),
    BillableWeightCalculationMethod: z.string().optional(),
    RatingMethod: z.string().optional(),
    BillingWeight: upsWeightSchema,
    TransportationCharges: upsChargeSchema,
    BaseServiceCharge: upsChargeSchema.optional(),
    ServiceOptionsCharges: upsChargeSchema,
    TotalCharges: upsChargeSchema,
    TotalChargesWithTaxes: upsChargeSchema.optional(),
    NegotiatedRateCharges: z.object({
        BaseServiceCharge: upsChargeSchema.optional(),
        TransportationCharges: upsChargeSchema.optional(),
        ItemizedCharges: z.array(upsItemizedChargeSchema).optional(),
        TaxCharges: z.array(upsTaxChargeSchema).optional(),
        TotalCharge: upsChargeSchema,
        TotalChargesWithTaxes: upsChargeSchema.optional(),
    }).optional(),
    FRSShipmentData: z.object({
        TransportationCharges: upsChargeSchema,
        FreightDensityRate: z.object({
            Density: z.string(),
            TotalCubicFeet: z.string(),
        }).optional(),
        HandlingUnits: z.array(z.object({
            Quantity: z.string(),
            Type: z.object({
                Code: z.string(),
                Description: z.string().optional(),
            }),
            Dimensions: upsDimensionsSchema.optional(),
            AdjustedHeight: z.object({
                Value: z.string(),
                UnitOfMeasurement: upsUnitOfMeasurementSchema,
            }).optional(),
        })).optional(),
    }).optional(),
    RatedPackage: z.array(upsRatedPackageSchema).optional(),
    TimeInTransit: z.object({
        PickupDate: z.string().optional(),
        DocumentsOnlyIndicator: z.string().optional(),
        PackageBillType: z.string().optional(),
        ServiceSummary: z.object({
            Service: z.object({
                Description: z.string().optional(),
            }).optional(),
            EstimatedArrival: z.object({
                Arrival: z.object({
                    Date: z.string(),
                    Time: z.string().optional(),
                }).optional(),
                BusinessDaysInTransit: z.string().optional(),
                Pickup: z.object({
                    Date: z.string().optional(),
                    Time: z.string().optional(),
                }).optional(),
                DayOfWeek: z.string().optional(),
                CustomerCenterCutoff: z.string().optional(),
                DelayCount: z.string().optional(),
                HolidayCount: z.string().optional(),
                RestDays: z.string().optional(),
                TotalTransitDays: z.string().optional(),
            }).optional(),
            SaturdayDelivery: z.string().optional(),
            SaturdayDeliveryDisclaimer: z.string().optional(),
            SundayDelivery: z.string().optional(),
            SundayDeliveryDisclaimer: z.string().optional(),
            GuaranteeIndicator: z.string().optional(),
            Disclaimer: z.string().optional(),
        }).optional(),
        AutoDutyCode: z.string().optional(),
    }).optional(),
    GuaranteedDelivery: z.object({
        BusinessDaysInTransit: z.string().optional(),
        DeliveryByTime: z.string().optional(),
    }).optional(),
    ScheduledDeliveryDate: z.string().optional(),
    RoarRatedIndicator: z.string().optional(),
});

export const upsRateResponseSchema = z.object({
    RateResponse: z.object({
        Response: z.object({
            ResponseStatus: upsResponseStatusSchema,
            Alert: z.array(upsAlertSchema).optional(),
            TransactionReference: upsTransactionReferenceSchema.optional(),
        }),
        RatedShipment: z.array(upsRatedShipmentSchema).optional(), // Optional because it might be missing in some error cases, but typically present on success
    }),
});

export const upsTokenRequestSchema = z.object({
    grant_type: z.literal('client_credentials'),
    scope: z.string().optional(),
});

export const upsTokenResponseSchema = z.object({
    access_token: z.string(),
    token_type: z.string(),
    expires_in: z.number(),
    scope: z.string().optional(),
    issued_at: z.string().optional(),
    client_id: z.string().optional(),
    status: z.string().optional(),
});

export const upsErrorResponseSchema = z.object({
    response: z.object({
        errors: z.array(z.object({
            code: z.string(),
            message: z.string(),
        })),
    }),
});
