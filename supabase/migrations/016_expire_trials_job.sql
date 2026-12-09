-- 016_expire_trials_job.sql
-- Flips app-issued trials whose end date has passed to `expired`, once now
-- and then every day from the database itself (pg_cron), so it does not
-- depend on which host (Netlify or Vercel) is running the app's own cron.
--
-- Only trials with no Stripe subscription: a Stripe trial ends through Stripe,
-- and the webhook writes whatever Stripe says it became.
-- subscription_expires_at is left as it was: the retention sweep uses it as
-- the day access ended.

create or replace function public.expire_lapsed_trials()
returns integer
language sql
security definer
set search_path = public
as $$
  with flipped as (
    update profiles
       set subscription_status = 'expired',
           trial_used_at = coalesce(trial_used_at, subscription_expires_at, now()),
           updated_at = now()
     where subscription_status = 'trialing'
       and stripe_subscription_id is null
       and subscription_expires_at is not null
       and subscription_expires_at < now()
    returning 1
  )
  select count(*)::int from flipped;
$$;

revoke all on function public.expire_lapsed_trials() from public, anon, authenticated;

comment on function public.expire_lapsed_trials() is
  'Marks app-issued trials past their end date as expired. Runs daily via pg_cron (job expire-lapsed-trials).';

-- Everyone already past their trial.
select public.expire_lapsed_trials();

-- Daily at 07:50 UTC, just before the retention sweep at 08:00.
create extension if not exists pg_cron;
select cron.unschedule('expire-lapsed-trials')
 where exists (select 1 from cron.job where jobname = 'expire-lapsed-trials');
select cron.schedule('expire-lapsed-trials', '50 7 * * *', $$select public.expire_lapsed_trials()$$);

-- down:
--   select cron.unschedule('expire-lapsed-trials');
--   drop function public.expire_lapsed_trials();
--   update profiles set subscription_status = 'trialing' where subscription_status = 'expired';
