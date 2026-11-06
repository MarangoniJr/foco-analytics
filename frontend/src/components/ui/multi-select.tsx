import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  className?: string;
}

/** Seletor multiplo simples (checkbox list), sem dependencia extra de combobox. */
export function MultiSelect({ options, selected, onChange, placeholder, className }: MultiSelectProps) {
  function toggle(value: string) {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {options
            .filter((o) => selected.includes(o.value))
            .map((o) => (
              <Badge key={o.value} variant="secondary">
                {o.label}
              </Badge>
            ))}
        </div>
      )}
      <div className="max-h-40 overflow-y-auto rounded-md border border-input p-2">
        {options.length === 0 && (
          <p className="px-1 py-1.5 text-sm text-muted-foreground">{placeholder ?? "Nenhuma opcao"}</p>
        )}
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 rounded-sm px-1 py-1.5 text-sm hover:bg-muted"
          >
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
