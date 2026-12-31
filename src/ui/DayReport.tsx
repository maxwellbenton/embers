import { useGame } from '../game/store';
import { RESOURCES, type Pack } from '../game/types';
import { Modal } from './Modal';

const list = (pack: Pack) =>
  RESOURCES.filter((r) => pack[r]).map((r) => `${pack[r]} ${r}`).join(', ') || 'nothing';

export function DayReport() {
  const { report, closeReport } = useGame();
  if (!report) return null;
  return (
    <Modal title={`Day ${report.day} is over`}>
      <p>The camp used {list(report.used)} and made {list(report.made)}.</p>
      {report.events.map((event) => <p key={event} className="event">{event}</p>)}
      {report.losses.map((loss) => <p key={loss} className="event bad">{loss}</p>)}
      <p className={report.morale < 0 ? 'bad' : 'good'}>
        Morale {report.morale < 0 ? `down ${-report.morale}` : `up ${report.morale}`}
      </p>
      <button className="primary" onClick={closeReport}>Carry on</button>
    </Modal>
  );
}
