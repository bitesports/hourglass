-- Add slot_rates column to availability table
-- This allows users to set custom prices for specific time slots

ALTER TABLE availability 
ADD COLUMN IF NOT EXISTS slot_rates JSONB DEFAULT '{}';

-- Add comment for documentation
COMMENT ON COLUMN availability.slot_rates IS 'Custom rates per time slot in cents, e.g. {"10:00": 7500, "14:00": 10000}';

