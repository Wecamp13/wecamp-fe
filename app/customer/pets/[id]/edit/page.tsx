import { PetEditForm } from "@/features/pets/components/PetEditForm";

export default async function EditPetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PetEditForm petId={id} />;
}
