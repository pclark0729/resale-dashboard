import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

export default function Insights() {
  const utils = trpc.useUtils();
  const { data: insights, isLoading } = trpc.insights.list.useQuery({
    dismissed: false,
  });

  const dismissInsight = trpc.insights.dismiss.useMutation({
    onSuccess: () => {
      utils.insights.list.invalidate();
      toast.success("Insight dismissed");
    },
    onError: (error) => {
      toast.error("Failed to dismiss insight: " + error.message);
    },
  });

  const generateMarketInsights = trpc.insights.generateMarketInsights.useMutation({
    onSuccess: () => {
      utils.insights.list.invalidate();
      toast.success("Market insights generated!");
    },
    onError: (error) => {
      toast.error("Failed to generate insights: " + error.message);
    },
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "product":
        return "📦";
      case "market":
        return "📊";
      case "performance":
        return "📈";
      case "recommendation":
        return "💡";
      default:
        return "ℹ️";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
          <p className="text-muted-foreground mt-2">
            AI-powered recommendations and market analysis
          </p>
        </div>
        <Button
          onClick={() => generateMarketInsights.mutate()}
          disabled={generateMarketInsights.isPending}
        >
          <Sparkles className="h-4 w-4 mr-2" />
          {generateMarketInsights.isPending ? "Generating..." : "Generate Insights"}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : insights && insights.length > 0 ? (
        <div className="space-y-4">
          {insights.map((insight) => (
            <Card key={insight.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{getTypeIcon(insight.type)}</span>
                      <CardTitle className="text-lg">{insight.title}</CardTitle>
                    </div>
                    <CardDescription className="flex items-center gap-2">
                      <Badge className={getPriorityColor(insight.priority)}>
                        {insight.priority} priority
                      </Badge>
                      <span>•</span>
                      <span>{insight.type}</span>
                      <span>•</span>
                      <span>{new Date(insight.createdAt).toLocaleDateString()}</span>
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dismissInsight.mutate({ id: insight.id })}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{insight.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Lightbulb className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">No insights yet</p>
            <p className="text-sm text-muted-foreground mt-2">
              Generate market insights to get AI-powered recommendations
            </p>
            <Button
              className="mt-4"
              onClick={() => generateMarketInsights.mutate()}
              disabled={generateMarketInsights.isPending}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {generateMarketInsights.isPending ? "Generating..." : "Generate Insights"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
