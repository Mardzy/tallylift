// Pencil and trash icon buttons: a small glyph with a 48 px touch target, a tooltip and an accessible name.
import type { CSSProperties, MouseEventHandler } from "react";

const glyph = { pencil: "M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z", trash: "M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" } as const;

interface Props { kind: "pencil" | "trash"; label: string; href?: string; onClick?: MouseEventHandler; disabled?: boolean; style?: CSSProperties; size?: number }

export default function IconButton({ kind, label, href, onClick, disabled, style, size = 20 }: Props) {
  const box: CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, minWidth: 48, flex: "none", padding: 0, border: "none", background: "transparent", color: kind === "trash" ? "#b3261e" : "inherit", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.4 : 1, borderRadius: 8, ...style };
  const svg = <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={glyph[kind]} /></svg>;
  return href && !disabled
    ? <a href={href} aria-label={label} title={label} style={box}>{svg}</a>
    : <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} style={box}>{svg}</button>;
}
