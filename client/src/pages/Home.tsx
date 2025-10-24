import { trpc } from "@/lib/trpc";
import { AlertCircle, Box, Calendar, DollarSign, Package, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: stats, isLoading: statsLoading } = trpc.analytics.getDashboardStats.useQuery();
  const { data: recentProducts, isLoading: productsLoading } = trpc.products.list.useQuery({
    status: ["new"],
    limit: 5,
  });
  const { data: upcomingSchedules, isLoading: schedulesLoading } = trpc.schedules.list.useQuery({
    status: ["scheduled"],
  });
  const { data: insights, isLoading: insightsLoading } = trpc.insights.list.useQuery({
    dismissed: false,
  });

  const highPriorityInsights = insights?.filter(i => i.priority === "high").slice(0, 2) || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back! Here's an overview of your resale business.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.pendingProducts || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Products awaiting review</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory</CardTitle>
            <Box className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.totalInventory || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Items in stock</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.upcomingSchedules || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Upcoming pickups/dropoffs</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  ${((stats?.totalProfit || 0) / 100).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">From sold items</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Insights Alert */}
      {!insightsLoading && highPriorityInsights.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>AI Insights Available</AlertTitle>
          <AlertDescription>
            You have {highPriorityInsights.length} high-priority insight
            {highPriorityInsights.length > 1 ? "s" : ""} to review.{" "}
            <Link href="/insights">
              <a className="font-medium underline underline-offset-4">View insights</a>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Products */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Products</CardTitle>
            <CardDescription>Products found by scraper awaiting your review</CardDescription>
          </CardHeader>
          <CardContent>
            {productsLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentProducts && recentProducts.length > 0 ? (
              <div className="space-y-4">
                {recentProducts.map((product) => (
                  <div key={product.id} className="flex items-start justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{product.title}</p>
                      <p className="text-sm text-muted-foreground">
                        ${(product.listedPrice / 100).toFixed(2)} • Profit: $
                        {(product.projectedProfit / 100).toFixed(2)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        product.priority === "hot"
                          ? "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          : product.priority === "high"
                            ? "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                            : "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                      }`}
                    >
                      {product.priority === "hot" ? "🔥 Hot" : product.priority === "high" ? "⭐ High" : "📊 Medium"}
                    </span>
                  </div>
                ))}
                <Link href="/products">
                  <Button variant="outline" className="w-full mt-4">
                    View All Products
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-6">
                <Package className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">No products found yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Run the scraper to find deals
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Schedule</CardTitle>
            <CardDescription>Your next pickups and dropoffs</CardDescription>
          </CardHeader>
          <CardContent>
            {schedulesLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : upcomingSchedules && upcomingSchedules.length > 0 ? (
              <div className="space-y-4">
                {upcomingSchedules.slice(0, 5).map((schedule) => (
                  <div key={schedule.id} className="flex items-start space-x-4">
                    <div
                      className={`mt-1 rounded-full p-2 ${
                        schedule.type === "pickup"
                          ? "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                      }`}
                    >
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">{schedule.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(schedule.scheduledAt).toLocaleDateString()} at{" "}
                        {new Date(schedule.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
                <Link href="/schedule">
                  <Button variant="outline" className="w-full mt-4">
                    View Full Schedule
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-6">
                <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">No scheduled events</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and operations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/products">
              <Button variant="outline" className="w-full justify-start">
                <Package className="mr-2 h-4 w-4" />
                Review Products
              </Button>
            </Link>
            <Link href="/inventory">
              <Button variant="outline" className="w-full justify-start">
                <Box className="mr-2 h-4 w-4" />
                Manage Inventory
              </Button>
            </Link>
            <Link href="/scripts">
              <Button variant="outline" className="w-full justify-start">
                <TrendingUp className="mr-2 h-4 w-4" />
                Run Scraper
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

