'use client';

import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { useEffect, useState } from 'react';

interface NodeHealthSparklineProps {
  data: { value: number; timestamp: string }[];
  type: 'p2p' | 'rpc';
}

export default function NodeHealthSparkline({ data, type }: NodeHealthSparklineProps) {
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    // Trigger animation on data update to create heartbeat effect
    setAnimationKey(prev => prev + 1);
  }, [data]);

  // If no data (never monitored), show flatline pattern
  const displayData = (!data || data.length === 0) 
    ? [
        { value: 0, timestamp: new Date().toISOString() },
        { value: 0, timestamp: new Date().toISOString() },
        { value: 0, timestamp: new Date().toISOString() },
        { value: 0, timestamp: new Date().toISOString() },
        { value: 0, timestamp: new Date().toISOString() },
        { value: 0, timestamp: new Date().toISOString() }
      ]
    : data;

  const color = type === 'p2p' ? '#10b981' : '#3b82f6';
  // Check if beating (has non-zero values) or flatlining (all zeros)
  const isOnline = displayData.some(point => point.value > 0);

  return (
    <div className="h-12 relative pointer-events-none">
      <div className={`absolute top-0 right-0 text-xs font-bold ${isOnline ? 'text-green-500' : 'text-red-500'}`}>
        {isOnline ? '●' : '○'}
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={displayData} key={animationKey}>
          <YAxis domain={[0, 1]} hide />
          <Line
            type="monotone"
            dataKey="value"
            stroke={isOnline ? color : '#666'}
            strokeWidth={2}
            dot={false}
            isAnimationActive={true}
            animationDuration={800}
            animationEasing="ease-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
