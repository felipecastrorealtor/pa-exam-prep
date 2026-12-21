-- 015_expired_status.sql
-- A trial that ran out without the person subscribing now reads `expired`
-- instead of staying `trialing` forever. Access never depended on the label
-- (lib/access.ts already checks the date), but the admin list showed people
-- as "trialing" weeks after their trial ended.
--
-- `expired`  = tried the app, never paid.
-- `canceled` = paid at some point, then stopped. Different audiences.
--
-- Postgres can't use a new enum value in the same transaction that adds it,
-- so the value is added here and used in 016.

alter type subscription_status add value if not exists 'expired';

-- down: enum values can't be dropped; move rows back with
--   update profiles set subscription_status = 'trialing' where subscription_status = 'expired';
