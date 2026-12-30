import { getCompany } from "@/features/companies/api/company.api";

const distributorCache = new Map<string, boolean>();

export async function companyUsesDistributorApis(companyId: string): Promise<boolean> {
  const cached = distributorCache.get(companyId);
  if (cached !== undefined) return cached;
  const company = await getCompany(companyId);
  const value = Boolean(company.isDistributor);
  distributorCache.set(companyId, value);
  return value;
}

export async function invoiceCollectionPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/invoices`
    : `/companies/${companyId}/invoices`;
}

export async function billCollectionPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/bills`
    : `/companies/${companyId}/bills`;
}

export async function customerPaymentCollectionPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/customer-payments`
    : `/companies/${companyId}/customer-payments`;
}

export async function billPaymentCollectionPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/bill-payments`
    : `/companies/${companyId}/bill-payments`;
}

export async function loadSheetCollectionPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/load-sheets`
    : `/companies/${companyId}/load-sheets`;
}

export async function customerListPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/shops`
    : `/companies/${companyId}/customers`;
}

export async function itemListPath(companyId: string) {
  return (await companyUsesDistributorApis(companyId))
    ? `/companies/${companyId}/distributor/catalog`
    : `/companies/${companyId}/items`;
}
