-- Preserve existing challenges, session expiry and grants. Only new sign-in codes change.
DO $migration$
DECLARE
  source text := pg_get_functiondef('public.iydu_browser_service(text,uuid,uuid,jsonb)'::regprocedure);
  old_window constant text := 'statement_timestamp()+interval ''10 minutes''';
  new_window constant text := 'statement_timestamp()+interval ''70 seconds''';
BEGIN
  IF strpos(source,new_window)>0 THEN RETURN; END IF;
  IF array_length(string_to_array(source,old_window),1) IS DISTINCT FROM 2 THEN
    RAISE EXCEPTION 'Unexpected sign-in challenge definition';
  END IF;
  EXECUTE replace(source,old_window,new_window);
END
$migration$;
