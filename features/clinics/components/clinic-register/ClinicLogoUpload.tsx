"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Upload, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";

import useMedia from "@/features/media/hooks/use-media";
import { MediaPurpose } from "@/features/media/types/media.types";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PETCARE_PRIMARY = "#853653";

interface ClinicLogoUploadProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
  className?: string;
}

export default function ClinicLogoUpload({
  value,
  onChange,
  disabled = false,
  className,
}: ClinicLogoUploadProps) {
  const t = useTranslations("clinicRegister");

  const { useImageUpload } = useMedia();
  const imageUploadMutation = useImageUpload();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  const isBusy = imageUploadMutation.isPending || isUploading || disabled;

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.add({
        type: "error",
        description: t("form.fields.logo_url.invalid_type"),
        priority: "high",
      });
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.add({
        type: "error",
        description: t("form.fields.logo_url.max_size", { size: "5MB" }),
        priority: "high",
      });
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    setIsUploading(true);
    imageUploadMutation.mutate(
      { file, purpose: "CLINIC_IMAGE" as MediaPurpose },
      {
        onSuccess: (response) => {
          const uploadedUrl = response.data.data.url;
          setPreview(uploadedUrl);
          onChange(uploadedUrl);
          setIsUploading(false);
          toast.add({
            type: "success",
            description: t("form.fields.logo_url.upload_success"),
            priority: "high",
          });
        },
        onError: () => {
          setIsUploading(false);
          toast.add({
            type: "error",
            description: t("form.fields.logo_url.upload_error"),
            priority: "high",
          });
        },
      }
    );
  }

  function handleRemove() {
    setPreview(null);
    onChange(undefined);
    setFileInputKey((key) => key + 1);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const displayUrl = preview ?? value ?? null;

  return (
    <div className={["space-y-1.5", className].filter(Boolean).join(" ")}>
      <Label htmlFor="clinic-logo-url" className="text-sm font-semibold">
        {t("form.fields.logo_url.label")}
      </Label>

      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="relative shrink-0">
          {displayUrl ? (
            <div className="relative shrink-0">
              {/* Clinic logos can come from hosts outside the Next.js image allowlist. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayUrl}
                alt="Clinic logo"
                width={96}
                height={96}
                className="size-24 rounded-lg object-cover border border-border"
              />
              {isUploading && (
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50">
                  <Loader2 className="h-5 w-5 animate-spin text-white" aria-hidden="true" />
                </div>
              )}
              <button
                type="button"
                onClick={handleRemove}
                disabled={isBusy}
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center text-xs disabled:opacity-50 disabled:pointer-events-none"
                aria-label={t("form.fields.logo_url.remove")}
              >
                ×
              </button>
            </div>
          ) : (
            <div
              className="size-24 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-muted/50 hover:bg-muted transition-colors"
              style={{ width: 96, height: 96 }}
            >
              <Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              className="h-10 px-4 text-sm font-medium"
              style={{
                borderColor: PETCARE_PRIMARY,
                color: PETCARE_PRIMARY,
              }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
                  e.currentTarget.style.color = "white";
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = PETCARE_PRIMARY;
                }
              }}
            >
              <Upload className="h-4 w-4 mr-2" aria-hidden="true" />
              {isUploading
                ? t("form.fields.logo_url.uploading")
                : t("form.fields.logo_url.upload")}
            </Button>
            <p className="text-sm text-muted-foreground">
              {t("form.fields.logo_url.helper")}
            </p>
          </div>
          <input
            key={fileInputKey}
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
            disabled={isBusy}
            aria-label={t("form.fields.logo_url.upload")}
          />
        </div>
      </div>
    </div>
  );
}
