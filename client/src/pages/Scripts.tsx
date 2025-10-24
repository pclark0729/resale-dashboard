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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Play, Plus, Settings as SettingsIcon, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Scripts() {
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<any>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minProfitTarget, setMinProfitTarget] = useState("500");
  const [enabled, setEnabled] = useState(true);

  const utils = trpc.useUtils();
  const { data: configs, isLoading: configsLoading } = trpc.scraperConfig.list.useQuery();
  const { data: runs, isLoading: runsLoading } = trpc.scraperRuns.list.useQuery({ limit: 20 });

  const createConfig = trpc.scraperConfig.create.useMutation({
    onSuccess: () => {
      utils.scraperConfig.list.invalidate();
      toast.success("Configuration created");
      setConfigDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create config: " + error.message);
    },
  });

  const updateConfig = trpc.scraperConfig.update.useMutation({
    onSuccess: () => {
      utils.scraperConfig.list.invalidate();
      toast.success("Configuration updated");
      setConfigDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update config: " + error.message);
    },
  });

  const deleteConfig = trpc.scraperConfig.delete.useMutation({
    onSuccess: () => {
      utils.scraperConfig.list.invalidate();
      toast.success("Configuration deleted");
    },
    onError: (error) => {
      toast.error("Failed to delete config: " + error.message);
    },
  });

  const resetForm = () => {
    setEditingConfig(null);
    setName("");
    setCategory("");
    setSearchTerm("");
    setMinPrice("");
    setMaxPrice("");
    setMinProfitTarget("500");
    setEnabled(true);
  };

  const handleEdit = (config: any) => {
    setEditingConfig(config);
    setName(config.name);
    setCategory(config.category);
    setSearchTerm(config.searchTerm);
    setMinPrice((config.minPrice / 100).toString());
    setMaxPrice((config.maxPrice / 100).toString());
    setMinProfitTarget((config.minProfitTarget / 100).toString());
    setEnabled(config.enabled);
    setConfigDialogOpen(true);
  };

  const handleSave = () => {
    if (!name || !category || !searchTerm || !minPrice || !maxPrice) {
      toast.error("Please fill in all required fields");
      return;
    }

    const data = {
      name,
      category,
      searchTerm,
      minPrice: Math.round(parseFloat(minPrice) * 100),
      maxPrice: Math.round(parseFloat(maxPrice) * 100),
      daysListed: 7,
      filterKeywords: JSON.stringify([]),
      typicalMargin: 3500, // 35%
      minProfitTarget: Math.round(parseFloat(minProfitTarget) * 100),
      enabled,
    };

    if (editingConfig) {
      updateConfig.mutate({ id: editingConfig.id, ...data });
    } else {
      createConfig.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this configuration?")) {
      deleteConfig.mutate({ id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Scripts & Automation</h1>
          <p className="text-muted-foreground mt-2">
            Configure and manage your scraper settings
          </p>
        </div>
        <Button onClick={() => { resetForm(); setConfigDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Add Configuration
        </Button>
      </div>

      <Tabs defaultValue="configs">
        <TabsList>
          <TabsTrigger value="configs">Configurations</TabsTrigger>
          <TabsTrigger value="history">Run History</TabsTrigger>
        </TabsList>

        <TabsContent value="configs" className="mt-6">
          {configsLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : configs && configs.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {configs.map((config) => (
                <Card key={config.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{config.name}</CardTitle>
                        <CardDescription>{config.category}</CardDescription>
                      </div>
                      <Badge variant={config.enabled ? "default" : "secondary"}>
                        {config.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Search:</span>
                        <span className="font-medium truncate ml-2">{config.searchTerm}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price Range:</span>
                        <span className="font-medium">
                          ${(config.minPrice / 100).toFixed(0)} - ${(config.maxPrice / 100).toFixed(0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Min Profit:</span>
                        <span className="font-medium text-green-600">
                          ${(config.minProfitTarget / 100).toFixed(0)}
                        </span>
                      </div>
                      {config.lastRun && (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Last Run:</span>
                          <span>{new Date(config.lastRun).toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleEdit(config)}
                      >
                        <SettingsIcon className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleDelete(config.id)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <SettingsIcon className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No configurations yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Create a scraper configuration to start finding deals
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          {runsLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="py-4">
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : runs && runs.length > 0 ? (
            <div className="space-y-4">
              {runs.map((run) => (
                <Card key={run.id}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              run.status === "completed"
                                ? "default"
                                : run.status === "failed"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {run.status}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(run.startedAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span>
                            <span className="text-muted-foreground">Found:</span>{" "}
                            <span className="font-medium">{run.listingsFound}</span>
                          </span>
                          <span>
                            <span className="text-muted-foreground">Profitable:</span>{" "}
                            <span className="font-medium">{run.profitableDeals}</span>
                          </span>
                          <span>
                            <span className="text-muted-foreground">Added:</span>{" "}
                            <span className="font-medium">{run.productsAdded}</span>
                          </span>
                        </div>
                        {run.errorMessage && (
                          <p className="text-xs text-destructive">{run.errorMessage}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Play className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No run history</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingConfig ? "Edit" : "Create"} Configuration</DialogTitle>
            <DialogDescription>
              Configure scraper settings for finding deals
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Configuration Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Gaming Laptops"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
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
                <Label htmlFor="searchTerm">Search Term *</Label>
                <Input
                  id="searchTerm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="e.g., gaming laptop RTX"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minPrice">Min Price *</Label>
                <Input
                  id="minPrice"
                  type="number"
                  step="1"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxPrice">Max Price *</Label>
                <Input
                  id="maxPrice"
                  type="number"
                  step="1"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="minProfitTarget">Min Profit *</Label>
                <Input
                  id="minProfitTarget"
                  type="number"
                  step="1"
                  value={minProfitTarget}
                  onChange={(e) => setMinProfitTarget(e.target.value)}
                  placeholder="500"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="enabled"
                checked={enabled}
                onCheckedChange={setEnabled}
              />
              <Label htmlFor="enabled">Enable this configuration</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfigDialogOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={createConfig.isPending || updateConfig.isPending}
            >
              {createConfig.isPending || updateConfig.isPending ? "Saving..." : "Save Configuration"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
