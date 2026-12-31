import { useGameStore } from '../game/store';
import { DayResult } from '../game/day';

interface DayReportProps {
  result: DayResult | null;
  onClose: () => void;
}

export function DayReport({ result, onClose }: DayReportProps) {
  const camp = useGameStore((state) => state.camp);
  
  if (!result) return null;

  return (
    <div className="modal-overlay">
      <div className="modal day-report-modal">
        <h2 className="modal-title">Day {camp.day - 1} Report</h2>
        
        <div className="report-section">
          <h3>Resources</h3>
          <div className="report-row">
            <span>Food consumed:</span>
            <span className="negative">-{result.consumed.food}</span>
          </div>
          <div className="report-row">
            <span>Water consumed:</span>
            <span className="negative">-{result.consumed.water}</span>
          </div>
          {result.produced.food > 0 && (
            <div className="report-row">
              <span>Food produced:</span>
              <span className="positive">+{result.produced.food}</span>
            </div>
          )}
          {result.produced.water > 0 && (
            <div className="report-row">
              <span>Water produced:</span>
              <span className="positive">+{result.produced.water}</span>
            </div>
          )}
        </div>

        <div className="report-section">
          <h3>Camp Status</h3>
          <div className="report-row">
            <span>Morale change:</span>
            <span className={result.moraleChange >= 0 ? 'positive' : 'negative'}>
              {result.moraleChange >= 0 ? '+' : ''}{result.moraleChange}
            </span>
          </div>
          {result.deaths > 0 && (
            <div className="report-row warning">
              <span>Casualties:</span>
              <span>{result.deaths} survivor{result.deaths > 1 ? 's' : ''} lost</span>
            </div>
          )}
        </div>

        {result.events.length > 0 && (
          <div className="report-section">
            <h3>Events</h3>
            {result.events.map((event, i) => (
              <p key={i} className="report-event">{event}</p>
            ))}
          </div>
        )}

        <button onClick={onClose} className="modal-close">
          Continue
        </button>
      </div>
    </div>
  );
}
