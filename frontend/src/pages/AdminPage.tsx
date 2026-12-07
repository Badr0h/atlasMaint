import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApi, useLoad } from '../api/hooks';
import type { AdminUser, EvaluationResult, RoleOption } from '../api/types';
import { DOC_TYPE_LABELS, fmt, label, LoadState, Mono, PageHeader, Section, SimpleTag } from '../components/ui';
import { c } from '../tokens';

type AdminSection = 'users' | 'docs' | 'eval';

const ADMIN_SECTIONS: { id: AdminSection; label: string; hint: string }[] = [
  { id: 'users', label: 'Utilisateurs', hint: 'Comptes, rôles et mots de passe' },
  { id: 'docs', label: 'Corpus', hint: 'Documents de l\'assistant' },
  { id: 'eval', label: 'Évaluation RAG', hint: 'Jeu de questions' },
];

export function AdminPage() {
  const [section, setSection] = useState<AdminSection>('users');
  return (
    <Stack spacing={2.5}>
      <PageHeader title="Administration" subtitle="Comptes, documents que l'assistant a le droit de citer, et mesure de la qualité des réponses." />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '220px minmax(0, 1fr)' }, alignItems: 'start' }}>
        <Paper sx={{ p: 1 }}>
          {ADMIN_SECTIONS.map((item) => {
            const active = item.id === section;
            return (
              <Box
                key={item.id}
                component="button"
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={active ? 'page' : undefined}
                sx={{
                  all: 'unset',
                  boxSizing: 'border-box',
                  width: '100%',
                  display: 'block',
                  textAlign: 'left',
                  px: 1.5,
                  py: 1,
                  borderRadius: 1,
                  cursor: 'pointer',
                  bgcolor: active ? c.petrolTint : 'transparent',
                  '&:hover': { bgcolor: active ? c.petrolTint : c.hover },
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: active ? 650 : 500 }}>
                  {item.label}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.hint}
                </Typography>
              </Box>
            );
          })}
        </Paper>
        <Box>
          {section === 'users' ? <UsersTab /> : <CorpusTab focus={section} />}
        </Box>
      </Box>
    </Stack>
  );
}

