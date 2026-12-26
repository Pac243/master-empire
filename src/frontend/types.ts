export type CatalogItem = {
  id: number;
  type: 'formation' | 'service';
  category: string;
  title: string;
  short_description: string;
  details: string;
  duration: string | null;
  level: string | null;
  price: string | null;
  active: number;
};

export type Registration = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  item_type: 'formation' | 'service';
  item_title: string;
  current_level: string;
  preferred_schedule: string;
  status: 'nouveau' | 'contacté' | 'confirmé' | 'annulé';
  total_amount: string;
  amount_paid: string;
  amount_remaining: string;
  payment_status: 'impayé' | 'partiel' | 'complet';
  invoice_number: string | null;
  invoice_generated_at: string | null;
  created_at: string;
};

export type Invoice = {
  id: number;
  registration_id: number;
  invoice_number: string;
  client_name: string;
  client_phone: string;
  client_email: string;
  item_title: string;
  item_type: 'formation' | 'service';
  total_amount: string;
  amount_paid: string;
  amount_remaining: string;
  payment_status: 'impayé' | 'partiel' | 'complet';
  generated_at: string;
};
