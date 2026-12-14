-- CreateTable
CREATE TABLE "Space" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT NOT NULL DEFAULT 'mdi:forum-outline',
    "tone" TEXT NOT NULL DEFAULT 'primary',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Space_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpaceMember" (
    "id" TEXT NOT NULL,
    "spaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpaceMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Space_key_key" ON "Space"("key");

-- CreateIndex
CREATE INDEX "Space_archived_sortOrder_idx" ON "Space"("archived", "sortOrder");

-- CreateIndex
CREATE INDEX "SpaceMember_userId_idx" ON "SpaceMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SpaceMember_spaceId_userId_key" ON "SpaceMember"("spaceId", "userId");

-- AddForeignKey
ALTER TABLE "SpaceMember" ADD CONSTRAINT "SpaceMember_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "Space"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpaceMember" ADD CONSTRAINT "SpaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed the launch spaces (placeholders until the final list is confirmed;
-- admins can rename, add and archive spaces from the admin page).
INSERT INTO "Space" ("id", "key", "name", "description", "icon", "tone", "sortOrder") VALUES
  ('space_forex',       'forex',       'Forex',       'Currency pairs, macro drivers and FX setups.',        'mdi:currency-usd',          'sky',     10),
  ('space_crypto',      'crypto',      'Crypto',      'Bitcoin, altcoins and on-chain market talk.',         'mdi:bitcoin',               'gold',    20),
  ('space_stocks',      'stocks',      'Stocks',      'Equities, earnings and company analysis.',            'mdi:domain',                'bull',    30),
  ('space_commodities', 'commodities', 'Commodities', 'Gold, oil and other commodity markets.',              'mdi:gold',                  'amber',   40),
  ('space_indices',     'indices',     'Indices',     'US30, NAS100, SPX and global indices.',               'mdi:layers-outline',        'violet',  50),
  ('space_etfs',        'etfs',        'ETFs',        'Exchange-traded funds and portfolio building.',       'mdi:basket-outline',        'sky',     60),
  ('space_options',     'options',     'Options',     'Options strategies, greeks and volatility.',          'mdi:swap-vertical-bold',    'rose',    70),
  ('space_futures',     'futures',     'Futures',     'Futures contracts, rollovers and spreads.',           'mdi:fast-forward-outline',  'primary', 80);

-- Existing posts stored the space's display name ("Forex"); point them at the key.
UPDATE "Post" SET "communityKey" = lower("communityKey")
  WHERE lower("communityKey") IN (SELECT "key" FROM "Space");
