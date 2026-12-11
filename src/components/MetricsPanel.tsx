import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {
  Box,
  ButtonBase,
  IconButton,
  Slider,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import {
  memo,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { groupValues, type ValueGroup } from '#/metrics/grouping';
import {
  computeMetrics,
  type DistributionItem,
  type Highlight,
  type HistogramBin,
  type MetricsReport,
  type Stat,
} from '#/metrics/metrics';
import { scopeOf } from '#/metrics/scope';
import { useAppStore } from '#/state/appStore';
import {
  MAX_MONOTONY_SPREAD,
  MIN_MONOTONY_SPREAD,
  type DistributionValue,
} from '#/state/settings';

const REVEAL_ATTEMPTS = 10;

/**
 * Scrolls a sentence of the structure view into view. A sentence far from the viewport is
 * plain text with no span of its own, so its paragraph is revealed first and the sentence once
 * its spans render.
 */
export function revealSentence(key: string) {
  const structure = document.querySelector('[data-structure]');
  const sentence = () => structure?.querySelector(`[data-s="${key}"]`);
  const reveal = (element: Element | null | undefined) =>
    element?.scrollIntoView({ block: 'center', behavior: 'instant' });

  if (sentence()) return reveal(sentence());
  reveal(structure?.querySelector(`[data-p="${key.split('.')[0]}"]`));
  let attempts = REVEAL_ATTEMPTS;
  const retry = () => {
    if (sentence()) reveal(sentence());
    else if (--attempts > 0) requestAnimationFrame(retry);
  };
  requestAnimationFrame(retry);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ minWidth: 0 }}>
      <Typography
        component="h2"
        variant="overline"
        sx={{
          display: 'block',
          color: 'text.secondary',
          lineHeight: 2,
          mb: 0.5,
        }}
      >
        {title}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {children}
      </Box>
    </Box>
  );
}

function Subheading({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="caption"
      sx={{ color: 'text.secondary', fontWeight: 600 }}
    >
      {children}
    </Typography>
  );
}

function Row({
  highlight,
  hint,
  children,
}: {
  highlight?: Highlight;
  hint?: string;
  children: ReactNode;
}) {
  const active = useAppStore(
    (state) => !!highlight && state.highlight?.id === highlight.id,
  );
  const toggleHighlight = useAppStore((state) => state.toggleHighlight);
  const interactive = !!highlight && highlight.spans.length > 0;
  const selected = interactive && active;
  const row = (
    <ButtonBase
      component="div"
      disabled={!interactive}
      onClick={() => highlight && toggleHighlight(highlight)}
      aria-pressed={interactive ? selected : undefined}
      sx={{
        display: 'flex',
        width: '100%',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: 1,
        px: 0.75,
        py: 0.25,
        mx: -0.75,
        borderRadius: 0.5,
        textAlign: 'left',
        fontSize: '0.875rem',
        cursor: interactive ? 'pointer' : 'default',
        bgcolor: selected ? 'action.selected' : 'transparent',
        '&:hover': interactive
          ? { bgcolor: selected ? 'action.selected' : 'action.hover' }
          : {},
        '&.Mui-disabled': { color: 'inherit' },
      }}
    >
      {children}
    </ButtonBase>
  );
  return hint ? (
    <Tooltip title={hint} placement="top-start">
      <Box>{row}</Box>
    </Tooltip>
  ) : (
    row
  );
}

function StatList({ stats }: { stats: Stat[] }) {
  return (
    <Box>
      {stats.map((stat) => (
        <Row key={stat.label} highlight={stat.highlight} hint={stat.hint}>
          <Box component="span" sx={{ color: 'text.secondary' }}>
            {stat.label}
          </Box>
          <Box
            component="span"
            sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}
          >
            {stat.value}
          </Box>
        </Row>
      ))}
    </Box>
  );
}

const PERCENTAGE = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumSignificantDigits: 2,
});

