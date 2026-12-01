-- Keep the SECURITY DEFINER helper callable only by signed-in users.
revoke all on function public.is_fulus_admin() from public;
grant execute on function public.is_fulus_admin() to authenticated;