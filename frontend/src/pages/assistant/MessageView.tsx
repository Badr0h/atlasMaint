import BoltIcon from '@mui/icons-material/Bolt';
import ReplayIcon from '@mui/icons-material/Replay';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import { Box, Button, Chip, CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import { Fragment, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AssistSource, ChatMessage } from '../../api/types';
import { Mono } from '../../components/ui';
import { inFlight } from './messages';

const STAGE_LABELS: Record<string, string> = {
  PENDING: 'Question reçue…',
  RETRIEVING: 'Recherche dans la documentation…',
  QUEUED: 'En attente du modèle (une autre réponse est en cours de rédaction)…',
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
    <>
      <Bubble tone="user" label="Vous">
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.question}
        </Typography>
      </Bubble>
      {inFlight(message) ? (
        <Streaming message={message} />
      ) : (
        <Answer message={message} onRetry={onRetry} onFeedback={onFeedback} retryDisabled={retryDisabled} />
      )}
    </>
  );
}

function Streaming({ message }: { message: ChatMessage }) {
  const text = message.partial ?? '';
  const stage = message.status === 'PENDING' ? 'PENDING' : (message.stage ?? 'RETRIEVING');
  return (
    <Bubble tone="ok" label="Assistant" aria-live="polite">
      {text ? (
        <Typography variant="body2" component="div" sx={{ whiteSpace: 'pre-wrap' }}>
          {withCitations(text, [])}
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: '0.5em',
              height: '1em',
              ml: 0.25,
              verticalAlign: 'text-bottom',
              bgcolor: '#1E8E5A',
              animation: 'atlas-blink 1s steps(2) infinite',
              '@keyframes atlas-blink': { to: { visibility: 'hidden' } },
            }}
          />
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'text.secondary' }}>
          <CircularProgress size={14} />
          <Typography variant="body2">{STAGE_LABELS[stage]}</Typography>
        </Box>
      )}
    </Bubble>
  );
}

function Answer({ message, onRetry, onFeedback, retryDisabled }: Props) {
  const a = message.answer;
  const failed = message.status === 'FAILED' || !a || a.unavailable;
  if (failed) {
    return (
      <Bubble tone="refused" label="Assistant">
        <Typography variant="body2">
          {a?.refusalReason ?? "La réponse n'a pas pu être produite."}
        </Typography>
        <Button
          size="small"
          startIcon={<ReplayIcon />}
          sx={{ mt: 1 }}
          onClick={() => onRetry(message.question)}
          disabled={retryDisabled}
        >
          Réessayer
        </Button>
      </Bubble>
    );
  }

  const refused = a.refused;
  const level = LEVELS[a.confidenceLevel] ?? a.confidenceLevel;
  const mode = a.mode ?? (a.fromCache ? 'GROUNDED' : 'GROUNDED');
  const modeChip =
    mode === 'GENERAL' ? (
      <Chip size="small" label="Réponse générale, non sourcée" color="warning" variant="outlined" sx={{ height: 22 }} />
    ) : mode === 'LIVE_DATA' ? (
      <Chip size="small" label="Données du moment" color="info" variant="outlined" sx={{ height: 22 }} />
    ) : null;
  const similarQuestion =
    a.fromCache && a.cachedQuestion && a.cachedQuestion.trim() !== message.question.trim() ? a.cachedQuestion : null;

  return (
    <Bubble
      tone={refused ? 'refused' : 'ok'}
      label={refused ? 'Assistant · information absente du corpus' : `Assistant · confiance ${level} (${Math.round(a.confidence)} %)`}
      extra={
        <>
          {modeChip}
          {a.fromCache && (
            <Tooltip title={similarQuestion ? `Réponse reprise d'une question équivalente : « ${similarQuestion} »` : 'Réponse déjà connue, servie instantanément'}>
              <Chip size="small" icon={<BoltIcon />} label="Réponse connue" variant="outlined" color="success" sx={{ height: 22 }} />
            </Tooltip>
          )}
          <Typography variant="caption" className="mono" color="text.secondary">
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
              <ThumbUpOutlinedIcon sx={{ fontSize: 16 }} />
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
              <ThumbDownOutlinedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </>
      }
    >
      <Box className="markdown">
        {refused ? (
          <Typography variant="body2">{a.refusalReason}</Typography>
        ) : (
          <AnswerMarkdown text={a.answer ?? ''} sources={a.sources} />
        )}
      </Box>
      {a.sources.length > 0 && <Sources sources={a.sources} dimmed={refused} />}
    </Bubble>
  );
}

function Sources({ sources, dimmed }: { sources: AssistSource[]; dimmed: boolean }) {
  return (
    <Box sx={{ mt: 1.25, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      {dimmed && (
        <Typography variant="caption" color="text.secondary">
          Passages les plus proches trouvés (insuffisants pour répondre) :
        </Typography>
      )}
      {sources.map((src) => (
        <Tooltip key={src.index} title={src.excerpt} placement="left">
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'baseline',
              px: 1,
              py: 0.5,
              bgcolor: '#fff',
              border: '1px solid #D7E0EA',
              borderRadius: 1,
              opacity: dimmed ? 0.7 : 1,
            }}
          >
            <Mono strong>[{src.index}]</Mono>
            <Typography variant="caption" sx={{ flex: 1 }}>
              {src.title}
              <Typography component="span" variant="caption" color="text.secondary">
                {' · '}
                {src.fileName}
                {src.page ? ` · p. ${src.page}` : ''}
              </Typography>
            </Typography>
            <Mono>{Math.round(src.similarity * 100)} %</Mono>
          </Box>
        </Tooltip>
      ))}
    </Box>
  );
}

function Bubble({
  tone,
  label,
  children,
  extra,
  ...aria
}: {
  tone: 'user' | 'ok' | 'refused';
  label: string;
  children: ReactNode;
  extra?: ReactNode;
  'aria-live'?: 'polite';
}) {
  const style = {
    user: { bg: '#EAF2F9', border: '#27348B' },
    ok: { bg: '#F4FBF7', border: '#1E8E5A' },
    refused: { bg: '#FFF7EB', border: '#C77700' },
  }[tone];
  return (
    <Box
      {...aria}
      sx={{
        ml: tone === 'user' ? '14%' : 0,
        mr: tone === 'user' ? 0 : '6%',
        p: 1.5,
        bgcolor: style.bg,
        borderLeft: `3px solid ${style.border}`,
        borderRadius: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, minHeight: 24 }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
          {label}
        </Typography>
        {extra}
      </Box>
      {children}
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
              <Box component="span" className="mono" sx={{ color: '#27348B', fontWeight: 600, fontSize: '0.8em', cursor: 'help' }}>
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

/** Met en évidence les marqueurs [n] et les relie à la source citée. */
function withCitations(text: string, sources: AssistSource[]) {
  return text.split(/(\[\d+\])/g).map((part, i) => {
    const m = /^\[(\d+)\]$/.exec(part);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    const src = sources.find((s) => s.index === Number(m[1]));
    return (
      <Tooltip key={i} title={src ? `${src.fileName}${src.page ? ` p. ${src.page}` : ''}` : 'Source'}>
        <Box component="span" className="mono" sx={{ color: '#27348B', fontWeight: 600, fontSize: '0.8em', cursor: 'help' }}>
          {part}
        </Box>
      </Tooltip>
    );
  });
}