function Distribution({
  title,
  items,
}: {
  title: string;
  items: DistributionItem[];
}) {
  const value = useAppStore((state) => state.settings.distributionValue);
  if (items.length === 0) return null;
  return (
    <Box>
      <Subheading>{title}</Subheading>
      {items.map((item) => (
        <Row key={item.key} highlight={item.highlight} hint={item.hint}>
          <Box
            component="span"
            sx={{
              flex: '0 0 45%',
              color: 'text.secondary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </Box>
          <Box
            sx={{
              flex: 1,
              height: 4,
              alignSelf: 'center',
              bgcolor: 'action.hover',
            }}
          >
            <Box
              sx={{
                width: `${Math.round(item.share * 100)}%`,
                height: '100%',
                bgcolor: 'text.secondary',
              }}
            />
          </Box>
          <Box
            component="span"
            sx={{
              flex: '0 0 3.5em',
              textAlign: 'right',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {value === 'percentage'
              ? PERCENTAGE.format(item.share)
              : item.count}
          </Box>
        </Row>
      ))}
    </Box>
  );
}

function wordCount(n: number) {
  return `${n} ${n === 1 ? 'word' : 'words'}`;
}

function MonotonyThreshold({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Subheading>
          <span id={id}>Monotony threshold</span>
        </Subheading>
        <Typography
          variant="caption"
          sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}
        >
          Within {wordCount(value)}
        </Typography>
      </Box>
      <Slider
        size="small"
        aria-labelledby={id}
        min={MIN_MONOTONY_SPREAD}
        max={MAX_MONOTONY_SPREAD}
        step={1}
        marks
        value={value}
        getAriaValueText={wordCount}
        onChange={(_, next) => onChange(next)}
        sx={{ color: 'text.secondary' }}
      />
    </Box>
  );
}

function DistributionValueToggle() {
  const value = useAppStore((state) => state.settings.distributionValue);
  const updateSettings = useAppStore((state) => state.updateSettings);
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={value}
      aria-label="Distribution values"
      onChange={(_, next: DistributionValue | null) =>
        next && updateSettings({ distributionValue: next })
      }
      sx={{
        '& .MuiToggleButton-root': {
          py: 0,
          px: 0.75,
          lineHeight: 1.5,
          fontSize: '0.75rem',
          textTransform: 'none',
        },
      }}
    >
      <ToggleButton value="count">Count</ToggleButton>
      <ToggleButton value="percentage">Percent</ToggleButton>
    </ToggleButtonGroup>
  );
}

const CHART_HEIGHT = 140;
const MAX_BARS = 200;
const MIN_BAR_PITCH = 4;
const TICK_LABEL_PITCH = 56;
const CHART_MARGIN = { top: 4, right: 4, bottom: 0, left: 0 };
const BAR_COLOR = 'var(--mui-palette-text-secondary)';

function useElementWidth() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width] as const;
}

/**
 * Renders a chart at the width of its slot. Charts given no width measure their container with
 * getComputedStyle, which forces a synchronous layout of the whole page.
 */
function ChartFrame({ children }: { children: (width: number) => ReactNode }) {
  const [ref, width] = useElementWidth();
  return (
    <Box ref={ref} sx={{ height: CHART_HEIGHT }}>
      {width > 0 && children(width)}
    </Box>
  );
}

/** Labels evenly spaced ticks without measuring every label. */
function spacedLabels(count: number, width: number) {
  const labels = Math.max(2, Math.floor(width / TICK_LABEL_PITCH));
  const step = Math.max(1, Math.ceil(count / labels));
  return (_: unknown, index: number) => index % step === 0;
}

