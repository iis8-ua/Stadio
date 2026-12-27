import { useRef } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { useToast } from "../hooks/useToast";

interface ImageUrlInputProps {
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  /** Ancho de la vista previa. */
  previewClassName?: string;
}

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Campo de imagen que permite pegar una URL o subir un archivo local.
 * El archivo se convierte en data URL para que la demo funcione sin backend.
 */
export function ImageUrlInput({
  label,
  value,
  onChange,
  previewClassName = "h-20 w-28",
}: ImageUrlInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { notify } = useToast();
  const isUploaded = value?.startsWith("data:");

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("El archivo debe ser una imagen.", "error");
      return;
    }
    if (file.size > MAX_BYTES) {
      notify("La imagen no puede superar 2 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange(reader.result);
    };
    reader.onerror = () => notify("No se pudo leer la imagen.", "error");
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">{label}</span>
      <div className="flex flex-wrap items-start gap-3">
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-stadio-gray-light dark:border-white/10 dark:bg-white/5 ${previewClassName}`}>
          {value ? (
            <img src={value} alt="Vista previa" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={22} className="text-stadio-gray" />
          )}
        </div>
        <div className="min-w-[220px] flex-1 space-y-2">
          <Input
            value={isUploaded ? "" : value ?? ""}
            onChange={(event) => onChange(event.target.value.trim() || undefined)}
            placeholder={isUploaded ? "Imagen subida desde el ordenador" : "https://... o /ruta-interna"}
            aria-label={label}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              <Upload size={14} /> SUBIR DESDE EL ORDENADOR
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
                <Trash2 size={14} /> QUITAR
              </Button>
            )}
          </div>
          <p className="text-[11px] text-stadio-gray dark:text-white/40">
            Puedes usar una URL o subir una imagen JPG, PNG o SVG de hasta 2 MB.
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
