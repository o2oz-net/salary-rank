import { File, Share } from '@apps-in-toss/web-framework';
import type { RankBadge } from '../data/rank_badges';
import { MEME_TEMPLATES } from '../domain/memeCards';
import { formatTopPercent, formatWon } from '../../shared/distribution';

export const APP_NAME = '연봉 등수';
export const SEARCH_KEYWORD = '토스에서 연봉 등수 검색';

export type CardContent = {
  badge: RankBadge;
  topPercent: number;
  jobName: string;
  years: number;
  salary: number;
  showSalary: boolean;
  sourceLabel: string;
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function font(size: number, weight = 700): string {
  return `${weight} ${size}px "Toss Product Sans", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawFooter(ctx: CanvasRenderingContext2D, width: number, y: number, sourceLabel: string) {
  ctx.fillStyle = '#8B95A1';
  ctx.font = font(26, 600);
  ctx.textAlign = 'center';
  ctx.fillText(`${APP_NAME}  ·  ${SEARCH_KEYWORD}`, width / 2, y);
  ctx.font = font(22, 500);
  ctx.fillText(sourceLabel, width / 2, y + 38);
}

export function drawSimpleCard(canvas: HTMLCanvasElement, content: CardContent): void {
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#3182F6');
  gradient.addColorStop(1, '#1B64DA');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(920, 160, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(120, 1180, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = font(42, 700);
  ctx.fillText(APP_NAME, width / 2, 150);

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 90, 230, width - 180, 860, 56);
  ctx.fill();

  ctx.font = font(150, 700);
  ctx.fillText(content.badge.emoji, width / 2, 430);

  ctx.fillStyle = content.badge.color;
  ctx.font = font(64, 800);
  ctx.fillText(content.badge.name, width / 2, 540);

  ctx.fillStyle = '#191F28';
  ctx.font = font(44, 600);
  ctx.fillText(`${content.jobName} ${content.years}년차 중`, width / 2, 660);

  ctx.fillStyle = '#3182F6';
  ctx.font = font(150, 800);
  ctx.fillText(`상위 ${formatTopPercent(content.topPercent)}%`, width / 2, 830);

  ctx.fillStyle = '#4E5968';
  ctx.font = font(38, 600);
  const copyLines = wrapText(ctx, `“${content.badge.copy}”`, width - 280);
  copyLines.forEach((line, index) => ctx.fillText(line, width / 2, 930 + index * 52));

  if (content.showSalary) {
    ctx.fillStyle = '#8B95A1';
    ctx.font = font(32, 600);
    ctx.fillText(`총보상 ${formatWon(content.salary)}`, width / 2, 1040);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = font(30, 700);
  ctx.fillText(`${APP_NAME}  ·  ${SEARCH_KEYWORD}`, width / 2, 1190);
  ctx.font = font(24, 500);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(content.sourceLabel, width / 2, 1240);
}

export function drawMemeCard(canvas: HTMLCanvasElement, content: CardContent): void {
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFF8E7';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#191F28';
  ctx.textAlign = 'center';
  ctx.font = font(48, 800);
  ctx.fillText(`${content.badge.emoji} ${content.badge.name}의 하루`, width / 2, 100);
  ctx.fillStyle = '#3182F6';
  ctx.font = font(40, 800);
  ctx.fillText(
    `${content.jobName} ${content.years}년차 · 상위 ${formatTopPercent(content.topPercent)}%`,
    width / 2,
    165,
  );

  const panels = MEME_TEMPLATES[content.badge.id];
  const gap = 28;
  const panelWidth = (width - 120 - gap) / 2;
  const panelHeight = 440;
  const colors = ['#E8F3FF', '#FFF1D6', '#EAF8F0', content.badge.background];

  panels.forEach((panel, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 60 + col * (panelWidth + gap);
    const y = 220 + row * (panelHeight + gap);

    ctx.fillStyle = '#191F28';
    roundRect(ctx, x + 8, y + 8, panelWidth, panelHeight, 28);
    ctx.fill();
    ctx.fillStyle = colors[index];
    roundRect(ctx, x, y, panelWidth, panelHeight, 28);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#191F28';
    roundRect(ctx, x, y, panelWidth, panelHeight, 28);
    ctx.stroke();

    ctx.fillStyle = '#191F28';
    roundRect(ctx, x + 24, y + 22, 78, 52, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = font(30, 800);
    ctx.fillText(String(index + 1), x + 63, y + 59);

    ctx.fillStyle = '#333D4B';
    ctx.font = font(32, 700);
    ctx.fillText(panel.caption, x + panelWidth / 2 + 20, y + 59);

    ctx.font = font(120, 700);
    ctx.fillText(panel.face, x + panelWidth / 2, y + 230);

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x + 28, y + 290, panelWidth - 56, 116, 24);
    ctx.fill();
    ctx.strokeStyle = '#191F28';
    ctx.lineWidth = 3;
    roundRect(ctx, x + 28, y + 290, panelWidth - 56, 116, 24);
    ctx.stroke();

    ctx.fillStyle = '#191F28';
    ctx.font = font(30, 700);
    const lines = wrapText(ctx, panel.scene, panelWidth - 100).slice(0, 2);
    lines.forEach((line, lineIndex) => {
      ctx.fillText(line, x + panelWidth / 2, y + 338 + lineIndex * 40 - (lines.length - 1) * 18);
    });
  });

  if (content.showSalary) {
    ctx.fillStyle = '#6B7684';
    ctx.font = font(26, 600);
    ctx.fillText(`총보상 ${formatWon(content.salary)}`, width / 2, 1195);
  }
  drawFooter(ctx, width, 1240, content.sourceLabel);
}

export async function saveCanvasImage(canvas: HTMLCanvasElement, fileName: string): Promise<'saved' | 'downloaded'> {
  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1] ?? '';
  try {
    if (File.saveBase64.isSupported()) {
      await File.saveBase64({ data: base64, fileName, mimeType: 'image/png' });
      return 'saved';
    }
  } catch {
    // 브라우저에서는 다운로드로 저장합니다.
  }
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return 'downloaded';
}

export async function shareResultText(content: CardContent): Promise<'shared' | 'copied' | 'cancelled'> {
  let link = `intoss://salary-rank?ref=share`;
  try {
    const created = await Promise.race([
      Share.createLink({ path: 'intoss://salary-rank?ref=share' }),
      new Promise<string>((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 4000)),
    ]);
    if (created) link = created;
  } catch {
    // 링크 생성 실패 시 딥링크 문구를 사용합니다.
  }

  const message = [
    `${content.badge.emoji} 내 연봉 계급은 ${content.badge.name}`,
    `${content.jobName} ${content.years}년차 중 상위 ${formatTopPercent(content.topPercent)}%`,
    content.showSalary ? `총보상 ${formatWon(content.salary)}` : '',
    `“${content.badge.copy}”`,
    '',
    `토스에서 '${APP_NAME}' 검색`,
    link,
  ]
    .filter((line, index, all) => line !== '' || all[index - 1] !== '')
    .join('\n');

  try {
    await Share.sendMessage({ message });
    return 'shared';
  } catch (error) {
    const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
    if (/cancel|abort/i.test(text)) return 'cancelled';
  }

  try {
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}
