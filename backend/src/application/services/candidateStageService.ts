import { Candidate } from '../../domain/models/Candidate';
import { Application } from '../../domain/models/Application';
import { Position } from '../../domain/models/Position';
import { InterviewStep } from '../../domain/models/InterviewStep';
import { emitCandidateStageChanged } from '../../domain/events/CandidateStageChanged';
import { ServiceError } from '../errors';

export { ServiceError };

export type StageUpdatedDTO = {
    applicationId: number;
    candidateId: number;
    positionId: number;
    currentInterviewStep: number;
    previousInterviewStep: number;
};

export const updateCandidateStage = async (
    candidateId: number,
    applicationId: number,
    newStep: number
): Promise<StageUpdatedDTO> => {
    // 1. Verify candidate exists
    const candidate = await Candidate.findOne(candidateId);
    if (!candidate) {
        throw new ServiceError(404, 'Candidate not found');
    }

    // 2. Verify application exists and belongs to this candidate
    const application = await Application.findByIdAndCandidateId(applicationId, candidateId);
    if (!application) {
        throw new ServiceError(404, 'Application not found');
    }

    // 3. Get the position to retrieve the interview flow
    const position = await Position.findOne(application.positionId);
    if (!position) {
        throw new ServiceError(404, 'Position not found');
    }

    // 4. Verify the new step belongs to the position's interview flow
    const step = await InterviewStep.findByIdAndFlowId(newStep, position.interviewFlowId);
    if (!step) {
        throw new ServiceError(400, "Invalid interview step for this position's flow");
    }

    const previousInterviewStep = application.currentInterviewStep;

    // 5. Idempotency: same step → return DTO without DB write or event
    if (previousInterviewStep === newStep) {
        return {
            applicationId: application.id!,
            candidateId,
            positionId: application.positionId,
            currentInterviewStep: newStep,
            previousInterviewStep,
        };
    }

    // 6. Persist the update
    await Application.updateInterviewStep(applicationId, newStep);

    // 7. Emit domain event (fire-and-forget)
    emitCandidateStageChanged({
        candidateId,
        applicationId,
        previousStep: previousInterviewStep,
        newStep,
        occurredAt: new Date(),
    });

    return {
        applicationId: application.id!,
        candidateId,
        positionId: application.positionId,
        currentInterviewStep: newStep,
        previousInterviewStep,
    };
};
