import { Request, Response } from 'express';
import { updateCandidateStage, ServiceError } from '../../application/services/candidateStageService';

export const updateCandidateStageController = async (req: Request, res: Response) => {
    const candidateId = parseInt(req.params.id);
    if (isNaN(candidateId) || candidateId <= 0) {
        return res.status(400).json({ error: 'Invalid candidate ID' });
    }

    const { applicationId, currentInterviewStep } = req.body;
    if (
        !Number.isInteger(applicationId) || applicationId <= 0 ||
        !Number.isInteger(currentInterviewStep) || currentInterviewStep <= 0
    ) {
        return res.status(400).json({ error: 'Missing required fields: applicationId, currentInterviewStep' });
    }

    try {
        const dto = await updateCandidateStage(candidateId, applicationId, currentInterviewStep);
        return res.status(200).json(dto);
    } catch (error) {
        if (error instanceof ServiceError) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};
