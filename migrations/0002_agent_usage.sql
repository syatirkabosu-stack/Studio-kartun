ALTER TABLE agent_runs ADD COLUMN input_tokens INTEGER;
ALTER TABLE agent_runs ADD COLUMN output_tokens INTEGER;
ALTER TABLE agent_runs ADD COLUMN total_tokens INTEGER;
ALTER TABLE agent_runs ADD COLUMN assets_sent INTEGER;
ALTER TABLE agent_runs ADD COLUMN token_source TEXT;
