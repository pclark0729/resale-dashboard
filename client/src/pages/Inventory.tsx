import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Box, ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";

export default function Inventory() {
  const [statusFilter, setStatusFilter] = useState("in_stock");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [targetResalePrice, setTargetResalePrice] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");

  const utils = trpc.useUtils();
  const { data: inventory, isLoading } = trpc.inventory.list.useQuery({
    status: statusFilter === "all" ? undefined : [statusFilter],
  });

  const createItem = trpc.inventory.create.useMutation({
    onSuccess: () => {
      utils.inventory.list.invalidate();
      utils.analytics.getDashboardStats.invalidate();
      toast.success("Item added to inventory");
      setAddDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to add item: " + error.message);
    },
  });

  const updateItem = trpc.inventory.update.useMutation({
    onSuccess: () => {
      utils.inventory.list.invalidate();
      utils.analytics.getDashboardStats.invalidate();
      toast.success("Item updated");
    },
    onError: (error) => {
      toast.error("Failed to update item: " + error.message);
    },
  });

  const resetForm = () => {
    setTitle("");
    setPurchasePrice("");
    setTargetResalePrice("");
    setCategory("");
    setCondition("");
  };

  const handleAddItem = () => {
    if (!title || !purchasePrice || !targetResalePrice || !category || !condition) {
      toast.error("Please fill in all required fields");
      return;
    }

    createItem.mutate({
      title,
      purchasePrice: Math.round(parseFloat(purchasePrice) * 100),
      targetResalePrice: Math.round(parseFloat(targetResalePrice) * 100),
      category,
      condition,
      purchasedAt: new Date(),
    });
  };

  const handleMarkAsSold = (item: any) => {
    const actualPrice = prompt("Enter actual sale price:");
    if (actualPrice) {
      updateItem.mutate({
        id: item.id,
        status: "sold",
        actualResalePrice: Math.round(parseFloat(actualPrice) * 100),
        soldAt: new Date(),
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "in_stock":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "listed":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "sold":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-2">Manage your purchased items for resale</p>
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="in_stock">In Stock</TabsTrigger>
          <TabsTrigger value="listed">Listed</TabsTrigger>
          <TabsTrigger value="sold">Sold</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={statusFilter} className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-3/4" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : inventory && inventory.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {inventory.map((item) => (
                <Card key={item.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base line-clamp-2">{item.title}</CardTitle>
                      <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                    </div>
                    <CardDescription>{item.category} • {item.condition}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Purchase Price:</span>
                        <span className="font-medium">${(item.purchasePrice / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Target Resale:</span>
                        <span className="font-medium">${(item.targetResalePrice / 100).toFixed(2)}</span>
                      </div>
                      {item.actualResalePrice && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sold For:</span>
                          <span className="font-medium">${(item.actualResalePrice / 100).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-muted-foreground font-semibold">
                          {item.status === "sold" ? "Profit:" : "Target Profit:"}
                        </span>
                        <span className="font-bold text-green-600 dark:text-green-400">
                          ${item.status === "sold" 
                            ? ((item.actualResalePrice! - item.purchasePrice) / 100).toFixed(2)
                            : ((item.targetResalePrice - item.purchasePrice) / 100).toFixed(2)
                          }
                        </span>
                      </div>
                    </div>

                    {item.status === "in_stock" && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => updateItem.mutate({ id: item.id, status: "listed", listedAt: new Date() })}
                        >
                          Mark as Listed
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          className="flex-1"
                          onClick={() => handleMarkAsSold(item)}
                        >
                          Mark as Sold
                        </Button>
                      </div>
                    )}

                    {item.status === "listed" && (
                      <Button
                        size="sm"
                        variant="default"
                        className="w-full"
                        onClick={() => handleMarkAsSold(item)}
                      >
                        Mark as Sold
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Box className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No inventory items found</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Inventory Item</DialogTitle>
            <DialogDescription>Add a purchased item to your inventory</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Item Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., MacBook Pro 16-inch"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Purchase Price *</Label>
                <Input
                  id="purchasePrice"
                  type="number"
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetResalePrice">Target Resale *</Label>
                <Input
                  id="targetResalePrice"
                  type="number"
                  step="0.01"
                  value={targetResalePrice}
                  onChange={(e) => setTargetResalePrice(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Input
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Laptops"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="condition">Condition *</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger>
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Like New">Like New</SelectItem>
                  <SelectItem value="Excellent">Excellent</SelectItem>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Fair">Fair</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddDialogOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button onClick={handleAddItem} disabled={createItem.isPending}>
              {createItem.isPending ? "Adding..." : "Add Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
