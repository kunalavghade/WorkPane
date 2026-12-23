import {
  BookOpen,
  Briefcase,
  Calendar,
  Code2,
  Compass,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Layers,
  Mail,
  Plane,
  ShoppingBag,
  Sparkles,
  User,
  Youtube,
} from 'lucide-react';

/** Workspace glyphs. Kept out of the service worker so it never pulls in React. */
export const ICON_MAP = {
  folder: Folder,
  briefcase: Briefcase,
  user: User,
  shopping: ShoppingBag,
  plane: Plane,
  compass: Compass,
  mail: Mail,
  youtube: Youtube,
  drive: HardDrive,
  calendar: Calendar,
  file: FileText,
  globe: Globe,
  layers: Layers,
  code: Code2,
  book: BookOpen,
  sparkles: Sparkles,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function WorkspaceGlyph({ name, size = 14, color, style, className }) {
  const Icon = ICON_MAP[name] || Folder;
  return <Icon size={size} color={color} style={style} className={className} />;
}
