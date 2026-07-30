export type MobileCollectionStorageLocation = {
  id?: string | null;
  name?: string | null;
};

export type MobileCollectionEntry = {
  itemId?: string | null;
  carId?: string | null;
  condition?: string | null;
  purchasePrice?: number | null;
  purchasedAt?: string | null;
  photos?: unknown[];
  createdAt?: string | null;
  attributes?: Record<string, unknown>;
  count?: number | null;
  updatedAt?: string | null;
  isPublished?: boolean | null;
  notes?: string | null;
  storageLocation?: MobileCollectionStorageLocation | null;
};

export type MobileCollectionMetadataResponse = {
  totalLocations: number;
  locations: MobileCollectionStorageLocation[];
  conditionTypes: string[];
};

export type MobileCollectionByCarResponse = {
  car: {
    id: string;
    title?: string | null;
    brand?: string | null;
    originalId?: string | null;
    images?: Array<Record<string, any>> | null;
  };
  totalItems: number;
  packagingTypes?: Array<{
    id: string;
    key: string;
    label: string;
  }>;
  items: MobileCollectionEntry[];
};
