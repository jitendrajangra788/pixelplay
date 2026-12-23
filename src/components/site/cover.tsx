import Image from "next/image";
import { isUploadedMedia } from "@/lib/utils";

export function Cover({
  src,
  alt,
  priority = false,
  className = "",
  sizes = "(min-width: 1280px) 40vw, (min-width: 768px) 50vw, 100vw",
  fit = "cover",
  quality = 75,
}: {
  src?: string | null;
  alt: string;
  priority?: boolean;
  className?: string;
  sizes?: string;
  fit?: "cover" | "contain";
  quality?: number;
}) {
  if (!src) {
    return <div className={`absolute inset-0 bg-[#1a1612] ${className}`} aria-hidden="true" />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      quality={quality}
      unoptimized={isUploadedMedia(src)}
      className={`${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
      sizes={sizes}
    />
  );
}
