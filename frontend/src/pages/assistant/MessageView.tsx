import { RotateCcw, ThumbsDown, ThumbsUp, Zap } from 'lucide-react';
import { Box, Button, Chip, CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import { Fragment, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AssistSource, ChatMessage } from '../../api/types';
import { Mono } from '../../components/ui';
import { Mark } from '../../layout/AppShell';
import { getColorMode, c } from '../../tokens';
import { inFlight } from './messages';

const STAGE_LABELS: Record<string, string> = {
  PENDING: 'Question reçue…',
  RETRIEVING: 'Recherche dans la documentation…',
  QUEUED: 'En attente du modèle (une autre réponse est en cours)…',
  GENERATING: 'Rédaction de la réponse…',
};

const LEVELS: Record<string, string> = { HIGH: 'élevée', MEDIUM: 'moyenne', LOW: 'faible' };

type Props = {
  message: ChatMessage;
  onRetry: (question: string) => void;
  onFeedback: (value: 'UP' | 'DOWN') => void;
  retryDisabled: boolean;
};

export function MessageView({ message, onRetry, onFeedback, retryDisabled }: Props) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <UserTurn text={message.question} />
      {inFlight(message) ? (
        <Streaming message={message} />
      ) : (
        <Answer message={message} onRetry={onRetry} onFeedback={onFeedback} retryDisabled={retryDisabled} />
      )}
    </Box>
  );
}

function UserTurn({ text }: { text: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Box
        sx={{
          maxWidth: 'min(720px, 88%)',
          px: 2,
          py: 1.35,
          bgcolor: c.petrolTint,
          border: `1px solid ${getColorMode() === 'dark' ? c.petrolDeep : '#C9DCDA'}`,
          borderRadius: '16px 16px 4px 16px',
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: c.ink, lineHeight: 1.55 }}>
          {text}
        </Typography>
      </Box>
    </Box>
  );
}

function Streaming({ message }: { message: ChatMessage }) {
  const text = message.partial ?? '';
  const stage = message.status === 'PENDING' ? 'PENDING' : (message.stage ?? 'RETRIEVING');
  return (
    <AssistantFrame ariaLive="polite">
      {text ? (
        <Typography variant="body2" component="div" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
          {withCitations(text, [])}
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: '0.45em',
              height: '1.05em',
              ml: 0.25,
              verticalAlign: 'text-bottom',
              bgcolor: c.petrol,
              animation: 'atlas-blink 1s steps(2) infinite',
              '@keyframes atlas-blink': { to: { visibility: 'hidden' } },
            }}
          />
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'text.secondary', py: 0.5 }}>
          <CircularProgress size={14} />
          <Typography variant="body2">{STAGE_LABELS[stage]}</Typography>
        </Box>
      )}
    </AssistantFrame>
  );
}

function Answer({ message, onRetry, onFeedback, retryDisabled }: Props) {
  const a = message.answer;
  const failed = message.status === 'FAILED' || !a || a.unavailable;
  if (failed) {
    return (
      <AssistantFrame>
        <Typography variant="body2">
          {a?.refusalReason ?? "La réponse n'a pas pu être produite."}
        </Typography>
        <Button
          size="small"
          startIcon={<RotateCcw size={15} strokeWidth={1.75} />}
          sx={{ mt: 1.25 }}
          onClick={() => onRetry(message.question)}
          disabled={retryDisabled}
        >
          Réessayer
        </Button>
      </AssistantFrame>
    );
  }

  const refused = a.refused;
  const level = LEVELS[a.confidenceLevel] ?? a.confidenceLevel;
  const mode = a.mode ?? 'GROUNDED';
  const similarQuestion =
    a.fromCache && a.cachedQuestion && a.cachedQuestion.trim() !== message.question.trim()
      ? a.cachedQuestion
      : null;

  return (
    <AssistantFrame tone={refused ? 'warn' : 'ok'}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap', mb: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {refused ? 'Information absente du corpus' : `Confiance ${level} · ${Math.round(a.confidence)} %`}
        </Typography>
        {mode === 'GENERAL' && (
          <Chip size="small" label="Réponse générale" color="warning" variant="outlined" sx={{ height: 22 }} />
        )}
        {mode === 'LIVE_DATA' && (
          <Chip size="small" label="Données du moment" color="info" variant="outlined" sx={{ height: 22 }} />
        )}
        {a.fromCache && (
          <Tooltip
            title={
              similarQuestion
                ? `Réponse reprise d'une question équivalente : « ${similarQuestion} »`
                : 'Réponse déjà connue, servie instantanément'
            }
          >
            <Chip
              size="small"
              icon={<Zap size={13} strokeWidth={2} />}
              label="Réponse connue"
              variant="outlined"
              color="success"
              sx={{ height: 22 }}
            />
          </Tooltip>
        )}
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" color="text.secondary">
          {a.latencyMs < 1000 ? `${a.latencyMs} ms` : `${(a.latencyMs / 1000).toFixed(1)} s`}
        </Typography>
        <Tooltip title="Réponse utile">
          <IconButton
            size="small"
            aria-label="Réponse utile"
            aria-pressed={message.feedback === 'UP'}
            color={message.feedback === 'UP' ? 'success' : 'default'}
            onClick={() => onFeedback('UP')}
          >
            <ThumbsUp size={15} strokeWidth={1.75} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Réponse incorrecte">
          <IconButton
            size="small"
            aria-label="Réponse incorrecte"
            aria-pressed={message.feedback === 'DOWN'}
            color={message.feedback === 'DOWN' ? 'error' : 'default'}
            onClick={() => onFeedback('DOWN')}
          >
            <ThumbsDown size={15} strokeWidth={1.75} />
          </IconButton>
        </Tooltip>
      </Box>

      <Box className="markdown" sx={{ '& p': { my: 0.6 }, '& li': { my: 0.25 } }}>
        {refused ? (
          <Typography variant="body2">{a.refusalReason}</Typography>
        ) : (
          <AnswerMarkdown text={a.answer ?? ''} sources={a.sources} />
        )}
      </Box>
      {a.sources.length > 0 && <Sources sources={a.sources} dimmed={refused} />}
    </AssistantFrame>
  );
}

