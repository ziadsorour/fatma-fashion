CREATE TABLE `addresses` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`label` text,
	`full_name` text NOT NULL,
	`phone` text NOT NULL,
	`governorate` text NOT NULL,
	`city` text NOT NULL,
	`address_line1` text NOT NULL,
	`address_line2` text,
	`building_info` text,
	`delivery_instructions` text,
	`is_default` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `addr_user_id_idx` ON `addresses` (`user_id`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`action` text NOT NULL,
	`entity_type` text,
	`entity_id` text,
	`old_values` text,
	`new_values` text,
	`ip_address` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `al_user_idx` ON `audit_log` (`user_id`);--> statement-breakpoint
CREATE INDEX `al_entity_idx` ON `audit_log` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `al_created_idx` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `cart_items` (
	`id` text PRIMARY KEY NOT NULL,
	`cart_id` text NOT NULL,
	`variant_id` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ci_cart_idx` ON `cart_items` (`cart_id`);--> statement-breakpoint
CREATE INDEX `ci_variant_idx` ON `cart_items` (`variant_id`);--> statement-breakpoint
CREATE TABLE `carts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`session_id` text,
	`coupon_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `cart_user_idx` ON `carts` (`user_id`);--> statement-breakpoint
CREATE INDEX `cart_session_idx` ON `carts` (`session_id`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`slug` text NOT NULL,
	`description_ar` text,
	`description_en` text,
	`image_url` text,
	`parent_id` text,
	`display_order` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cat_slug_idx` ON `categories` (`slug`);--> statement-breakpoint
CREATE INDEX `cat_parent_idx` ON `categories` (`parent_id`);--> statement-breakpoint
CREATE INDEX `cat_order_idx` ON `categories` (`display_order`);--> statement-breakpoint
CREATE TABLE `cms_pages` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title_ar` text NOT NULL,
	`title_en` text NOT NULL,
	`content_ar` text,
	`content_en` text,
	`seo_title_ar` text,
	`seo_title_en` text,
	`seo_description_ar` text,
	`seo_description_en` text,
	`is_published` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cmsp_slug_idx` ON `cms_pages` (`slug`);--> statement-breakpoint
CREATE TABLE `cms_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`page` text NOT NULL,
	`section_type` text NOT NULL,
	`title_ar` text,
	`title_en` text,
	`subtitle_ar` text,
	`subtitle_en` text,
	`content` text,
	`image_url` text,
	`link_url` text,
	`display_order` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `cms_page_idx` ON `cms_sections` (`page`);--> statement-breakpoint
CREATE INDEX `cms_order_idx` ON `cms_sections` (`page`,`display_order`);--> statement-breakpoint
CREATE TABLE `collection_products` (
	`collection_id` text NOT NULL,
	`product_id` text NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`collection_id`, `product_id`),
	FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`slug` text NOT NULL,
	`description_ar` text,
	`description_en` text,
	`image_url` text,
	`banner_url` text,
	`type` text DEFAULT 'manual' NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coll_slug_idx` ON `collections` (`slug`);--> statement-breakpoint
CREATE INDEX `coll_order_idx` ON `collections` (`display_order`);--> statement-breakpoint
CREATE TABLE `coupon_redemptions` (
	`id` text PRIMARY KEY NOT NULL,
	`coupon_id` text NOT NULL,
	`order_id` text NOT NULL,
	`user_id` text,
	`discount_amount` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `cr_coupon_idx` ON `coupon_redemptions` (`coupon_id`);--> statement-breakpoint
CREATE INDEX `cr_order_idx` ON `coupon_redemptions` (`order_id`);--> statement-breakpoint
CREATE INDEX `cr_user_idx` ON `coupon_redemptions` (`user_id`);--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`type` text NOT NULL,
	`value` integer NOT NULL,
	`min_order_value` integer,
	`max_discount` integer,
	`start_date` integer,
	`end_date` integer,
	`total_limit` integer,
	`per_customer_limit` integer DEFAULT 1 NOT NULL,
	`usage_count` integer DEFAULT 0 NOT NULL,
	`applies_to_products` text,
	`applies_to_categories` text,
	`new_customers_only` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coup_code_idx` ON `coupons` (`code`);--> statement-breakpoint
CREATE INDEX `coup_active_idx` ON `coupons` (`is_active`);--> statement-breakpoint
CREATE TABLE `customer_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`phone` text,
	`default_address_id` text,
	`lifetime_spent` integer DEFAULT 0 NOT NULL,
	`order_count` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cp_user_id_idx` ON `customer_profiles` (`user_id`);--> statement-breakpoint
CREATE TABLE `inventory_movements` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`type` text NOT NULL,
	`quantity` integer NOT NULL,
	`reference_type` text,
	`reference_id` text,
	`notes` text,
	`created_by` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `im_variant_idx` ON `inventory_movements` (`variant_id`);--> statement-breakpoint
CREATE INDEX `im_type_idx` ON `inventory_movements` (`type`);--> statement-breakpoint
CREATE INDEX `im_ref_idx` ON `inventory_movements` (`reference_type`,`reference_id`);--> statement-breakpoint
CREATE INDEX `im_created_idx` ON `inventory_movements` (`created_at`);--> statement-breakpoint
CREATE TABLE `notification_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text,
	`recipient` text NOT NULL,
	`channel` text NOT NULL,
	`subject` text,
	`body` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`error` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `notification_templates`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `nl_template_idx` ON `notification_logs` (`template_id`);--> statement-breakpoint
CREATE INDEX `nl_status_idx` ON `notification_logs` (`status`);--> statement-breakpoint
CREATE INDEX `nl_created_idx` ON `notification_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `notification_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`event_type` text NOT NULL,
	`subject_ar` text,
	`subject_en` text,
	`body_ar` text,
	`body_en` text,
	`channels` text,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nt_event_idx` ON `notification_templates` (`event_type`);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`product_id` text NOT NULL,
	`variant_id` text NOT NULL,
	`product_name_snapshot` text,
	`sku_snapshot` text,
	`variant_info_snapshot` text,
	`unit_price` integer NOT NULL,
	`discount` integer DEFAULT 0 NOT NULL,
	`quantity` integer NOT NULL,
	`total` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `oi_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `oi_product_idx` ON `order_items` (`product_id`);--> statement-breakpoint
CREATE INDEX `oi_variant_idx` ON `order_items` (`variant_id`);--> statement-breakpoint
CREATE TABLE `order_status_history` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`old_status` text,
	`new_status` text NOT NULL,
	`changed_by` text,
	`reason` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `osh_order_idx` ON `order_status_history` (`order_id`);--> statement-breakpoint
CREATE INDEX `osh_created_idx` ON `order_status_history` (`created_at`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`order_number` text NOT NULL,
	`user_id` text,
	`guest_email` text,
	`guest_phone` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`payment_method` text,
	`subtotal` integer DEFAULT 0 NOT NULL,
	`discount_amount` integer DEFAULT 0 NOT NULL,
	`shipping_fee` integer DEFAULT 0 NOT NULL,
	`tax_amount` integer DEFAULT 0 NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	`coupon_id` text,
	`customer_name` text,
	`customer_phone` text,
	`customer_email` text,
	`shipping_governorate` text,
	`shipping_city` text,
	`shipping_address` text,
	`shipping_building` text,
	`shipping_instructions` text,
	`shipping_method` text,
	`tracking_number` text,
	`estimated_delivery` text,
	`internal_notes` text,
	`customer_notes` text,
	`cancellation_reason` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ord_number_idx` ON `orders` (`order_number`);--> statement-breakpoint
CREATE INDEX `ord_user_idx` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `ord_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `ord_pay_status_idx` ON `orders` (`payment_status`);--> statement-breakpoint
CREATE INDEX `ord_created_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE INDEX `ord_guest_email_idx` ON `orders` (`guest_email`);--> statement-breakpoint
CREATE INDEX `ord_guest_phone_idx` ON `orders` (`guest_phone`);--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`method` text,
	`provider` text,
	`provider_transaction_id` text,
	`amount` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`provider_response` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `pay_order_idx` ON `payments` (`order_id`);--> statement-breakpoint
CREATE INDEX `pay_status_idx` ON `payments` (`status`);--> statement-breakpoint
CREATE TABLE `product_images` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`url` text NOT NULL,
	`alt_text_ar` text,
	`alt_text_en` text,
	`display_order` integer DEFAULT 0 NOT NULL,
	`is_primary` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `pi_product_idx` ON `product_images` (`product_id`);--> statement-breakpoint
CREATE INDEX `pi_order_idx` ON `product_images` (`display_order`);--> statement-breakpoint
CREATE TABLE `product_variants` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`sku` text NOT NULL,
	`size` text,
	`color_name_ar` text,
	`color_name_en` text,
	`color_hex` text,
	`price_override` integer,
	`quantity_on_hand` integer DEFAULT 0 NOT NULL,
	`quantity_reserved` integer DEFAULT 0 NOT NULL,
	`low_stock_threshold` integer DEFAULT 5 NOT NULL,
	`barcode` text,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pv_sku_idx` ON `product_variants` (`sku`);--> statement-breakpoint
CREATE INDEX `pv_product_idx` ON `product_variants` (`product_id`);--> statement-breakpoint
CREATE INDEX `pv_barcode_idx` ON `product_variants` (`barcode`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`slug` text NOT NULL,
	`description_ar` text,
	`description_en` text,
	`sku` text NOT NULL,
	`category_id` text,
	`price` integer NOT NULL,
	`sale_price` integer,
	`cost_price` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	`is_featured` integer DEFAULT 0 NOT NULL,
	`is_bestseller` integer DEFAULT 0 NOT NULL,
	`tags` text,
	`seo_title_ar` text,
	`seo_title_en` text,
	`seo_description_ar` text,
	`seo_description_en` text,
	`published_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `prod_slug_idx` ON `products` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `prod_sku_idx` ON `products` (`sku`);--> statement-breakpoint
CREATE INDEX `prod_category_idx` ON `products` (`category_id`);--> statement-breakpoint
CREATE INDEX `prod_status_idx` ON `products` (`status`);--> statement-breakpoint
CREATE INDEX `prod_featured_idx` ON `products` (`is_featured`);--> statement-breakpoint
CREATE INDEX `prod_bestseller_idx` ON `products` (`is_bestseller`);--> statement-breakpoint
CREATE INDEX `prod_created_idx` ON `products` (`created_at`);--> statement-breakpoint
CREATE TABLE `recently_viewed` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`session_id` text,
	`product_id` text NOT NULL,
	`viewed_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `rv_user_idx` ON `recently_viewed` (`user_id`);--> statement-breakpoint
CREATE INDEX `rv_session_idx` ON `recently_viewed` (`session_id`);--> statement-breakpoint
CREATE INDEX `rv_product_idx` ON `recently_viewed` (`product_id`);--> statement-breakpoint
CREATE INDEX `rv_viewed_idx` ON `recently_viewed` (`viewed_at`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`user_id` text NOT NULL,
	`rating` integer NOT NULL,
	`title` text,
	`comment` text,
	`is_approved` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `rev_product_idx` ON `reviews` (`product_id`);--> statement-breakpoint
CREATE INDEX `rev_user_idx` ON `reviews` (`user_id`);--> statement-breakpoint
CREATE INDEX `rev_approved_idx` ON `reviews` (`is_approved`);--> statement-breakpoint
CREATE TABLE `shipping_zones` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`governorates` text NOT NULL,
	`shipping_fee` integer NOT NULL,
	`free_shipping_threshold` integer,
	`estimated_days_min` integer NOT NULL,
	`estimated_days_max` integer NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sz_active_idx` ON `shipping_zones` (`is_active`);--> statement-breakpoint
CREATE TABLE `store_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `uploads` (
	`key` text PRIMARY KEY NOT NULL,
	`content_type` text NOT NULL,
	`data` blob NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`role` text DEFAULT 'customer' NOT NULL,
	`email_verified` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);--> statement-breakpoint
CREATE INDEX `users_phone_idx` ON `users` (`phone`);--> statement-breakpoint
CREATE TABLE `wishlists` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`product_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wl_user_product_idx` ON `wishlists` (`user_id`,`product_id`);