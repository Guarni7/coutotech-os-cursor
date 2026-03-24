import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface AutocompleteItem {
  id: string;
  label: string;
  sublabel?: string;
}

interface Props {
  placeholder?: string;
  items: AutocompleteItem[];
  value: string;
  onChange: (value: string) => void;
  onSelect: (item: AutocompleteItem) => void;
  className?: string;
  disabled?: boolean;
}

export function Autocomplete({ placeholder, items, value, onChange, onSelect, className, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        className={className}
        disabled={disabled}
      />
      {open && items.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg max-h-48 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                "w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors",
                "flex flex-col"
              )}
              onClick={() => { onSelect(item); setOpen(false); }}
            >
              <span className="font-medium">{item.label}</span>
              {item.sublabel && <span className="text-xs text-muted-foreground">{item.sublabel}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
