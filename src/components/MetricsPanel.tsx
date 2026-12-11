import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {
  Box,
  ButtonBase,
  IconButton,
  Slider,
  Tooltip,
  Typography,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { memo, useId, useMemo, type ReactNode } from 'react';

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
import { MAX_MONOTONY_SPREAD, MIN_MONOTONY_SPREAD } from '#/state/settings';

export function revealSentence(key: string) {
  document
    .querySelector(`[data-structure] [data-s="${key}"]`)
    ?.scrollIntoView({ block: 'center', behavior: 'instant' });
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

function Distribution({
  title,
  items,
}: {
  title: string;
  items: DistributionItem[];
}) {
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
              flex: '0 0 2.5em',
              textAlign: 'right',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {item.count}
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

function LengthChart({
  title,
  unit,
  values,
  onSelect,
}: {
  title: string;
  unit: string;
  values: number[];
  onSelect?: (index: number) => void;
}) {
  if (values.length === 0) return null;
  return (
    <Box>
      <Subheading>{title}</Subheading>
      <BarChart
        height={140}
        skipAnimation
        hideLegend
        margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
        series={[
          {
            data: values,
            color: 'var(--mui-palette-text-secondary)',
            valueFormatter: (v) => `${v} words`,
          },
        ]}
        xAxis={[
          {
            scaleType: 'band',
            data: values.map((_, i) => i + 1),
            label: unit,
            height: 40,
            disableTicks: true,
            categoryGapRatio: 0.25,
            valueFormatter: (v: number, context) =>
              context.location === 'tooltip' ? `${unit} ${v}` : String(v),
          },
        ]}
        yAxis={[{ label: 'Words', width: 44, tickNumber: 3 }]}
        onItemClick={(_, item) => onSelect?.(item.dataIndex)}
        sx={{
          '& .MuiBarElement-root': { cursor: onSelect ? 'pointer' : 'default' },
        }}
      />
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
      <BarChart
        height={140}
        skipAnimation
        hideLegend
        margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
        series={[
          {
            data: bins.map((bin) => bin.count),
            color: 'var(--mui-palette-text-secondary)',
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

  const selectSentence = (index: number) => {
    const sentence = report.sentenceLengths[index];
    toggleHighlight({ id: `sentence:${sentence.key}`, spans: [sentence.span] });
    revealSentence(sentence.key);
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
          onSelect={selectSentence}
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
