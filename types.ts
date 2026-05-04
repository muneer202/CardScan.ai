export interface StructuredAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export interface CompanyResearch {
  summary: string;
  industry: string;
  headquarters: string;
  founded?: string;
  size?: string;
  links: { title: string; uri: string }[];
}

export interface ContactInfo {
  id?: string;
  uid?: string;
  firstName: string;
  lastName: string;
  title: string;
  company: string;
  phone: string[];
  email: string[];
  website: string[];
  address: StructuredAddress;
  notes?: string;
  photo?: string;
  research?: CompanyResearch;
  createdAt?: number;
}
