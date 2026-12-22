import type { PetDetails } from "../types/pet.types";
import { PetAvatar } from "./PetAvatar";
import { Camera, PawPrint } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { avatarError, imageTypes } from "../schemas/create-pet.schema";

export function PetAvatarUpload({ name, file, onChange, error, original, removed, onRemove }: {
  original?: Pick<PetDetails, "id" | "name" | "avatar_url">;
  removed?: boolean;
  onRemove?: () => void;
  name: string;
  file: File | null;
  onChange: (file: File | null, error?: string) => void;
  error?: string;
}) {
  const t = useTranslations("pets.create");
  const edit = useTranslations("pets.edit");
  const saved = original?.avatar_url && !removed;
  const input = useRef<HTMLInputElement>(null);
  const preview = useCallback((element: HTMLDivElement | null) => {
    if (!element || !file) return;
    const url = URL.createObjectURL(file);
    element.style.backgroundImage = "url(" + url + ")";
    return () => URL.revokeObjectURL(url);
  }, [file]);


  return (
    <div className="flex items-start gap-4 border-b pb-5">
      <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-secondary text-2xl font-semibold text-primary sm:size-20">
        {file ? (
          <div role="img" aria-label={t("preview")} className="size-full bg-cover bg-center"
            ref={preview} />
        ) : saved && original ? <PetAvatar pet={original} large /> : name ? Array.from(name)[0].toUpperCase() : <PawPrint aria-hidden />}
      </div>
      <div className="min-w-0">
        <p className="font-semibold [overflow-wrap:anywhere]">{name || t("photo")}</p>
        <input hidden ref={input} type="file" accept={imageTypes.join(",")}
          onChange={(event) => {
            const next = event.target.files?.[0];
            event.target.value = "";
            if (!next) return;
            const issue = avatarError(next);
            onChange(issue ? null : next, issue);
          }} />
        <div className="-ml-2 flex flex-wrap">
          <Button type="button" variant="ghost" className="min-h-11 px-2 text-primary"
            aria-describedby="photo-hint" onClick={() => input.current?.click()}>
            <Camera aria-hidden />{file || saved ? t("change") : t("choose")}
          </Button>
          {(file || error || removed) && (
            <Button type="button" variant="ghost" className="min-h-11 px-2" onClick={() => onChange(null)}>
              {original ? (original.avatar_url ? edit("restore") : edit("undo")) : t("remove")}
            </Button>
          )}
          {saved && !file && !error && (
            <Button type="button" variant="ghost" className="min-h-11 px-2" onClick={onRemove}>
              {t("remove")}
            </Button>
          )}
        </div>
        <p id="photo-hint" className="text-sm text-muted-foreground">{t("photoHint")}</p>
        {error && <p role="alert" className="mt-1 text-sm text-destructive">{t(error)}</p>}
      </div>
    </div>
  );
}
