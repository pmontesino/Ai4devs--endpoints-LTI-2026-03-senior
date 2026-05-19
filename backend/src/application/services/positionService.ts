import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { ServiceError } from '../errors';

export { ServiceError };

export type CandidateStatusDTO = {
    fullName: string;
    currentInterviewStep: number;
    averageScore: number | null;
};

export const getCandidatesByPosition = async (
    positionId: number
): Promise<CandidateStatusDTO[]> => {
    const position = await Position.findOne(positionId);
    if (!position) {
        throw new ServiceError(404, 'Position not found');
    }

    const applications = await Application.findByPositionId(positionId);

    return applications.map((app) => {
        const scores = app.interviews
            .map((i) => i.score)
            .filter((s): s is number => s !== null);

        const averageScore =
            scores.length > 0
                ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
                : null;

        return {
            fullName: `${app.candidate.firstName} ${app.candidate.lastName}`,
            currentInterviewStep: app.currentInterviewStep,
            averageScore,
        };
    });
};
