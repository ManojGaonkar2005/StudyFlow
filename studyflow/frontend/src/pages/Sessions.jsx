import React, { useState, useEffect, useRef } from 'react';
import { sessionsAPI, subjectsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiPlay, FiPause, FiSquare, FiPlus, FiClock, FiStar, FiSave, FiChevronDown } from 'react-icons/fi';
import { toast } from 'react-toastify';
import LoadingSpinner from '../components/LoadingSpinner';

const Sessions = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [sessionType, setSessionType] = useState('pomodoro');
  const [focusScore, setFocusScore] = useState(5);
  const [notes, setNotes] = useState('');
  
  // Timer state
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSession, setCurrentSession] = useState(null);
  const intervalRef = useRef(null);

  const POMODORO_TIME = 25 * 60; // 25 minutes
  const BREAK_TIME = 5 * 60; // 5 minutes

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [isRunning, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && isRunning) {
      handleTimerComplete();
    }
  }, [timeLeft, isRunning]);

  const fetchData = async () => {
    try {
      const [subjectsResponse, sessionsResponse] = await Promise.all([
        subjectsAPI.getAll(),
        sessionsAPI.getRecent()
      ]);
      
      setSubjects(subjectsResponse.data);
      setSessions(sessionsResponse.data);
      
      if (subjectsResponse.data.length > 0) {
        setSelectedSubject(subjectsResponse.data[0]._id);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startTimer = () => {
    if (!selectedSubject) {
      toast.error('Please select a subject first');
      return;
    }
    
    setIsRunning(true);
    setIsPaused(false);
    setCurrentSession({
      subject: selectedSubject,
      type: sessionType,
      startTime: new Date()
    });
  };

  const pauseTimer = () => {
    setIsRunning(false);
    setIsPaused(true);
  };

  const resumeTimer = () => {
    setIsRunning(true);
    setIsPaused(false);
  };

  const stopTimer = () => {
    setIsRunning(false);
    setIsPaused(false);
    setCurrentSession(null);
    setTimeLeft(sessionType === 'pomodoro' ? POMODORO_TIME : BREAK_TIME);
  };

  const handleTimerComplete = async () => {
    setIsRunning(false);
    
    if (currentSession) {
      const durationMinutes = sessionType === 'pomodoro' ? 25 : 
        Math.floor((new Date() - currentSession.startTime) / 60000);
      
      try {
        const response = await sessionsAPI.create({
          subject: currentSession.subject,
          duration_minutes: durationMinutes,
          focus_score: focusScore,
          notes: notes,
          session_type: sessionType,
          start_time: currentSession.startTime
        });

        // Add new session to the list
        setSessions(prev => [response.data.session, ...prev]);
        
        toast.success(`Great job! ${durationMinutes} minutes completed. +${durationMinutes} XP earned!`);
        
        // Reset for next session
        setCurrentSession(null);
        setTimeLeft(sessionType === 'pomodoro' ? POMODORO_TIME : BREAK_TIME);
        setNotes('');
        
      } catch (error) {
        console.error('Error saving session:', error);
        toast.error('Failed to save session');
      }
    }
  };

  const saveCustomSession = async () => {
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }

    const durationMinutes = Math.floor((POMODORO_TIME - timeLeft) / 60);
    if (durationMinutes < 1) {
      toast.error('Session must be at least 1 minute long');
      return;
    }

    try {
      const response = await sessionsAPI.create({
        subject: selectedSubject,
        duration_minutes: durationMinutes,
        focus_score: focusScore,
        notes: notes,
        session_type: 'custom'
      });

      setSessions(prev => [response.data.session, ...prev]);
      toast.success(`Session saved! +${durationMinutes} XP earned!`);
      
      // Reset timer and form
      setTimeLeft(POMODORO_TIME);
      setNotes('');
      setIsRunning(false);
      
    } catch (error) {
      console.error('Error saving session:', error);
      toast.error('Failed to save session');
    }
  };

  if (loading) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Study Sessions</h1>
        <div className="text-sm text-gray-600">
          Total Sessions: {sessions.length}
        </div>
      </div>

      {/* Timer Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer Controls */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="text-center mb-6">
              <h2 className="text-6xl font-bold text-gray-900 mb-2">
                {formatTime(timeLeft)}
              </h2>
              <p className="text-gray-600">
                {sessionType === 'pomodoro' ? 'Focus Session' : 'Break Time'}
              </p>
            </div>

            {/* Session Controls */}
            <div className="space-y-4 mb-6">
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Subject:</label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="input flex-1"
                  disabled={isRunning}
                >
                  <option value="">Select a subject</option>
                  {subjects.map(subject => (
                    <option key={subject._id} value={subject._id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Session Type:</label>
                <select
                  value={sessionType}
                  onChange={(e) => {
                    setSessionType(e.target.value);
                    setTimeLeft(e.target.value === 'pomodoro' ? POMODORO_TIME : BREAK_TIME);
                  }}
                  className="input"
                  disabled={isRunning}
                >
                  <option value="pomodoro">Pomodoro (25 min)</option>
                  <option value="break">Short Break (5 min)</option>
                  <option value="custom">Custom Session</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Focus Score:</label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(score => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setFocusScore(score)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                        focusScore >= score
                          ? 'bg-yellow-400 text-yellow-900'
                          : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <span className="text-sm text-gray-600">{focusScore}/10</span>
              </div>
            </div>

            {/* Timer Controls */}
            <div className="flex justify-center space-x-4 mb-6">
              {!isRunning && !isPaused && (
                <button
                  onClick={startTimer}
                  className="btn-success flex items-center space-x-2"
                  disabled={!selectedSubject}
                >
                  <FiPlay className="w-4 h-4" />
                  <span>Start</span>
                </button>
              )}
              
              {isRunning && (
                <button
                  onClick={pauseTimer}
                  className="btn-warning flex items-center space-x-2"
                >
                  <FiPause className="w-4 h-4" />
                  <span>Pause</span>
                </button>
              )}
              
              {isPaused && (
                <button
                  onClick={resumeTimer}
                  className="btn-success flex items-center space-x-2"
                >
                  <FiPlay className="w-4 h-4" />
                  <span>Resume</span>
                </button>
              )}
              
              {(isRunning || isPaused) && (
                <button
                  onClick={stopTimer}
                  className="btn-error flex items-center space-x-2"
                >
                  <FiSquare className="w-4 h-4" />
                  <span>Stop</span>
                </button>
              )}
            </div>

            {/* Notes */}
            <div>
              <label className="label">Session Notes (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input h-20 resize-none"
                placeholder="What did you learn or accomplish in this session?"
                disabled={isRunning}
              />
            </div>

            {/* Custom Session Save */}
            {sessionType === 'custom' && !isRunning && (
              <div className="mt-4">
                <button
                  onClick={saveCustomSession}
                  className="btn-primary flex items-center space-x-2"
                  disabled={!selectedSubject || timeLeft === POMODORO_TIME}
                >
                  <FiSave className="w-4 h-4" />
                  <span>Save Session</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Sessions</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-gray-600 text-center py-8">
                No sessions yet. Start your first study session!
              </p>
            ) : (
              sessions.map((session) => (
                <div key={session._id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">{session.subject.name}</h4>
                    <span className="text-sm text-gray-600">
                      {new Date(session.start_time).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>{session.duration_minutes} minutes</span>
                    <div className="flex items-center">
                      <FiStar className="w-3 h-3 mr-1 text-yellow-500" />
                      <span>{session.focus_score}/10</span>
                    </div>
                  </div>
                  {session.notes && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {session.notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Session Tips */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Study Tips</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Pomodoro Technique</h4>
            <p className="text-sm text-blue-700">
              Work for 25 minutes, then take a 5-minute break. This helps maintain focus and prevents burnout.
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900 mb-2">Track Your Focus</h4>
            <p className="text-sm text-green-700">
              Rate your focus after each session to identify patterns and improve your study habits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sessions;