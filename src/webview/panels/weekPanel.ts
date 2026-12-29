import { claudeWeekDailyUsage } from '../../claudeIncrementalIndex';
import { I18n } from '../../i18n';
import type { WebviewHost } from '../types';
import { renderClaudeDailyBreakdown } from './overviewPanel';

export function renderWeekData(this: WebviewHost): string {
    let resetBanner = '';
    if (this.weekResetsAt) {
      const resetsDate = new Date(this.weekResetsAt);
      const diffMs = resetsDate.getTime() - Date.now();
      if (diffMs > 0) {
        const totalSecs = Math.floor(diffMs / 1000);
        const days = Math.floor(totalSecs / 86400);
        const hours = Math.floor((totalSecs % 86400) / 3600);
        const minutes = Math.floor((totalSecs % 3600) / 60);
        const timeLeft = (days > 0 ? days + 'd ' : '') + hours + 'h ' + minutes + 'm';
        const dateStr =
          resetsDate.toLocaleDateString(I18n.getLocale(), I18n.dateFormatOptions({ weekday: 'short', month: 'short', day: 'numeric' })) +
          ' ' +
          resetsDate.toLocaleTimeString(I18n.getLocale(), { hour: '2-digit', minute: '2-digit' });
        resetBanner =
          '<div class="week-reset-banner">' +
          '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="flex-shrink:0;opacity:0.75">' +
          '<path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/>' +
          '<path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/>' +
          '</svg>' +
          '<span>' + I18n.t.popup.resets + ': <strong>' + dateStr + '</strong>' +
          ' — ' + timeLeft + '</span>' +
          '</div>';
      }
    }

    if (!this.weekData) {
      return '<div class="no-data">' +
        '<p><strong>Weekly data not available.</strong></p>' +
        '<p>Weekly usage tracks your Anthropic billing window, which requires the Usage Limit Tracking feature to be enabled.<br>' +
        'Enable it in settings: <code>claudeCodeUsage.usageLimitTracking</code></p>' +
        '</div>';
    }

    // Billing-window start (resets_at − 7 days) — the same boundary used to
    // aggregate weekData in extension.ts, reused for the insights card and the
    // per-day breakdown so all three views agree.
    const weekStartTs = this.weekResetsAt
      ? new Date(this.weekResetsAt).getTime() - 7 * 24 * 60 * 60 * 1000
      : undefined;

    let insights = '';
    let dailyBreakdown = '';
    if (weekStartTs !== undefined && this.allRecords && this.allRecords.length > 0) {
      insights = this.renderUsageTracking({ kind: 'week', sinceTs: weekStartTs });
      dailyBreakdown = renderClaudeDailyBreakdown(
        this,
        claudeWeekDailyUsage(this.allRecords, new Date(weekStartTs))
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((value) => ({ key: value.date, value, observed: true })),
        'week-',
      );
    }

    return resetBanner + this.renderUsageData(this.weekData) + insights + dailyBreakdown;
  }
