export interface PetListItem {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  gender: string | null;
  date_of_birth: string | null;
  weight: number | null;
  color: string | null;
  notes: string | null;
  avatar_url: string | null;
}

export interface PetListResponse {
  code: number;
  message: string;
  data: PetListItem[];
}
