DO $migration$
DECLARE
 target regprocedure;
 definition text;
 previous text := 'v.verified_at+interval ''1 hour''';
 updated text := 'v.verified_at+interval ''2 hours''';
 expected integer;
BEGIN
 FOREACH target IN ARRAY ARRAY[
  'public.iydu_browser_service(text,uuid,uuid,jsonb)'::regprocedure,
  'public.iydu_quick_resume_status()'::regprocedure
 ] LOOP
  definition := pg_get_functiondef(target);
  expected := CASE WHEN target='public.iydu_quick_resume_status()'::regprocedure THEN 2 ELSE 3 END;
  IF (length(definition)-length(replace(definition,previous,''))) <> expected*length(previous) THEN
   RAISE EXCEPTION 'Unexpected verification window in %', target;
  END IF;
  EXECUTE replace(definition,previous,updated);
 END LOOP;
END;
$migration$;