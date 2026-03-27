import React, { useState, useEffect, useRef } from 'react';
import './TaskManager.css';

interface ProcessMetric {
  pid: number;
  type: string;
  cpu: number;
  memory: number;
}

export const TaskManager: React.FC = () => {
  const [processes, setProcesses] = useState<ProcessMetric[]>([]);
  const intervalRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    loadProcesses();
    intervalRef.current = setInterval(loadProcesses, 2000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const loadProcesses = async () => {
    if (window.electronAPI) {
      const data = await window.electronAPI.systemGetProcessInfo();
      setProcesses(data || []);
    }
  };

  const formatMemory = (kb: number): string => {
    if (kb < 1024) return `${kb} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  const formatCpu = (percent: number): string => {
    return `${percent.toFixed(1)}%`;
  };

  const totalMemory = processes.reduce((sum, p) => sum + p.memory, 0);
  const totalCpu = processes.reduce((sum, p) => sum + p.cpu, 0);

  return (
    <div className="taskmanager-page">
      <div className="taskmanager-header">
        <h1>Task Manager</h1>
        <div className="taskmanager-summary">
          <span>Processes: {processes.length}</span>
          <span>Total Memory: {formatMemory(totalMemory)}</span>
          <span>Total CPU: {formatCpu(totalCpu)}</span>
        </div>
      </div>
      <div className="taskmanager-content">
        <table className="taskmanager-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>PID</th>
              <th>Type</th>
              <th>Memory</th>
              <th>CPU</th>
            </tr>
          </thead>
          <tbody>
            {processes.map(proc => (
              <tr key={proc.pid}>
                <td className="taskmanager-task-name">
                  {proc.type === 'Browser' ? 'Browser (Main Process)' :
                   proc.type === 'GPU' ? 'GPU Process' :
                   proc.type === 'Tab' ? `Tab` :
                   proc.type}
                </td>
                <td>{proc.pid}</td>
                <td><span className={`taskmanager-type-badge ${proc.type.toLowerCase()}`}>{proc.type}</span></td>
                <td>{formatMemory(proc.memory)}</td>
                <td>
                  <div className="taskmanager-cpu-bar">
                    <div className="taskmanager-cpu-fill" style={{ width: `${Math.min(proc.cpu, 100)}%` }} />
                    <span>{formatCpu(proc.cpu)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
