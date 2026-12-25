/**
 * Node/CLI/test adapter running the real Mesa 3.5.5 Python sidecar via `uv run --with mesa==3.5.5`.
 * Fails loudly on invalid specs or missing runtime — never fakes outputs.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validateOddVisaSpec, type OddVisaSpec } from '../../core/simulationSpec.js';
import type { ISimulationTracePort, SimulationTrace } from '../../ports/ISimulationTracePort.js';

export class MesaSidecarAdapter implements ISimulationTracePort {
  readonly id = 'mesa-python-sidecar';
  private readonly sidecarPath: string;
  private readonly mesaVersion: string;

  constructor(repoRoot: string, mesaVersion = '3.5.5') {
    this.sidecarPath = path.join(repoRoot, 'scripts', 'sim', 'mesa_classroom_sidecar.py');
    this.mesaVersion = mesaVersion;
  }

  async run(spec: OddVisaSpec): Promise<SimulationTrace> {
    const check = validateOddVisaSpec(spec);
    if (!check.ok) {
      throw new Error(`Invalid OddVisaSpec: ${check.errors.join('; ')}`);
    }
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-mesa-'));
    const specPath = path.join(tmpDir, 'spec.json');
    const outPath = path.join(tmpDir, 'trace.json');
    try {
      fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), 'utf8');
      execFileSync(
        'uv',
        ['run', '--with', `mesa==${this.mesaVersion}`, 'python3', this.sidecarPath, '--spec', specPath, '--out', outPath],
        { stdio: 'pipe', encoding: 'utf8' }
      );
      const trace = JSON.parse(fs.readFileSync(outPath, 'utf8')) as SimulationTrace;
      if (!trace || trace.engineId !== this.id || !Array.isArray(trace.dailyMetrics)) {
        throw new Error('Mesa sidecar returned invalid SimulationTrace payload.');
      }
      return trace;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}
