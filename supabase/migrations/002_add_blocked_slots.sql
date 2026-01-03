-- Add blocked_slots column to availability table
-- This allows users to block specific time slots within their available range

ALTER TABLE availability 
ADD COLUMN IF NOT EXISTS blocked_slots TEXT[] DEFAULT '{}';

-- Add comment for documentation
COMMENT ON COLUMN availability.blocked_slots IS 'Array of blocked time slots in HH:mm format within the available range';

