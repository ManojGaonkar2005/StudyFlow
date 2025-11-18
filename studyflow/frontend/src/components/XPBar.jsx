import React from 'react';

const XPBar = ({ currentXP, nextLevelXP, level, className = '' }) => {
  const xpForCurrentLevel = (level - 1) * 6000;
  const xpProgress = currentXP - xpForCurrentLevel;
  const xpNeeded = nextLevelXP - xpForCurrentLevel;
  const progressPercentage = (xpProgress / xpNeeded) * 100;

  return (
    <div className={`bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg p-4 text-white ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">Level {level}</span>
        <span className="text-xs opacity-90">
          {xpProgress.toLocaleString()} / {xpNeeded.toLocaleString()} XP
        </span>
      </div>
      <div className="w-full bg-white bg-opacity-20 rounded-full h-3 overflow-hidden">
        <div
          className="h-full bg-white rounded-full transition-all duration-500 ease-out"
          style={{ width: `${Math.min(100, progressPercentage)}%` }}
        />
      </div>
      <div className="text-center mt-2">
        <span className="text-xs opacity-90">
          {Math.round(progressPercentage)}% to Level {level + 1}
        </span>
      </div>
    </div>
  );
};

export default XPBar;