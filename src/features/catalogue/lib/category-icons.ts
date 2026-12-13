import {
  BedDouble,
  Brush,
  Cake,
  Camera,
  Car,
  ConciergeBell,
  Flower2,
  Gem,
  Gift,
  Hotel,
  Lamp,
  Mail,
  Mic,
  Music,
  Palette,
  Scale,
  Shapes,
  Shirt,
  Speaker,
  Tent,
  Users,
  UtensilsCrossed,
  Video,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import {
  CATEGORY_ICON_KEYS,
  DEFAULT_CATEGORY_ICON,
  type CategoryIconKey,
} from '../api/catalogue.schema';

type CategoryIconDef = { Icon: LucideIcon; label: string };

/** How each stored icon key is drawn, and its name in the picker (user request 2026-12-13). */
export const CATEGORY_ICONS: Record<CategoryIconKey, CategoryIconDef> = {
  venue: { Icon: Hotel, label: 'Venue' },
  tent: { Icon: Tent, label: 'Tent' },
  bed: { Icon: BedDouble, label: 'Stay' },
  food: { Icon: UtensilsCrossed, label: 'Food' },
  cake: { Icon: Cake, label: 'Cake' },
  drinks: { Icon: Wine, label: 'Drinks' },
  flower: { Icon: Flower2, label: 'Flowers' },
  lamp: { Icon: Lamp, label: 'Lighting' },
  camera: { Icon: Camera, label: 'Photography' },
  video: { Icon: Video, label: 'Video' },
  makeup: { Icon: Brush, label: 'Makeup' },
  attire: { Icon: Shirt, label: 'Attire' },
  jewellery: { Icon: Gem, label: 'Jewellery' },
  hospitality: { Icon: ConciergeBell, label: 'Hospitality' },
  people: { Icon: Users, label: 'People' },
  transport: { Icon: Car, label: 'Transport' },
  music: { Icon: Music, label: 'Music' },
  mic: { Icon: Mic, label: 'Performers' },
  art: { Icon: Palette, label: 'Art and crafts' },
  sound: { Icon: Speaker, label: 'Sound and effects' },
  legal: { Icon: Scale, label: 'Legal' },
  gift: { Icon: Gift, label: 'Gifts' },
  invite: { Icon: Mail, label: 'Invites' },
  general: { Icon: Shapes, label: 'General' },
};

export function isCategoryIconKey(key: string): key is CategoryIconKey {
  return (CATEGORY_ICON_KEYS as readonly string[]).includes(key);
}

/** The stored key if the app knows it, else `general` (a key from a newer backend, say). */
export function categoryIconKey(key: string): CategoryIconKey {
  return isCategoryIconKey(key) ? key : DEFAULT_CATEGORY_ICON;
}

export function categoryIcon(key: string): CategoryIconDef {
  return CATEGORY_ICONS[categoryIconKey(key)];
}
