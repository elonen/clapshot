import type { CommentExporter, ExportContext } from './types';
import { timecodeToSeconds } from '@/lib/timecodeUtils';

function timecodeToSRT(tc: string, fps: number): string {
    const totalMs = Math.round(timecodeToSeconds(tc, fps) * 1000);
    const hours = Math.floor(totalMs / 3600000);
    const minutes = Math.floor(totalMs / 60000) % 60;
    const seconds = Math.floor(totalMs / 1000) % 60;
    const clock = [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':');
    return clock + ',' + String(totalMs % 1000).padStart(3, '0');
}

/**
 * Adds seconds to an SRT timecode.
 */
function addSeconds(srtTc: string, seconds: number): string {
    const match = srtTc.match(/^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/);
    if (!match) return srtTc;

    let hh = parseInt(match[1]);
    let mm = parseInt(match[2]);
    let ss = parseInt(match[3]) + seconds;
    const ms = match[4];

    while (ss >= 60) {
        ss -= 60;
        mm++;
    }
    while (mm >= 60) {
        mm -= 60;
        hh++;
    }

    return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')},${ms}`;
}

export const srtExporter: CommentExporter = {
    id: 'srt',
    name: 'SRT Subtitles',
    extension: '.srt',
    options: [
        {
            id: 'durationSeconds',
            label: 'Duration per comment (seconds)',
            type: 'number',
            default: 3,
        },
    ],
    export(ctx: ExportContext, opts: Record<string, unknown>): string {
        const duration = (opts.durationSeconds as number) || 3;

        const lines: string[] = [];

        ctx.comments.forEach((c, i) => {
            const startTc = timecodeToSRT(c.timecode, ctx.fps);
            const endTc = addSeconds(startTc, duration);

            let text = c.text;
            if (c.hasDrawing && !text.includes('[has drawing]')) {
                text += ' [has drawing]';
            }

            lines.push(`${i + 1}`);
            lines.push(`${startTc} --> ${endTc}`);
            lines.push(text);
            lines.push('');
        });

        return lines.join('\n');
    }
};
