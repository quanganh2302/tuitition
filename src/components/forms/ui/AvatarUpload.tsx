import { CldUploadWidget } from "next-cloudinary";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { secondaryButton } from "./FormDialog";

export type Photo = { secure_url: string };

export default function AvatarUpload({ src, onUpload }: {
  src?: string;
  onUpload: (image: Photo) => void;
}) {
  const t = useTranslations("Forms");
  const tc = useTranslations("Common");
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-lucasPurpleLight p-3 sm:col-span-2">
      <Image src={src || "/noAvatar.png"} alt={t("avatar")} width={64} height={64}
        className="h-16 w-16 shrink-0 rounded-full bg-white object-cover ring-2 ring-white" />
      <div className="space-y-1">
        <p className="font-medium text-slate-700">{t("avatar")}</p>
        <CldUploadWidget
          uploadPreset="diemDanh"
          onSuccess={(result, { widget }) => {
            if (result.info && typeof result.info !== "string") onUpload(result.info);
            widget.close();
          }}
        >
          {({ open }) => (
            <button type="button" onClick={() => open()} className={`${secondaryButton} flex items-center gap-2`}>
              <Image src="/upload.png" alt="" width={20} height={20} />
              {src ? t("change_photo") : tc("upload_photo")}
            </button>
          )}
        </CldUploadWidget>
      </div>
    </div>
  );
}
