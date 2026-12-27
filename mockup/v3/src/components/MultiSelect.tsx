import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  ariaLabel?: string;
  formatSummary?: (selected: MultiSelectOption[]) => string;
}

/**
 * Desplegable de selección múltiple con búsqueda y etiquetas extraíbles.
 * Pensado para listas que puedan crecer sin ocupar toda la pantalla.
 */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Selecciona opciones…",
  searchPlaceholder = "Buscar…",
  emptyMessage = "Sin resultados.",
  ariaLabel,
  formatSummary,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocumentClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocumentClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query]);

  const selectedOptions = useMemo(
    () => options.filter((option) => value.includes(option.value)),
    [options, value]
  );

  const toggle = (optionValue: string) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((item) => item !== optionValue)
        : [...value, optionValue]
    );
  };

  const summary =
    selectedOptions.length === 0
      ? placeholder
      : formatSummary
        ? formatSummary(selectedOptions)
        : `${selectedOptions.length} ${selectedOptions.length === 1 ? "seleccionado" : "seleccionados"}`;

  return (
    <div className="space-y-2">
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className={`flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm text-stadio-black transition-colors hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5 dark:text-white ${
            open ? "border-red-400 ring-2 ring-red-500/30" : ""
          }`}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
        >
          <span className={selectedOptions.length === 0 ? "text-stadio-gray" : "font-semibold"}>
            {summary}
          </span>
          <ChevronDown
            size={16}
            className={`shrink-0 text-stadio-gray transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-white/15 dark:bg-stadio-black">
            <div className="border-b border-gray-100 p-2 dark:border-white/10">
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-stadio-gray" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-2 text-sm text-stadio-black placeholder:text-stadio-gray focus:border-stadio-red focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </div>
            </div>
            <ul role="listbox" aria-multiselectable="true" className="max-h-56 space-y-0.5 overflow-y-auto p-1">
              {filteredOptions.length === 0 ? (
                <li className="px-2 py-3 text-center text-xs text-stadio-gray">{emptyMessage}</li>
              ) : (
                filteredOptions.map((option) => {
                  const selected = value.includes(option.value);
                  return (
                    <li key={option.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => toggle(option.value)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                          selected
                            ? "bg-stadio-red/10 font-semibold text-stadio-red"
                            : "text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                        }`}
                      >
                        <span
                          className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                            selected
                              ? "border-stadio-red bg-stadio-red"
                              : "border-gray-300 dark:border-white/20"
                          }`}
                        >
                          {selected && <Check size={12} className="text-white" />}
                        </span>
                        <span className="truncate">{option.label}</span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>

      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedOptions.map((option) => (
            <span
              key={option.value}
              className="inline-flex items-center gap-1 rounded-full bg-stadio-red/10 px-2 py-0.5 text-xs font-bold text-stadio-red"
            >
              {option.label}
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== option.value))}
                className="text-stadio-red/60 hover:text-stadio-red"
                aria-label={`Quitar ${option.label}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
