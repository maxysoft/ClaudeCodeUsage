import { I18n } from '../../i18n';
import type { OpenRouterDaySpend } from '../../providers/openrouter/openRouterHistory';
import { shortUsageDate } from '../../usageDateLabels';
import type { WebviewHost } from '../types';

function openRouterEmptyState(host: WebviewHost, message: string): string {
    return '<div class="no-data" role="status" aria-live="polite" data-openrouter-empty>' +
      '<p>' + host.escapeHtml(message) + '</p></div>';
  }

export function renderOpenRouterData(this: WebviewHost): string {
    const copy = I18n.openRouter;
    const view = this.openRouterView;
    const disclosure = '<p class="model-details" data-openrouter-disclosure>' +
      this.escapeHtml(copy.disclosure) + '</p>';

    if (!view || (!view.enabled && view.observationCount === 0)) {
      return openRouterEmptyState(this, copy.trackingDisabled) + disclosure;
    }
    const notices: string[] = [];
    if (!view.enabled) notices.push(copy.trackingDisabled);
    else if (!view.keyConfigured) notices.push(copy.missingKey);
    else if (view.error === 'forbidden-not-management-key') notices.push(copy.notManagementKey);
    else if (view.error === 'unauthorized') notices.push(copy.unauthorized);
    else if (view.error === 'network') notices.push(copy.networkError);
    else if (view.error === 'malformed') notices.push(copy.malformedError);
    else if (view.observationCount === 0) notices.push(copy.noObservations);

    const noticeHtml = notices.map((notice) => openRouterEmptyState(this, notice)).join('');
    if (!view.credits) {
      return noticeHtml + disclosure;
    }

    const remaining = view.credits.totalCredits - view.credits.totalUsage;
    const summary = '<section class="usage-summary"><div class="summary-grid">' +
      '<div class="summary-item"><div class="label">' + this.escapeHtml(copy.creditsUsed) +
      '</div><div class="value cost" data-openrouter-used>' +
      this.escapeHtml(I18n.formatCurrency(view.credits.totalUsage)) + '</div></div>' +
      '<div class="summary-item"><div class="label">' + this.escapeHtml(copy.creditsRemaining) +
      '</div><div class="value cost" data-openrouter-remaining>' +
      this.escapeHtml(I18n.formatCurrency(remaining)) + '</div></div>' +
      '</div>' +
      (view.observedAt
        ? '<p class="model-details">' + this.escapeHtml(copy.lastObserved) + ': ' +
          this.escapeHtml(this.formatDateTime(new Date(view.observedAt))) + '</p>'
        : '') +
      '</section>';

    return noticeHtml + summary + renderOpenRouterSpendChart(this, view.daily) + disclosure;
  }

function renderOpenRouterSpendChart(host: WebviewHost, daily: OpenRouterDaySpend[]): string {
    const copy = I18n.openRouter;
    if (daily.length === 0) {
      return '<div class="daily-breakdown"><h3>' + host.escapeHtml(copy.observedSpend) + '</h3>' +
        '<div class="no-chart-data" role="status">' + host.escapeHtml(copy.noChartData) +
        '</div></div>';
    }
    const maxSpend = Math.max(...daily.map((row) => row.spendUsd), 0);
    const maxHeight = 120;
    const bars = daily.map((row) => {
      const height = maxSpend > 0 ? (row.spendUsd / maxSpend) * maxHeight : 0;
      const label = I18n.formatCurrency(row.spendUsd) +
        (row.discontinuity ? ' · ' + copy.discontinuityNote : '');
      return '<div class="hc-col" data-openrouter-day="' + host.escapeHtml(row.day) + '"' +
        (row.discontinuity ? ' data-openrouter-discontinuity="true"' : '') + '>' +
        '<div class="hc-barval">' + host.escapeHtml(I18n.formatCurrency(row.spendUsd)) + '</div>' +
        '<div class="chart-bar cost-bar" style="height: ' + height + 'px;" title="' +
        host.escapeHtml(label) + '"></div></div>';
    }).join('');
    const labels = daily
      .map((row) => '<div class="hc-xlabel">' + host.escapeHtml(shortUsageDate(row.day)) + '</div>')
      .join('');
    const discontinuity = daily.some((row) => row.discontinuity)
      ? '<p class="model-details" data-openrouter-discontinuity-note>' +
        host.escapeHtml(copy.discontinuityNote) + '</p>'
      : '';
    return '<div class="daily-breakdown"><h3>' + host.escapeHtml(copy.observedSpend) + '</h3>' +
      '<div class="hc-wrap"><div class="hc-yaxis">' +
      '<span class="hc-yval">' + host.escapeHtml(I18n.formatCurrency(maxSpend)) + '</span>' +
      '<span class="hc-yval">' + host.escapeHtml(I18n.formatCurrency(maxSpend / 2)) + '</span>' +
      '<span class="hc-yval">' + host.escapeHtml(I18n.formatCurrency(0)) + '</span></div>' +
      '<div class="hc-main"><div class="hc-scroll" tabindex="0">' +
      '<div class="hc-plot"><div class="hc-grid hc-grid-top"></div>' +
      '<div class="hc-grid hc-grid-mid"></div><div class="hc-bars">' + bars + '</div></div>' +
      '<div class="hc-xlabels">' + labels + '</div></div></div></div>' +
      discontinuity + '</div>';
  }
