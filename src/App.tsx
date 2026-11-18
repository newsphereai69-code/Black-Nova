import { useBlockNova } from './hooks/useBlockNova';
import { useSoundEffects } from './hooks/useSoundEffects';

export default function App() {
  const { playSound, handleGameEvent } = useSoundEffects();

  const {
    gameState,
    selectedPieceIndex,
    selectPiece,
    placePieceAt,
    restart,
    isPiecePlaceable,
  } = useBlockNova({
    onEvent: handleGameEvent,
  });

  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '24px 16px',
        maxWidth: '520px',
        margin: '0 auto',
        gap: '16px',
        height: '100vh',
        overflowY: 'auto',
      }}
    >
      <header style={{ textAlign: 'center' }}>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 800,
            letterSpacing: '2px',
            background: 'linear-gradient(135deg, var(--nova-cyan), var(--nova-magenta))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          BLOCK NOVA
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', marginTop: '4px' }}>
          Engine & Contract Foundation Ready for Codex UI
        </p>
      </header>

      {/* Status Bar */}
      <section
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          width: '100%',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '12px 18px',
          fontSize: '14px',
        }}
      >
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>SCORE: </span>
          <strong style={{ color: 'var(--nova-cyan)', fontSize: '18px' }}>
            {gameState.score}
          </strong>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>HIGH: </span>
          <strong style={{ color: 'var(--nova-amber)', fontSize: '18px' }}>
            {gameState.highScore}
          </strong>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>COMBO: </span>
          <strong style={{ color: 'var(--nova-magenta)', fontSize: '18px' }}>
            {gameState.comboCount}x
          </strong>
        </div>
      </section>

      {/* Developer Grid View */}
      <section
        aria-label="Engine Board Grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          gap: '4px',
          width: '100%',
          aspectRatio: '1/1',
          backgroundColor: 'var(--color-surface)',
          padding: '8px',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
        }}
      >
        {gameState.board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => {
                if (selectedPieceIndex !== null) {
                  placePieceAt(selectedPieceIndex, { row: r, col: c });
                }
              }}
              style={{
                borderRadius: '4px',
                border: 'none',
                backgroundColor: cell ? `var(--nova-${cell.color})` : '#0f1222',
                opacity: cell ? 1 : 0.8,
                cursor: selectedPieceIndex !== null ? 'pointer' : 'default',
                transition: 'background-color 0.15s ease',
              }}
              title={`Cell (${r}, ${c})`}
            />
          ))
        )}
      </section>

      {/* Batch Pieces */}
      <section
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          width: '100%',
          gap: '8px',
        }}
      >
        {gameState.currentBatch.map((piece, idx) => {
          if (!piece || piece.used) {
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: '80px',
                  borderRadius: '8px',
                  border: '1px dashed var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-muted)',
                  fontSize: '12px',
                }}
              >
                Used
              </div>
            );
          }

          const canFit = isPiecePlaceable(idx);
          const isSelected = selectedPieceIndex === idx;

          return (
            <button
              key={piece.instanceId}
              onClick={() => {
                playSound('select');
                selectPiece(isSelected ? null : idx);
              }}
              style={{
                flex: 1,
                height: '80px',
                borderRadius: '8px',
                border: isSelected
                  ? '2px solid var(--nova-cyan)'
                  : '1px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                color: isSelected ? 'var(--nova-cyan)' : 'var(--color-text-main)',
                opacity: canFit ? 1 : 0.4,
                cursor: canFit ? 'pointer' : 'not-allowed',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                padding: '6px',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 600 }}>{piece.name}</span>
              <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                {canFit ? 'Placeable' : 'No Space'}
              </span>
            </button>
          );
        })}
      </section>

      {/* Controls */}
      <footer
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          marginTop: 'auto',
        }}
      >
        {gameState.isGameOver && (
          <div style={{ color: 'var(--nova-crimson)', fontWeight: 700 }}>
            GAME OVER - Final: {gameState.score}
          </div>
        )}
        <button
          onClick={restart}
          style={{
            marginLeft: 'auto',
            padding: '8px 16px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text-main)',
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Reset Game
        </button>
      </footer>
    </main>
  );
}
