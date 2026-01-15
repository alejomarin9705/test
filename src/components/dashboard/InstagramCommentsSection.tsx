import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useInstagramAnalysis } from "@/contexts/InstagramAnalysisContext";
import { MessageSquare } from "lucide-react";

const InstagramCommentsSection = () => {
  const { analysisResult } = useInstagramAnalysis();

  if (!analysisResult) return null;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          Comentarios Analizados ({analysisResult.comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {analysisResult.comments.map((comment) => (
              <div key={comment.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-semibold text-sm text-gray-700">@{comment.username || 'usuario'}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(comment.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{comment.text}</p>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default InstagramCommentsSection;
