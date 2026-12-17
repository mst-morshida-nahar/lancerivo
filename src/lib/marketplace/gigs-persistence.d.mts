import type { GigInputValues, GigPackageValues, GigOrderInputValues, OrderDeliveryInputValues } from "./gigs-validation.mjs";

export function mapGigRecordForInsert(freelancerId: string, values: GigInputValues): {
  freelancer_id: string; title: string; description: string; category: string; tags: string[];
};
export function mapGigPackageRecordsForInsert(gigId: string, packages: GigPackageValues[]): Array<{
  gig_id: string; tier: string; title: string; description: string; price: number; currency: string; delivery_days: number; revisions: number;
}>;
export function mapGigOrderRecordForInsert(buyerId: string, gigId: string, packageId: string, values: GigOrderInputValues): {
  buyer_id: string; gig_id: string; package_id: string; buyer_brief: string;
};
export function mapOrderDeliveryRecordForInsert(orderId: string, sellerId: string, values: OrderDeliveryInputValues): {
  order_id: string; seller_id: string; message: string;
};