function LengthBars({
  width,
  unit,
  values,
  onSelect,
}: {
  width: number;
  unit: string;
  values: number[];
  onSelect?: (start: number, end: number) => void;
}) {
  const groups = useMemo(
    () =>
      groupValues(
        values,
        Math.min(MAX_BARS, Math.floor(width / MIN_BAR_PITCH)),
      ),
    [values, width],
  );
  const describe = (group: ValueGroup) =>
    group.start === group.end
      ? `${unit} ${group.start + 1}`
      : `${unit}s ${group.start + 1}–${group.end + 1}`;
  const byLabel = new Map(groups.map((group) => [group.start + 1, group]));

  return (
    <BarChart
      width={width}
      height={CHART_HEIGHT}
      skipAnimation
      hideLegend
      margin={CHART_MARGIN}
      series={[
        {
          data: groups.map((group) => group.value),
          color: BAR_COLOR,
          valueFormatter: (v, { dataIndex }) =>
            groups[dataIndex]?.start === groups[dataIndex]?.end
              ? `${v} words`
              : `${v} words on average`,
        },
      ]}
      xAxis={[
        {
          scaleType: 'band',
          data: groups.map((group) => group.start + 1),
          label: unit,
          height: 40,
          disableTicks: true,
          categoryGapRatio: 0.25,
          tickLabelInterval: spacedLabels(groups.length, width),
          valueFormatter: (v: number, context) =>
            context.location === 'tooltip'
              ? describe(byLabel.get(v)!)
              : String(v),
        },
      ]}
      yAxis={[{ label: 'Words', width: 44, tickNumber: 3 }]}
      onItemClick={(_, item) => {
        const group = groups[item.dataIndex];
        onSelect?.(group.start, group.end);
      }}
      sx={{
        '& .MuiBarElement-root': { cursor: onSelect ? 'pointer' : 'default' },
      }}
    />
  );
}

function LengthChart({
  title,
  ...bars
}: {
  title: string;
  unit: string;
  values: number[];
  onSelect?: (start: number, end: number) => void;
}) {
  if (bars.values.length === 0) return null;
  return (
    <Box>
      <Subheading>{title}</Subheading>
      <ChartFrame>
        {(width) => <LengthBars width={width} {...bars} />}
      </ChartFrame>
    </Box>
  );
}

function Histogram({
  title,
  unit,
  bins,
}: {
  title: string;
  unit: string;
  bins: HistogramBin[];
}) {
  const toggleHighlight = useAppStore((state) => state.toggleHighlight);
  if (bins.length === 0) return null;
  return (
    <Box>
      <Subheading>{title}</Subheading>
      <ChartFrame>
        {(width) => (
          <BarChart
            width={width}
            height={CHART_HEIGHT}
            skipAnimation
            hideLegend
            margin={CHART_MARGIN}
            series={[
              {
                data: bins.map((bin) => bin.count),
                color: BAR_COLOR,
                valueFormatter: (v) => `${v} ${v === 1 ? unit : `${unit}s`}`,
              },
            ]}
            xAxis={[
              {
                scaleType: 'band',
                data: bins.map((bin) => bin.label),
                label: 'Words',
                height: 40,
                disableTicks: true,
                categoryGapRatio: 0.1,
                tickLabelInterval: spacedLabels(bins.length, width),
                valueFormatter: (v: string, context) =>
                  context.location === 'tooltip' ? `${v} words` : v,
              },
            ]}
            yAxis={[
              {
                label: `${unit[0].toUpperCase()}${unit.slice(1)}s`,
                width: 44,
                tickNumber: 3,
                tickMinStep: 1,
              },
            ]}
            onItemClick={(_, item) => {
              const bin = bins[item.dataIndex];
              if (bin.count > 0) toggleHighlight(bin.highlight);
            }}
            sx={{ '& .MuiBarElement-root': { cursor: 'pointer' } }}
          />
        )}
      </ChartFrame>
    </Box>
  );
}

