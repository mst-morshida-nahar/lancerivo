export interface MarketplaceResult<T> {
  values: T | null;
  errors: Record<string, string>;
}
export type GigPackageTier = "basic" | "standard" | "premium";
export interface GigPackageValues {
  tier: GigPackageTier;
  title: string;
  description: string;
  price: number;
  currency: string;
  deliveryDays: number;
  revisions: number;
}
export interface GigInputValues {
  title: string;
  description: string;
  category: string;
  tags: string[];
  packages: GigPackageValues[];
}
export interface GigOrderInputValues {
  buyerBrief: string;
}
export interface OrderDeliveryInputValues {
  message: string;
}
export type GigOrderStatus =
  | "requested" | "accepted" | "in_progress" | "delivered"
  | "revision_requested" | "completed" | "cancelled";
export function validateGigInput(input?: Record<string, unknown>): MarketplaceResult<GigInputValues>;
export function validateGigOrderInput(input?: Record<string, unknown>): MarketplaceResult<GigOrderInputValues>;
export function validateOrderDeliveryInput(input?: Record<string, unknown>): MarketplaceResult<OrderDeliveryInputValues>;
export function canTransitionGigOrder(currentStatus: GigOrderStatus, nextStatus: GigOrderStatus, actor: "buyer" | "seller"): boolean;

export function isGigOrderStatus(value: unknown): value is GigOrderStatus;
