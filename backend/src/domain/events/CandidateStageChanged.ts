export interface CandidateStageChangedEvent {
    candidateId: number;
    applicationId: number;
    previousStep: number;
    newStep: number;
    occurredAt: Date;
}

/**
 * Fire-and-forget domain event emission.
 * v1: logs to console. Replace body in v2 for a real event bus without changing callers.
 */
export function emitCandidateStageChanged(event: CandidateStageChangedEvent): void {
    try {
        console.log('[CandidateStageChanged]', JSON.stringify(event));
    } catch (err) {
        console.error('[CandidateStageChanged] Error al emitir evento:', err);
    }
}
