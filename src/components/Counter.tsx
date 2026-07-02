/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';

// =========================================================================
// НАДПИСЬ НАД СЧЁТЧИКОМ ВРЕМЕНИ
// Измените текст в кавычках ниже, чтобы поменять фразу над счётчиком:
// =========================================================================
const COUNTER_HEADER_TEXT = "ВРЕМЯ В НАШЕЙ ВСЕЛЕННОЙ";

interface CounterProps {
  startDateString: string;
  onTriggerSecondsSecret: () => void;
}

export default function Counter({ startDateString, onTriggerSecondsSecret }: CounterProps) {
  const [timePassed, setTimePassed] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [showHeartBeat, setShowHeartBeat] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const start = new Date(startDateString).getTime();
      const now = new Date().getTime();
      const diff = now - start;

      if (diff <= 0) {
        setTimePassed({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimePassed({ days, hours, minutes, seconds });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [startDateString]);

  const handleSecondsClick = () => {
    setShowHeartBeat(true);
    onTriggerSecondsSecret();
    setTimeout(() => {
      setShowHeartBeat(false);
    }, 1500);
  };

  // Helper to format leading zero
  const formatNum = (num: number) => String(num).padStart(2, '0');

  return (
    <div id="relationship-counter" className="relative w-full text-center py-6 px-4">
      <div className="grid grid-cols-4 gap-4 max-w-sm mx-auto">
        {/* Days */}
        <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-center items-center transition-all hover:bg-white/[0.08]">
          <span className="text-3xl sm:text-4xl font-light font-serif text-white tracking-tight">
            {timePassed.days}
          </span>
          <span className="text-[10px] text-white/30 uppercase mt-1 tracking-wider font-sans">дней</span>
        </div>

        {/* Hours */}
        <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-center items-center transition-all hover:bg-white/[0.08]">
          <span className="text-3xl sm:text-4xl font-light font-serif text-white tracking-tight">
            {formatNum(timePassed.hours)}
          </span>
          <span className="text-[10px] text-white/30 uppercase mt-1 tracking-wider font-sans">часов</span>
        </div>

        {/* Minutes */}
        <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-center items-center transition-all hover:bg-white/[0.08]">
          <span className="text-3xl sm:text-4xl font-light font-serif text-white tracking-tight">
            {formatNum(timePassed.minutes)}
          </span>
          <span className="text-[10px] text-white/30 uppercase mt-1 tracking-wider font-sans">минуты</span>
        </div>

        {/* Seconds */}
        <button
          onClick={handleSecondsClick}
          className="relative backdrop-blur-md bg-white/5 border border-yellow-500/30 rounded-2xl p-3.5 flex flex-col justify-center items-center transition-all cursor-pointer hover:bg-yellow-500/10 hover:border-yellow-400 focus:outline-none"
        >
          <span className="text-3xl sm:text-4xl font-light font-serif text-yellow-500 tracking-tight">
            {formatNum(timePassed.seconds)}
          </span>
          <span className="text-[10px] text-yellow-500/80 uppercase mt-1 tracking-wider font-sans">секунд</span>

          {showHeartBeat && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#050510]/95 rounded-2xl animate-fade-in pointer-events-none">
              <Heart className="w-8 h-8 text-red-500 fill-red-500 animate-bounce" />
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
