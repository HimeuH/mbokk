// One file per icon: importing the package root would ship all 1,500 of them.
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Camera from "lucide-react-native/icons/camera";
import Check from "lucide-react-native/icons/check";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Delete from "lucide-react-native/icons/delete";
import Hand from "lucide-react-native/icons/hand";
import Home from "lucide-react-native/icons/home";
import ImageIcon from "lucide-react-native/icons/image";
import Link2 from "lucide-react-native/icons/link-2";
import Lock from "lucide-react-native/icons/lock";
import LogOut from "lucide-react-native/icons/log-out";
import MessageCircle from "lucide-react-native/icons/message-circle";
import Network from "lucide-react-native/icons/network";
import Plus from "lucide-react-native/icons/plus";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Search from "lucide-react-native/icons/search";
import Share2 from "lucide-react-native/icons/share-2";
import UserRound from "lucide-react-native/icons/user-round";
import X from "lucide-react-native/icons/x";
import BookOpen from "lucide-react-native/icons/book-open";
import Calendar from "lucide-react-native/icons/calendar";
import Pencil from "lucide-react-native/icons/pencil";
import ListChecks from "lucide-react-native/icons/list-checks";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { color, type ColorName } from "@/theme/tokens";

const icons = {
  story: BookOpen,
  open: ChevronDown,
  review: ListChecks,
  write: Pencil,
  calendar: Calendar,
  back: ArrowLeft,
  camera: Camera,
  yes: Check,
  next: ChevronRight,
  erase: Delete,
  help: Hand,
  home: Home,
  picture: ImageIcon,
  link: Link2,
  lock: Lock,
  leave: LogOut,
  message: MessageCircle,
  tree: Network,
  add: Plus,
  retry: RotateCcw,
  search: Search,
  share: Share2,
  me: UserRound,
  no: X,
};

export type IconName = keyof typeof icons;

/** Decorative: the control or the word next to it carries the label. */
export function Icon({ name, size = 24, tone = "ink" }: { name: IconName; size?: number; tone?: ColorName }) {
  const Glyph = icons[name];
  return <Glyph size={size} color={color[tone]} strokeWidth={2.25} />;
}
