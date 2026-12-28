import { createSearchSession } from "./search-session";

export const {
  remember: rememberAdminPetSearch,
  read: readAdminPetSearch,
  clear: clearAdminPetSearch,
} = createSearchSession("petcare:admin-pet-search:");
