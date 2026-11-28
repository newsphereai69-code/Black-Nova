import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useBlockNova } from './hooks/useBlockNova';
import { useSoundEffects } from './hooks/useSoundEffects';
import { canPlacePiece } from './core/board';
import type { GameEvent, GridPosition, NovaColor, Piece } from './core/types';

type Screen = 'home' | 'game';
type DragState = { index: number; x: number; y: number };
type Preferences = { sound: boolean; effects: boolean };
const PREF_KEY = 'block_nova_ui_preferences_v1';
const DRAG_OFFSET_Y = 65;
const colorNames: Record<NovaColor, string> = { cyan: 'Astral cyan', magenta: 'Pulsar magenta', amber: 'Solar amber', violet: 'Nebula violet', emerald: 'Comet emerald', crimson: 'Supernova crimson' };
function loadPreferences(): Preferences { try { const stored = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') as Partial<Preferences>; return { sound: stored.sound ?? true, effects: stored.effects ?? true }; } catch { return { sound: true, effects: true }; } }
function PieceShape({ piece, size = 18, className = '' }: { piece: Piece; size?: number; className?: string }) { return <span className={`piece-shape ${className}`} style={{ '--unit': `${size}px`, '--width': piece.width, '--piece-color': `var(--nova-${piece.color})` } as React.CSSProperties} aria-hidden="true">{piece.matrix.map((row, r) => row.map((filled, c) => <i key={`${r}-${c}`} className={filled ? 'piece-dot' : 'piece-blank'} />))}</span>; }

function App() {
 const reduceMotion = useReducedMotion();
 const [preferences, setPreferences] = useState<Preferences>(loadPreferences);
 const [screen, setScreen] = useState<Screen>('home');
 const [paused, setPaused] = useState(false);
 const [settingsOpen, setSettingsOpen] = useState(false);
 const [drag, setDrag] = useState<DragState | null>(null);
 const [clearCells, setClearCells] = useState<string[]>([]);
 const [scorePulse, setScorePulse] = useState(false);
 const boardRef = useRef<HTMLDivElement>(null);
 const dragIndexRef = useRef<number | null>(null);
 const dragOriginRef = useRef({ x: 0, y: 0 });
 const hasDraggedRef = useRef(false);
 const suppressClickRef = useRef(false);
 const clearTimerRef = useRef<number | undefined>(undefined);
 const pulseTimerRef = useRef<number | undefined>(undefined);
 const sound = useSoundEffects({ enabled: preferences.sound });
 const playSound = sound.playSound;
 const handleGameEvent = useCallback((event: GameEvent) => {
  if (preferences.sound) sound.handleGameEvent(event);
  if (event.type === 'LINES_CLEARED' && preferences.effects) { setClearCells(event.payload.clearedCells.map(({ row, col }) => `${row}-${col}`)); window.clearTimeout(clearTimerRef.current); clearTimerRef.current = window.setTimeout(() => setClearCells([]), reduceMotion ? 40 : 360); }
 }, [preferences, sound, reduceMotion]);
 const { gameState, selectedPieceIndex, selectPiece, setPreviewPosition, previewPosition, lastMoveResult, isPiecePlaceable, placePieceAt, restart } = useBlockNova({ resumeSavedGame: true, onEvent: handleGameEvent });
 useEffect(() => { localStorage.setItem(PREF_KEY, JSON.stringify(preferences)); }, [preferences]);
 useEffect(() => () => { window.clearTimeout(clearTimerRef.current); window.clearTimeout(pulseTimerRef.current); }, []);
 useEffect(() => { if (lastMoveResult) { setScorePulse(true); window.clearTimeout(pulseTimerRef.current); pulseTimerRef.current = window.setTimeout(() => setScorePulse(false), reduceMotion ? 20 : 260); } }, [lastMoveResult, reduceMotion]);
 const pieces = gameState.currentBatch;
 const selectedPiece = selectedPieceIndex === null ? null : pieces[selectedPieceIndex];
 const dragPiece = drag ? pieces[drag.index] : null;
 const activePiece = dragPiece ?? selectedPiece;
 const previewCells = useMemo(() => { if (!activePiece || !previewPosition) return new Set<string>(); const cells = new Set<string>(); activePiece.matrix.forEach((row, r) => row.forEach((filled, c) => { if (filled) cells.add(`${previewPosition.row + r}-${previewPosition.col + c}`); })); return cells; }, [activePiece, previewPosition]);
 const isValidPlacement = useMemo(() => { if (!activePiece || !previewPosition) return false; return canPlacePiece(gameState.board, activePiece, previewPosition); }, [gameState.board, activePiece, previewPosition]);
 const positionFromPointer = useCallback((x: number, y: number, piece: Piece): GridPosition | null => {
  const board = boardRef.current; if (!board) return null; const rect = board.getBoundingClientRect(); const margin = 28; if (x < rect.left - margin || x > rect.right + margin || y < rect.top - margin || y > rect.bottom + margin) return null;
  const styles = getComputedStyle(board); const pl = parseFloat(styles.paddingLeft) || 0; const pt = parseFloat(styles.paddingTop) || 0; const gap = parseFloat(styles.gap) || 0;
  const cw = (rect.width - pl - (parseFloat(styles.paddingRight) || 0) - gap * 7) / 8; const ch = (rect.height - pt - (parseFloat(styles.paddingBottom) || 0) - gap * 7) / 8;
  const colIndex = Math.floor((x - rect.left - pl) / (cw + gap)) - Math.floor((piece.width - 1) / 2);
  const rowIndex = Math.floor((y - rect.top - pt) / (ch + gap)) - Math.floor((piece.height - 1) / 2);
  return { col: Math.max(0, Math.min(8 - piece.width, colIndex)), row: Math.max(0, Math.min(8 - piece.height, rowIndex)) };
 }, []);
 useEffect(() => {
  const onMove = (event: PointerEvent) => { const index = dragIndexRef.current; if (index === null) return; if (!hasDraggedRef.current && Math.hypot(event.clientX - dragOriginRef.current.x, event.clientY - dragOriginRef.current.y) < 8) return; hasDraggedRef.current = true; const piece = pieces[index]; if (!piece) return; const targetY = event.clientY - DRAG_OFFSET_Y; setDrag({ index, x: event.clientX, y: targetY }); setPreviewPosition(positionFromPointer(event.clientX, targetY, piece)); };
  const onUp = (event: PointerEvent) => { const index = dragIndexRef.current; if (index === null) return; const moved = hasDraggedRef.current; const piece = pieces[index]; const targetY = event.clientY - DRAG_OFFSET_Y; const pos = moved && piece ? positionFromPointer(event.clientX, targetY, piece) : null; if (moved && pos && !paused && !gameState.isGameOver) { const res = placePieceAt(index, pos); if (!res) selectPiece(index); } else if (moved) { selectPiece(index); } setPreviewPosition(null); if (moved) { suppressClickRef.current = true; window.setTimeout(() => { suppressClickRef.current = false; }, 300); } dragIndexRef.current = null; hasDraggedRef.current = false; setDrag(null); };
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
 }, [pieces, gameState.isGameOver, paused, placePieceAt, positionFromPointer, selectPiece, setPreviewPosition]);
 const startDrag = (event: React.PointerEvent<HTMLButtonElement>, index: number) => { if (paused || gameState.isGameOver || !pieces[index] || pieces[index]?.used || !isPiecePlaceable(index)) return; event.preventDefault(); dragIndexRef.current = index; dragOriginRef.current = { x: event.clientX, y: event.clientY }; hasDraggedRef.current = false; selectPiece(index); };
 const pickPiece = (index: number) => { if (paused || gameState.isGameOver || !pieces[index] || pieces[index]?.used) return; playSound('select'); selectPiece(selectedPieceIndex === index ? null : index); setPreviewPosition(null); };
 const newGame = () => { restart(); setPaused(false); setScreen('game'); };
 const togglePreference = (key: keyof Preferences) => setPreferences((current) => ({ ...current, [key]: !current[key] }));
 const hasSavedProgress = gameState.totalPiecesPlaced > 0 && !gameState.isGameOver;
 return <main className={`app-shell${preferences.effects ? '' : ' effects-off'}`}>
  <div className="ambient ambient-one" /><div className="ambient ambient-two" />
  <header className="topbar"><button className="brand" onClick={() => screen === 'game' ? setScreen('home') : undefined} aria-label="Block Nova home"><span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/></span><span>BLOCK<span className="brand-light">NOVA</span></span></button><div className="top-actions">{screen === 'game' && <span className="live-pill"><i/> IN ORBIT</span>}<button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Open settings"><GearIcon/></button></div></header>
  {screen === 'home' ? <motion.section className="home-screen" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
   <div className="hero-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="hero-core"><span>✦</span></div><div className="hero-block hero-block-a"/><div className="hero-block hero-block-b"/><div className="hero-block hero-block-c"/><div className="hero-star star-a">✦</div><div className="hero-star star-b">·</div></div>
   <div className="hero-copy"><span className="eyebrow"><span/> COSMIC BLOCK PUZZLE</span><h1>Find your<br/><em>flow state.</em></h1><p>Place. Clear. Keep the cosmos in motion.</p></div>
   <button className="play-button" onClick={() => { if (gameState.isGameOver) restart(); setScreen('game'); }}><span>{hasSavedProgress ? 'CONTINUE PLAYING' : 'PLAY'}</span><span className="play-arrow">↗</span></button>
   <div className="home-stats"><div><span>BEST SCORE</span><strong>{gameState.highScore.toLocaleString()}</strong></div><i/><div><span>PIECES PLACED</span><strong>{gameState.totalPiecesPlaced.toLocaleString()}</strong></div></div><div className="home-foot"><span>✦</span> A MOMENT OF CALM IN THE COSMOS</div>
  </motion.section> : <motion.section className="game-screen" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
   <div className="game-heading"><div><span className="eyebrow">NOVA RUN <span className="run-number">/{Math.max(1, gameState.totalPiecesPlaced + 1).toString().padStart(2, '0')}</span></span><h1>Make it <em>clear.</em></h1></div><div className="control-row"><button className="icon-button small" onClick={() => setPaused(true)} aria-label="Pause game"><PauseIcon/></button><button className="icon-button small" onClick={() => setSettingsOpen(true)} aria-label="Settings"><GearIcon/></button></div></div>
   <section className="score-panel" aria-label="Game score"><div className={`score-main${scorePulse && preferences.effects ? ' score-pop' : ''}`}><span>SCORE</span><strong>{gameState.score.toLocaleString()}</strong></div><div className="score-divider"/><div className="score-side"><span>BEST</span><strong>{gameState.highScore.toLocaleString()}</strong></div><div className="score-side combo-score"><span>COMBO</span><strong className={gameState.comboCount > 1 ? 'combo-active' : ''}>{gameState.comboCount.toString().padStart(2,'0')}<small>×</small></strong></div></section>
   <div className="board-wrap"><div className="board-topline"><span><i className="board-dot"/> GAME BOARD</span><span>8 × 8</span></div><div ref={boardRef} className="game-board" role="grid" aria-label="Block Nova 8 by 8 game board" onPointerMove={event => { if (dragIndexRef.current === null && selectedPiece) setPreviewPosition(positionFromPointer(event.clientX,event.clientY,selectedPiece)); }} onPointerLeave={() => { if (dragIndexRef.current === null && selectedPieceIndex !== null) setPreviewPosition(null); }}>
    {gameState.board.flatMap((row,r) => row.map((cell,c) => { const key=`${r}-${c}`; const ghost=previewCells.has(key); return <button key={key} role="gridcell" aria-label={`Row ${r+1}, column ${c+1}${cell ? `, ${colorNames[cell.color]} block` : ', empty'}`} className={`board-cell${cell ? ` occupied ${cell.color}` : ''}${ghost ? isValidPlacement ? ' ghost-valid' : ' ghost-invalid' : ''}${clearCells.includes(key) ? ' clearing' : ''}`} onClick={() => { if (paused || gameState.isGameOver || selectedPieceIndex === null) return; const targetPos = previewPosition ?? (selectedPiece ? { row: Math.max(0, Math.min(8 - selectedPiece.height, r - Math.floor((selectedPiece.height - 1) / 2))), col: Math.max(0, Math.min(8 - selectedPiece.width, c - Math.floor((selectedPiece.width - 1) / 2))) } : { row: r, col: c }); placePieceAt(selectedPieceIndex, targetPos); }} disabled={paused || gameState.isGameOver}/>; }))}
    {lastMoveResult?.lineClear && preferences.effects && <motion.div className="clear-callout" initial={{opacity:0,y:8,scale:.8}} animate={{opacity:[0,1,1,0],y:[8,0,-4,-18],scale:[.8,1.08,1,.96]}} transition={{duration:reduceMotion?.08:.9}} key={`${lastMoveResult.newScore}-${lastMoveResult.comboCount}`}>{lastMoveResult.lineClear.isCombo ? `${lastMoveResult.comboCount}× COMBO!` : 'NOVA CLEAR!'} <small>+{lastMoveResult.lineClear.pointsEarned}</small></motion.div>}
   </div></div>
   <section className="tray-section"><div className="tray-heading"><div><span>YOUR NEXT MOVES</span><p>Choose any piece to place</p></div><span className="piece-count">{pieces.filter(piece => piece && !piece.used).length}<small> / 3</small></span></div><div className="piece-tray">{pieces.map((piece,index) => { const available=!!piece&&!piece.used; const placeable=available&&isPiecePlaceable(index); const isSelected=selectedPieceIndex===index; return <button key={piece?.instanceId??index} className={`piece-card${isSelected?' selected':''}${!available?' used':''}${!placeable?' unplaceable':''}`} onClick={() => { if (suppressClickRef.current) { suppressClickRef.current = false; return; } pickPiece(index); }} onPointerDown={event => startDrag(event,index)} aria-label={piece ? `${piece.name}, ${piece.cellCount} blocks${available?'':', used'}` : 'Used piece'} disabled={!available||paused||gameState.isGameOver}>{piece&&available?<><PieceShape piece={piece} size={Math.min(21,72/Math.max(piece.width,piece.height))} className="tray-shape"/><span className="piece-name">{piece.name}</span><span className="piece-meta">{placeable?'READY':'NO SPACE'}</span><span className="drag-grip" aria-hidden="true">⠿</span></>:<span className="used-label">PLACED</span>}</button>; })}</div><div className="tray-hint"><span>✦</span> Drag to the board, or tap a piece then a cell</div></section>
   <footer className="game-footer"><span>✦ STAY IN THE FLOW</span><button onClick={() => setPaused(true)}>PAUSE RUN</button></footer>
  </motion.section>}
  <AnimatePresence>{paused&&screen==='game'&&!gameState.isGameOver&&<Overlay key="pause" title="Take a breath." eyebrow="PAUSED" description="Your run is saved. The cosmos will wait." onClose={() => setPaused(false)}><button className="overlay-primary" onClick={() => setPaused(false)}>RESUME RUN <span>↗</span></button><button className="overlay-secondary" onClick={newGame}>START A NEW RUN</button></Overlay>}</AnimatePresence>
  <AnimatePresence>{gameState.isGameOver&&screen==='game'&&<Overlay key="game-over" title="The cosmos rests." eyebrow="RUN COMPLETE" description="Every ending is a new beginning."><div className="final-score"><span>FINAL SCORE</span><strong>{gameState.score.toLocaleString()}</strong><small>BEST · {gameState.highScore.toLocaleString()}</small></div><button className="overlay-primary" onClick={newGame}>PLAY AGAIN <span>↗</span></button><button className="overlay-secondary" onClick={() => setScreen('home')}>BACK TO HOME</button></Overlay>}</AnimatePresence>
  <AnimatePresence>{settingsOpen&&<Overlay key="settings" title="Make it yours." eyebrow="PREFERENCES" description="Tune your little corner of the cosmos." onClose={() => setSettingsOpen(false)}><div className="settings-list"><button className="setting-row" onClick={() => togglePreference('sound')}><span><strong>Sound</strong><small>Subtle synthesized feedback</small></span><span className={`toggle${preferences.sound?' on':''}`}><i/></span></button><button className="setting-row" onClick={() => togglePreference('effects')}><span><strong>Visual effects</strong><small>Line clears and score movement</small></span><span className={`toggle${preferences.effects?' on':''}`}><i/></span></button></div><button className="overlay-primary" onClick={() => setSettingsOpen(false)}>DONE <span>↗</span></button></Overlay>}</AnimatePresence>
  <AnimatePresence>{drag&&dragPiece&&<motion.div className="drag-ghost" style={{left:drag.x,top:drag.y}} initial={{opacity:0,scale:.85}} animate={{opacity:.94,scale:1}} exit={{opacity:0,scale:.8}}><PieceShape piece={dragPiece} size={21}/></motion.div>}</AnimatePresence>
 </main>;
}
function Overlay({ eyebrow,title,description,children,onClose }: { eyebrow:string; title:string; description:string; children:React.ReactNode; onClose?:()=>void }) { const reduceMotion=useReducedMotion(); return <motion.div className="overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduceMotion?0:.18}}><motion.section className="overlay-card" initial={reduceMotion?false:{opacity:0,y:14,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}} aria-modal="true" role="dialog" aria-label={eyebrow}>{onClose&&<button className="overlay-close" onClick={onClose} aria-label="Close dialog">×</button>}<span className="eyebrow"><span/>{eyebrow}</span><h2>{title}</h2><p>{description}</p>{children}</motion.section></motion.div>; }
function GearIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.3 13.6 1.1.9-1.4 2.4-1.3-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.4h-2.8l-.3-1.4a7.8 7.8 0 0 1-1.6-.1l-1 1.1-2.4-1.4.5-1.3a7.8 7.8 0 0 1-.9-1.5l-1.4-.2v-2.8l1.4-.3c.1-.6.4-1.1.7-1.6l-.5-1.3 2.4-1.4.9 1.1c.6-.2 1.2-.3 1.8-.3l.6-1.3h2.8l.1 1.4c.6.2 1.1.5 1.6.9l1.3-.5 1.4 2.4-1.1.9c.1.6.1 1.1-.1 1.7Z" transform="translate(-1.6 -1.5)"/></svg>; }
function PauseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.5h2.8v11H8zM14 6.5h2.8v11H14z"/></svg>; }
export default App;
