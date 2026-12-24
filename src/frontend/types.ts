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
  created_at: string;
};
