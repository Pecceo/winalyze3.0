-- Temporary CI replay reconstruction of the production signup trigger.
-- The production baseline contains public schema objects but omits auth.users triggers.
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
