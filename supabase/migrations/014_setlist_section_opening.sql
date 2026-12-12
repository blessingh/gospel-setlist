-- Opening-prayer worship slot before main worship set

do $$ begin
  alter type public.gs_setlist_item_section add value 'opening';
exception
  when duplicate_object then null;
end $$;