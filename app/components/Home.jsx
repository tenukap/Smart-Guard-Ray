"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Shield,
  WifiOff,
  AlertTriangle,
  Activity,
  Zap,
  Bell,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Hardcoded configuration
const BLYNK_CONFIG = {
  authToken: "dfPDkgzg9rCraR1uZbDOiDYIu4zBYqT-",
  serverUrl: "https://blynk.cloud",
};

export default function SmartGuardDashboard() {
  const [isConnected, setIsConnected] = useState(false);
  const [sensorData, setSensorData] = useState({
    pirMotion: false,
    laserBeamBroken: false,
  });
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isPolling, setIsPolling] = useState(true);
  const [notificationHistory, setNotificationHistory] = useState([]);
  const [connectionError, setConnectionError] = useState(null);

  const fetchSensorData = useCallback(async () => {
    try {
      const pins = ["V1", "V2"]; // V1 = PIR, V2 = Laser

      const promises = pins.map((pin) =>
        fetch(
          `${BLYNK_CONFIG.serverUrl}/external/api/get?token=${BLYNK_CONFIG.authToken}&${pin}`
        ).then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          return Array.isArray(data) ? data[0] : data;
        })
      );

      const results = await Promise.all(promises);

      const newData = {
        pirMotion: Number(results[0]) === 1,
        laserBeamBroken: Number(results[1]) === 0,
      };

      setSensorData(newData);
      setLastUpdate(new Date());
      setIsConnected(true);
      setConnectionError(null);

      if (newData.pirMotion) {
        addNotification("PIR Motion Sensor", "Motion detected");
      }

      if (newData.laserBeamBroken) {
        addNotification("Laser Beam", "Beam broken");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setIsConnected(false);
      setConnectionError(error.message);
    }
  }, []);

  const addNotification = (sensorType, details) => {
    const notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sensorType,
      details,
      timestamp: new Date(),
    };
    setNotificationHistory((prev) => [notification, ...prev].slice(0, 50));
  };

  const sendTestNotification = () => {
    addNotification("Test Sensor", "Test notification triggered");
  };

  useEffect(() => {
    if (!isPolling) return;

    fetchSensorData();
    const interval = setInterval(fetchSensorData, 2000);
    return () => clearInterval(interval);
  }, [isPolling, fetchSensorData]);

  const isIntrusionActive =
    sensorData.pirMotion || sensorData.laserBeamBroken;

  const toggleMonitoring = async () => {
    const newState = !isPolling;
    setIsPolling(newState);

    try {
      await fetch(
        `${BLYNK_CONFIG.serverUrl}/external/api/update?token=${BLYNK_CONFIG.authToken}&V3=${
          newState ? 1 : 0
        }`
      );
    } catch (err) {
      console.error("Failed to update ARM state", err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900">
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          className="mb-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-6">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500">
                <Shield className="w-10 h-10 text-white" />
              </div>
              <div>
                <h1 className="text-5xl font-black text-cyan-300">
                  Smart Guard Ray
                </h1>
                <p className="text-slate-300 mt-2">
                  PIR & Laser Security Monitoring
                </p>
              </div>
            </div>

            <button
              onClick={toggleMonitoring}
              className={`px-8 py-3 rounded-xl font-bold text-white ${
                isPolling
                  ? "bg-red-600"
                  : "bg-emerald-600"
              }`}
            >
              {isPolling ? "Stop Monitoring" : "Start Monitoring"}
            </button>
          </div>
        </motion.div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {/* Intrusion */}
          <div
            className={`p-6 rounded-2xl ${
              isIntrusionActive
                ? "bg-red-600/20 border border-red-500"
                : "bg-emerald-600/20 border border-emerald-500"
            }`}
          >
            <AlertTriangle className="w-8 h-8 mb-4" />
            <h3 className="font-bold text-lg">Intrusion Status</h3>
            <p className="text-3xl font-black">
              {isIntrusionActive ? "ALERT" : "SECURE"}
            </p>
          </div>

          {/* PIR */}
          <div
            className={`p-6 rounded-2xl ${
              sensorData.pirMotion
                ? "bg-red-600/20 border border-red-500"
                : "bg-emerald-600/20 border border-emerald-500"
            }`}
          >
            <Activity className="w-8 h-8 mb-4" />
            <h3 className="font-bold text-lg">PIR Motion</h3>
            <p className="text-2xl font-black">
              {sensorData.pirMotion ? "MOTION" : "NO MOTION"}
            </p>
          </div>

          {/* Laser */}
          <div
            className={`p-6 rounded-2xl ${
              sensorData.laserBeamBroken
                ? "bg-amber-600/20 border border-amber-500"
                : "bg-purple-600/20 border border-purple-500"
            }`}
          >
            <Zap className="w-8 h-8 mb-4" />
            <h3 className="font-bold text-lg">Laser Beam</h3>
            <p className="text-2xl font-black">
              {sensorData.laserBeamBroken ? "BROKEN" : "INTACT"}
            </p>
          </div>
        </div>

        {/* Event Log */}
        <div className="bg-slate-900/60 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4">Event Log</h2>

          {notificationHistory.length === 0 ? (
            <div className="text-center py-10">
              <CheckCircle className="w-16 h-16 mx-auto text-emerald-400" />
              <p className="mt-4 text-slate-300">System Secure</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-80 overflow-y-auto">
              {notificationHistory.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-xl bg-red-600/20 border border-red-500/40"
                >
                  <p className="font-bold">{n.sensorType}</p>
                  <p className="text-sm">{n.details}</p>
                  <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {n.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          )}

          {notificationHistory.length > 0 && (
            <button
              onClick={() => setNotificationHistory([])}
              className="mt-4 text-sm text-red-400"
            >
              Clear Log
            </button>
          )}
        </div>
      </div>
    </div>
  );
}