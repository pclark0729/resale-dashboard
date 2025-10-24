CREATE TABLE `analytics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`metric` varchar(100) NOT NULL,
	`value` int NOT NULL,
	`category` varchar(100),
	`date` timestamp NOT NULL,
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `analytics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `insights` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('product','market','performance','recommendation') NOT NULL,
	`title` varchar(300) NOT NULL,
	`content` text NOT NULL,
	`priority` enum('high','medium','low') NOT NULL DEFAULT 'medium',
	`productId` int,
	`dismissed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `insights_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int,
	`title` varchar(500) NOT NULL,
	`purchasePrice` int NOT NULL,
	`targetResalePrice` int NOT NULL,
	`actualResalePrice` int,
	`category` varchar(100) NOT NULL,
	`condition` varchar(50) NOT NULL,
	`status` enum('in_stock','listed','sold','returned') NOT NULL DEFAULT 'in_stock',
	`location` varchar(200),
	`listingUrl` text,
	`photos` text,
	`notes` text,
	`purchasedAt` timestamp NOT NULL,
	`listedAt` timestamp,
	`soldAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(500) NOT NULL,
	`listedPrice` int NOT NULL,
	`targetBuyPrice` int NOT NULL,
	`estimatedResale` int NOT NULL,
	`projectedProfit` int NOT NULL,
	`category` varchar(100) NOT NULL,
	`condition` varchar(50) NOT NULL,
	`priority` enum('hot','high','medium') NOT NULL,
	`status` enum('new','contacted','negotiating','approved','passed','purchased') NOT NULL DEFAULT 'new',
	`location` varchar(200),
	`listingUrl` text NOT NULL,
	`listingId` varchar(100),
	`sellerName` varchar(200),
	`sellerPhone` varchar(50),
	`notes` text,
	`aiInsights` text,
	`foundAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	`reviewedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `schedules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('pickup','dropoff') NOT NULL,
	`productId` int,
	`inventoryId` int,
	`title` varchar(300) NOT NULL,
	`address` text NOT NULL,
	`contactName` varchar(200),
	`contactPhone` varchar(50),
	`scheduledAt` timestamp NOT NULL,
	`status` enum('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`notes` text,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `schedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scraperConfigs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`category` varchar(100) NOT NULL,
	`searchTerm` varchar(300) NOT NULL,
	`minPrice` int NOT NULL,
	`maxPrice` int NOT NULL,
	`daysListed` int NOT NULL DEFAULT 1,
	`filterKeywords` text NOT NULL,
	`typicalMargin` int NOT NULL,
	`minProfitTarget` int NOT NULL DEFAULT 50000,
	`enabled` boolean NOT NULL DEFAULT true,
	`lastRun` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scraperConfigs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scraperRuns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`configId` int,
	`status` enum('running','completed','failed') NOT NULL,
	`listingsFound` int NOT NULL DEFAULT 0,
	`profitableDeals` int NOT NULL DEFAULT 0,
	`productsAdded` int NOT NULL DEFAULT 0,
	`errorMessage` text,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `scraperRuns_id` PRIMARY KEY(`id`)
);