function UsersTab() {
  const api = useApi();
  const users = useLoad((a) => a.admin.users());
  const roles = useLoad((a) => a.admin.roles());
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(u: AdminUser) {
    setError(null);
    try {
      await api.admin.setActive(u.id, !u.active);
      users.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Section
        title="Comptes"
        actions={
          <Button size="small" variant="contained" onClick={() => setCreating(true)}>
            Nouveau compte
          </Button>
        }
      >
        <LoadState loading={users.loading && !users.data} error={users.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nom</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rôles</TableCell>
              <TableCell>Actif</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {(users.data ?? []).map((u) => (
              <TableRow key={u.id} sx={{ opacity: u.active ? 1 : 0.55 }}>
                <TableCell>{u.fullName}</TableCell>
                <TableCell>
                  <Mono>{u.email}</Mono>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {u.roles.map((r) => (
                      <SimpleTag key={r} label={roleLabel(roles.data, r)} tone="info" />
                    ))}
                  </Box>
                </TableCell>
                <TableCell>
                  <Switch size="small" checked={u.active} onChange={() => toggle(u)} />
                </TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => setEditing(u)}>
                    Modifier
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <UserDialog
        open={creating || editing !== null}
        user={editing}
        roles={roles.data ?? []}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreating(false);
          setEditing(null);
          users.reload();
        }}
      />
    </>
  );
}

function roleLabel(roles: RoleOption[] | undefined, code: string) {
  return roles?.find((r) => r.code === code)?.label ?? code;
}

function UserDialog({
  open,
  user,
  roles,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: AdminUser | null;
  roles: RoleOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const api = useApi();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(user?.roles ?? ['TECHNICIAN']);
    setEmail(user?.email ?? '');
    setFullName(user?.fullName ?? '');
    setPassword('');
    setError(null);
  }, [user, open]);

  async function save() {
    setError(null);
    try {
      if (user) {
        const nameChanged = fullName.trim() !== user.fullName && fullName.trim().length >= 2;
        const passwordSet = password.length >= 8;
        if (nameChanged || passwordSet) {
          await api.admin.updateUser(user.id, {
            fullName: nameChanged ? fullName.trim() : undefined,
            password: passwordSet ? password : undefined,
          });
        }
        const rolesChanged =
          selected.length !== user.roles.length || selected.some((r) => !user.roles.includes(r));
        if (rolesChanged) {
          await api.admin.setRoles(user.id, selected);
        }
        if (!nameChanged && !passwordSet && !rolesChanged) {
          setError('Aucune modification à enregistrer');
          return;
        }
      } else {
        await api.admin.createUser({
          email: email.trim(),
          fullName: fullName.trim(),
          password,
          roles: selected,
        });
      }
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const valid = user
    ? selected.length > 0 &&
      fullName.trim().length >= 2 &&
      (password.length === 0 || password.length >= 8)
    : selected.length > 0 && email.includes('@') && fullName.trim().length >= 2 && password.length >= 8;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{user ? `Modifier ${user.fullName}` : 'Nouveau compte'}</DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          label="Nom complet"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          fullWidth
        />
        <TextField
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={user !== null}
          helperText={user ? 'L’email ne se modifie pas' : undefined}
          fullWidth
        />
        <TextField
          label={user ? 'Nouveau mot de passe' : 'Mot de passe initial'}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helperText={
            user
              ? 'Laisser vide pour ne pas changer. 8 caractères minimum si renseigné.'
              : '8 caractères minimum'
          }
          fullWidth
        />
        <FormGroup>
          {roles.map((r) => (
            <FormControlLabel
              key={r.code}
              label={r.label}
              control={
                <Checkbox
                  checked={selected.includes(r.code)}
                  onChange={(e) =>
                    setSelected(e.target.checked ? [...selected, r.code] : selected.filter((code) => code !== r.code))
                  }
                />
              }
            />
          ))}
        </FormGroup>
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button variant="contained" disabled={!valid} onClick={save}>
          Enregistrer
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const DOC_TYPES = ['MANUAL', 'PROCEDURE', 'SAFETY', 'POLICY', 'PLAN', 'REPORT'];

function CorpusTab({ focus }: { focus: 'docs' | 'eval' }) {
  const api = useApi();
  const docs = useLoad((a) => a.admin.documents());
  const models = useLoad((a) => a.assets.models());
  const evaluation = useLoad((a) => a.admin.latestEvaluation());
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('MANUAL');
  const [modelId, setModelId] = useState<number | ''>('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ text: string; severity: 'success' | 'error' | 'info' } | null>(null);

  const running = evaluation.data?.running ?? false;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(evaluation.reload, 5000);
    return () => window.clearInterval(id);
  }, [running, evaluation.reload]);

  async function act(action: () => Promise<string>) {
    setBusy(true);
    setFlash(null);
    try {
      setFlash({ severity: 'success', text: await action() });
      docs.reload();
    } catch (e) {
      setFlash({ severity: 'error', text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const upload = () =>
    act(async () => {
      const form = new FormData();
      form.append('file', file!);
      if (title.trim()) form.append('title', title.trim());
      form.append('docType', docType);
      if (modelId !== '') form.append('modelId', String(modelId));
      const doc = await api.admin.upload(form);
      setFile(null);
      setTitle('');
      return `${doc.fileName} indexé : ${doc.chunkCount} segments.`;
    });

  const latest = evaluation.data?.latest;
  const results: EvaluationResult[] = latest ? JSON.parse(latest.details) : [];

  return (
    <>
      {flash && (
        <Alert severity={flash.severity} onClose={() => setFlash(null)}>
          {flash.text}
        </Alert>
      )}
      {focus === 'docs' && <>
      <Paper sx={{ p: 2.5 }}>
        <Typography sx={{ fontWeight: 600, mb: 1.5 }}>Ajouter un document (PDF, DOCX, TXT)</Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="outlined" component="label">
            {file ? file.name : 'Choisir un fichier'}
            <input
              hidden
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Button>
          <TextField size="small" label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} sx={{ minWidth: 240 }} />
          <TextField select size="small" label="Type" value={docType} onChange={(e) => setDocType(e.target.value)} sx={{ width: 140 }}>
            {DOC_TYPES.map((t) => (
              <MenuItem key={t} value={t}>
                {DOC_TYPE_LABELS[t]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Modèle concerné"
            value={modelId}
            onChange={(e) => setModelId(e.target.value === '' ? '' : Number(e.target.value))}
            sx={{ width: 220 }}
          >
            <MenuItem value="">Tous équipements</MenuItem>
            {(models.data ?? []).map((m) => (
              <MenuItem key={m.id} value={m.id}>
                {m.label}
              </MenuItem>
            ))}
          </TextField>
          <Button variant="contained" disabled={!file || busy} onClick={upload}>
            Indexer
          </Button>
          <Box sx={{ flex: 1 }} />
          <Button
            disabled={busy}
            onClick={() =>
              act(async () => {
                const r = await api.admin.ingestCorpus();
                return `Corpus : ${r.indexed} indexé(s), ${r.skipped} déjà présent(s)${r.errors.length ? `, erreurs : ${r.errors.join(' ; ')}` : ''}.`;
              })
            }
          >
            Réindexer le corpus AtlasDC
          </Button>
        </Box>
      </Paper>

      <Section title={`Documents indexés (${docs.data?.length ?? 0})`}>
        <LoadState loading={docs.loading && !docs.data} error={docs.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Titre</TableCell>
              <TableCell>Fichier</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Origine</TableCell>
              <TableCell align="right">Segments</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {(docs.data ?? []).map((d) => (
              <TableRow key={d.id}>
                <TableCell sx={{ maxWidth: 320 }}>
                  <Typography variant="body2" noWrap title={d.title}>
                    {d.title}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Mono>{d.fileName}</Mono>
                </TableCell>
                <TableCell>{label(DOC_TYPE_LABELS, d.docType)}</TableCell>
                <TableCell>
                  <SimpleTag label={d.source} tone={d.source === 'REPORT' ? 'good' : d.source === 'UPLOAD' ? 'info' : 'neutral'} />
                </TableCell>
                <TableCell align="right">
                  <Mono>{d.chunkCount}</Mono>
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    aria-label="Supprimer"
                    onClick={() => {
                      if (window.confirm(`Retirer ${d.fileName} de la base ?`))
                        act(async () => {
                          await api.admin.deleteDocument(d.id);
                          return `${d.fileName} retiré.`;
                        });
                    }}
                  >
                    <Trash2 size={16} strokeWidth={1.75} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      </>}

      {focus === 'eval' && <Section
        title="Évaluation du RAG"
        actions={
          <Button
            size="small"
            variant="contained"
            disabled={running || busy}
            onClick={() =>
              act(async () => {
                await api.admin.runEvaluation();
                evaluation.reload();
                return "Évaluation lancée : environ 10 minutes, les résultats s'afficheront ici.";
              })
            }
          >
            {running ? 'Évaluation en cours…' : 'Lancer une évaluation'}
          </Button>
        }
      >
        {!latest && (
          <Typography variant="body2" color="text.secondary" sx={{ p: 2.5 }}>
            Aucune évaluation enregistrée.
          </Typography>
        )}
        {latest && (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, p: 2.5 }}>
              <Metric
                label="Réponses correctes"
                value={`${latest.answered_correctly}/${latest.answerable}`}
                sub={`${latest.answer_accuracy} %`}
              />
              <Metric
                label="Refus justifiés"
                value={`${latest.refused_correctly}/${latest.unanswerable}`}
                sub={`${latest.refusal_accuracy} %`}
              />
              <Metric label="Faux refus" value={String(latest.false_refusals)} sub="questions couvertes refusées" />
              <Metric
                label="Latence moyenne"
                value={`${(latest.avg_latency_ms / 1000).toFixed(1)} s`}
                sub={fmt.dateTime(latest.run_at)}
              />
            </Box>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Id</TableCell>
                  <TableCell>Question</TableCell>
                  <TableCell>Attendu</TableCell>
                  <TableCell>Résultat</TableCell>
                  <TableCell align="right">Sim. max</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Mono>{r.id}</Mono>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 420 }}>
                      <Typography variant="body2">{r.question}</Typography>
                    </TableCell>
                    <TableCell>{r.answerable ? 'Réponse' : 'Refus'}</TableCell>
                    <TableCell>
                      <SimpleTag label={r.correct ? 'OK' : 'KO'} tone={r.correct ? 'good' : 'bad'} />
                    </TableCell>
                    <TableCell align="right">
                      <Mono>{Math.round(r.bestSimilarity * 100)} %</Mono>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Section>}
    </>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ fontSize: '1.5rem', fontWeight: 600, fontStretch: '88%' }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {sub}
      </Typography>
    </Box>
  );
}
