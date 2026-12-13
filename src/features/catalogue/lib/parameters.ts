import { Briefcase, Clock, Ruler, Timer, Users, type LucideIcon } from 'lucide-react';
import { PARAMETER_LABEL, type ParameterKey } from '../api/catalogue.schema';

/** "Pax, Hours" for tables and helper text. */
export function parameterList(keys: readonly ParameterKey[]): string {
  return keys.length === 0 ? 'None' : keys.map((key) => PARAMETER_LABEL[key]).join(', ');
}

/** The small icon beside each parameter on a category tile (Services redesign, 2026-12-13). */
export const PARAMETER_ICON: Record<ParameterKey, LucideIcon> = {
  pax: Users,
  hours: Clock,
  minutes: Timer,
  size: Ruler,
  work: Briefcase,
};
