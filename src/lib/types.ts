export interface User {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  bio: string;
  created_at: string;
}

export interface Place {
  id: string;
  name: string;
  description: string;
  location: { x: number; y: number };
  address: string;
  category: string;
  image_url: string;
  submitted_by: string;
  created_at: string;
  avg_rating?: number;
  review_count?: number;
}

export interface Review {
  id: string;
  place_id: string;
  user_id: string;
  rating: number;
  body: string;
  created_at: string;
  user_name?: string;
  user_image?: string;
}

export interface NearbyQuery {
  lat: number;
  lng: number;
  radius?: number;
}
