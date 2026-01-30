import { Play, FileText, BookOpen, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface LectureCardProps {
  id: string;
  title: string;
  lectureType: "VIDEO" | "PDF" | "DPP" | "NOTES";
  position: number;
  isLocked?: boolean;
  duration?: number;
  onClick?: () => void;
}

const typeConfig = {
  VIDEO: { icon: Play, label: "VIDEO", color: "bg-primary/10 text-primary" },
  PDF: { icon: FileText, label: "PDF", color: "bg-orange-100 text-orange-600" },
  DPP: { icon: BookOpen, label: "DPP", color: "bg-green-100 text-green-600" },
  NOTES: { icon: FileText, label: "NOTES", color: "bg-purple-100 text-purple-600" },
};

export const LectureCard = ({
  title,
  lectureType,
  position,
  isLocked = false,
  onClick,
}: LectureCardProps) => {
  const config = typeConfig[lectureType] || typeConfig.VIDEO;
  const Icon = config.icon;

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 p-4 bg-card border border-border rounded-xl cursor-pointer transition-all",
        "hover:shadow-md hover:border-primary/20",
        isLocked && "opacity-70"
      )}
    >
      {/* Thumbnail with play icon */}
      <div className="relative min-w-[80px] h-[60px] rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center justify-center">
          {isLocked ? (
            <Lock className="h-6 w-6 text-white/80" />
          ) : (
            <Play className="h-6 w-6 text-white fill-white" />
          )}
        </div>
        <span className="absolute bottom-1 left-1 text-[10px] text-white/80 font-medium">
          {position}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-foreground line-clamp-1">{title}</h4>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-muted-foreground uppercase">LECTURE</span>
          <span className="text-xs text-muted-foreground">•</span>
          <Badge variant="secondary" className={cn("text-xs px-2 py-0", config.color)}>
            {config.label}
          </Badge>
        </div>
      </div>

      {/* Action Button */}
      <Button 
        size="sm" 
        className="bg-slate-800 hover:bg-slate-700 text-white rounded-lg px-4"
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
      >
        {lectureType === "VIDEO" ? "Watch Lecture" : "View"}
      </Button>
    </div>
  );
};

export default LectureCard;
