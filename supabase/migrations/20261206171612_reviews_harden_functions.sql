alter function public.is_review_admin() set search_path = '';
revoke execute on function public.reviews_before_write() from public, anon, authenticated;
