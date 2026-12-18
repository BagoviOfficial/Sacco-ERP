export type ComplianceKind = "KENHA_PERMIT" | "VEHICLE_INSPECTION" | "COMMERCIAL_INSURANCE";
export type ComplianceReviewStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export type CustomerRelationship = {
  personId: string;
  isMember: boolean;
  isTruckOwner: boolean;
  operatesParcelStore: boolean;
  canPurchaseServices: boolean;
};
