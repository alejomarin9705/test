import { ReactNode } from 'react';

interface PlatformTabHeaderProps {
  question: string;
  note: string;
  icon?: ReactNode;
}

const PlatformTabHeader = ({ question, note, icon }: PlatformTabHeaderProps) => {
  return (
    <div className="mb-6 pb-4 border-b border-border">
      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
        {icon}
        {question}
      </h3>
      <p className="text-sm text-muted-foreground mt-1">{note}</p>
    </div>
  );
};

export default PlatformTabHeader;
