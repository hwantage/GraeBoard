ALTER TABLE sync_conflicts ADD COLUMN body_state TEXT NOT NULL DEFAULT 'full'
 CHECK (body_state='full' OR (body_state='pruned' AND resolution IS NOT NULL AND resolution<>''));
