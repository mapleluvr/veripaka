export interface Artifact {
  id: string;
  file: string;
  mediaType: string;
  size: number;
  sha256: string;
  step?: string;
}
export interface ArtifactHandle extends Artifact { path: string }
export interface StepRecord {
  id: string;
  instance: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  finishedAt?: string;
  error?: string;
}
export interface RunRecord {
  schema: 'veripaka.activity/v0';
  runId: string;
  scenario: string;
  inputs: unknown;
  startedAt: string;
  finishedAt?: string;
  execution: { status: 'running' | 'completed' | 'failed' | 'interrupted'; error?: string };
  cleanup: { status: 'pending' | 'completed' | 'failed'; errors: { id: string; error: string }[] };
  steps: StepRecord[];
  notes: { message: string; data?: unknown; step?: string; at: string }[];
  recording: { errors: string[] };
  environment: { node: string; platform: string; arch: string };
  metadata?: unknown;
  artifacts: Artifact[];
}
export interface FileOptions { mediaType?: string; extension?: string; filename?: string }
export interface RunOptions { directory: string; scenario: string; inputs?: unknown; metadata?: unknown; signal?: AbortSignal }
export interface RunContext {
  readonly directory: string;
  readonly signal: AbortSignal;
  step<T>(id: string, operation: () => Promise<T>): Promise<T>;
  file(id: string, bytes: string | Uint8Array, options?: FileOptions): Promise<ArtifactHandle>;
  json(id: string, value: unknown, options?: FileOptions): Promise<ArtifactHandle>;
  importFile(id: string, source: string, options?: FileOptions): Promise<ArtifactHandle>;
  note(message: string, data?: unknown): Promise<void>;
  onCleanup(id: string, cleanup: () => Promise<void>): void;
}
export interface ComparisonOutcome {
  status: 'unchanged' | 'different' | 'incompatible';
  details?: unknown;
}
export interface ComparisonMethod {
  id: string;
  options?: unknown;
  compare(before: ArtifactHandle, after: ArtifactHandle, context: { run: RunContext; id: string }): Promise<ComparisonOutcome>;
}
export interface ComparisonObservation {
  id: string;
  status: ComparisonOutcome['status'] | 'missing-current' | 'missing-reference' | 'failed';
  reference?: string;
  current?: string;
  details?: unknown;
  error?: string;
}
export interface ComparisonResult {
  schema: 'veripaka.comparison/v0';
  status: 'completed' | 'partial' | 'failed';
  method: { id: string; options: unknown };
  current: string;
  reference: string;
  currentExecution?: string;
  currentManifestSha256?: string;
  referenceManifestSha256?: string;
  currentInputs?: unknown;
  referenceInputs?: unknown;
  selection?: string[];
  changed?: number;
  observations: ComparisonObservation[];
  error?: string;
}
