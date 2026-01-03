import { View, Text, Pressable, Switch } from 'react-native';
import { useState } from 'react';
import { Clock } from 'lucide-react-native';
import { DAYS_OF_WEEK, formatTime } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import type { Availability } from '@/types/database';

interface AvailabilityEditorProps {
  availability: Availability[];
  onToggleDay: (dayOfWeek: number) => Promise<void>;
  onUpdateTimes: (dayOfWeek: number, startTime: string, endTime: string) => Promise<void>;
  onBulkUpdate: (days: number[], isAvailable: boolean) => Promise<void>;
  loading?: boolean;
}

const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => 
  `${i.toString().padStart(2, '0')}:00`
);

export function AvailabilityEditor({
  availability,
  onToggleDay,
  onUpdateTimes,
  onBulkUpdate,
  loading,
}: AvailabilityEditorProps) {
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const toggleDaySelection = (day: number) => {
    setSelectedDays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const handleBulkAction = async (isAvailable: boolean) => {
    if (selectedDays.length === 0) return;
    await onBulkUpdate(selectedDays, isAvailable);
    setSelectedDays([]);
    setBulkMode(false);
  };

  return (
    <View className="flex-1">
      {/* Bulk Edit Toggle */}
      <View className="flex-row items-center justify-between px-4 py-3 mb-4">
        <Text className="text-white font-medium">Bulk Edit Mode</Text>
        <Switch
          value={bulkMode}
          onValueChange={setBulkMode}
          trackColor={{ false: '#334155', true: '#3b82f6' }}
          thumbColor="white"
        />
      </View>

      {/* Bulk Actions */}
      {bulkMode && selectedDays.length > 0 && (
        <View className="flex-row gap-2 px-4 mb-4">
          <Button
            variant="primary"
            size="sm"
            onPress={() => handleBulkAction(true)}
            className="flex-1"
          >
            Mark Available
          </Button>
          <Button
            variant="danger"
            size="sm"
            onPress={() => handleBulkAction(false)}
            className="flex-1"
          >
            Mark Busy
          </Button>
        </View>
      )}

      {/* Day Cards */}
      <View className="px-4 gap-3">
        {DAYS_OF_WEEK.map((dayName, index) => {
          const dayAvail = availability.find(a => a.day_of_week === index);
          const isSelected = selectedDays.includes(index);

          return (
            <Pressable
              key={index}
              onPress={() => bulkMode ? toggleDaySelection(index) : onToggleDay(index)}
            >
              <Card
                variant={isSelected ? 'elevated' : 'default'}
                className={`${isSelected ? 'border-2 border-primary-500' : ''}`}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1">
                    {bulkMode && (
                      <View className={`
                        w-5 h-5 rounded-full border-2 mr-3
                        ${isSelected ? 'bg-primary-500 border-primary-500' : 'border-white/30'}
                      `} />
                    )}
                    <View>
                      <Text className="text-white font-semibold text-lg">{dayName}</Text>
                      {dayAvail?.is_available && (
                        <View className="flex-row items-center mt-1">
                          <Clock size={14} color="rgba(255,255,255,0.5)" />
                          <Text className="text-white/50 text-sm ml-1">
                            {formatTime(dayAvail.start_time)} - {formatTime(dayAvail.end_time)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {!bulkMode && (
                    <View className={`
                      px-3 py-1 rounded-full
                      ${dayAvail?.is_available ? 'bg-green-500/20' : 'bg-red-500/20'}
                    `}>
                      <Text className={`
                        font-medium text-sm
                        ${dayAvail?.is_available ? 'text-green-400' : 'text-red-400'}
                      `}>
                        {dayAvail?.is_available ? 'Available' : 'Busy'}
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

