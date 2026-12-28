export type StoreType = "retail" | "hospital";

export interface StoreLicence {
  number: string;
  form: string;
  validUntil: string;
}

export interface StoreAddress {
  line1: string;
  line2?: string;
  city: string;
  district: string;
  pincode: string;
}

export interface PublicPharmacist {
  name: string;
  registrationNumber: string;
  photo: {
    publicId: string;
    version: number;
    url: string | null;
  } | null;
}

export interface PublicStoreDisclosure {
  slug: string;
  name: string;
  type: StoreType;
  licences: StoreLicence[];
  licenceHolder: {
    name: string;
  };
  address: StoreAddress;
  phone: string;
  websiteUrl?: string;
  hours?: string;
  settings: {
    showQuantity: boolean;
  };
  stockVerifiedAt: string | null;
  pharmacist: PublicPharmacist | null;
}

export interface PublicMedicine {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  inStock: boolean;
  quantity?: number;
  ptrPaise?: number | null;
  ptcPaise?: number | null;
  image: {
    publicId: string;
    version: number;
    url: string | null;
  } | null;
}