const MetricsReportView = memo(function MetricsReportView({
  report,
  monotonySpread,
}: {
  report: MetricsReport;
  monotonySpread: number;
}) {
  const toggleHighlight = useAppStore((state) => state.toggleHighlight);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const sentenceWords = useMemo(
    () => report.sentenceLengths.map((l) => l.words),
    [report],
  );

  const selectSentences = (start: number, end: number) => {
    const sentences = report.sentenceLengths.slice(start, end + 1);
    const [first] = sentences;
    toggleHighlight(
      sentences.length === 1
        ? { id: `sentence:${first.key}`, spans: [first.span] }
        : {
            id: `sentences:${first.key}-${sentences.at(-1)!.key}`,
            spans: sentences.map((sentence) => sentence.span),
          },
    );
    revealSentence(first.key);
  };

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        px: 2,
        pb: 2,
        display: 'grid',
        gap: 4,
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        alignItems: 'start',
      }}
    >
      <Section title="Basics">
        <StatList stats={report.basics} />
      </Section>
      <Section title="Sentence Statistics">
        <StatList stats={report.sentenceStats} />
        <MonotonyThreshold
          value={monotonySpread}
          onChange={(n) => updateSettings({ monotonySpread: n })}
        />
        <LengthChart
          title="Words per sentence"
          unit="Sentence"
          values={sentenceWords}
          onSelect={selectSentences}
        />
        <LengthChart
          title="Words per paragraph"
          unit="Paragraph"
          values={report.paragraphLengths}
        />
        <Histogram
          title="Sentence length histogram"
          unit="sentence"
          bins={report.sentenceHistogram}
        />
        <Histogram
          title="Paragraph length histogram"
          unit="paragraph"
          bins={report.paragraphHistogram}
        />
      </Section>
      <Section title="Syntax">
        <StatList stats={report.syntax} />
        <Distribution title="Sentence types" items={report.sentenceTypes} />
        <Distribution
          title="Subordinate clause placement"
          items={report.placement}
        />
        <Distribution title="Sentence openers" items={report.openers} />
      </Section>
      <Section title="Diction">
        <StatList stats={report.diction} />
        <Distribution title="Most repeated words" items={report.repeated} />
        <Distribution title="Parts of speech" items={report.partsOfSpeech} />
      </Section>
    </Box>
  );
});

export function MetricsPanel() {
  const settled = useAppStore((state) => state.settled);
  const analyzing = useAppStore((state) => !state.live.complete);
  const selection = useAppStore(({ selection }) =>
    selection.end > selection.start ? selection : null,
  );
  const metricsOpen = useAppStore((state) => state.metricsOpen);
  const setMetricsOpen = useAppStore((state) => state.setMetricsOpen);
  const scope = useMemo(
    () => scopeOf(settled, selection),
    [settled, selection],
  );
  const monotonySpread = useAppStore((state) => state.settings.monotonySpread);
  const report = useMemo(
    () => (metricsOpen ? computeMetrics(scope, { monotonySpread }) : null),
    [metricsOpen, scope, monotonySpread],
  );

  const scopeLabel =
    scope.kind === 'selection'
      ? `Selection · ${scope.sentences.length} ${scope.sentences.length === 1 ? 'sentence' : 'sentences'}`
      : 'Document';

  return (
    <Box
      component="aside"
      aria-label="Metrics"
      sx={{
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: metricsOpen ? 'max(33vh, 220px)' : 36,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          height: 36,
          flexShrink: 0,
          px: 2,
        }}
      >
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', lineHeight: 1 }}
        >
          Metrics
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {scopeLabel}
          {analyzing ? ' · analyzing…' : ''}
        </Typography>
        <Box sx={{ flex: 1 }} />
        {metricsOpen && <DistributionValueToggle />}
        <IconButton
          size="small"
          aria-label={metricsOpen ? 'Collapse metrics' : 'Expand metrics'}
          aria-expanded={metricsOpen}
          onClick={() => setMetricsOpen(!metricsOpen)}
        >
          {metricsOpen ? (
            <ExpandMore fontSize="small" />
          ) : (
            <ExpandLess fontSize="small" />
          )}
        </IconButton>
      </Box>
      {report && (
        <MetricsReportView report={report} monotonySpread={monotonySpread} />
      )}
    </Box>
  );
}
