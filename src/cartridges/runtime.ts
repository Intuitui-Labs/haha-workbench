/**
 * Tree-shakable pure-TS runtime & cartridge bundle.
 * ZERO React, ZERO @xyflow/react, ZERO elkjs, ZERO Zod, ZERO yaml, ZERO Node fs dependencies!
 */
import { createCartridgeRegistry, type CartridgeRegistry } from '../core/registry.js';
import { cyberneticsFrameCartridge } from './cybernetics-frame/index.js';
import { genericCartridge } from './generic/index.js';
import { idpPortalCartridge } from './idp-portal/index.js';
import { ontologyDagCartridge } from './ontology-dag/index.js';
import { kuramotoRuntime, oscillatorsCartridge } from './oscillators/index.js';
import { placidSdlcCartridge } from './placid-sdlc/index.js';
import { qcaSetsCartridge, qcaSetsRuntime } from './qca-sets/index.js';

export { genericCartridge } from './generic/index.js';
export { cyberneticsFrameCartridge } from './cybernetics-frame/index.js';
export { qcaSetsCartridge, qcaSetsRuntime, runCsQca } from './qca-sets/index.js';
export { oscillatorsCartridge, kuramotoRuntime, stepKuramoto, computeOrderParameter } from './oscillators/index.js';
export { ontologyDagCartridge, estimateOntologyNodeSize, projectCollapsedGraph } from './ontology-dag/index.js';
export { placidSdlcCartridge, queryBlastRadius, rollupByDirectory } from './placid-sdlc/index.js';
export { idpPortalCartridge } from './idp-portal/index.js';
export { stockFlowRuntime, initStockFlowState, stepStockFlow, totalSystemMass } from './stock-flow/index.js';

export function createDefaultRegistry(): CartridgeRegistry {
  return createCartridgeRegistry(
    [
      cyberneticsFrameCartridge,
      qcaSetsCartridge,
      oscillatorsCartridge,
      ontologyDagCartridge,
      placidSdlcCartridge,
      idpPortalCartridge,
    ],
    genericCartridge
  );
}
