import { SlotOverridesMap, SlotStatus, TimeSlotDefinition } from '../types/seatSprint';

export const INITIAL_TIME_SLOTS: TimeSlotDefinition[] = [
  { id: 'slot-10-11', period: 'Morning', timeRange: '10:00 AM – 11:00 AM', defaultStatus: 'available' },
  { id: 'slot-11-12', period: 'Morning', timeRange: '11:00 AM – 12:00 PM', defaultStatus: 'available' },
  { id: 'slot-14-15', period: 'Afternoon', timeRange: '2:00 PM – 3:00 PM', defaultStatus: 'available' },
  { id: 'slot-15-16', period: 'Afternoon', timeRange: '3:00 PM – 4:00 PM', defaultStatus: 'available' },
  { id: 'slot-17-18', period: 'Evening', timeRange: '5:00 PM – 6:00 PM', defaultStatus: 'available' },
  { id: 'slot-18-19', period: 'Evening', timeRange: '6:00 PM – 7:00 PM', defaultStatus: 'available' },
  { id: 'slot-19-20', period: 'Evening', timeRange: '7:00 PM – 8:00 PM', defaultStatus: 'available' },
];

export const PREPARATION_STAGES = [
  'Class 11 Aspirant',
  'Class 12 Aspirant',
  'Dropper',
  'Repeater',
  'Other',
] as const;

export const HELP_TOPIC_OPTIONS = [
  'Current preparation status',
  'Mock test score',
  'Weak subjects',
  'Backlog',
  'Specific mentorship goals',
] as const;

export interface AppointmentDateOption {
  iso: string;
  weekday: string;
  dayLabel: string;
  fullLabel: string;
}

/** Generates the next `count` upcoming calendar days starting today */
export function getUpcomingDates(count = 6): AppointmentDateOption[] {
  const dates: AppointmentDateOption[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < count; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const weekday =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayLabel = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const fullLabel = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    dates.push({ iso, weekday, dayLabel, fullLabel });
  }
  return dates;
}

export function buildSlotOverrideKey(dateIso: string, slotId: string): string {
  return `${dateIso}__${slotId}`;
}

export function getEffectiveSlotStatus(
  slot: TimeSlotDefinition,
  dateIso: string,
  overrides: SlotOverridesMap
): SlotStatus {
  const key = buildSlotOverrideKey(dateIso, slot.id);
  return overrides[key] ?? slot.defaultStatus;
}

export function formatSlotDisplay(slot: TimeSlotDefinition): string {
  return `${slot.period}: ${slot.timeRange}`;
}
