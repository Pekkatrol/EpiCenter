import { Description, Input, Label, ListBox, Select, Spinner, Switch, TextArea, TextField, toast } from "@heroui/react";
import { ImagePlus, X } from "lucide-react";
import { useId, useState } from "react";
import { api, unwrap } from "@/lib/api";

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  isRequired?: boolean;
  placeholder?: string;
  description?: string;
};

type TextProps = FieldProps & {
  type?: "text" | "email" | "password" | "date" | "datetime-local";
  autoComplete?: string;
  minLength?: number;
  /** Valeurs déjà utilisées, proposées à la saisie. */
  suggestions?: (string | null | undefined)[];
};

export function TextInput({ label, placeholder, description, suggestions, type = "text", ...props }: TextProps) {
  const listId = useId();
  const options = suggestions && [...new Set(suggestions.filter((s): s is string => !!s))].sort();
  return (
    <TextField className="w-full" type={type} {...props}>
      <Label>{label}</Label>
      <Input className="w-full" placeholder={placeholder} list={options && listId} />
      {options && <datalist id={listId}>{options.map((o) => <option key={o} value={o} />)}</datalist>}
      {description && <Description>{description}</Description>}
    </TextField>
  );
}

export function TextAreaInput({ label, placeholder, description, rows = 4, ...props }: FieldProps & { rows?: number }) {
  return (
    <TextField className="w-full" {...props}>
      <Label>{label}</Label>
      <TextArea className="w-full" placeholder={placeholder} rows={rows} />
      {description && <Description>{description}</Description>}
    </TextField>
  );
}

type NumberProps = Omit<FieldProps, "value" | "onChange"> & {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
};

export function NumberInput({ label, value, onChange, placeholder, description, min = 0, max, ...props }: NumberProps) {
  return (
    <TextField
      className="w-full"
      value={value === null ? "" : String(value)}
      onChange={(text) => onChange(text === "" ? null : Math.trunc(Number(text)))}
      {...props}
    >
      <Label>{label}</Label>
      <Input className="w-full" type="number" inputMode="numeric" min={min} max={max} step={1} placeholder={placeholder} />
      {description && <Description>{description}</Description>}
    </TextField>
  );
}

const EMPTY = "__none__";

type SelectProps<T extends string> = {
  label: string;
  value: T | null;
  onChange: (value: T | null) => void;
  options: readonly { value: T; label: string }[];
  /** Si présent, ajoute un choix « aucun » portant ce texte. */
  emptyLabel?: string;
  className?: string;
  hideLabel?: boolean;
};

export function SelectInput<T extends string>({ label, value, onChange, options, emptyLabel, className = "w-full", hideLabel }: SelectProps<T>) {
  const items = [...(emptyLabel ? [{ value: EMPTY, label: emptyLabel }] : []), ...options];
  return (
    <Select
      className={className}
      aria-label={hideLabel ? label : undefined}
      placeholder="Choisir"
      value={value ?? (emptyLabel ? EMPTY : null)}
      onChange={(key) => onChange(key === EMPTY || key === null ? null : (String(key) as T))}
    >
      {!hideLabel && <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {items.map((item) => (
            <ListBox.Item key={item.value} id={item.value} textValue={item.label}>
              {item.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function SwitchInput({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <Switch isSelected={value} onChange={onChange}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {label}
      </Switch.Content>
    </Switch>
  );
}

export function ImageInput({ label, value, onChange }: { label: string; value: string | null; onChange: (url: string | null) => void }) {
  const [isUploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      onChange((await unwrap(api.media.post({ file }))).url);
    } catch (error) {
      toast.danger(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {value ? (
        <div className="relative w-fit">
          <img src={value} alt="" className="h-28 rounded-lg border border-border object-cover" />
          <button
            type="button"
            aria-label="Retirer l'image"
            onClick={() => onChange(null)}
            className="absolute -top-2 -right-2 cursor-pointer rounded-full bg-foreground p-1 text-background"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-4 py-2 text-sm text-muted focus-within:ring-2 focus-within:ring-focus hover:border-brand-text hover:text-brand-text">
          {isUploading ? <Spinner size="sm" /> : <ImagePlus size={16} />}
          {isUploading ? "Envoi…" : "Choisir une image (JPEG, PNG, WebP)"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={isUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
      )}
    </div>
  );
}
