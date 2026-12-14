-- Before spaces existed, posts could be filed under any community name.
-- Posts whose key doesn't match a space would be unreachable from every
-- space, so move them into a "General" space, created only if needed.
INSERT INTO "Space" ("id", "key", "name", "description", "icon", "tone", "sortOrder")
SELECT 'space_general', 'general', 'General', 'General trading discussion.', 'mdi:forum-outline', 'primary', 90
WHERE EXISTS (
  SELECT 1 FROM "Post" p
  WHERE NOT EXISTS (SELECT 1 FROM "Space" s WHERE s."key" = p."communityKey")
)
ON CONFLICT ("key") DO NOTHING;

UPDATE "Post" SET "communityKey" = 'general'
  WHERE NOT EXISTS (SELECT 1 FROM "Space" s WHERE s."key" = "Post"."communityKey")
    AND EXISTS (SELECT 1 FROM "Space" s WHERE s."key" = 'general');
