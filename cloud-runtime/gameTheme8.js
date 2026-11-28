import {AsyncLocalStorage} from 'node:async_hooks';
const context=new AsyncLocalStorage();
const palettes={neon:['#091525','#10242f','#123b46','#50e9ce'],madeira:['#291b16','#473022','#60432d','#e2b47a'],oceano:['#10253d','#173c53','#28536d','#80d9ef'],amoled:['#080808','#151515','#252525','#b0b0b0']};
export const gameTheme8=(state)=>Object.hasOwn(palettes,state?.game7?.theme)?state.game7.theme:'iris';
export const withGameTheme8=(theme,fn)=>context.run(Object.hasOwn(palettes,theme)?theme:'iris',fn);
export function legacyPalette8(svg){
 const palette=palettes[context.getStore()];if(!palette)return svg;
 const [bg,bg2,panel,accent]=palette;
 // Change only decorative surfaces, preserving cards, pieces, board squares and game cues.
 const map={'#19152e':bg,'#19152d':bg,'#272344':bg2,'#393052':panel,'#33294e':panel,'#302744':panel,'#362d50':panel,'#2b2545':panel,'#4b3c77':bg2,'#b9a2ef':accent,'#c5b9e4':accent};
 return Buffer.from(svg.toString().replace(/#[0-9a-f]{6}\b/gi,c=>map[c.toLowerCase()]||c));
}
