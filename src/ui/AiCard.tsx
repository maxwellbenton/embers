import { useAi } from '../ai/manager';

/** Says plainly whether characters are using the on-device model, and lets the player choose. */
export function AiCard() {
  const { status, progress, enable, disable } = useAi();
  return (
    <section className="ai-card" aria-live="polite">
      <h3>How people talk</h3>
      {status === 'checking' && <p>Checking your browser...</p>}
      {status === 'unsupported' && (
        <p>Scripted replies. To type to people in your own words, play in Chrome 148 or later on a computer.</p>
      )}
      {status === 'unavailable' && <p>Scripted replies. This device can't run Chrome's on-device model.</p>}
      {status === 'failed' && (
        <>
          <p>Scripted replies. The on-device model stopped working.</p>
          <button onClick={() => void enable()}>Try again</button>
        </>
      )}
      {status === 'downloadable' && (
        <>
          <p>
            Scripted replies for now. Chrome can run a language model on this computer, so you can type to people in
            your own words. It's a large one-time download, and nothing you type leaves your computer.
          </p>
          <button onClick={() => void enable()}>Turn on free conversation</button>
        </>
      )}
      {status === 'downloading' && (
        <>
          <p>Getting the model ready, {Math.round(progress * 100)}%. You can start playing while it loads.</p>
          <progress value={progress} />
        </>
      )}
      {status === 'ready' && (
        <>
          <p>
            <strong className="signal">Free conversation is on.</strong> People answer using a model on this computer.
            Nothing you type leaves it, and they may say odd things.
          </p>
          <button onClick={disable}>Use scripted replies</button>
        </>
      )}
      {status === 'off' && (
        <>
          <p>Scripted replies.</p>
          <button onClick={() => void enable()}>Turn on free conversation</button>
        </>
      )}
    </section>
  );
}
