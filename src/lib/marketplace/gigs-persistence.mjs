export function mapGigRecordForInsert(freelancerId, values) {
  return {
    freelancer_id: freelancerId,
    title: values.title,
    description: values.description,
    category: values.category,
    tags: values.tags,
  };
}

export function mapGigPackageRecordsForInsert(gigId, packages) {
  return packages.map((packageItem) => ({
    gig_id: gigId,
    tier: packageItem.tier,
    title: packageItem.title,
    description: packageItem.description,
    price: packageItem.price,
    currency: packageItem.currency,
    delivery_days: packageItem.deliveryDays,
    revisions: packageItem.revisions,
  }));
}

export function mapGigOrderRecordForInsert(buyerId, gigId, packageId, values) {
  return {
    buyer_id: buyerId,
    gig_id: gigId,
    package_id: packageId,
    buyer_brief: values.buyerBrief,
  };
}

export function mapOrderDeliveryRecordForInsert(orderId, sellerId, values) {
  return {
    order_id: orderId,
    seller_id: sellerId,
    message: values.message,
  };
}