function AssistantFrame({
  children,
  tone = 'ok',
  ariaLive,
}: {
  children: ReactNode;
  tone?: 'ok' | 'warn';
  ariaLive?: 'polite';
}) {
  const dark = getColorMode() === 'dark';
  const warnBg = dark ? '#2E2416' : '#F8F1E6';
  const warnBorder = dark ? '#6B4E1E' : '#E8D4B3';
  return (
    <Box
      aria-live={ariaLive}
      sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', maxWidth: 860 }}
    >
      <Box
        aria-hidden
        sx={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          bgcolor: c.graphite,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          mt: 0.25,
        }}
      >
        <Mark size={16} />
      </Box>
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          px: 2,
          py: 1.5,
          bgcolor: tone === 'warn' ? warnBg : c.surface,
          border: `1px solid ${tone === 'warn' ? warnBorder : c.line}`,
          borderRadius: '4px 16px 16px 16px',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

function Sources({ sources, dimmed }: { sources: AssistSource[]; dimmed: boolean }) {
  return (
    <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        {dimmed ? 'Passages les plus proches (insuffisants pour répondre)' : 'Sources'}
      </Typography>
      {sources.map((src) => (
        <Tooltip key={src.index} title={src.excerpt} placement="left">
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'baseline',
              px: 1.25,
              py: 0.7,
              bgcolor: c.subtle,
              border: `1px solid ${c.line}`,
              borderRadius: 1.25,
              opacity: dimmed ? 0.7 : 1,
            }}
          >
            <Mono strong>[{src.index}]</Mono>
            <Typography variant="caption" sx={{ flex: 1 }}>
              {src.title}
              <Typography component="span" variant="caption" color="text.secondary">
                {', '}
                {src.fileName}
                {src.page ? `, p. ${src.page}` : ''}
              </Typography>
            </Typography>
            <Mono>{Math.round(src.similarity * 100)} %</Mono>
          </Box>
        </Tooltip>
      ))}
    </Box>
  );
}

function AnswerMarkdown({ text, sources }: { text: string; sources: AssistSource[] }) {
  const linked = text.replace(/\[(D\d+)\]/g, '[$1](#src-$1)').replace(/\[(\d+)\](?!\()/g, '[$1](#src-$1)');
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ href, children }) => {
          if (!href?.startsWith('#src-')) return <span>{children}</span>;
          const key = href.slice(5);
          const live = key.startsWith('D');
          const index = Number(live ? key.slice(1) : key);
          const src = sources.find((s) => s.index === index && s.fileName.startsWith('live:') === live);
          return (
            <Tooltip title={src ? `${src.title} — ${src.excerpt}` : 'Source'}>
              <Box component="span" sx={{ color: c.petrol, fontWeight: 600, fontSize: '0.8em', cursor: 'help' }}>
                {children}
              </Box>
            </Tooltip>
          );
        },
      }}
    >
      {linked}
    </ReactMarkdown>
  );
}

function withCitations(text: string, sources: AssistSource[]) {
  return text.split(/(\[\d+\])/g).map((part, i) => {
    const m = /^\[(\d+)\]$/.exec(part);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    const src = sources.find((s) => s.index === Number(m[1]));
    return (
      <Tooltip key={i} title={src ? `${src.fileName}${src.page ? ` p. ${src.page}` : ''}` : 'Source'}>
        <Box component="span" sx={{ color: c.petrol, fontWeight: 600, fontSize: '0.8em', cursor: 'help' }}>
          {part}
        </Box>
      </Tooltip>
    );
  });
}
