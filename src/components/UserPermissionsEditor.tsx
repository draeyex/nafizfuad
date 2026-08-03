import { PERMISSION_AREAS, PERMISSION_LABELS, type PermissionArea } from "@/hooks/usePermissions";

interface Props {
  granted: string[];
  disabled?: boolean;
  onToggle: (permission: string, enabled: boolean) => void;
}

/** Checkbox grid letting an admin pick exactly which panel areas a user may access. */
export default function UserPermissionsEditor({ granted, disabled, onToggle }: Props) {
  const full = granted.includes("all");

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Panel access</p>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={full}
            disabled={disabled}
            onChange={(e) => onToggle("all", e.target.checked)}
          />
          Full access
        </label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5">
        {PERMISSION_AREAS.map((area: PermissionArea) => (
          <label
            key={area}
            className={`flex items-center gap-2 text-xs cursor-pointer ${full ? "opacity-40" : ""}`}
          >
            <input
              type="checkbox"
              checked={full || granted.includes(area)}
              disabled={disabled || full}
              onChange={(e) => onToggle(area, e.target.checked)}
            />
            {PERMISSION_LABELS[area]}
          </label>
        ))}
      </div>
    </div>
  );
}
