import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

export default function Products() {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sellerName, setSellerName] = useState("");
  const [sellerPhone, setSellerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState("new");

  const utils = trpc.useUtils();
  const { data: products, isLoading } = trpc.products.list.useQuery({
    status: statusFilter === "all" ? undefined : [statusFilter],
  });

  const updateProduct = trpc.products.update.useMutation({
    onSuccess: () => {
      utils.products.list.invalidate();
      utils.analytics.getDashboardStats.invalidate();
      toast.success("Product updated successfully");
      setDetailsOpen(false);
    },
    onError: (error) => {
      toast.error("Failed to update product: " + error.message);
    },
  });

  const generateInsights = trpc.products.generateInsights.useMutation({
    onSuccess: (data) => {
      toast.success("AI insights generated!");
      setSelectedProduct((prev: any) => ({ ...prev, aiInsights: data.insights }));
      utils.products.list.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to generate insights: " + error.message);
    },
  });

  const handleApprove = (product: any) => {
    setSelectedProduct(product);
    setSellerName(product.sellerName || "");
    setSellerPhone(product.sellerPhone || "");
    setNotes(product.notes || "");
    setDetailsOpen(true);
  };

  const handlePass = (productId: number) => {
    if (confirm("Are you sure you want to pass on this product?")) {
      updateProduct.mutate({ id: productId, status: "passed" });
    }
  };

  const handleSaveApproval = () => {
    if (!selectedProduct) return;
    updateProduct.mutate({
      id: selectedProduct.id,
      status: "approved",
      sellerName,
      sellerPhone,
      notes,
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "hot":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "high":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "contacted":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
      case "negotiating":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "approved":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "passed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground mt-2">
            Review products found by the scraper and approve deals
          </p>
        </div>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="new">New ({products?.filter(p => p.status === "new").length || 0})</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="passed">Passed</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={statusFilter} className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2 mt-2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <Card key={product.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base line-clamp-2">{product.title}</CardTitle>
                      <Badge className={getPriorityColor(product.priority)}>
                        {product.priority === "hot" ? "🔥" : product.priority === "high" ? "⭐" : "📊"}
                      </Badge>
                    </div>
                    <CardDescription className="flex items-center gap-2">
                      <Badge className={getStatusColor(product.status)}>{product.status}</Badge>
                      <span>•</span>
                      <span>{product.category}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Listed:</span>
                        <span className="font-medium">${(product.listedPrice / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Target Buy:</span>
                        <span className="font-medium">${(product.targetBuyPrice / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Est. Resale:</span>
                        <span className="font-medium">${(product.estimatedResale / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-muted-foreground font-semibold">Profit:</span>
                        <span className="font-bold text-green-600 dark:text-green-400">
                          ${(product.projectedProfit / 100).toFixed(2)}
                        </span>
                      </div>
                      {product.location && (
                        <div className="text-xs text-muted-foreground pt-1">📍 {product.location}</div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <a
                        href={product.listingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View Listing
                      </a>

                      {product.status === "new" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            className="flex-1"
                            onClick={() => handleApprove(product)}
                          >
                            <ThumbsUp className="h-3 w-3 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => handlePass(product.id)}
                          >
                            <ThumbsDown className="h-3 w-3 mr-1" />
                            Pass
                          </Button>
                        </div>
                      )}

                      {!product.aiInsights && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => generateInsights.mutate({ id: product.id })}
                          disabled={generateInsights.isPending}
                        >
                          <Sparkles className="h-3 w-3 mr-1" />
                          {generateInsights.isPending ? "Generating..." : "AI Insights"}
                        </Button>
                      )}

                      {product.aiInsights && (
                        <div className="text-xs p-2 bg-muted rounded-md">
                          <p className="font-medium mb-1">AI Insights:</p>
                          <p className="line-clamp-3">{product.aiInsights}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground">No products found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Run the scraper to find new deals
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Approval Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Approve Product</DialogTitle>
            <DialogDescription>
              Add seller details and notes before approving this deal
            </DialogDescription>
          </DialogHeader>

          {selectedProduct && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <h3 className="font-semibold">{selectedProduct.title}</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Listed Price:</span>{" "}
                    <span className="font-medium">${(selectedProduct.listedPrice / 100).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Target Buy:</span>{" "}
                    <span className="font-medium">${(selectedProduct.targetBuyPrice / 100).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Est. Resale:</span>{" "}
                    <span className="font-medium">${(selectedProduct.estimatedResale / 100).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Profit:</span>{" "}
                    <span className="font-bold text-green-600">${(selectedProduct.projectedProfit / 100).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sellerName">Seller Name</Label>
                  <Input
                    id="sellerName"
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    placeholder="Enter seller's name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sellerPhone">Seller Phone</Label>
                  <Input
                    id="sellerPhone"
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    placeholder="Enter seller's phone number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes about this deal..."
                    rows={4}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveApproval} disabled={updateProduct.isPending}>
              {updateProduct.isPending ? "Saving..." : "Approve Deal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

